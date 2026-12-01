---
name: veritas-source-audit
description: Incorporar o revisar fuentes y conectores de VERITAS (public_data.sources, supabase/seed.sql, docs/SOURCES.md, conectores BOE/INE/Eurostat/datos.gob.es). Usar antes de añadir una fuente o de dar por funcional una integración.
---

# VERITAS — Auditoría de fuentes

## Objetivo
Que cada fuente esté documentada, comprobada contra el servicio real y usada según sus condiciones.

## Cuándo utilizarla
Al añadir una fuente, crear un conector o cambiar el estado de una fuente.

## Procedimiento
1. Lee la documentación oficial de la fuente. No supongas endpoints.
2. Haz una petición real y anota la fecha, la URL exacta, el código HTTP y el formato en `docs/SOURCES.md`.
3. Revisa la licencia y las condiciones de reutilización; anótalas en `sources.license` y `access_conditions`.
4. Añade la fuente en `supabase/seed.sql` con `status = 'pending_review'` hasta revisar sus condiciones.
5. Si es un conector, pruébalo con datos reales y con errores (caída, formato cambiado, límite de uso).

## Reglas
- Ninguna puntuación de credibilidad para medios completos.
- Pluralidad informativa no es credibilidad equivalente: la utilidad se evalúa por afirmación.
- No copiar artículos completos ni eludir muros de pago; solo extractos permitidos.
- Una fuente que bloquea las peticiones automáticas (por ejemplo, Congreso devuelve 403) no se fuerza: se documenta.

## Criterios de calidad
- Toda fuente activa tiene `last_checked_at` y `last_check_result` reales.

## Errores que evitar
- Marcar como `active` una fuente sin revisar sus condiciones.
- Inventar campos de respuesta de una API sin haberla llamado.
