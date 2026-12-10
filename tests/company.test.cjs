const test = require("node:test"), assert = require("node:assert/strict"), load = require("./load.cjs");
const api = () => load(["data.js", "api.js"], ["relevantEstablishments", "currentRegistros", "relevantRegistros", "companyAssessment", "scoreToRating", "sancionesFor"]);
const plain = v => JSON.parse(JSON.stringify(v));
const est = (name, extra = {}) => ({ razon_social: name, nit: "1", linea_subcateggoria_de: "LACTEOS", municipio: "SOPO", estado_del_establecimiento: "ACTIVO", concepto_sanitario_vigente: "FAVORABLE", ...extra });
const reg = (rs, estado, producto = "GALLETAS", titular = "ALPINA S.A.", fecha = "2029-01-01") => ({ rsynso: rs, estadoregistro: estado, producto, titular, fechavencimiento: fecha });

test("empresas: solo coinciden razones sociales con todas las palabras buscadas", () => {
  const a = api();
  const ests = [est("ALPINA PRODUCTOS ALIMENTICIOS S.A. BIC"), est("MALPINA LTDA"), est("PANADERIA ALPINA DEL NORTE"), est("COLOMBINA S.A."), est("ALPINA PRODUCTOS ALIMENTICIOS S.A. BIC", { municipio: "SOPO" })];
  const g = plain(a.relevantEstablishments("alpina", ests));
  assert.deepEqual(g.map(x => x.nombre), ["ALPINA PRODUCTOS ALIMENTICIOS S.A. BIC", "PANADERIA ALPINA DEL NORTE"]);
  assert.equal(g[0].items.length, 1, "duplicados exactos se unen");
  assert.equal(plain(a.relevantEstablishments("alpina productos", ests)).length, 1);
  assert.equal(plain(a.relevantEstablishments("alp", ests)).length, 2, "prefijo de palabra");
  assert.deepEqual(plain(a.relevantEstablishments("", ests)), []);
  assert.deepEqual(plain(a.relevantEstablishments("x", null)), []);
});
test("registros: un vencido renovado no se muestra", () => {
  const a = api();
  const r = plain(a.currentRegistros([
    reg("RSAD1", "VIGENTE"), reg("RSAD1", "VENCIDO", "GALLETAS", "ALPINA S.A.", "2020-01-01"),
    reg("RSAD2", "VENCIDO", "YOGUR FRESA", "ALPINA S.A.", "2021-01-01"), reg("RSAD9", "VIGENTE", "YOGUR FRESA", "ALPINA S.A."),
    reg("RSAD3", "VENCIDO", "AREPA", "ALPINA S.A."), reg("RSAD4", "CANCELADO", "QUESO", "ALPINA S.A.")]));
  assert.equal(r.renovados, 2);
  assert.equal(r.vigentes, 2);
  assert.equal(r.vencidos, 1, "solo AREPA queda vencido sin renovar");
  assert.equal(r.cancelados, 1);
  assert.deepEqual(r.actuales.map(x => x.rsynso), ["RSAD1", "RSAD9", "RSAD3", "RSAD4"]);
  assert.equal(r.actuales[0].estadoregistro, "VIGENTE");
  assert.equal(r.actuales[r.actuales.length - 1].estadoregistro, "CANCELADO");
});
test("registros: elimina duplicados exactos y tolera entradas inválidas", () => {
  const a = api();
  const r = plain(a.currentRegistros([reg("R1", "VIGENTE"), reg("R1", "VIGENTE"), null, 5, "x"]));
  assert.equal(r.total, 1);
  assert.equal(plain(a.currentRegistros(undefined)).total, 0);
});
test("registros relevantes filtran por titular o producto", () => {
  const a = api();
  const r = plain(a.relevantRegistros("alpina", [reg("R1", "VIGENTE"), reg("R2", "VIGENTE", "LECHE", "COLANTA"), reg("R3", "VIGENTE", "ALPINA YOGUR", "OTRA S.A.")]));
  assert.equal(r.total, 2);
});
test("puntaje v2: sin datos es nulo y cada factor se explica", () => {
  const a = api();
  assert.equal(a.companyAssessment({}).score, null);
  const good = plain(a.companyAssessment({ establecimientos: [est("A"), est("A")], registros: a.currentRegistros([reg("R1", "VIGENTE"), reg("R2", "VIGENTE")]) }));
  assert.ok(good.score >= 90, String(good.score));
  assert.ok(good.factors.length >= 2 && good.factors.every(f => typeof f.label === "string" && Number.isFinite(f.delta)));
  const bad = plain(a.companyAssessment({ establecimientos: [est("A", { concepto_sanitario_vigente: "DESFAVORABLE" })], registros: a.currentRegistros([reg("R1", "VENCIDO"), reg("R2", "CANCELADO")]) }));
  assert.ok(bad.score < 25, String(bad.score));
});
test("puntaje v2: los vencidos renovados no bajan el puntaje", () => {
  const a = api();
  const sin = a.companyAssessment({ registros: a.currentRegistros([reg("R1", "VIGENTE")]) }).score;
  const con = a.companyAssessment({ registros: a.currentRegistros([reg("R1", "VIGENTE"), reg("R1", "VENCIDO", "GALLETAS", "ALPINA S.A.", "2019-01-01")]) }).score;
  assert.equal(con, sin);
  const sinRenovar = a.companyAssessment({ registros: a.currentRegistros([reg("R1", "VIGENTE"), reg("R7", "VENCIDO", "OTRO", "ALPINA S.A.")]) }).score;
  assert.ok(sinRenovar < sin);
});
test("puntaje v2: alertas y sanciones restan con tope y el resultado queda entre 0 y 100", () => {
  const a = api();
  const base = { establecimientos: [est("A")] };
  const s0 = a.companyAssessment(base).score;
  const s1 = a.companyAssessment({ ...base, alertas: [{}] }).score;
  const s9 = a.companyAssessment({ ...base, alertas: Array(9).fill({}) }).score;
  assert.equal(s0 - s1, 6);
  assert.equal(s0 - s9, 18, "tope de alertas");
  assert.equal(s0 - a.companyAssessment({ ...base, sanciones: Array(5).fill({}) }).score, 16, "tope de sanciones");
  const sancionada = a.companyAssessment({ sanciones: [{}] });
  assert.equal(sancionada.score, 42);
  const extremo = a.companyAssessment({ establecimientos: [est("A", { concepto_sanitario_vigente: "DESFAVORABLE" })], alertas: Array(9).fill({}), sanciones: Array(5).fill({}), registros: a.currentRegistros([reg("R1", "CANCELADO"), reg("R2", "CANCELADO"), reg("R3", "CANCELADO"), reg("R4", "CANCELADO")]) });
  assert.equal(extremo.score, 0);
});
test("clasificación por umbrales", () => {
  const a = api();
  assert.equal(a.scoreToRating(80, true).label, "CONFIABLE");
  assert.equal(a.scoreToRating(75, true).label, "CONFIABLE");
  assert.equal(a.scoreToRating(60, true).label, "OBSERVACIÓN");
  assert.equal(a.scoreToRating(49, true).label, "PRECAUCIÓN");
  assert.equal(a.scoreToRating(null, true).label, "SIN DATOS");
  assert.equal(a.scoreToRating(90, false).label, "SIN DATOS");
});
