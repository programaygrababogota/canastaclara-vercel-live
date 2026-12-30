const test = require("node:test"), assert = require("node:assert/strict");
const { build } = require("../api/_shared");
const invalid = fn => assert.throws(fn, e => e.constructor.name === "InputError");
const res = () => { const r = { headers: {}, setHeader(k, v) { r.headers[k] = v; }, status(c) { r.code = c; return r; }, json(b) { r.body = b; return r; } }; return r; };

test("INVIMA: dataset en lista blanca y comillas escapadas en la consulta", () => {
  invalid(() => build("invima", { ds: "otro-dato", q: "x" }));
  invalid(() => build("invima", { ds: ["ui32-p9f2"], q: "x" }));
  const u = build("invima", { ds: "ui32-p9f2", q: "o'brien' OR 1=1 --", limit: "10" });
  const where = u.searchParams.get("$where");
  assert.ok(where.includes("O''BRIEN'' OR 1=1 --"), where);
  assert.equal(u.hostname, "www.datos.gov.co");
  assert.equal(u.searchParams.get("$limit"), "10");
});
test("INVIMA: límites, modos y tipos de parámetros", () => {
  invalid(() => build("invima", { ds: "ui32-p9f2", q: "x", limit: "500" }));
  invalid(() => build("invima", { ds: "ui32-p9f2", q: "x", limit: "-1" }));
  invalid(() => build("invima", { ds: "ui32-p9f2", q: "x", mode: "drop" }));
  invalid(() => build("invima", { ds: "uhs6-qp53", q: "x", mode: "count" }));
  invalid(() => build("invima", { ds: "ui32-p9f2", q: ["a", "b"] }));
  invalid(() => build("invima", { ds: "ui32-p9f2", q: "a\nb" }));
  invalid(() => build("invima", { ds: "ui32-p9f2", q: "x".repeat(121) }));
  assert.equal(build("invima", { ds: "ui32-p9f2", q: "alpina", limit: "120" }).searchParams.get("$limit"), "120");
});
test("productos: solo códigos de barras numéricos y categorías con formato fijo", () => {
  invalid(() => build("product", { code: "../../etc/passwd" }));
  invalid(() => build("product", { code: "123" }));
  invalid(() => build("product", {}));
  assert.equal(build("product", { code: "7702001000011" }).hostname, "world.openfoodfacts.org");
  invalid(() => build("category", { tag: 'en:snacks" OR x' }));
  invalid(() => build("category", { tag: "snacks" }));
  const c = build("category", { tag: "en:snacks", colombiaOnly: "1" });
  assert.match(c.searchParams.get("q"), /categories:"en:snacks" countries:"en:colombia"/);
});
test("búsqueda: cada palabra queda entre comillas (sin sintaxis Lucene del usuario)", () => {
  const u = build("search", { q: 'leche OR (x) "y"', pageSize: "10" });
  assert.equal(u.searchParams.get("q"), '"leche" "OR" "(x)" "\\"y\\""');
  invalid(() => build("search", { q: "x", pageSize: "51" }));
  invalid(() => build("search", { q: "x", page: "101" }));
});
test("endpoints de investigación y noticias rechazan métodos y parámetros inválidos", async () => {
  const official = require("../api/official"), research = require("../api/research");
  let r = res(); await official({ method: "POST", query: {} }, r); assert.equal(r.code, 405);
  r = res(); await official({ method: "GET", query: { mode: "x" } }, r); assert.equal(r.code, 400);
  r = res(); await official({ method: "GET", query: { mode: ["news"] } }, r); assert.equal(r.code, 400);
  r = res(); await research({ method: "GET", query: { q: "<script>" } }, r); assert.equal(r.code, 400);
  r = res(); await research({ method: "GET", query: { q: ["a", "b"] } }, r); assert.equal(r.code, 400);
  r = res(); await research({ method: "GET", query: { q: "sucralose", code: "e955;drop" } }, r); assert.equal(r.code, 400);
  r = res(); await research({ method: "DELETE", query: {} }, r); assert.equal(r.code, 405);
  assert.equal(r.headers["X-Content-Type-Options"], "nosniff");
});
test("vercel.json: CSP sin scripts en línea ni CDN y cabeceras de seguridad", () => {
  const cfg = require("../vercel.json");
  const h = Object.fromEntries(cfg.headers[0].headers.map(x => [x.key, x.value]));
  const csp = h["Content-Security-Policy"];
  assert.match(csp, /script-src 'self' 'wasm-unsafe-eval';/);
  assert.match(h["Permissions-Policy"], /camera=\(self\)/); assert.match(h["Permissions-Policy"], /microphone=\(\)/);
  assert.ok(!/script-src[^;]*unsafe-inline/.test(csp) && !/jsdelivr|googleapis|gstatic/.test(csp));
  assert.match(csp, /frame-ancestors 'none'/); assert.match(csp, /object-src 'none'/); assert.match(csp, /base-uri 'none'/);
  for (const k of ["X-Content-Type-Options", "X-Frame-Options", "Referrer-Policy", "Permissions-Policy", "Cross-Origin-Opener-Policy"]) assert.ok(h[k], k);
});
test("index.html no usa scripts ni estilos en línea", () => {
  const fs = require("fs"), html = fs.readFileSync(require.resolve("../index.html"), "utf8");
  assert.ok(!/<script(?![^>]*\bsrc=)[^>]*>/i.test(html), "script en línea");
  assert.ok(!/<style/i.test(html));
  assert.ok(!/\son\w+=/i.test(html), "manejador de evento en línea");
  for (const m of html.matchAll(/<script[^>]*src="([^"]+)"/g)) assert.ok(m[1].startsWith("/") || m[1].startsWith("js/"), m[1]);
});
