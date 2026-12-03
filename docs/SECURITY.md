# Seguridad y privacidad

## Implementado (Fase 1)

| Medida | Dónde |
|---|---|
| RLS en todas las tablas, con pruebas automáticas de acceso entre personas usuarias | `supabase/migrations`, `supabase/tests` |
| Esquema `ops` no expuesto en la API; sin políticas para anon/authenticated | migración + `supabase/config.jsonc` |
| Permisos de columna: una persona usuaria solo puede escribir los campos de entrada de su investigación | migración |
| Auditoría de solo inserción; versiones de investigación inmutables | triggers |
| Validación de entradas con Zod; rechazo de URL con esquemas peligrosos o destinos privados (localhost, redes internas, metadatos de la nube) | `packages/validation` |
| Preferencias leídas de forma defensiva (los valores desconocidos se descartan) | `parsePreferences` |
| Cabeceras: `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`; sin `X-Powered-By` | `apps/web/next.config.ts` |
| CSP estricta en la app nativa (sin scripts externos ni `eval`) | `tauri.conf.json` |
| Contraseña mínima de 10 caracteres y confirmación de correo | `supabase/config.jsonc` |
| Secretos fuera del repositorio (`.env*` ignorados) | `.gitignore`, `.env.example` |
| La app se niega a arrancar el cliente de Supabase con una clave secreta (`sb_secret_…` o JWT `service_role`) | `packages/validation/src/env.ts` |
| Archivos validados por firma de contenido y tamaño antes de aceptarlos (HTML/SVG/ejecutables rechazados) | `packages/validation/src/files.ts` |
| Mensajes de acceso que no revelan si un correo está registrado; flujo PKCE | `packages/api-client` |
| Fuentes tipográficas locales (sin peticiones a terceros) | `@fontsource` |
| Intermediario de fuentes oficiales con **lista cerrada** de orígenes y rutas (sin `..`, `//` ni caracteres de control), tamaño máximo y tiempo límite: no puede usarse para consultar otras direcciones | `apps/web/src/app/api/fuentes`, `packages/source-connectors/src/proxy-rules.ts` |
| HTTP nativo de la app limitado a las cuatro APIs oficiales; la CSP ya no las incluye | `src-tauri/capabilities/default.json`, `tauri.conf.json` |
| OCR en el dispositivo: la imagen no sale de él; motor y modelo servidos desde el propio origen (sin CDN). La CSP de la app añade solo `'wasm-unsafe-eval'` (compilar WebAssembly, no permite `eval` de JavaScript) y `worker-src 'self'`; el proceso se carga desde su archivo, no desde `blob:` | `packages/ui/src/lib/ocr.ts`, `tauri.conf.json` |

## Pendiente (con fase prevista)

- **CSP con nonce en la web** (Fase 10). Next.js inserta scripts en línea; una CSP estricta exige
  generar un nonce por petición en el proxy de Next.js.
- ✅ **Protección SSRF** (`packages/research-engine/src/fetcher.ts`): resolución DNS y bloqueo de IP
  privadas en cada petición y redirección; 5 MB, 15 s y 3 redirecciones como máximo. Pendiente:
  ejecutar el trabajador en una red aislada (mitiga el «DNS rebinding»).
- ✅ **Límite de uso**: 10 verificaciones por persona en 24 horas (trigger en la base de datos).
- ✅ **Prompt injection**: el contenido externo va delimitado y marcado como dato; las etiquetas no
  se pueden cerrar desde dentro; el modelo solo tiene herramientas de lectura (búsqueda y lectura web
  de Anthropic); toda salida se valida con Zod; las citas se comprueban literalmente en la fuente; las
  reglas de suficiencia se aplican en código después del modelo.
- ✅ **Secretos del trabajador**: `SUPABASE_SERVICE_ROLE_KEY` y `ANTHROPIC_API_KEY` solo en el
  servidor; el trabajador comprueba que la clave de Supabase es realmente de servidor.
- **Archivos** (Fase 4): validación por tipo real (magic bytes), tamaño y duración máximos, y
  almacenamiento privado con URL firmadas.
- **CSRF** (Fase 3): la API usa tokens Bearer, no cookies; si se introducen cookies de sesión en la
  web, se añadirá protección CSRF.
- **Registro de errores** sin datos personales (Fase 3).

## Privacidad (RGPD)

- No se almacena ideología ni afinidad política; no se infiere de las búsquedas (una prueba lo
  verifica a nivel de esquema).
- Las investigaciones son privadas por defecto.
- Derecho de supresión: al borrar la cuenta se eliminan en cascada sus datos; la auditoría conserva
  solo un identificador seudonimizado.
- Las preferencias se guardan en el dispositivo; la sincronización con la cuenta será opcional.

## Cómo informar de una vulnerabilidad
Pendiente de definir un canal de contacto antes del lanzamiento.
