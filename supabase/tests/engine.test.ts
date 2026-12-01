import { PGlite } from "@electric-sql/pglite";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");
const USER = "00000000-0000-4000-8000-0000000000e1";

let db: PGlite;

async function as<T = Record<string, unknown>>(
  role: "anon" | "authenticated" | "service_role",
  sql: string,
  params: unknown[] = [],
  userId = "",
): Promise<T[]> {
  return db.transaction(async (tx) => {
    await tx.exec(`set local role ${role}`);
    await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [userId]);
    await tx.query(`select set_config('request.jwt.claim.role', $1, true)`, [role]);
    return (await tx.query<T>(sql, params)).rows;
  });
}

const insertOwn = (text = "El paro ha bajado") =>
  as<{ id: string }>(
    "authenticated",
    `insert into research.investigations (owner_id, input_kind, input_text) values ($1, 'text', $2) returning id`,
    [USER, text],
    USER,
  );

beforeAll(async () => {
  db = new PGlite();
  await db.exec(read("tests/supabase-stubs.sql"));
  for (const file of readdirSync(join(root, "migrations")).sort()) await db.exec(read(`migrations/${file}`));
  await db.query(`insert into auth.users (id) values ($1)`, [USER]);
}, 60_000);

beforeEach(async () => {
  await db.exec(`delete from research.investigations`);
});

describe("cola de investigaciones", () => {
  it("el trabajador toma el trabajo más antiguo y lo marca en curso", async () => {
    const [a] = await insertOwn("primera");
    await insertOwn("segunda");
    const [claimed] = await as<{ id: string; status: string; stage: string; attempts: number }>(
      "service_role",
      `select id, status, stage, attempts from research.claim_next_investigation()`,
    );
    expect(claimed).toMatchObject({ id: a!.id, status: "running", stage: "extracting", attempts: 1 });
  });

  it("no devuelve nada si la cola está vacía", async () => {
    expect(await as("service_role", `select * from research.claim_next_investigation()`)).toHaveLength(0);
  });

  it("nadie salvo el servidor puede tomar trabajos", async () => {
    await insertOwn();
    await expect(as("authenticated", `select * from research.claim_next_investigation()`, [], USER)).rejects.toThrow(
      /permission denied/,
    );
  });

  it("devuelve a la cola los trabajos atascados y falla tras 3 intentos", async () => {
    const [inv] = await insertOwn();
    await db.query(
      `update research.investigations set status='running', started_at = now() - interval '1 hour', attempts = 1 where id = $1`,
      [inv!.id],
    );
    await as("service_role", `select research.requeue_stale_investigations(15)`);
    expect((await db.query(`select status from research.investigations where id = $1`, [inv!.id])).rows[0]).toEqual({ status: "queued" });

    await db.query(
      `update research.investigations set status='running', started_at = now() - interval '1 hour', attempts = 3 where id = $1`,
      [inv!.id],
    );
    await as("service_role", `select research.requeue_stale_investigations(15)`);
    const row = (await db.query<{ status: string; error_message: string }>(`select status, error_message from research.investigations where id = $1`, [inv!.id])).rows[0];
    expect(row?.status).toBe("failed");
    expect(row?.error_message).toMatch(/varios intentos/);
  });

  it("la persona ve la etapa en curso de su investigación", async () => {
    const [inv] = await insertOwn();
    await as("service_role", `select * from research.claim_next_investigation()`);
    const rows = await as<{ stage: string }>("authenticated", `select stage from research.investigations where id = $1`, [inv!.id], USER);
    expect(rows).toEqual([{ stage: "extracting" }]);
  });

  it("la persona no puede cambiar el estado de su investigación", async () => {
    const [inv] = await insertOwn();
    await expect(
      as("authenticated", `update research.investigations set status = 'completed' where id = $1`, [inv!.id], USER),
    ).rejects.toThrow(/permission denied/);
  });
});

describe("límite diario", () => {
  it("permite 10 verificaciones en 24 horas y rechaza la undécima", async () => {
    for (let i = 0; i < 10; i++) await insertOwn(`afirmación ${i}`);
    await expect(insertOwn("una más")).rejects.toThrow(/daily_limit_reached/);
  });

  it("las verificaciones de hace más de 24 horas no cuentan", async () => {
    for (let i = 0; i < 10; i++) await insertOwn(`afirmación ${i}`);
    await db.exec(`update research.investigations set created_at = now() - interval '25 hours'`);
    await expect(insertOwn("nueva")).resolves.toHaveLength(1);
  });
});

