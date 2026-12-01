-- =============================================================================
-- Fase 3 — motor de investigación
--   * Cola de trabajos sobre research.investigations (sin servicios externos).
--   * Etapa actual visible para la persona usuaria (estado de procesamiento real).
--   * Límite diario de verificaciones por persona (las verificaciones cuestan dinero).
--   * Evidencias con fuente, cita literal y resultado de la validación automática.
-- =============================================================================

-- ---- Seguimiento del procesamiento ------------------------------------------------------------
alter table research.investigations
  add column stage        text check (stage in ('extracting', 'researching', 'validating', 'concluding', 'saving')),
  add column started_at   timestamptz,
  add column finished_at  timestamptz,
  add column attempts     integer not null default 0 check (attempts >= 0),
  add column language     text not null default 'es';

create index investigations_queue_idx on research.investigations(created_at) where status = 'queued';

-- Toma el siguiente trabajo pendiente de forma atómica. Varios trabajadores pueden ejecutarse a la
-- vez: SKIP LOCKED garantiza que dos no cojan el mismo.
create or replace function research.claim_next_investigation()
returns setof research.investigations
language sql security definer set search_path = '' as $$
  update research.investigations i
     set status = 'running', stage = 'extracting', started_at = now(), attempts = i.attempts + 1, error_message = null
   where i.id = (
     select id from research.investigations
      where status = 'queued'
      order by created_at
      for update skip locked
      limit 1)
  returning i.*;
$$;
revoke all on function research.claim_next_investigation() from public, anon, authenticated;
grant execute on function research.claim_next_investigation() to service_role;

-- Devuelve a la cola los trabajos que llevan demasiado tiempo «en curso» (p. ej. si el trabajador
-- se cerró a mitad). Tras 3 intentos se marcan como fallidos.
create or replace function research.requeue_stale_investigations(max_minutes integer default 15)
returns integer
language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  update research.investigations
     set status = case when attempts >= 3 then 'failed' else 'queued' end,
         stage = null,
         error_message = case when attempts >= 3 then 'La investigación no se pudo completar tras varios intentos.' else null end,
         finished_at = case when attempts >= 3 then now() else null end
   where status = 'running' and started_at < now() - make_interval(mins => max_minutes);
  get diagnostics n = row_count;
  return n;
end;
$$;
revoke all on function research.requeue_stale_investigations(integer) from public, anon, authenticated;
grant execute on function research.requeue_stale_investigations(integer) to service_role;

-- ---- Límite diario por persona ------------------------------------------------------------------
create or replace function research.enforce_daily_quota() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  used integer;
  daily_limit constant integer := 10;
begin
  -- El backend (service_role) no está limitado.
  if (select auth.role()) = 'service_role' or new.owner_id is null then
    return new;
  end if;
  select count(*) into used
    from research.investigations
   where owner_id = new.owner_id and created_at > now() - interval '24 hours';
  if used >= daily_limit then
    raise exception 'daily_limit_reached' using
      errcode = 'P0001',
      detail = format('Límite de %s verificaciones en 24 horas.', daily_limit);
  end if;
  return new;
end;
$$;

create trigger investigations_daily_quota before insert on research.investigations
  for each row execute function research.enforce_daily_quota();

-- ---- Evidencias: fuente, cita literal y validación --------------------------------------------
alter table research.evidence
  add column source_url        text check (source_url ~ '^https?://'),
  add column source_title      text,
  add column publisher         text,
  add column source_date       text,
  add column quote             text check (char_length(quote) <= 1200),
  add column quote_validated   boolean not null default false,
  add column validation_note   text,
  add column position          integer not null default 0;

-- ---- Versiones: campos del informe ------------------------------------------------------------
alter table research.investigation_versions
  add column contradictions text,
  add column claims_summary jsonb not null default '[]'::jsonb;

-- ---- Afirmaciones: contexto extraído ----------------------------------------------------------
alter table research.claims
  add column context text,
  add column checkable boolean not null default true;

-- La persona propietaria ve las afirmaciones de sus investigaciones (la política existente ya lo cubre
-- mediante investigation_claims). Las nuevas columnas heredan los permisos de SELECT.

-- ---- Guardado atómico del informe ---------------------------------------------------------------
-- El trabajador envía el informe completo como JSON y se guarda en UNA transacción: o se guarda todo
-- (versión, afirmaciones, valoraciones, evidencias, snapshots y citas) o nada.
-- Cada llamada crea una versión NUEVA; nunca modifica las anteriores.
create or replace function research.save_investigation_report(inv_id uuid, payload jsonb)
returns integer
language plpgsql security definer set search_path = '' as $$
declare
  inv          research.investigations;
  new_version  integer;
  version_id   uuid;
  c            jsonb;
  s            jsonb;
  e            jsonb;
  claim_id     uuid;
  assess_ids   jsonb := '{}'::jsonb;
  snap_ids     jsonb := '{}'::jsonb;
  snap_id      uuid;
  ev_id        uuid;
