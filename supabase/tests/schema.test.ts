import { PGlite } from "@electric-sql/pglite";
import { VERDICTS } from "@veritas/shared";
import { MotionPreference, ReadingLevel, TextSize, ThemePreference } from "@veritas/validation";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { beforeAll, describe, expect, it } from "vitest";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");

const USER_A = "00000000-0000-4000-8000-00000000000a";
const USER_B = "00000000-0000-4000-8000-00000000000b";

let db: PGlite;

/** Ejecuta SQL como un rol concreto (simula las peticiones de Supabase con su JWT). */
async function as<T = Record<string, unknown>>(
  role: "anon" | "authenticated" | "service_role",
  sql: string,
  params: unknown[] = [],
  userId?: string,
): Promise<T[]> {
  return db.transaction(async (tx) => {
    await tx.exec(`set local role ${role}`);
    await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [userId ?? ""]);
    await tx.query(`select set_config('request.jwt.claim.role', $1, true)`, [role]);
    const res = await tx.query<T>(sql, params);
    return res.rows;
  });
}

async function expectError(promise: Promise<unknown>, pattern: RegExp) {
  await expect(promise).rejects.toThrow(pattern);
}

beforeAll(async () => {
  db = new PGlite();
  await db.exec(read("tests/supabase-stubs.sql"));
  for (const file of readdirSync(join(root, "migrations")).sort()) {
    await db.exec(read(`migrations/${file}`));
  }
  await db.exec(read("seed.sql"));
  await db.query(`insert into auth.users (id) values ($1), ($2)`, [USER_A, USER_B]);
}, 60_000);

function checkValues(def: string): string[] {
  return [...def.matchAll(/'([^']+)'/g)].map((m) => m[1]!);
}

async function constraintDef(table: string, column: string): Promise<string> {
  const rows = await db.query<{ def: string }>(
    `select pg_get_constraintdef(c.oid) as def
       from pg_constraint c
       join pg_class t on t.oid = c.conrelid
       join pg_namespace n on n.oid = t.relnamespace
      where c.contype = 'c' and n.nspname || '.' || t.relname = $1 and pg_get_constraintdef(c.oid) like $2`,
    [table, `%(${column} = ANY%`],
  );
  if (!rows.rows[0]) throw new Error(`Sin CHECK para ${table}.${column}`);
  return rows.rows[0].def;
}

describe("migraciones", () => {
  it("crean los cuatro esquemas y todas las entidades previstas", async () => {
    const { rows } = await db.query<{ t: string }>(
      `select schemaname || '.' || tablename as t from pg_tables
        where schemaname in ('public_data','research','user_data','ops') order by 1`,
    );
    const tables = rows.map((r) => r.t);
    for (const t of [
      "public_data.countries", "public_data.regions", "public_data.sources", "public_data.source_snapshots",
      "public_data.documents", "public_data.legislation", "public_data.news_articles",
      "public_data.historical_events", "public_data.historical_figures", "public_data.learning_content",
      "public_data.books", "public_data.quotes", "research.claims", "research.investigations",
      "research.investigation_versions", "research.claim_assessments", "research.evidence", "research.citations",
      "user_data.profiles", "user_data.user_preferences", "user_data.saved_items", "ops.donations", "ops.audit_logs",
    ]) {
      expect(tables).toContain(t);
    }
  });

  it("todas las tablas tienen RLS activada", async () => {
    const { rows } = await db.query<{ t: string }>(
      `select n.nspname || '.' || c.relname as t from pg_class c join pg_namespace n on n.oid = c.relnamespace
        where c.relkind = 'r' and n.nspname in ('public_data','research','user_data','ops') and not c.relrowsecurity`,
    );
    expect(rows).toEqual([]);
  });

  it("los veredictos de la base de datos coinciden con los de la aplicación", async () => {
    expect(checkValues(await constraintDef("research.claim_assessments", "verdict")).sort()).toEqual([...VERDICTS].sort());
  });

  it("las preferencias de la base de datos coinciden con el esquema Zod", async () => {
    expect(checkValues(await constraintDef("user_data.user_preferences", "theme"))).toEqual(ThemePreference.options);
    expect(checkValues(await constraintDef("user_data.user_preferences", "text_size"))).toEqual(TextSize.options);
    expect(checkValues(await constraintDef("user_data.user_preferences", "motion"))).toEqual(MotionPreference.options);
    expect(checkValues(await constraintDef("user_data.user_preferences", "reading_level"))).toEqual(ReadingLevel.options);
  });

  it("no existe ninguna columna de puntuación de credibilidad ni de ideología", async () => {
    const { rows } = await db.query<{ c: string }>(
      `select table_schema || '.' || table_name || '.' || column_name as c from information_schema.columns
        where table_schema in ('public_data','research','user_data','ops')
          and column_name ~* '(credib|ideolog|politic|bias_score|trust_score|leaning)'`,
    );
    expect(rows).toEqual([]);
  });

  it("la semilla contiene las fuentes comprobadas", async () => {
    const rows = await as<{ slug: string }>("anon", `select slug from public_data.sources order by slug`);
    expect(rows.map((r) => r.slug)).toEqual(["boe", "congreso", "datos-gob-es", "eurostat", "ine"]);
  });
});

