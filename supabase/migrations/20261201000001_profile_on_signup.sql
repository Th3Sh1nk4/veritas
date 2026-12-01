-- =============================================================================
-- Crea el perfil (vacío) de cada persona al registrarse.
-- Las preferencias NO se crean aquí: las sube la app en el primer acceso, para no
-- sobrescribir con valores por defecto los ajustes que la persona ya tenía en su dispositivo.
-- =============================================================================

create or replace function user_data.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into user_data.profiles (id) values (new.id) on conflict (id) do nothing;
  return new;
end;
$$;

-- Solo la ejecuta el trigger: nadie puede llamarla desde la API.
revoke all on function user_data.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function user_data.handle_new_user();