begin
  select * into inv from research.investigations where id = inv_id for update;
  if not found then raise exception 'investigation_not_found'; end if;
  new_version := inv.current_version + 1;

  insert into research.investigation_versions
    (investigation_id, version, summary_short, summary_plain, analysis_full, context, omitted_info,
     limitations, contradictions, methodology, change_reason, engine_info, claims_summary)
  values
    (inv_id, new_version,
     payload #>> '{version,summary_short}', payload #>> '{version,summary_plain}', payload #>> '{version,analysis_full}',
     payload #>> '{version,context}', payload #>> '{version,omitted_info}', payload #>> '{version,limitations}',
     payload #>> '{version,contradictions}', payload #>> '{version,methodology}', payload #>> '{version,change_reason}',
     coalesce(payload #> '{version,engine_info}', '{}'::jsonb), coalesce(payload #> '{version,claims_summary}', '[]'::jsonb))
  returning id into version_id;

  for c in select * from jsonb_array_elements(coalesce(payload -> 'claims', '[]'::jsonb)) loop
    insert into research.claims (text, normalized_hash, claim_type, speaker, context, checkable, language, country_code)
    values (c ->> 'text', c ->> 'normalized_hash', c ->> 'claim_type', c ->> 'speaker', c ->> 'context',
            coalesce((c ->> 'checkable')::boolean, true), coalesce(c ->> 'language', 'es'), c ->> 'country_code')
    returning id into claim_id;
    insert into research.investigation_claims (investigation_id, claim_id, position)
    values (inv_id, claim_id, coalesce((c ->> 'position')::integer, 0))
    on conflict do nothing;
    insert into research.claim_assessments (version_id, claim_id, verdict, confidence, explanation)
    values (version_id, claim_id, c #>> '{assessment,verdict}', c #>> '{assessment,confidence}', c #>> '{assessment,explanation}')
    returning jsonb_build_object(c ->> 'key', id) || assess_ids into assess_ids;
  end loop;

  for s in select * from jsonb_array_elements(coalesce(payload -> 'snapshots', '[]'::jsonb)) loop
    insert into public_data.source_snapshots (url, content_sha256, http_status, content_type, title, byte_size, retrieved_at)
    values (s ->> 'url', s ->> 'content_sha256', (s ->> 'http_status')::integer, s ->> 'content_type', s ->> 'title',
            (s ->> 'byte_size')::bigint, coalesce((s ->> 'retrieved_at')::timestamptz, now()))
    on conflict (url, content_sha256) do update set url = excluded.url
    returning id into snap_id;
    snap_ids := snap_ids || jsonb_build_object(s ->> 'url', snap_id);
  end loop;

  for e in select * from jsonb_array_elements(coalesce(payload -> 'evidence', '[]'::jsonb)) loop
    if not assess_ids ? (e ->> 'claim_key') then continue; end if;
    snap_id := nullif(snap_ids ->> (e ->> 'snapshot_url'), '')::uuid;
    insert into research.evidence
      (assessment_id, stance, source_tier, summary, snapshot_id, source_url, source_title, publisher, source_date,
       quote, quote_validated, validation_note, position)
    values
      ((assess_ids ->> (e ->> 'claim_key'))::uuid, e ->> 'stance', e ->> 'source_tier', e ->> 'summary', snap_id,
       e ->> 'source_url', e ->> 'source_title', e ->> 'publisher', e ->> 'source_date', e ->> 'quote',
       coalesce((e ->> 'quote_validated')::boolean, false), e ->> 'validation_note', coalesce((e ->> 'position')::integer, 0))
    returning id into ev_id;
    if coalesce((e ->> 'quote_validated')::boolean, false) and snap_id is not null then
      insert into research.citations (evidence_id, snapshot_id, quote, validated, validated_at)
      values (ev_id, snap_id, e ->> 'quote', true, now());
    end if;
  end loop;

  update research.investigations
     set status = 'completed', stage = null, current_version = new_version, finished_at = now(), error_message = null
   where id = inv_id;

  insert into ops.audit_logs (actor_type, action, entity_type, entity_id, metadata)
  values ('service', 'investigation.version_created', 'investigation', inv_id::text,
          jsonb_build_object('version', new_version, 'engine', payload #> '{version,engine_info,engine}'));

  return new_version;
end;
$$;
revoke all on function research.save_investigation_report(uuid, jsonb) from public, anon, authenticated;
grant execute on function research.save_investigation_report(uuid, jsonb) to service_role;
