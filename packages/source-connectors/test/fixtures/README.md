# Respuestas reales capturadas

Estos archivos son respuestas **reales** de las APIs oficiales, descargadas el **2026-12-01** con
`curl` y guardadas sin modificar. Sirven para probar los conectores sin depender de la red.

No son datos de demostración: reflejan lo que publicaba cada fuente en esa fecha y pueden estar
desactualizados. Para comprobar las APIs en vivo: `pnpm --filter @veritas/source-connectors test:live`.

| Archivo | Petición |
|---|---|
| boe-sumario-20261127.json | GET https://www.boe.es/datosabiertos/api/boe/sumario/20261127 (Accept: application/json) |
| boe-sumario-20261129.json | Mismo endpoint para un domingo: 404 en XML aunque se pida JSON |
| boe-consolidada-lista.json | GET …/legislacion-consolidada?limit=2 |
| boe-consolidada-query.json | GET …/legislacion-consolidada?limit=2&query={"query":{"query_string":{"query":"titulo:constitución"}}} |
| boe-metadatos-constitucion.json | GET …/legislacion-consolidada/id/BOE-A-1978-31229/metadatos |
| boe-indice-constitucion.xml | GET …/legislacion-consolidada/id/BOE-A-1978-31229/texto/indice |
| ine-datos-serie-ipc251856.json | GET https://servicios.ine.es/wstempus/js/ES/DATOS_SERIE/IPC251856?nult=3 |
| ine-datos-serie-ipc251856-tipA.json | Igual con tip=A |
| ine-serie-ipc251856.json | GET …/SERIE/IPC251856?tip=A |
| ine-serie-noexiste.json | GET …/DATOS_SERIE/NOEXISTE999?nult=1 → 500 con página HTML |
| eurostat-hicp-es.json | GET https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/prc_hicp_manr?geo=ES&coicop=CP00&lastTimePeriod=3 |
| eurostat-noexiste.json | GET …/data/noexiste_xyz → 404 |
| datosgob-titulo-empleo.json | GET https://datos.gob.es/apidata/catalog/dataset/title/empleo?_pageSize=2 |
| datosgob-titulo-paro.json | GET …/dataset/title/paro?_pageSize=3&_page=0 (formatos como objeto, sin licencia, byteSize ausente) |
| datosgob-titulo-poblacion-p1.json | GET …/dataset/title/poblacion?_pageSize=50&_page=1 (accessURL como lista) |
| boe-bloque-constitucion-a1.xml | GET …/legislacion-consolidada/id/BOE-A-1978-31229/texto/bloque/a1 (Accept: application/xml) |
| boe-bloque-constitucion-a135.xml | Igual para el artículo 135 (dos versiones: 1978 y reforma de 2011) |
| openlibrary-search-on-liberty.json | GET https://openlibrary.org/search.json?title=On+liberty&author=Mill&fields=key,title,author_name,first_publish_year,edition_count,language&limit=3 (2026-12-03) |
| boe-analisis-constitucion.xml | GET …/legislacion-consolidada/id/BOE-A-1978-31229/analisis |
