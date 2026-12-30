# Seguridad de Canasta Clara

Revisión realizada sobre el código del repositorio (diciembre de 2026). Este documento resume qué se revisó, qué se corrigió y qué queda pendiente.

## Qué se revisó

- **Capa `/api`** (`_shared.js`, `official.js`, `research.js`): validación de entradas, consultas SoQL/Lucene, redirecciones, tamaño y tiempo de respuesta.
- **Interfaz**: toda interpolación de datos externos en plantillas HTML (`views.js`, `official.js`), enlaces externos y formularios.
- **Cabeceras y CSP** (`vercel.json`) y scripts cargados desde `index.html`.
- **Flujos nuevos**: texto de queja para INVIMA y kit de Open Food Facts.

## Hallazgos y correcciones

| Tema | Estado |
| --- | --- |
| Datasets INVIMA en lista blanca; comillas escapadas en SoQL; códigos de barras y etiquetas con formato fijo; palabras de búsqueda entre comillas; límites de página y de filas | Ya estaba bien; ahora con pruebas (`tests/server.test.cjs`) |
| Datos externos en HTML | Todo pasa por `esc()`; probado con cargas XSS (`tests/views.test.cjs`) |
| CSP con `script-src 'self'` sin CDN ni scripts en línea | Corregido: se eliminó jsDelivr; los scripts de Vercel Analytics y Speed Insights se cargan desde el mismo origen |
| Cabeceras `Cross-Origin-Opener-Policy`, `X-Permitted-Cross-Domain-Policies`, `Permissions-Policy` | Agregadas |
| Lector de códigos de barras | La biblioteca ZXing se sirve desde el mismo origen. La CSP agrega solo `'wasm-unsafe-eval'` (compilar WebAssembly; no permite `eval` de JavaScript) y `Permissions-Policy` permite la cámara solo a la propia página (`camera=(self)`). Las imágenes no salen del dispositivo y la cámara se apaga al cerrar el lector |
| Errores no controlados en `/api/official` y `/api/research` | Ahora responden 502 en JSON sin detalles internos |
| Enlaces externos | `safeExternalUrl`: solo https, sin credenciales, host en lista blanca, sin puertos salvo 444 en `sesuite.invima.gov.co` |
| Texto de queja y kit de OFF | Se recorta a un máximo, se quitan caracteres de control, invisibles y de dirección, se descartan `<` y `>`, y se tachan correos y teléfonos. No hay `mailto:` ni credenciales |
| Credenciales de Open Food Facts | La app nunca las pide ni las transmite |

## Decisiones de diseño

- **No se envía nada al INVIMA desde la app.** No hay un servicio público verificado para recibir quejas por API ni un correo general documentado. La app prepara un texto limpio para copiar y enlaza al formulario PQRSDF oficial.
- **No se escribe en Open Food Facts por el usuario.** Hacerlo exigiría su usuario y contraseña. Se ofrece un kit para copiar y enlaces a OFF.
- Los reportes guardados quedan solo en el navegador del usuario (`localStorage`).

## Pendiente o recomendado

1. **Límite de solicitudes (rate limiting):** activar reglas en Vercel Firewall sobre `/api/*`. Esto no se puede hacer desde el código estático.
2. **`style-src 'unsafe-inline'`:** se mantiene por los atributos `style` en algunas vistas. Mover esos estilos a clases permitiría quitarlo.
3. **Dependencias:** `npm audit` reporta 4 avisos moderados en `css-what` (dependencia de `cheerio`) por selectores CSS anidados o maliciosos. La app solo usa selectores fijos escritos en el código, no selectores de usuarios, así que el riesgo es bajo; la única solución automática es bajar a `cheerio@0.22`, que es más antigua. Conviene revisar cuando haya una versión corregida.
4. **Coincidencias por nombre** (sanciones y alertas por empresa) son pistas, no acusaciones; la interfaz lo indica.
5. Los enlaces profundos de OFF (agregar/editar) y de la Rama Judicial no se verificaron; solo se usan las raíces oficiales.

## Reportar un problema de seguridad

Abre un aviso privado en GitHub (Security → Report a vulnerability) en el repositorio del proyecto.
