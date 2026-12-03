-- =============================================================================
-- Progreso visible de las investigaciones.
--   progress         0-100. Se calcula por etapas con datos reales cuando existen (búsquedas
--                    realizadas, fuentes comprobadas). Es aproximado y la interfaz lo dice.
--   progress_detail  Texto breve: «Comprobando fuentes: 4 de 9».
-- Y la posición en la cola para quien espera.
-- =============================================================================

alter table research.investigations
  add column progress smallint not null default 0 check (progress between 0 and 100),
  add column progress_detail text check (char_length(progress_detail) <= 200);

-- Al tomar un trabajo, el progreso empieza de nuevo (también en reintentos).
create or replace function research.claim_next_investigation()
returns setof research.investigations
language sql security definer set search_path = '' as $$
  update research.investigations i
     set status = 'running', stage = 'extracting', started_at = now(), attempts = i.attempts + 1,
         error_message = null, progress = 2, progress_detail = null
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

-- Cuántas investigaciones (de cualquier persona) están por delante en la cola.
-- Solo responde a la propietaria de la investigación; no revela nada más de las otras.
create or replace function research.queue_position(inv_id uuid)
returns integer
language sql stable security definer set search_path = '' as $$
  select case
    when i.status <> 'queued' then 0
    else (select count(*)::integer from research.investigations q
           where q.status = 'queued' and q.created_at < i.created_at)
  end
  from research.investigations i
  where i.id = inv_id and i.owner_id = (select auth.uid());
$$;
revoke all on function research.queue_position(uuid) from public, anon;
grant execute on function research.queue_position(uuid) to authenticated, service_role;

-- El guardado final marca el 100 %.
create or replace function research.mark_progress_complete() returns trigger
language plpgsql as $$
begin
  if new.status = 'completed' and old.status is distinct from 'completed' then
    new.progress := 100;
    new.progress_detail := null;
  end if;
  return new;
end;
$$;
create trigger investigations_progress_complete before update on research.investigations
  for each row execute function research.mark_progress_complete();