describe("RLS: investigaciones", () => {
  let invA: string;

  beforeAll(async () => {
    const rows = await as<{ id: string }>(
      "authenticated",
      `insert into research.investigations (owner_id, input_kind, input_text) values ($1, 'text', 'El paro ha bajado') returning id`,
      [USER_A],
      USER_A,
    );
    invA = rows[0]!.id;
  });

  it("la propietaria ve su investigación privada", async () => {
    expect(await as("authenticated", `select id from research.investigations where id = $1`, [invA], USER_A)).toHaveLength(1);
  });

  it("otra persona y los visitantes anónimos no la ven", async () => {
    expect(await as("authenticated", `select id from research.investigations where id = $1`, [invA], USER_B)).toHaveLength(0);
    expect(await as("anon", `select id from research.investigations where id = $1`, [invA])).toHaveLength(0);
  });

  it("nadie puede crear investigaciones a nombre de otra persona", async () => {
    await expectError(
      as("authenticated", `insert into research.investigations (owner_id, input_kind, input_text) values ($1, 'text', 'x')`, [USER_A], USER_B),
      /row-level security/,
    );
  });

  it("una persona usuaria no puede publicar directamente (requiere revisión)", async () => {
    await expectError(
      as("authenticated", `update research.investigations set visibility = 'public' where id = $1`, [invA], USER_A),
      /row-level security|investigations_public_requires_review/,
    );
  });

  it("una investigación pública exige revisión humana incluso para el servidor", async () => {
    await expectError(
      as("service_role", `update research.investigations set visibility = 'public' where id = $1`, [invA]),
      /investigations_public_requires_review/,
    );
  });

  it("tras la revisión, la investigación pública y sus versiones son visibles para todos", async () => {
    await as("service_role", `insert into research.investigation_versions (investigation_id, version, methodology) values ($1, 1, 'Prueba')`, [invA]);
    await as("service_role", `update research.investigations set visibility = 'public', reviewed_at = now() where id = $1`, [invA]);
    expect(await as("anon", `select id from research.investigations where id = $1`, [invA])).toHaveLength(1);
    expect(await as("anon", `select version from research.investigation_versions where investigation_id = $1`, [invA])).toHaveLength(1);
  });

  it("las versiones son inmutables: corregir exige una versión nueva con motivo", async () => {
    await expectError(
      as("service_role", `update research.investigation_versions set methodology = 'cambio silencioso' where investigation_id = $1`, [invA]),
      /inmutable/,
    );
    await expectError(
      as("service_role", `insert into research.investigation_versions (investigation_id, version, methodology) values ($1, 2, 'Prueba')`, [invA]),
      /versions_change_reason_required/,
    );
    await as(
      "service_role",
      `insert into research.investigation_versions (investigation_id, version, methodology, change_reason) values ($1, 2, 'Prueba', 'Nueva fuente del INE')`,
      [invA],
    );
  });

  it("un veredicto sin nivel de confianza no es válido", async () => {
    const [v] = await as<{ id: string }>("service_role", `select id from research.investigation_versions where investigation_id = $1 and version = 1`, [invA]);
    const [c] = await as<{ id: string }>(
      "service_role",
      `insert into research.claims (text, normalized_hash, claim_type) values ('El paro ha bajado', repeat('a', 64), 'fact') returning id`,
    );
    await expectError(
      as("service_role", `insert into research.claim_assessments (version_id, claim_id, verdict, explanation) values ($1, $2, 'falso', 'x')`, [v!.id, c!.id]),
      /check constraint/,
    );
  });

  it("la propietaria puede borrar su investigación (derecho de supresión)", async () => {
    const [inv] = await as<{ id: string }>(
      "authenticated",
      `insert into research.investigations (owner_id, input_kind, input_url) values ($1, 'url', 'https://www.boe.es/') returning id`,
      [USER_B],
      USER_B,
    );
    await as("authenticated", `delete from research.investigations where id = $1`, [inv!.id], USER_B);
    expect(await as("service_role", `select id from research.investigations where id = $1`, [inv!.id])).toHaveLength(0);
  });
});

