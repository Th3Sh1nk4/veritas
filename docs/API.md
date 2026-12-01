# API

## Estado (Fase 3)
Decisión: de momento **no hay API HTTP propia**. Las apps escriben directamente en Supabase, protegido
por RLS, y el trabajo pesado lo hace un trabajador que lee una cola en Postgres:

1. La app inserta en `research.investigations` (RLS: solo con sesión y a nombre propio; trigger de
   límite diario).
2. `apps/worker` toma el trabajo con `research.claim_next_investigation()` (solo `service_role`),
   actualiza `stage` en cada etapa y guarda el informe con `research.save_investigation_report()`.
3. La app consulta el estado cada 3 s y lee el informe (RLS).

Se añadirá una API HTTP propia cuando haga falta algo que no encaje en este esquema (subida de
archivos con URL firmadas, borrado de cuenta, datos estadísticos). Debajo sigue el diseño previsto.

## Diseño previsto

- **Una sola API** (Hono sobre Node.js, TypeScript) para web, escritorio y móvil.
- **Autenticación**: JWT de Supabase Auth en la cabecera `Authorization: Bearer`.
- **Validación**: todos los cuerpos y parámetros se validan con los esquemas de `@veritas/validation`
  (los mismos que usa la interfaz).
- **Lecturas sencillas** (fuentes, legislación publicada, preferencias) directamente con Supabase y RLS.
- **Operaciones costosas** (crear una investigación, subir archivos) siempre por la API, con límite
  de peticiones por persona.

| Método | Ruta | Descripción | Fase |
|---|---|---|---|
| POST | `/v1/investigations` | Crea una investigación y la encola | 3 |
| GET | `/v1/investigations/:id` | Estado e informe (versión actual) | 3 |
| GET | `/v1/investigations/:id/versions` | Historial de correcciones | 3 |
| POST | `/v1/uploads` | URL firmada para subir imagen, PDF, audio o vídeo | 4 |
| GET | `/v1/legislation/search` | Búsqueda en legislación (BOE) | 6 |
| GET | `/v1/data/series/:id` | Serie estadística con metadatos | 8 |
