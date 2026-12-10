const test = require("node:test"), assert = require("node:assert/strict"), load = require("./load.cjs");
const api = () => load(["data.js", "api.js", "official.js", "links.js"], ["resolveComponent", "researchLinks", "RESEARCH_SOURCES", "safeExternalUrl", "matchAlerts", "companyLinks", "complaintText", "buildComplaint", "complaintChannels", "REPORT_OPTIONS", "REPORT_TYPES", "offKit"]);
const plain = v => JSON.parse(JSON.stringify(v));

test("código E y nombre científico son intercambiables", () => {
  const a = api();
  for (const input of ["E955", "e 955", "E-955", "sucralose", "Sucralosa"]) {
    const r = plain(a.resolveComponent(input));
    assert.equal(r.code, "e955", input);
    assert.equal(r.scientific, "sucralose");
    assert.ok(r.terms.includes("E955") && r.terms.includes("sucralose"));
  }
  const byCode = plain(a.researchLinks("E955")), byName = plain(a.researchLinks("sucralose"));
  assert.deepEqual(byCode, byName);
});
test("términos desconocidos se buscan tal cual y se limpian", () => {
  const a = api();
  const r = plain(a.resolveComponent("  agua <b>de coco</b> "));
  assert.equal(r.code, null);
  assert.ok(!/[<>]/.test(r.terms[0]));
  assert.deepEqual(plain(a.researchLinks("")), []);
});
test("cada fuente genera una URL https con host permitido y consulta codificada", () => {
  const a = api();
  const links = plain(a.researchLinks("E102"));
  const ids = links.map(l => l.id);
  for (const id of ["pubmed", "europepmc", "sciencedirect", "doi", "efsa", "pubchem", "invima", "ue"]) assert.ok(ids.includes(id), id);
  for (const l of links) { const u = new URL(l.url); assert.equal(u.protocol, "https:"); assert.ok(!u.username && !u.password); }
  const pub = new URL(links.find(l => l.id === "pubmed").url);
  assert.match(pub.searchParams.get("term"), /"tartrazine" OR "Tartrazina" OR "E102"/);
});
test("una entrada hostil no inyecta marcado ni cambia el host", () => {
  const a = api();
  const links = plain(a.researchLinks('"><script>alert(1)</script>&term=x#'));
  assert.ok(links.length > 0);
  for (const l of links) { assert.ok(!/[<>"]/.test(l.url.replace(/%22/g, "")), l.url); assert.ok(!l.url.includes("<")); }
  assert.equal(new URL(links.find(l => l.id === "pubmed").url).hostname, "pubmed.ncbi.nlm.nih.gov");
});
test("se puede registrar una fuente nueva sin tocar el resto", () => {
  const a = api();
  const custom = [{ id: "x", label: "X", kind: "Prueba", host: "example.org", build: r => "https://example.org/?q=" + encodeURIComponent(r.primary) },
    { id: "bad", label: "Mala", kind: "Prueba", host: "example.org", build: () => "javascript:alert(1)" }];
  const out = plain(a.researchLinks("E955", custom));
  assert.deepEqual(out.map(o => o.id), ["x"]);
});
test("safeExternalUrl exige https, sin credenciales y host permitido", () => {
  const a = api();
  const ok = a.safeExternalUrl, h = ["www.sic.gov.co"];
  assert.ok(ok("https://www.sic.gov.co/x", h));
  assert.equal(ok("http://www.sic.gov.co/x", h), "");
  assert.equal(ok("https://user:pw@www.sic.gov.co/x", h), "");
  assert.equal(ok("https://www.sic.gov.co.evil.com/x", h), "");
  assert.equal(ok("javascript:alert(1)", h), "");
  assert.equal(ok("https://www.sic.gov.co:8443/x", h), "");
  assert.ok(ok("https://sesuite.invima.gov.co:444/a", ["sesuite.invima.gov.co"]));
});
test("alertas se asocian por palabra completa y sin términos genéricos", () => {
  const a = api();
  const items = [{ title: "Alerta sanitaria: lote de galletas ALPINA", summary: "" }, { title: "Alpinamente saludable", summary: "" }, { title: "Alerta de productos alimenticios", summary: "" }];
  assert.equal(plain(a.matchAlerts(items, ["ALPINA PRODUCTOS ALIMENTICIOS S.A. BIC"])).length, 1);
  assert.deepEqual(plain(a.matchAlerts(items, ["S.A.S"])), []);
  assert.deepEqual(plain(a.matchAlerts(null, ["Alpina"])), []);
});
test("fuentes oficiales por empresa son https y de entidades públicas", () => {
  const a = api();
  const links = plain(a.companyLinks());
  assert.ok(links.length >= 5);
  for (const l of links) assert.match(l.url, /^https:\/\/(www\.invima|www\.datos|www\.sic|consultaprocesos\.ramajudicial|www\.rues)/);
});

test("queja: sanitiza marcado, control, correos y teléfonos; conserva GTIN y fechas", () => {
  const a = api();
  const t = a.complaintText("Hola <b>x</b>\u0000 escribe a juan@mail.com o llama 3101234567 o +57 601 242 5000 lote 7702001000011 el 2026-01-01‮", 500);
  assert.ok(!/[<>\u0000‮]/.test(t));
  assert.ok(t.includes("[correo omitido]") && t.includes("[teléfono omitido]"));
  assert.ok(t.includes("7702001000011") && t.includes("2026-01-01"));
  assert.equal(a.complaintText({}, 10), "");
  assert.ok(a.complaintText("x".repeat(10000), 50).length <= 50);
});
test("queja completa: descarta GTIN y evidencia inválidos y limita el tamaño", () => {
  const a = api();
  const base = { producto: "Papas <i>x</i>", empresa: "ACME", tipo: "Otro", detalle: "a".repeat(5000) };
  const bad = a.buildComplaint({ ...base, code: "123", evidencia: "javascript:alert(1)" }, a.REPORT_OPTIONS[0]);
  assert.ok(!bad.includes("Código de barras") && !bad.includes("javascript:") && !bad.includes("<"));
  assert.ok(bad.length <= 3000);
  const good = a.buildComplaint({ ...base, code: "7802225510196", lote: "L1", observado: "2026-02-03", evidencia: "https://example.com/foto" }, a.REPORT_OPTIONS[1]);
  assert.match(good, /Código de barras: 7802225510196/);
  assert.match(good, /Evidencia \(enlace público\): https:\/\/example\.com\/foto/);
  assert.match(good, /Asunto: Etiqueta engañosa/);
  assert.ok(!a.buildComplaint({ evidencia: "http://x.com", producto: "p", empresa: "e" }).includes("http://"));
});
test("opciones de reporte coinciden con los tipos válidos y apuntan a canales oficiales", () => {
  const a = api();
  const types = plain(a.REPORT_TYPES);
  for (const o of plain(a.REPORT_OPTIONS)) {
    assert.ok(types.includes(o.tipo), o.id);
    assert.ok(o.pasos.length >= 2 && o.destino.length >= 1);
    const ch = plain(a.complaintChannels(o));
    assert.ok(ch.length >= 1);
    for (const c of ch) assert.match(c.url, /^https:\/\/(www\.invima\.gov\.co|sesuite\.invima\.gov\.co:444|www\.sic\.gov\.co)\//);
  }
  assert.ok(new Set(plain(a.REPORT_OPTIONS).map(o => o.id)).size === a.REPORT_OPTIONS.length);
});
test("kit de Open Food Facts valida el GTIN, limpia texto y solo enlaza a OFF", () => {
  const a = api();
  assert.equal(a.offKit({ code: "123" }).ok, false);
  assert.equal(a.offKit({}).ok, false);
  const k = plain(a.offKit({ code: "7802225510196", nombre: "Galletas <script>", marca: "ACME", cantidad: "250 g", ingredientes: "harina,\nazúcar" }));
  assert.equal(k.ok, true);
  assert.ok(!k.text.includes("<script>"));
  assert.match(k.text, /País de venta: Colombia/);
  for (const l of k.links) assert.match(l.url, /^https:\/\/world\.openfoodfacts\.org\//);
  assert.ok(k.links.some(l => l.url.endsWith("/product/7802225510196")));
  assert.ok(!/password|contraseña|usuario/i.test(k.text));
});
