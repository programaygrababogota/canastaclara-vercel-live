/* El manual debe seguir a la app: si cambia una etiqueta, una ruta o una opción de reporte, estas pruebas lo avisan. */
const { test } = require("node:test"), assert = require("node:assert/strict"), fs = require("fs"), path = require("path");
const load = require("./load.cjs");
const root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
const manual = read("manual.html");
const ids = [...manual.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
const plain = s => s.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&");
const GUIDES = ["buscar", "comparar", "aditivos", "empresas", "noticias", "reportar", "contribuir", "guia"];

test("la galería tiene una tarjeta y una vista con salida para cada ruta", () => {
  assert.deepEqual([...manual.matchAll(/data-guide="([^"]+)"/g)].map(m => m[1]), GUIDES);
  const parts = manual.split('<article class="guide"').slice(1);
  assert.equal(parts.length, GUIDES.length);
  parts.forEach((p, i) => {
    assert.match(p, new RegExp(`^ id="${GUIDES[i]}"`));
    assert.match(p, /class="btn btn-ghost btn-sm guide-exit" href="#guias" data-exit/);
    assert.ok((p.match(/class="gstep"/g) || []).length >= 5);
    assert.ok((p.match(/<details class="case"/g) || []).length >= 8);
  });
});
test("los enlaces internos existen y no hay identificadores repetidos", () => {
  assert.equal(new Set(ids).size, ids.length);
  for (const [, id] of manual.matchAll(/href="#([^"]*)"/g)) assert.ok(ids.includes(id), "#" + id);
});
test("los enlaces a la app llevan a rutas reales y conservan abierto el manual", () => {
  const router = read("js/app.js"), links = [...manual.matchAll(/<a [^>]*href="\/#\/([^"?]*)[^"]*"[^>]*>/g)];
  assert.ok(links.length > 20);
  for (const [tag, route] of links) {
    if (route) assert.ok(router.includes(`"${route}"`) || router.includes(`'${route}'`), route);
    assert.match(tag, /target="_blank" rel="noopener"/);
  }
});
test("cada etiqueta citada existe en la interfaz", () => {
  const src = ["index.html", "js/views.js", "js/api.js", "js/official.js", "js/links.js", "js/scanner.js", "js/data.js", "js/theme.js"].map(read).join("\n"), ui = src + plain(src);
  const templated = { "Nutri A": "Nutri ${", "Nutri E": "Nutri ${" };
  const missing = [...new Set([...manual.matchAll(/<b class="ui">(.*?)<\/b>/g)].map(m => plain(m[1])))].filter(l => !ui.includes(templated[l] || l));
  assert.deepEqual(missing, []);
});
test("los tipos de hallazgo coinciden con los de Reportar", () => {
  const { REPORT_OPTIONS } = load(["data.js", "api.js", "official.js", "links.js"], ["REPORT_OPTIONS"]);
  const step = manual.slice(manual.indexOf('id="reportar-2"'), manual.indexOf('id="reportar-3"'));
  assert.equal((step.match(/<details/g) || []).length, REPORT_OPTIONS.length);
  for (const o of REPORT_OPTIONS) for (const t of [o.titulo, o.pista, ...o.pasos]) assert.ok(step.includes(t), t);
});
test("respeta la CSP: sin scripts en línea, manejadores ni imágenes externas", () => {
  for (const [, attrs, body] of manual.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)) { assert.match(attrs, /src="\//); assert.equal(body, ""); }
  assert.doesNotMatch(manual, /\son[a-z]+="/);
  for (const [, src] of manual.matchAll(/<img[^>]*src="([^"]+)"/g)) assert.ok(fs.existsSync(path.join(root, src)), src);
});
test("los diagramas se ajustan al ancho disponible, sin desbordar", () => {
  assert.equal((manual.match(/class="map-fit"/g) || []).length, GUIDES.length + 1);
  assert.match(read("css/styles.css"), /\.map-fit img\{[^}]*max-width:100%;height:auto/);
});
test("la ficha original de Open Food Facts solo se enlaza con un código numérico", () => {
  const { offProductUrl } = load(["data.js", "api.js", "official.js", "links.js"], ["offProductUrl"]);
  assert.equal(offProductUrl("7702001000011"), "https://world.openfoodfacts.org/product/7702001000011");
  for (const bad of ["", null, "123", "../x", '7702001000011"><script>', "javascript:alert(1)"]) assert.equal(offProductUrl(bad), "");
  assert.match(read("js/views.js"), /dossier-source[^`]*Ver ficha original en Open Food Facts/);
});
