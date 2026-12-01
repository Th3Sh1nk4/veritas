-- =============================================================================
-- Fuentes oficiales revisadas (Fase 5, 2026-12-01).
-- Condiciones de reutilización leídas en los avisos legales oficiales y conectores probados con
-- datos reales (packages/source-connectors, pruebas en vivo y barrido de 816 conjuntos de
-- datos.gob.es y 18 sumarios del BOE). El Congreso sigue pendiente: bloquea peticiones automáticas.
-- =============================================================================

update public_data.sources set
  status = 'active',
  has_api = true,
  api_docs_url = 'https://www.boe.es/datosabiertos/api/api.php?lang=es',
  license = 'Condiciones de reutilización de la Agencia Estatal BOE (resolución de 27 de junio de 2024)',
  license_url = 'https://www.boe.es/informacion/aviso_legal/index.php',
  access_conditions = 'Reutilización comercial y no comercial. Citar «Fuente de los datos: Agencia Estatal Boletín Oficial del Estado» (o «Basado en datos de…» si se transforman) con enlace a https://www.boe.es. No desnaturalizar ni sugerir carácter oficial; los textos consolidados son meramente informativos; indicar la fecha de última actualización.',
  last_checked_at = '2026-12-01T23:45:00Z',
  last_check_result = 'Conector probado en vivo: sumario diario (18 días, 4646 disposiciones), búsqueda en legislación consolidada y metadatos de normas. Los días sin BOE devuelven 404 en XML.',
  notes = 'Sin límites de uso documentados. La sintaxis de búsqueda está en la guía PDF «API para el acceso a la colección de Legislación Consolidada» (02-09-2025).'
where slug = 'boe';

update public_data.sources set
  status = 'active',
  has_api = true,
  api_docs_url = 'https://www.ine.es/dyngs/DAB/index.htm?cid=1100',
  license = 'Creative Commons Reconocimiento 4.0 (CC BY 4.0)',
  license_url = 'https://www.ine.es/dyngs/AYU/index.htm?cid=125',
  access_conditions = 'Solo información cuya fuente original sea el INE. Citar «Fuente: Sitio web del INE: www.ine.es» o «Elaboración propia con datos extraídos del sitio web del INE: www.ine.es». Indicar la fecha de última actualización. No sugerir patrocinio del INE.',
  last_checked_at = '2026-12-01T23:45:00Z',
  last_check_result = 'Conector probado en vivo: DATOS_SERIE y SERIE (IPC251856). Una serie inexistente devuelve 500 con HTML.',
  notes = 'Listas paginadas con un máximo de 500 elementos. Sin límites de uso documentados.'
where slug = 'ine';

update public_data.sources set
  status = 'active',
  has_api = true,
  api_docs_url = 'https://ec.europa.eu/eurostat/web/user-guides/data-browser/api-data-access/api-detailed-guidelines/api-statistics',
  license = 'Reutilización autorizada citando la fuente; contenido editorial con licencia CC BY 4.0',
  license_url = 'https://ec.europa.eu/eurostat/en/help/copyright-notice',
  access_conditions = 'Uso comercial y no comercial citando la fuente: «Source: [DOI o enlace del conjunto de datos], [fecha de acceso]». Excepciones: datos de terceros y algunos datos de países no UE/AELC/candidatos.',
  last_checked_at = '2026-12-01T23:45:00Z',
  last_check_result = 'Conector probado en vivo: prc_hicp_manr (JSON-stat 2.0). Conjuntos inexistentes devuelven 404; las consultas grandes pueden responder 413 asíncrono.',
  notes = 'Actualización dos veces al día (11:00 y 23:00 CET).'
where slug = 'eurostat';

update public_data.sources set
  status = 'active',
  has_api = true,
  api_docs_url = 'https://datos.gob.es/es/accessible-apidata',
  license = 'Condiciones generales (Ley 37/2007 y RD 1495/2011); cada conjunto de datos tiene su propia licencia o no la indica',
  license_url = 'https://datos.gob.es/es/aviso-legal',
  access_conditions = 'Citar «Origen de los datos: Secretaría de Estado de Digitalización e Inteligencia Artificial…». No desnaturalizar; indicar la fecha de última actualización; respetar la licencia de cada conjunto de datos.',
  last_checked_at = '2026-12-01T23:45:00Z',
  last_check_result = 'Conector probado en vivo: búsqueda por título (816 conjuntos en 20 páginas). Formatos heterogéneos según el organismo publicador; varios conjuntos no indican licencia.',
  notes = 'Máximo 50 resultados por página.'
where slug = 'datos-gob-es';
