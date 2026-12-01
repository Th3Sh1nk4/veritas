# Base de datos

Migración: [`supabase/migrations/20261130000001_initial_schema.sql`](../supabase/migrations/20261130000001_initial_schema.sql)
Pruebas: [`supabase/tests/schema.test.ts`](../supabase/tests/schema.test.ts) (PostgreSQL real en WebAssembly con PGlite; no requieren Docker).

## Esquemas

| Esquema | Contenido | Acceso desde la API |
|---|---|---|
| `public_data` | countries, regions, sources, source_snapshots, documents, legislation, news_articles, historical_events, historical_figures, learning_content, books, quotes | Solo lectura. Contenido editorial: solo `status = 'published'` |
| `research` | claims, investigations, investigation_versions, investigation_claims, claim_assessments, evidence, citations | La persona propietaria ve lo suyo; todo el mundo ve lo público y revisado |
| `user_data` | profiles, user_preferences, saved_items | Solo la persona titular |
| `ops` | donations, audit_logs | Ninguno (solo backend con `service_role`; no se expone en la API) |

`users` es la tabla `auth.users` de Supabase; `user_data.profiles` la complementa.

## Cadena de trazabilidad

```
investigation ─< investigation_versions (inmutables, una por corrección)
                        └─< claim_assessments (veredicto + confianza por afirmación)
                                 └─< evidence (a favor / en contra / contexto · primaria / secundaria)
                                          └─< citations ──> source_snapshots (URL + fecha + sha256)
```

Cada conclusión se puede seguir hasta el texto exacto guardado de su fuente.

## Reglas garantizadas por la propia base de datos

- **Historial de correcciones**: las versiones no se pueden modificar (trigger). La versión N > 1
  exige `change_reason`.
- **Publicación con revisión humana**: `visibility = 'public'` exige `reviewed_at`. Las personas
  usuarias no pueden publicar; solo el servidor tras la revisión.
- **Veredicto y confianza van juntos**: no puede haber uno sin el otro. `verdict = null` significa
  «sin etiqueta», lo cual es válido.
- **Legislación**: una norma derogada o anulada exige fecha de derogación; una vigente exige fecha
  de publicación. Los estados distinguen proyecto, tramitación, aprobada, vigente y derogada.
- **Frases**: no se publican sin fuente de atribución; se registra si la atribución es dudosa.
- **Noticias**: el extracto está limitado a 600 caracteres; nunca se guardan artículos completos.
- **Auditoría**: `ops.audit_logs` es de solo inserción.
- **Sin perfiles políticos**: una prueba verifica que no existe ninguna columna de credibilidad,
  ideología o afinidad política.
- **Coherencia con la app**: las pruebas comprueban que los veredictos y las preferencias de la base
  de datos coinciden con `@veritas/shared` y `@veritas/validation`.

## Internacionalización
`country_code` (ISO 3166-1), `jurisdiction` (`ES`, `ES-CT`, `EU`…) y `language`/`locale` en las
tablas de contenido. Las regiones son jerárquicas (comunidad → provincia → municipio).

## Decisión: text + CHECK en lugar de ENUM
Añadir un valor a un ENUM de PostgreSQL es irreversible y complica las migraciones. Un CHECK se
reemplaza en una migración normal.

## Pendiente
- ✅ Trigger que crea `profiles` al registrarse (`20261201000001_profile_on_signup.sql`). Las
  preferencias no se crean ahí a propósito: las sube la app en el primer acceso para no
  sobrescribir con valores por defecto los ajustes que la persona ya tenía en su dispositivo.
- Cola de trabajos para investigaciones (Fase 3).
- Política de retención y purga de `audit_logs` (Fase 10).
