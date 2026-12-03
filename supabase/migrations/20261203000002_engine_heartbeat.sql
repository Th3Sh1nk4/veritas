-- =============================================================================
-- Estado del motor de verificación.
-- El trabajador escribe una señal de vida cada 30 s. La interfaz la consulta para decir con
-- honestidad si las investigaciones en cola se están procesando o están esperando a que el motor
-- se active (por ejemplo, mientras la clave de IA no está configurada).
-- =============================================================================

create table ops.engine_heartbeat (
  id          smallint primary key default 1 check (id = 1),
  last_seen   timestamptz not null,
  engine      text not null
);
alter table ops.engine_heartbeat enable row level security;
grant select, insert, update on ops.engine_heartbeat to service_role;

-- Solo expone si está activo y cuándo se vio por última vez; nada más.
create or replace function research.engine_status()
returns table (active boolean, last_seen timestamptz)
language sql stable security definer set search_path = '' as $$
  select coalesce(h.last_seen > now() - interval '2 minutes', false), h.last_seen
  from (select 1) as one
  left join ops.engine_heartbeat h on h.id = 1;
$$;
revoke all on function research.engine_status() from public;
grant execute on function research.engine_status() to anon, authenticated, service_role;
