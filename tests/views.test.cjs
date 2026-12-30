const test = require("node:test"), assert = require("node:assert/strict"), load = require("./load.cjs");
const XSS = '"><img src=x onerror=alert(1)><script>alert(1)</script>';
const api = () => load(["data.js", "api.js", "official.js", "links.js", "views.js"],
  ["Views", "nutriscoreBadge", "novaBadge", "productCard", "verdictCard", "sealHTML", "registrosTable", "sancionesHTML", "companyIntelHTML", "buildIntel", "researchLinksHTML", "channelsHTML", "riskChip", "emptyState", "errorBox", "conceptoBadge", "productScore", "REPORT_OPTIONS"]);
const noMarkup = html => { assert.ok(!/<script|<img src=x|"><img/i.test(html), html.slice(0, 300)); };

test("los componentes visuales escapan datos externos", () => {
  const a = api();
  noMarkup(a.productCard({ code: XSS, product_name: XSS, brands: XSS, quantity: XSS, image_front_small_url: "javascript:alert(1)", nutriscore_grade: XSS, nova_group: 9 }));
  noMarkup(a.registrosTable([{ producto: XSS, rsynso: XSS, estadoregistro: XSS, titular: XSS, fechavencimiento: XSS }], 5));
  noMarkup(a.emptyState(XSS, XSS)); noMarkup(a.errorBox(XSS, XSS));
  noMarkup(a.conceptoBadge(XSS));
  noMarkup(a.riskChip({ key: XSS, codigo: XSS, nombre: XSS, riesgo: XSS }));
  noMarkup(a.nutriscoreBadge(XSS)); noMarkup(a.novaBadge(XSS));
  noMarkup(a.sealHTML({ sello: XSS }));
  noMarkup(a.researchLinksHTML(XSS, XSS));
});
test("expediente de empresa escapa nombre, alertas y no enlaza fuera de dominios oficiales", () => {
  const a = api();
  const news = { sources: [{ id: "alerts", items: [{ title: "Alerta " + XSS + " ACME", url: "javascript:alert(1)", summary: "", publishedAt: null }, { title: "Alerta ACME lote 5", url: "https://www.invima.gov.co/alertas-sanitarias/x", summary: "", publishedAt: "2026-01-01T00:00:00Z" }] }] };
  const intel = a.buildIntel("ACME " + XSS, [{ razon_social: "ACME " + XSS, concepto_sanitario_vigente: "FAVORABLE" }], [{ rsynso: "R1", estadoregistro: "VIGENTE", titular: "ACME " + XSS, producto: "P" }], news);
  const html = a.companyIntelHTML(intel);
  noMarkup(html);
  assert.ok(!html.includes("javascript:"));
  assert.match(html, /Detalle del puntaje/);
  assert.match(html, /Rama Judicial/);
});
test("alertas del INVIMA que nombran a la empresa restan puntos y se muestran con su enlace", () => {
  const a = api();
  const news = { sources: [{ id: "alerts", items: [{ title: "Retiro de lote de galletas ACME", url: "https://www.invima.gov.co/alertas-sanitarias/acme", summary: "", publishedAt: null }] }] };
  const con = a.buildIntel("ACME", [{ razon_social: "ACME SAS", concepto_sanitario_vigente: "FAVORABLE" }], [], news);
  const sin = a.buildIntel("ACME", [{ razon_social: "ACME SAS", concepto_sanitario_vigente: "FAVORABLE" }], [], { sources: [{ id: "alerts", items: [] }] });
  assert.equal(con.alertas.length, 1);
  assert.equal(sin.assessment.score - con.assessment.score, 6);
  assert.match(a.companyIntelHTML(con), /alertas-sanitarias\/acme/);
});
test("sanciones curadas se muestran con fuente y aviso de coincidencia por nombre", () => {
  const a = api();
  const html = a.sancionesHTML("Alpina");
  assert.match(html, /Resolución 93967 de 2013/);
  assert.match(html, /Coincidencia por nombre/);
  assert.match(html, /rel="noopener noreferrer"/);
  assert.equal(a.sancionesHTML("Colombina"), "");
});
test("semáforo y sellos se dibujan con texto accesible", () => {
  const a = api();
  const sc = a.productScore({ nutriscore_grade: "e", nova_group: 4, nutriments: { "energy-kcal_100g": 500, sugars_100g: 40 } });
  const html = a.verdictCard(sc);
  assert.match(html, /role="group" aria-label="Semáforo: Resultado desfavorable"/);
  assert.match(a.sealHTML({ sello: "EXCESO EN AZÚCARES" }), /aria-label="EXCESO EN AZÚCARES"/);
  assert.match(a.sealHTML({ sello: "CONTIENE EDULCORANTES" }), /class="seal long"/);
});
test("canales de queja son oficiales y abren en pestaña segura", () => {
  const a = api();
  const html = a.channelsHTML(a.REPORT_OPTIONS[0]);
  assert.match(html, /sesuite\.invima\.gov\.co:444/);
  assert.match(html, /rel="noopener noreferrer"/);
});
test("todas las vistas existen como funciones y no se ejecutan al cargar", () => {
  const a = api();
  for (const v of ["home", "buscar", "producto", "componentes", "empresas", "comparar", "noticias", "guia", "reportar", "investigar"]) assert.equal(typeof a.Views[v], "function", v);
});
test("la guía se renderiza con el contenido de puntajes", async () => {
  const a = api();
  const el = { innerHTML: "" };
  await a.Views.guia(el);
  for (const t of ["Semáforo del producto", "Sellos de advertencia", "Calificación de empresas", "Enlaces de investigación"]) assert.ok(el.innerHTML.includes(t), t);
});
