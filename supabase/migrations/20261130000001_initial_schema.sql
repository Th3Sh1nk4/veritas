-- =============================================================================
-- VERITAS — esquema inicial
--
-- Cuatro esquemas con responsabilidades separadas:
--   public_data  Información pública (fuentes, normas, noticias, historia, libros). Lectura abierta.
--   research     Investigaciones, afirmaciones, evidencias y citas. Privadas salvo publicación revisada.
--   user_data    Datos de cada persona usuaria. Solo accesibles por su titular.
--   ops          Operación interna (donaciones, auditoría). Solo el servidor.
--
-- Decisiones (ver docs/DATABASE.md):
--   * Valores cerrados con text + CHECK en lugar de ENUM: más fácil de ampliar sin migraciones complejas.
--   * Ninguna tabla almacena ideología, afinidad política ni perfiles de las personas usuarias.
--   * Las fuentes NO tienen puntuación de veracidad: la utilidad se evalúa por afirmación.
--   * Las versiones de una investigación son inmutables: las correcciones crean versiones nuevas.
--   * El registro de auditoría es de solo inserción.
-- =============================================================================

create schema if not exists public_data;
create schema if not exists research;
create schema if not exists user_data;
create schema if not exists ops;

-- -----------------------------------------------------------------------------
-- Utilidades
-- -----------------------------------------------------------------------------
create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create or replace function public.forbid_mutation() returns trigger
language plpgsql as $$
begin
  raise exception 'La tabla %.% es inmutable: no se permite %', tg_table_schema, tg_table_name, tg_op
    using errcode = 'insufficient_privilege';
end;
$$;

-- =============================================================================
-- public_data
-- =============================================================================

create table public_data.countries (
  code            char(2) primary key check (code ~ '^[A-Z]{2}$'),       -- ISO 3166-1 alfa-2
  name_es         text not null,
  name_en         text not null,
  default_locale  text not null default 'es-ES',
  legal_system    text,                                                  -- p. ej. 'civil_law'
  created_at      timestamptz not null default now()
);

create table public_data.regions (
  id            uuid primary key default gen_random_uuid(),
  country_code  char(2) not null references public_data.countries(code),
  code          text not null,                                           -- ISO 3166-2 cuando exista (ES-AN)
  name          text not null,
  level         text not null check (level in ('autonomous_community', 'province', 'municipality', 'state', 'other')),
  parent_id     uuid references public_data.regions(id),
  created_at    timestamptz not null default now(),
  unique (country_code, code)
);
create index regions_parent_idx on public_data.regions(parent_id);

