# CanastaClara

Observatorio ciudadano de alimentos empacados de Colombia: semáforo 0–100, sellos de advertencia estimados
(Res. 2492/2022 y 254/2023), aditivos, registros INVIMA, antecedentes públicos de empresas y reportes locales.

- App: https://canastaclara.vercel.app
- Frontend estático (HTML/CSS/JS sin framework) + funciones serverless en `/api` (proxy de Open Food Facts, datos.gov.co, EFSA/Crossref).
- Tema claro/oscuro con tokens CSS; tipografía del sistema (sin fuentes externas).
- Enlaces de investigación dinámicos (`js/links.js`): PubMed, Europe PMC, ScienceDirect, DOI/Crossref, EFSA, PubChem e INVIMA; sirven igual con código E o nombre científico, y se pueden registrar fuentes nuevas en `RESEARCH_SOURCES`.
- Expediente por empresa: registros INVIMA vigentes (se ocultan los vencidos ya renovados), alertas, antecedentes y puntaje v2.
- Reportar: opciones guiadas, texto de queja sanitizado para el formulario PQRSDF del INVIMA y kit para contribuir a Open Food Facts (la app no envía ni pide credenciales).
- Lector de códigos de barras (`js/scanner.js`): cámara o foto, códigos EAN-13, EAN-8, UPC-A y UPC-E. Usa ZXing (`vendor/zxing-wasm-3.1.9`, licencia MIT), que se descarga solo al abrir el lector. La cámara exige HTTPS o `localhost`.
- Estado reactivo (`reactive`/`watch` en `js/api.js`): comparador, reportes, filtros y catálogo de aditivos se actualizan solos.

## Desarrollo

```
npm ci
npm test          # node --test tests/*.test.cjs
npx vercel dev    # frontend + /api en local
```

## Despliegue en Vercel

Raíz del proyecto = esta carpeta. `.vercelignore` excluye `src/` (copia antigua), `tests/`, `test.html` y archivos auxiliares.
`vercel.json` define CSP (sin scripts en línea), caché y cabeceras de seguridad. Speed Insights y Analytics se cargan desde el mismo origen (`/_vercel/...`).

Seguridad: ver `SECURITY.md`. Más detalle en `manual.html` (ruta `/manual`).
