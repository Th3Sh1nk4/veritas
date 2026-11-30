# Registro de fuentes

Regla: **no se asume que existe una API sin comprobarla**, y cada integración se basa en la
documentación oficial. Las fuentes no reciben puntuaciones de veracidad: se evalúa su utilidad para
cada afirmación concreta.

## Comprobaciones realizadas (2026-11-30)

| Fuente | Petición | Resultado |
|---|---|---|
| BOE: sumario | `GET https://www.boe.es/datosabiertos/api/boe/sumario/20261127` (Accept: application/json) | 200, JSON |
| BOE: legislación consolidada | `GET https://www.boe.es/datosabiertos/api/legislacion-consolidada?limit=1` | 200, JSON |
| INE: Tempus3 | `GET https://servicios.ine.es/wstempus/js/ES/OPERACIONES_DISPONIBLES` | 200, JSON |
| datos.gob.es | `GET https://datos.gob.es/apidata/catalog/dataset.json?_pageSize=1` | 200, JSON |
| Eurostat | `GET https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/prc_hicp_manr?geo=ES&coicop=CP00&lastTimePeriod=1` | 200, JSON-stat |
| Congreso | `GET https://www.congreso.es/es/datos-abiertos` | **403** a peticiones automatizadas |

Que respondan no significa que los conectores estén terminados. Antes de activar cada uno (Fase 5)
hay que revisar:

1. La documentación oficial de la API (parámetros, paginación, límites de uso).
2. Las condiciones de reutilización y la licencia.
3. Las pruebas con datos reales y la gestión de errores y cambios de formato.

## Pendientes de incorporar
Senado, Tribunal Constitucional, Tribunal de Cuentas, CGPJ, Fiscalía General del Estado, ministerios,
comunidades autónomas y sus boletines, administraciones locales, EUR-Lex, Parlamento Europeo,
Naciones Unidas. Medios de comunicación: RSS y condiciones de cada uno (Fase 6).

La semilla de la base de datos ([`supabase/seed.sql`](../supabase/seed.sql)) registra estas fuentes
con `status = 'pending_review'` y el resultado literal de la comprobación.