describe("guardado del informe", () => {
  const payload = (reason: string | null) => ({
    version: {
      summary_short: "Corto", summary_plain: "Sencillo", analysis_full: "Completo", context: "Ctx",
      omitted_info: null, limitations: "Lim", contradictions: null, methodology: "Método",
      change_reason: reason, engine_info: { engine: { model: "simulado" } }, claims_summary: [],
    },
    claims: [
      { key: "c1", text: "La tasa de paro fue del 10,45 %", normalized_hash: "c".repeat(64), claim_type: "fact", checkable: true, position: 0,
        assessment: { verdict: "verificado", confidence: "medium", explanation: "Coincide con la EPA" } },
      { key: "c2", text: "Lo hacen fatal", normalized_hash: "d".repeat(64), claim_type: "opinion", checkable: false, position: 1,
        assessment: { verdict: null, confidence: null, explanation: "Opinión" } },
    ],
    snapshots: [{ url: "https://www.ine.es/epa", content_sha256: "e".repeat(64), http_status: 200, content_type: "text/html", title: "EPA", byte_size: 100 }],
    evidence: [
      { claim_key: "c1", stance: "supports", source_tier: "primary", summary: "Dato", source_url: "https://www.ine.es/epa", source_title: "EPA",
        quote: "tasa de paro del 10,45 %", quote_validated: true, validation_note: "ok", position: 0, snapshot_url: "https://www.ine.es/epa" },
      { claim_key: "c1", stance: "supports", source_tier: "secondary", summary: "Nota", source_url: "https://medio.example/n", source_title: "N",
        quote: "inventada", quote_validated: false, validation_note: "no aparece", position: 1, snapshot_url: null },
      { claim_key: "zz", stance: "supports", source_tier: "secondary", summary: "x", source_url: "https://x.example/", source_title: "x",
        quote: "x", quote_validated: false, validation_note: "x", position: 2, snapshot_url: null },
    ],
  });

  it("guarda todo en una transacción y lo deja visible para la propietaria", async () => {
    const [inv] = await insertOwn();
    await as("service_role", `select * from research.claim_next_investigation()`);
    const [{ v }] = await as<{ v: number }>("service_role", `select research.save_investigation_report($1, $2) as v`, [inv!.id, JSON.stringify(payload(null))]) as [{ v: number }];
    expect(v).toBe(1);

    const mine = (sql: string) => as("authenticated", sql, [], USER);
    expect(await mine(`select status, current_version, stage from research.investigations`)).toEqual([{ status: "completed", current_version: 1, stage: null }]);
    expect(await mine(`select verdict from research.claim_assessments order by verdict nulls last`)).toEqual([{ verdict: "verificado" }, { verdict: null }]);
    expect(await mine(`select quote_validated, snapshot_id is not null as has_snapshot from research.evidence order by position`)).toEqual([
      { quote_validated: true, has_snapshot: true },
      { quote_validated: false, has_snapshot: false },
    ]); // la evidencia de una afirmación inexistente («zz») se descarta
    expect(await mine(`select validated from research.citations`)).toEqual([{ validated: true }]);
    expect(await mine(`select text from research.claims order by text`)).toHaveLength(2);
    const audit = await as("service_role", `select action from ops.audit_logs where entity_id = $1`, [inv!.id]);
    expect(audit).toEqual([{ action: "investigation.version_created" }]);
  });

  it("una corrección crea la versión 2 con motivo y conserva la 1", async () => {
    const [inv] = await insertOwn();
    await as("service_role", `select research.save_investigation_report($1, $2)`, [inv!.id, JSON.stringify(payload(null))]);
    await expect(
      as("service_role", `select research.save_investigation_report($1, $2)`, [inv!.id, JSON.stringify(payload(null))]),
    ).rejects.toThrow(/change_reason/);
    await as("service_role", `select research.save_investigation_report($1, $2)`, [inv!.id, JSON.stringify(payload("Nueva fuente"))]);
    const versions = await as<{ version: number; change_reason: string | null }>(
      "authenticated",
      `select version, change_reason from research.investigation_versions where investigation_id = $1 order by version`,
      [inv!.id],
      USER,
    );
    expect(versions).toEqual([{ version: 1, change_reason: null }, { version: 2, change_reason: "Nueva fuente" }]);
  });

  it("solo el servidor puede guardar informes", async () => {
    const [inv] = await insertOwn();
    await expect(
      as("authenticated", `select research.save_investigation_report($1, $2)`, [inv!.id, "{}"], USER),
    ).rejects.toThrow(/permission denied/);
  });
});

describe("evidencias", () => {
  it("guarda la fuente y el resultado de la validación de la cita", async () => {
    const [inv] = await insertOwn();
    const [v] = await as<{ id: string }>(
      "service_role",
      `insert into research.investigation_versions (investigation_id, version, methodology) values ($1, 1, 'm') returning id`,
      [inv!.id],
    );
    const [c] = await as<{ id: string }>(
      "service_role",
      `insert into research.claims (text, normalized_hash, claim_type) values ('El paro ha bajado', repeat('b', 64), 'fact') returning id`,
    );
    const [a] = await as<{ id: string }>(
      "service_role",
      `insert into research.claim_assessments (version_id, claim_id, verdict, confidence, explanation) values ($1, $2, 'verificado', 'medium', 'x') returning id`,
      [v!.id, c!.id],
    );
    await as(
      "service_role",
      `insert into research.evidence (assessment_id, stance, source_tier, summary, source_url, quote, quote_validated, validation_note)
       values ($1, 'supports', 'primary', 's', 'https://www.ine.es/', 'cita', true, 'Encontrada literalmente')`,
      [a!.id],
    );
    const rows = await as<{ quote_validated: boolean }>(
      "authenticated",
      `select e.quote_validated from research.evidence e`,
      [],
      USER,
    );
    expect(rows).toEqual([{ quote_validated: true }]);
  });
});