describe("registro", () => {
  const id = "00000000-0000-4000-8000-0000000000cc";

  it("al registrarse se crea un perfil vacío, pero no preferencias", async () => {
    await db.query(`insert into auth.users (id) values ($1)`, [id]);
    expect(await as("authenticated", `select id, display_name from user_data.profiles`, [], id)).toEqual([{ id, display_name: null }]);
    expect(await as("authenticated", `select * from user_data.user_preferences`, [], id)).toHaveLength(0);
  });

  it("la función del trigger no se puede invocar desde la API", async () => {
    await expectError(as("authenticated", `select user_data.handle_new_user()`, [], USER_A), /permission denied|trigger functions/);
  });

  it("la persona puede guardar sus preferencias con upsert", async () => {
    const sql = `insert into user_data.user_preferences (user_id, text_size) values ($1, 'grande')
                 on conflict (user_id) do update set text_size = excluded.text_size returning text_size`;
    expect(await as("authenticated", sql, [id], id)).toEqual([{ text_size: "grande" }]);
    expect(await as("authenticated", sql.replace("'grande'", "'muy-grande'"), [id], id)).toEqual([{ text_size: "muy-grande" }]);
  });
});

describe("RLS: datos de usuario y operación", () => {
  it("cada persona solo accede a sus preferencias", async () => {
    await as("authenticated", `insert into user_data.user_preferences (user_id, theme) values ($1, 'dark')`, [USER_A], USER_A);
    expect(await as("authenticated", `select * from user_data.user_preferences`, [], USER_A)).toHaveLength(1);
    expect(await as("authenticated", `select * from user_data.user_preferences`, [], USER_B)).toHaveLength(0);
    await expectError(
      as("authenticated", `insert into user_data.user_preferences (user_id) values ($1)`, [USER_A], USER_B),
      /row-level security/,
    );
  });

  it("anon y authenticated no pueden leer donaciones ni auditoría", async () => {
    await expectError(as("authenticated", `select * from ops.audit_logs`, [], USER_A), /permission denied/);
    await expectError(as("anon", `select * from ops.donations`), /permission denied/);
  });

  it("el registro de auditoría es de solo inserción", async () => {
    await as("service_role", `insert into ops.audit_logs (actor_type, action) values ('system', 'test')`);
    await expectError(as("service_role", `update ops.audit_logs set action = 'x'`), /inmutable/);
    await expectError(as("service_role", `delete from ops.audit_logs`), /inmutable/);
  });

  it("public_data es de solo lectura para la API", async () => {
    await expectError(
      as("anon", `insert into public_data.countries (code, name_es, name_en) values ('FR', 'Francia', 'France')`),
      /permission denied/,
    );
  });
});

describe("restricciones de integridad informativa", () => {
  it("una norma derogada debe tener fecha de derogación", async () => {
    await expectError(
      as("service_role", `insert into public_data.legislation (country_code, jurisdiction, official_id, title, status) values ('ES', 'ES', 'X-1', 'Prueba', 'repealed')`),
      /legislation_repealed_has_date/,
    );
  });

  it("no se publica una frase sin fuente de atribución", async () => {
    await expectError(
      as("service_role", `insert into public_data.quotes (text, author_name, status) values ('Frase', 'Autor', 'published')`),
      /check constraint/,
    );
  });

  it("los extractos de noticias están limitados (no se copian artículos)", async () => {
    const [s] = await as<{ id: string }>("service_role", `select id from public_data.sources where slug = 'boe'`);
    await expectError(
      as("service_role", `insert into public_data.news_articles (source_id, url, headline, excerpt) values ($1, 'https://example.org/a', 'T', repeat('x', 601))`, [s!.id]),
      /check constraint/,
    );
  });

  it("solo se publica lo marcado como publicado en contenidos editoriales", async () => {
    await as("service_role", `insert into public_data.books (slug, title, authors) values ('borrador', 'Borrador', '{Autor}')`);
    expect(await as("anon", `select slug from public_data.books`)).toHaveLength(0);
  });
});
