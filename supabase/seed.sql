-- =============================================================================
-- Datos semilla REALES (no de demostración).
-- Cada fuente se ha comprobado con una petición real el 2026-11-30; el resultado consta en
-- last_check_result. Las condiciones de reutilización deben revisarse en la documentación
-- oficial antes de activar cada conector (ver docs/SOURCES.md).
-- =============================================================================

insert into public_data.countries (code, name_es, name_en, default_locale, legal_system) values
  ('ES', 'España', 'Spain', 'es-ES', 'civil_law')
on conflict (code) do nothing;

insert into public_data.sources
  (slug, name, url, country_code, category, responsible_org, has_api, api_docs_url,
   access_conditions, last_checked_at, last_check_result, status, notes)
values
  ('boe', 'Boletín Oficial del Estado', 'https://www.boe.es/', 'ES', 'legal',
   'Agencia Estatal Boletín Oficial del Estado', true,
   'https://www.boe.es/datosabiertos/api/api.php?lang=es',
   'Pendiente de revisar las condiciones de reutilización publicadas por el BOE.',
   '2026-11-30T16:00:00Z',
   'HTTP 200 con JSON en /datosabiertos/api/boe/sumario/{fecha} y /datosabiertos/api/legislacion-consolidada (cabecera Accept: application/json).',
   'pending_review', null),

  ('ine', 'Instituto Nacional de Estadística', 'https://www.ine.es/', 'ES', 'statistical',
   'Instituto Nacional de Estadística', true,
   'https://www.ine.es/dyngs/DAB/index.htm?cid=1099',
   'Pendiente de revisar las condiciones de uso publicadas por el INE.',
   '2026-11-30T16:00:00Z',
   'HTTP 200 con JSON en https://servicios.ine.es/wstempus/js/ES/OPERACIONES_DISPONIBLES (API Tempus3).',
   'pending_review', null),

  ('datos-gob-es', 'datos.gob.es', 'https://datos.gob.es/', 'ES', 'institutional',
   'Iniciativa Aporta (Gobierno de España)', true,
   'https://datos.gob.es/es/apidata',
   'Pendiente de revisar las condiciones de uso del catálogo y de cada conjunto de datos.',
   '2026-11-30T16:00:00Z',
   'HTTP 200 con JSON en https://datos.gob.es/apidata/catalog/dataset.json.',
   'pending_review', null),

  ('congreso', 'Congreso de los Diputados — Datos abiertos', 'https://www.congreso.es/es/datos-abiertos', 'ES', 'institutional',
   'Congreso de los Diputados', false, null,
   'Pendiente de estudiar la documentación oficial.',
   '2026-11-30T16:00:00Z',
   'HTTP 403 a peticiones automatizadas. No se asume que exista una API hasta revisar la documentación.',
   'pending_review', 'Investigar en la Fase 5 los ficheros de datos abiertos que publica.'),

  ('eurostat', 'Eurostat', 'https://ec.europa.eu/eurostat', null, 'international',
   'Comisión Europea — Eurostat', true,
   'https://ec.europa.eu/eurostat/web/user-guides/data-browser/api-data-access/api-introduction',
   'Pendiente de revisar la política de reutilización de Eurostat.',
   '2026-11-30T16:00:00Z',
   'HTTP 200 con JSON-stat en /eurostat/api/dissemination/statistics/1.0/data/prc_hicp_manr.',
   'pending_review', null)
on conflict (slug) do nothing;