create table public_data.sources (
  id                 uuid primary key default gen_random_uuid(),
  slug               text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name               text not null,
  url                text not null check (url ~ '^https?://'),
  country_code       char(2) references public_data.countries(code),     -- null = internacional
  category           text not null check (category in (
                       'institutional', 'legal', 'statistical', 'journalistic',
                       'academic', 'historical', 'international', 'documentary')),
  responsible_org    text,                                               -- organismo o grupo editorial documentado
  has_api            boolean not null default false,
  api_docs_url       text,
  rss_url            text,
  access_conditions  text,
  license            text,
  license_url        text,
  added_at           date not null default current_date,
  last_checked_at    timestamptz,
  last_check_result  text,
  status             text not null default 'pending_review'
                       check (status in ('active', 'pending_review', 'unavailable', 'deprecated')),
  notes              text,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
create index sources_category_idx on public_data.sources(category);
create index sources_country_idx on public_data.sources(country_code);
create trigger sources_updated_at before update on public_data.sources
  for each row execute function public.set_updated_at();

-- Copia fechada de lo recuperado de una URL. Permite auditar cada cita aunque el original cambie.
create table public_data.source_snapshots (
  id              uuid primary key default gen_random_uuid(),
  source_id       uuid references public_data.sources(id) on delete set null,
  url             text not null check (url ~ '^https?://'),
  retrieved_at    timestamptz not null default now(),
  http_status     integer,
  content_type    text,
  content_sha256  char(64) not null check (content_sha256 ~ '^[0-9a-f]{64}$'),
  byte_size       bigint check (byte_size >= 0),
  title           text,
  language        text,
  storage_path    text,          -- contenido íntegro en Storage solo si la licencia lo permite
  created_at      timestamptz not null default now(),
  unique (url, content_sha256)
);
create index source_snapshots_source_idx on public_data.source_snapshots(source_id);
create index source_snapshots_url_idx on public_data.source_snapshots(url);

create table public_data.documents (
  id             uuid primary key default gen_random_uuid(),
  source_id      uuid references public_data.sources(id) on delete set null,
  snapshot_id    uuid references public_data.source_snapshots(id) on delete set null,
  doc_type       text not null check (doc_type in (
                   'legal_text', 'statistical_release', 'dataset', 'report', 'ruling',
                   'session_diary', 'vote_record', 'press_release', 'academic_paper', 'book', 'other')),
  title          text not null,
  official_id    text,                                                    -- p. ej. BOE-A-1978-31229
  country_code   char(2) references public_data.countries(code),
  jurisdiction   text,                                                    -- 'ES', 'ES-AN', 'EU'…
  language       text not null default 'es',
  published_at   date,
  url            text check (url ~ '^https?://'),
  created_at     timestamptz not null default now()
);
create index documents_official_id_idx on public_data.documents(official_id);
create index documents_source_idx on public_data.documents(source_id);

create table public_data.legislation (
  id               uuid primary key default gen_random_uuid(),
  document_id      uuid references public_data.documents(id) on delete set null,
  country_code     char(2) not null references public_data.countries(code),
  jurisdiction     text not null,                                         -- 'ES', 'ES-CT', 'EU'
  official_id      text not null,
  title            text not null,
  rank             text,                                                  -- Ley Orgánica, Real Decreto…
  -- Una propuesta nunca es una ley aprobada; una norma derogada nunca está vigente.
  status           text not null check (status in (
                     'bill', 'in_parliament', 'approved', 'in_force', 'partially_repealed', 'repealed', 'annulled')),
  approved_at      date,
  published_at     date,
  in_force_from    date,
  repealed_at      date,
  consolidated_url text check (consolidated_url ~ '^https?://'),
  source_id        uuid references public_data.sources(id),
  last_synced_at   timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  unique (jurisdiction, official_id),
  constraint legislation_repealed_has_date check (status not in ('repealed', 'annulled') or repealed_at is not null),
  constraint legislation_in_force_has_publication check (status not in ('in_force', 'partially_repealed') or published_at is not null)
);
create index legislation_status_idx on public_data.legislation(status);
create trigger legislation_updated_at before update on public_data.legislation
  for each row execute function public.set_updated_at();

create table public_data.news_articles (
  id            uuid primary key default gen_random_uuid(),
  source_id     uuid not null references public_data.sources(id),
  url           text not null unique check (url ~ '^https?://'),
  headline      text not null,
  author        text,
  published_at  timestamptz,
  -- Solo el extracto permitido por el medio (RSS/API). Nunca el artículo completo.
  excerpt       text check (char_length(excerpt) <= 600),
  section       text,
  article_type  text not null default 'news' check (article_type in (
                  'news', 'editorial', 'column', 'interview', 'opinion', 'investigation', 'analysis', 'other')),
  language      text not null default 'es',
  country_code  char(2) references public_data.countries(code),
  fetched_at    timestamptz not null default now()
);
create index news_articles_published_idx on public_data.news_articles(published_at desc);
create index news_articles_source_idx on public_data.news_articles(source_id);

create table public_data.historical_figures (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name        text not null,
  birth_date  date,
  death_date  date,
  summary     text,
  status      text not null default 'draft' check (status in ('draft', 'in_review', 'published')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create trigger historical_figures_updated_at before update on public_data.historical_figures
  for each row execute function public.set_updated_at();

create table public_data.historical_events (
  id                      uuid primary key default gen_random_uuid(),
  slug                    text not null unique check (slug ~ '^[a-z0-9-]+$'),
  title                   text not null,
  country_code            char(2) references public_data.countries(code),
  start_date              date,
  end_date                date,
  date_precision          text not null default 'day' check (date_precision in ('day', 'month', 'year', 'decade')),
  context                 text,
  chronology              jsonb not null default '[]'::jsonb,
  decisions               text,
  consequences_positive   text,   -- aportaciones positivas documentadas
  consequences_negative   text,   -- daños y consecuencias negativas
  historiographic_debates text,
  status                  text not null default 'draft' check (status in ('draft', 'in_review', 'published')),
  reviewed_at             timestamptz,
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now(),
  check (end_date is null or start_date is null or end_date >= start_date),
  check (status <> 'published' or reviewed_at is not null)
);
create trigger historical_events_updated_at before update on public_data.historical_events
  for each row execute function public.set_updated_at();

create table public_data.historical_event_figures (
  event_id   uuid not null references public_data.historical_events(id) on delete cascade,
  figure_id  uuid not null references public_data.historical_figures(id) on delete cascade,
  role       text,
  primary key (event_id, figure_id)
);

create table public_data.historical_event_sources (
  event_id     uuid not null references public_data.historical_events(id) on delete cascade,
  document_id  uuid not null references public_data.documents(id) on delete restrict,
  kind         text not null check (kind in ('primary', 'bibliography', 'secondary')),
  note         text,
  primary key (event_id, document_id)
);

create table public_data.learning_content (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique check (slug ~ '^[a-z0-9-]+$'),
  kind        text not null check (kind in ('concept', 'bias', 'fallacy', 'exercise', 'lesson')),
  topic       text not null,
  title       text not null,
  body        jsonb not null,
  locale      text not null default 'es-ES',
  status      text not null default 'draft' check (status in ('draft', 'in_review', 'published')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create trigger learning_content_updated_at before update on public_data.learning_content
  for each row execute function public.set_updated_at();

create table public_data.books (
  id                    uuid primary key default gen_random_uuid(),
  slug                  text not null unique check (slug ~ '^[a-z0-9-]+$'),
  title                 text not null,
  original_title        text,
  authors               text[] not null check (cardinality(authors) > 0),
  first_published_year  integer check (first_published_year between -3000 and 2100),
  synopsis              text,
  context               text,
  themes                text[] not null default '{}',
  reflection_questions  text[] not null default '{}',
  "references"          jsonb not null default '[]'::jsonb,
  copyright_status      text not null default 'unknown' check (copyright_status in ('public_domain', 'protected', 'unknown')),
  status                text not null default 'draft' check (status in ('draft', 'in_review', 'published')),
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);
create trigger books_updated_at before update on public_data.books
  for each row execute function public.set_updated_at();

-- Las frases tienen el mismo rigor que cualquier afirmación: atribución y fuente obligatorias.
create table public_data.quotes (
  id                  uuid primary key default gen_random_uuid(),
  text                text not null,
  language            text not null default 'es',
  author_name         text not null,
  work                text,
  book_id             uuid references public_data.books(id) on delete set null,
  context             text,
  attribution_source  text,
  attribution_status  text not null default 'unverified' check (attribution_status in (
                        'verified', 'likely', 'disputed', 'misattributed', 'unverified')),
  is_translation      boolean not null default false,
  translator          text,
  status              text not null default 'draft' check (status in ('draft', 'in_review', 'published')),
  created_at          timestamptz not null default now(),
  -- No se publica ninguna frase sin fuente de atribución.
  check (status <> 'published' or attribution_source is not null)
);

-- =============================================================================
-- research
-- =============================================================================

create table research.claims (
  id               uuid primary key default gen_random_uuid(),
  text             text not null check (char_length(text) between 1 and 5000),
  normalized_hash  char(64) not null,                                    -- sha256 del texto normalizado (deduplicación)
  claim_type       text not null check (claim_type in (
                     'fact', 'opinion', 'interpretation', 'prediction', 'accusation', 'conclusion')),
  speaker          text,
  stated_at        date,
  place            text,
  language         text not null default 'es',
  country_code     char(2) references public_data.countries(code),
  created_at       timestamptz not null default now()
);
create index claims_hash_idx on research.claims(normalized_hash);

create table research.investigations (
  id               uuid primary key default gen_random_uuid(),
  owner_id         uuid references auth.users(id) on delete cascade,
  visibility       text not null default 'private' check (visibility in ('private', 'public')),
  status           text not null default 'queued' check (status in ('queued', 'running', 'completed', 'failed', 'cancelled')),
  input_kind       text not null check (input_kind in ('text', 'url', 'image', 'pdf', 'audio', 'video')),
  input_text       text check (char_length(input_text) <= 20000),
  input_url        text check (input_url ~ '^https?://'),
  input_storage_path text,
  error_message    text,
  current_version  integer not null default 0 check (current_version >= 0),
  reviewed_at      timestamptz,
  reviewed_by      uuid references auth.users(id) on delete set null,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  -- Un veredicto público en nombre de VERITAS exige revisión humana.
  constraint investigations_public_requires_review check (visibility = 'private' or reviewed_at is not null),
  constraint investigations_input_present check (
    (input_kind = 'text' and input_text is not null) or
    (input_kind = 'url' and input_url is not null) or
    (input_kind in ('image', 'pdf', 'audio', 'video') and input_storage_path is not null))
);
create index investigations_owner_idx on research.investigations(owner_id, created_at desc);
create index investigations_public_idx on research.investigations(visibility) where visibility = 'public';
create trigger investigations_updated_at before update on research.investigations
  for each row execute function public.set_updated_at();

-- Cada versión es una foto inmutable del informe. Corregir = crear la versión N+1 con motivo.
create table research.investigation_versions (
  id               uuid primary key default gen_random_uuid(),
  investigation_id uuid not null references research.investigations(id) on delete cascade,
  version          integer not null check (version >= 1),
  summary_short    text,        -- nivel 1: resumen
  summary_plain    text,        -- nivel 2: explicación sencilla
  analysis_full    text,        -- nivel 3: análisis completo
  context          text,
  omitted_info     text,
  limitations      text,
  methodology      text not null,
  change_reason    text,
  engine_info      jsonb not null default '{}'::jsonb,   -- proveedor/modelo y versión del motor (trazabilidad)
  created_at       timestamptz not null default now(),
  unique (investigation_id, version),
  constraint versions_change_reason_required check (version = 1 or change_reason is not null)
);
create trigger investigation_versions_immutable before update on research.investigation_versions
  for each row execute function public.forbid_mutation();

create table research.investigation_claims (
  investigation_id uuid not null references research.investigations(id) on delete cascade,
  claim_id         uuid not null references research.claims(id) on delete restrict,
  position         integer not null default 0,
  primary key (investigation_id, claim_id)
);
create index investigation_claims_claim_idx on research.investigation_claims(claim_id);

-- Valoración de una afirmación concreta dentro de una versión. verdict null = sin etiqueta.
create table research.claim_assessments (
  id          uuid primary key default gen_random_uuid(),
  version_id  uuid not null references research.investigation_versions(id) on delete cascade,
  claim_id    uuid not null references research.claims(id) on delete restrict,
  verdict     text check (verdict in (
                'verificado', 'falso', 'enganoso', 'parcialmente-cierto', 'fuera-de-contexto',
                'no-demostrado', 'desactualizado', 'opinion', 'evidencia-insuficiente')),
  confidence  text check (confidence in ('low', 'medium', 'high')),
  explanation text not null,
  created_at  timestamptz not null default now(),
  unique (version_id, claim_id),
  -- No se puede afirmar algo con confianza sin veredicto, ni dar veredicto sin confianza.
  check ((verdict is null) = (confidence is null))
);
create trigger claim_assessments_immutable before update on research.claim_assessments
  for each row execute function public.forbid_mutation();

create table research.evidence (
  id             uuid primary key default gen_random_uuid(),
  assessment_id  uuid not null references research.claim_assessments(id) on delete cascade,
  stance         text not null check (stance in ('supports', 'contradicts', 'context')),
  source_tier    text not null check (source_tier in ('primary', 'secondary')),
  summary        text not null,
  strength       text check (strength in ('weak', 'moderate', 'strong')),
  document_id    uuid references public_data.documents(id) on delete set null,
  snapshot_id    uuid references public_data.source_snapshots(id) on delete restrict,
  created_at     timestamptz not null default now()
);
create index evidence_assessment_idx on research.evidence(assessment_id);
create trigger evidence_immutable before update on research.evidence
  for each row execute function public.forbid_mutation();

-- Una cita siempre apunta a un snapshot guardado: así se puede comprobar que existe literalmente.
create table research.citations (
  id            uuid primary key default gen_random_uuid(),
  evidence_id   uuid not null references research.evidence(id) on delete cascade,
  snapshot_id   uuid not null references public_data.source_snapshots(id) on delete restrict,
  quote         text check (char_length(quote) <= 1200),
  locator       text,          -- página, artículo, minuto:segundo…
  validated     boolean not null default false,
  validated_at  timestamptz,
  created_at    timestamptz not null default now(),
  check (validated = false or validated_at is not null)
);
create index citations_evidence_idx on research.citations(evidence_id);

-- =============================================================================
-- user_data
-- =============================================================================

create table user_data.profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  display_name  text check (char_length(display_name) <= 80),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create trigger profiles_updated_at before update on user_data.profiles
  for each row execute function public.set_updated_at();

-- Refleja UserPreferencesSchema (packages/validation). Sin ningún dato político ni de intereses.
create table user_data.user_preferences (
  user_id        uuid primary key references auth.users(id) on delete cascade,
  theme          text not null default 'system' check (theme in ('system', 'light', 'dark')),
  text_size      text not null default 'normal' check (text_size in ('normal', 'grande', 'muy-grande')),
  motion         text not null default 'system' check (motion in ('system', 'reduced', 'full')),
  reading_level  text not null default 'sencilla' check (reading_level in ('resumen', 'sencilla', 'completa')),
  high_contrast  boolean not null default false,
  updated_at     timestamptz not null default now()
);
create trigger user_preferences_updated_at before update on user_data.user_preferences
  for each row execute function public.set_updated_at();

create table user_data.saved_items (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  item_type   text not null check (item_type in (
                'investigation', 'legislation', 'news_article', 'historical_event', 'book', 'learning_content', 'document')),
  item_id     uuid not null,
  note        text check (char_length(note) <= 2000),
  created_at  timestamptz not null default now(),
  unique (user_id, item_type, item_id)
);

-- =============================================================================
-- ops
-- =============================================================================

create table ops.donations (
  id             uuid primary key default gen_random_uuid(),
  provider       text not null,
  provider_ref   text not null,
  amount_cents   integer not null check (amount_cents > 0),
  currency       char(3) not null check (currency ~ '^[A-Z]{3}$'),
  recurring      boolean not null default false,
  donor_user_id  uuid references auth.users(id) on delete set null,
  status         text not null check (status in ('pending', 'succeeded', 'failed', 'refunded')),
  created_at     timestamptz not null default now(),
  unique (provider, provider_ref)
);

create table ops.audit_logs (
  id           bigint generated always as identity primary key,
  occurred_at  timestamptz not null default now(),
  actor_type   text not null check (actor_type in ('user', 'system', 'service', 'reviewer')),
  actor_id     uuid,           -- sin clave foránea: el registro sobrevive al borrado de la cuenta (seudonimizado)
  action       text not null,
  entity_type  text,
  entity_id    text,
  metadata     jsonb not null default '{}'::jsonb
);
create index audit_logs_entity_idx on ops.audit_logs(entity_type, entity_id);
create index audit_logs_time_idx on ops.audit_logs(occurred_at desc);
create trigger audit_logs_append_only before update or delete on ops.audit_logs
  for each row execute function public.forbid_mutation();

-- =============================================================================
-- Seguridad a nivel de fila (RLS) y permisos
-- =============================================================================

-- Todas las tablas con RLS activada. service_role (backend) la omite; anon/authenticated solo
-- acceden a lo que permiten las políticas.
do $$
declare t record;
begin
  for t in
    select schemaname, tablename from pg_tables
    where schemaname in ('public_data', 'research', 'user_data', 'ops')
  loop
    execute format('alter table %I.%I enable row level security', t.schemaname, t.tablename);
  end loop;
end $$;

grant usage on schema public_data, research, user_data to anon, authenticated, service_role;
grant usage on schema ops to service_role;
grant all on all tables in schema public_data, research, user_data, ops to service_role;
grant usage, select on all sequences in schema ops to service_role;

-- ---- public_data: solo lectura para todo el mundo -------------------------------------------
grant select on all tables in schema public_data to anon, authenticated;

do $$
declare t record;
begin
  for t in select tablename from pg_tables where schemaname = 'public_data'
  loop
    if exists (select 1 from information_schema.columns
               where table_schema = 'public_data' and table_name = t.tablename and column_name = 'status') then
      -- Tablas editoriales: solo lo publicado (o fuentes activas/en revisión, que son información de transparencia).
      execute format(
        'create policy %I on public_data.%I for select to anon, authenticated using (%s)',
        t.tablename || '_read', t.tablename,
        case when t.tablename = 'sources' then 'true' else 'status = ''published''' end);
    else
      execute format('create policy %I on public_data.%I for select to anon, authenticated using (true)',
        t.tablename || '_read', t.tablename);
    end if;
  end loop;
end $$;

-- ---- research --------------------------------------------------------------------------------
grant select on all tables in schema research to anon, authenticated;
grant insert (owner_id, input_kind, input_text, input_url, input_storage_path) on research.investigations to authenticated;
grant update (visibility) on research.investigations to authenticated;
grant delete on research.investigations to authenticated;

-- Función auxiliar: ¿puede la persona actual ver esta investigación?
create or replace function research.can_read_investigation(inv_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from research.investigations i
    where i.id = inv_id and (i.visibility = 'public' or i.owner_id = (select auth.uid()))
  );
$$;
revoke all on function research.can_read_investigation(uuid) from public;
grant execute on function research.can_read_investigation(uuid) to anon, authenticated;

create policy investigations_read on research.investigations for select to anon, authenticated
  using (visibility = 'public' or owner_id = (select auth.uid()));
create policy investigations_insert_own on research.investigations for insert to authenticated
  with check (owner_id = (select auth.uid()) and visibility = 'private');
-- Solo se puede volver a privada una investigación propia (publicar exige revisión, lo hace el servidor).
create policy investigations_update_own on research.investigations for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()) and visibility = 'private');
create policy investigations_delete_own on research.investigations for delete to authenticated
  using (owner_id = (select auth.uid()));

create policy investigation_versions_read on research.investigation_versions for select to anon, authenticated
  using (research.can_read_investigation(investigation_id));
create policy investigation_claims_read on research.investigation_claims for select to anon, authenticated
  using (research.can_read_investigation(investigation_id));
create policy claim_assessments_read on research.claim_assessments for select to anon, authenticated
  using (exists (select 1 from research.investigation_versions v
                 where v.id = version_id and research.can_read_investigation(v.investigation_id)));
create policy evidence_read on research.evidence for select to anon, authenticated
  using (exists (select 1 from research.claim_assessments a
                 join research.investigation_versions v on v.id = a.version_id
                 where a.id = assessment_id and research.can_read_investigation(v.investigation_id)));
create policy citations_read on research.citations for select to anon, authenticated
  using (exists (select 1 from research.evidence e
                 join research.claim_assessments a on a.id = e.assessment_id
                 join research.investigation_versions v on v.id = a.version_id
                 where e.id = evidence_id and research.can_read_investigation(v.investigation_id)));
-- Las afirmaciones solo son visibles a través de investigaciones visibles.
create policy claims_read on research.claims for select to anon, authenticated
  using (exists (select 1 from research.investigation_claims ic
                 where ic.claim_id = id and research.can_read_investigation(ic.investigation_id)));

-- ---- user_data: cada persona solo accede a lo suyo ---------------------------------------------
grant select, insert, update, delete on all tables in schema user_data to authenticated;

create policy profiles_own on user_data.profiles for all to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy user_preferences_own on user_data.user_preferences for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy saved_items_own on user_data.saved_items for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- ---- ops: sin políticas para anon/authenticated → acceso denegado. Solo service_role. -----------
