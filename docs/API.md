# API

## Estado
Todavía no existe una API propia (`backend/api` se crea en la Fase 2–3). Este documento recoge el
diseño previsto; ningún endpoint descrito aquí está implementado.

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
