/* =========================================================
   CanastaClara — capa de datos (PRODUCCIÓN)
   Pull: Open Food Facts Search-a-licious / producto v2 + Socrata (INVIMA) vía proxy
         serverless en Vercel (Node.js) con User-Agent:
         canastaclara/1.2 (juan.gutierreztor@cun.edu.co)
   Todas las consultas usan el proxy del mismo origen en Vercel.
   Post: reportes ciudadanos (localStorage, solo este navegador)
   ========================================================= */
"use strict";

/* ---------------- Estado reactivo ----------------
   reactive(obj) devuelve un objeto que avisa a quien lo observe cuando cambia una propiedad.
   watch(estado, fn, nodo?) suscribe; si se pasa un nodo, se cancela solo cuando sale del DOM. */
const WATCHERS = Symbol("watchers");
function reactive(target) {
  const subs = new Set();
  Object.defineProperty(target, WATCHERS, { value: subs, enumerable: false });
  return new Proxy(target, {
    set(t, k, v) {
      const old = t[k];
      t[k] = v;
      if (old !== v) for (const fn of [...subs]) { try { fn(k, v, old); } catch (e) { console.error(e); } }
      return true;
    }
  });
}
function watch(state, fn, node) {
  const subs = state[WATCHERS];
  const wrapped = (k, v, o) => { if (node && node.isConnected === false) { subs.delete(wrapped); return; } fn(k, v, o); };
  subs.add(wrapped);
  return () => subs.delete(wrapped);
}

/* ---------------- Configuración ---------------- */
const API_CONFIG = {
  timeoutMs: 12000,
};

/* ---------------- Fetch base ---------------- */
class ApiError extends Error {
  constructor(message, o = {}) {
    super(message);
    this.name = "ApiError";
    this.status = o.status || 0;
    this.code = o.code || "";
    this.via = o.via || "";
  }
}

async function fetchJSON(url, { timeout = API_CONFIG.timeoutMs, headers = {} } = {}) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeout);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: Object.assign({ "Accept": "application/json" }, headers),
    });
    if (!res.ok) {
      let info = null;
      try { info = await res.json(); } catch { /* noop */ }
      throw new ApiError((info && info.error && info.error.message) || ("HTTP " + res.status), {
        status: res.status,
        code: (info && info.error && info.error.code) || "",
      });
    }
    return await res.json();
  } finally { clearTimeout(t); }
}

function proxyUrl(path, params) {
  const usp = new URLSearchParams();
  for (const [k, v] of Object.entries(params || {})) {
    if (v === undefined || v === null || v === "") continue;
    usp.set(k, String(v));
  }
  const qs = usp.toString();
  return path + (qs ? "?" + qs : "");
}

async function apiGet(path, params) {
  return fetchJSON(proxyUrl(path, params));
}

/* ---------------- Open Food Facts ---------------- */
const OFF = {
  /* Búsqueda de texto completo */
  async search(query, { page = 1, colombiaOnly = false, pageSize = 24 } = {}) {
    const d = await apiGet("/api/search",
      { q: query, page, pageSize, colombiaOnly: colombiaOnly ? 1 : 0 });
    return { products: d.products || [], count: d.count || 0, page: d.page || page, pageSize: d.page_size || pageSize };
  },

  /* Explorar por categoría */
  async byCategory(tag, { page = 1, colombiaOnly = true, pageSize = 24 } = {}) {
    const d = await apiGet("/api/category",
      { tag, page, pageSize, colombiaOnly: colombiaOnly ? 1 : 0 });
    return { products: d.products || [], count: d.count || 0, page, pageSize };
  },

  /* Producto por código de barras */
  async product(code) {
    const hit = OFF._cache.get(code);
    if (hit && Date.now() - hit.t < 300000) return hit.p;
    const d = await apiGet("/api/product", { code });
    if (!d.product || d.status === 0) return null;
    OFF._cache.set(code, { t: Date.now(), p: d.product });
    if (OFF._cache.size > 40) OFF._cache.delete(OFF._cache.keys().next().value);
    return d.product;
  },
  _cache: new Map(),
};

/* ---------------- Socrata / datos.gov.co (INVIMA) ---------------- */
const DS = {
  REGISTROS: "ui32-p9f2",        // RS y NSO vigentes y vencidas (Dirección de Alimentos y Bebidas)
  ESTABLECIMIENTOS: "uhs6-qp53"  // Establecimientos vigilados (concepto sanitario)
};

const INVIMA = {
  async _get(params) {
    return apiGet("/api/invima", params);
  },

  async registros(texto, limit = 60) {
    return this._get({ds: DS.REGISTROS, q: texto, limit, mode: 'search'});
  },
  async registrosPorTitular(titular, limit = 120) {
    return this._get({ds: DS.REGISTROS, q: titular, limit, mode: 'holder'});
  },
  async establecimientos(razon, limit = 40) {
    return this._get({ds: DS.ESTABLECIMIENTOS, q: razon, limit});
  },
  async conteoRegistros(titular) {
    return this._get({ds: DS.REGISTROS, q: titular, mode: 'count'});
  }
};

/* ---------------- Utilidades de análisis ---------------- */
function extractAdditives(product) {
  const tags = product.additives_tags || [];
  const out = [];
  const seen = new Set();
  for (const tag of tags) {
    const code = tag.replace(/^en:/, "").toLowerCase();
    const num = code.match(/^e?(\d{3,4}[a-z]?)/);
    if (!num) continue;
    const key = "e" + num[1];
    if (seen.has(key)) continue;
    seen.add(key);
    const info = ADDITIVES[key];
    out.push({
      key,
      codigo: key.toUpperCase(),
      nombre: info ? info.nombre : code.replace(/-/g, " "),
      riesgo: info ? info.riesgo : "desconocido",
      info: info || null
    });
  }
  return out;
}

function extractIngredients(product) {
  if (Array.isArray(product.ingredients) && product.ingredients.length) {
    return product.ingredients
      .map(i => (i.text || "").trim())
      .filter(Boolean)
      .slice(0, 60);
  }
  const txt = product.ingredients_text_es || product.ingredients_text || "";
  return txt.split(/[,;]/).map(s => s.trim().replace(/\.$/, "")).filter(s => s.length > 1).slice(0, 60);
}

/* Energía en kcal/100 g (OFF guarda kJ en energy_100g). */
function energyKcal(n) {
  if (n["energy-kcal_100g"] != null) return Number(n["energy-kcal_100g"]);
  if (n.energy_100g != null) return Number(n.energy_100g) / 4.184;
  return null;
}
function isLiquidProduct(p) {
  return /beverage|bebida|\bdrinks?\b|gaseosa|\bsodas?\b|juice|jugo|\bwaters?\b|líquid|liquid/i.test(p.categories || "")
    || /\b\d+(?:[.,]\d+)?\s*(?:ml|cl|lt|litros?)\b/i.test(p.quantity || "");
}
const SWEETENERS = ["e420","e421","e950","e951","e952","e954","e955","e957","e959","e960","e961","e962","e967","e968"];

/* Estimación de sellos (Res. 2492/2022 + 254/2023). aplica: true | false | null (sin dato). */
function computeSellos(product) {
  const n = product.nutriments || {};
  const kcal = energyKcal(n);
  const liquid = isLiquidProduct(product);
  const sodiumG = n.sodium_100g != null ? Number(n.sodium_100g) : (n.salt_100g != null ? Number(n.salt_100g) / 2.5 : null);
  const out = [];
  for (const r of SELLOS_RULES) {
    if (r.id === "sodio") {
      if (sodiumG == null) { out.push({ id: r.id, sello: r.sello, aplica: null }); continue; }
      const mg = sodiumG * 1000;
      const porKcal = kcal > 0 && mg / kcal >= r.mgPorKcal;
      const absoluto = liquid ? (kcal != null && kcal < 5 && mg >= r.liquidoMg) : mg >= r.solidoMg;
      out.push({ id: r.id, sello: r.sello, aplica: Boolean(porKcal || absoluto), valor: mg, unidad: "mg" });
      continue;
    }
    const g = n[r.nutriente];
    if (g == null || kcal == null) { out.push({ id: r.id, sello: r.sello, aplica: null }); continue; }
    const pct = kcal > 0 ? (Number(g) * r.kcalPorG) / kcal * 100 : 0;
    out.push({ id: r.id, sello: r.sello, aplica: pct >= r.pct, valor: Number(g), unidad: "g", pct });
  }
  const texto = ((product.ingredients_text || "") + " " + (product.ingredients_text_es || "")).toLowerCase();
  const edulc = /aspartam|sucralos|stevia|estevia|acesulfam|ciclamat|sacarin|xilitol|sorbitol|eritritol|edulcorant|sweetener/i.test(texto)
    || extractAdditives(product).some(a => SWEETENERS.includes(a.key));
  out.push({ id: "edulcorantes", sello: "CONTIENE EDULCORANTES", aplica: Boolean(edulc) });
  return out;
}

/* Semáforo del observatorio: 0–100 = Nutri-Score 40 + NOVA 30 + sellos 20 + aditivos 10. */
const NUTRI_POINTS = { a: 40, b: 32, c: 22, d: 10, e: 0 };
const NOVA_POINTS = { 1: 30, 2: 24, 3: 14, 4: 0 };
function productScore(p) {
  const grade = typeof p.nutriscore_grade === "string" ? p.nutriscore_grade.toLowerCase() : "";
  const nova = [1, 2, 3, 4].includes(p.nova_group) ? p.nova_group : null;
  const hasNutri = grade in NUTRI_POINTS;
  const sellos = computeSellos(p).filter(s => s.aplica === true);
  const known = computeSellos(p).filter(s => s.aplica !== null && s.id !== "edulcorantes").length;
  if (!hasNutri && nova == null && known === 0) return { score: null, level: "nd", reasons: [], missing: ["Nutri-Score", "NOVA", "nutrientes"] };
  const adds = extractAdditives(p);
  const altos = adds.filter(a => a.riesgo === "alto").length, mod = adds.filter(a => a.riesgo === "moderado" || a.riesgo === "debate").length;
  const nutriPts = hasNutri ? NUTRI_POINTS[grade] : 20;
  const novaPts = nova != null ? NOVA_POINTS[nova] : 15;
  const selloPts = Math.max(0, 20 - sellos.filter(s => s.id !== "edulcorantes").length * 5 - (sellos.some(s => s.id === "edulcorantes") ? 3 : 0));
  const addPts = Math.max(0, 10 - altos * 5 - mod * 2);
  const score = Math.round(nutriPts + novaPts + selloPts + addPts);
  const reasons = [];
  if (hasNutri) reasons.push("Nutri-Score " + grade.toUpperCase());
  if (nova != null) reasons.push(["", "NOVA 1, sin procesar", "NOVA 2, ingrediente", "NOVA 3, procesado", "NOVA 4, ultraprocesado"][nova]);
  if (sellos.length) reasons.push(sellos.length + (sellos.length === 1 ? " sello estimado" : " sellos estimados"));
  if (altos) reasons.push(altos + (altos === 1 ? " aditivo de precaución alta" : " aditivos de precaución alta"));
  const missing = [];
  if (!hasNutri) missing.push("Nutri-Score");
  if (nova == null) missing.push("NOVA");
  return { score, level: score >= 70 ? "verde" : score >= 45 ? "amarillo" : "rojo", reasons, missing };
}
const LEVEL_TEXT = {
  verde: { titulo: "Resultado favorable", desc: "El perfil nutricional y el grado de procesamiento son favorables." },
  amarillo: { titulo: "Resultado intermedio", desc: "Algunos indicadores son desfavorables. Se recomienda un consumo ocasional." },
  rojo: { titulo: "Resultado desfavorable", desc: "La mayoría de los indicadores son desfavorables. Se recomienda limitar su consumo." },
  nd: { titulo: "Datos insuficientes", desc: "Open Food Facts no tiene datos suficientes para calificarlo." }
};

/* Sanciones públicas asociadas a una marca/titular (coincidencia por nombre). */
function normName(v) { return String(v || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim(); }
function sancionesFor(name) {
  const t = " " + normName(name) + " ";
  if (t.trim().length < 3) return [];
  return SANCIONES.filter(s => s.empresas.some(e => t.includes(" " + e + " ")));
}

function companyScore(establecimientos, conteo) {
  let score = 60;
  const conceptos = [];
  for (const e of establecimientos || []) {
    const c = (e.concepto_sanitario_vigente || "").toUpperCase();
    if (!c) continue;
    conceptos.push(c);
    if (c.includes("DESFAVORABLE")) score -= 35;
    else if (c.includes("CONDICIONAD") || c.includes("REQUERIMIENTO")) score -= 15;
    else if (c.includes("FAVORABLE")) score += 12;
  }
  let vigentes = 0, vencidos = 0, cancelados = 0;
  for (const row of conteo || []) {
    const st = (row.estadoregistro || "").toUpperCase();
    const n = parseInt(row.total, 10) || 0;
    if (st.includes("VIGENTE")) vigentes += n;
    else if (st.includes("VENCIDO")) vencidos += n;
    else if (st.includes("CANCEL") || st.includes("SUSPEND")) cancelados += n;
  }
  if (vigentes > 0) score += Math.min(15, vigentes / 4);
  score -= cancelados * 10;
  if (vencidos > vigentes * 2 && vigentes < 3) score -= 12;
  score = Math.max(0, Math.min(100, Math.round(score)));
  return { score, conceptos, vigentes, vencidos, cancelados };
}

function scoreToRating(score, hasData) {
  if (!hasData || score == null) return { cls:"rating-sin-datos", label:"SIN DATOS", desc:"No hay establecimientos ni registros asociados en datos abiertos." };
  if (score >= 75) return { cls:"rating-favorable", label:"CONFIABLE", desc:"Conceptos sanitarios y registros vigentes favorables; sin alertas ni sanciones asociadas." };
  if (score >= 50) return { cls:"rating-condicionado", label:"OBSERVACIÓN", desc:"Hay resultados favorables y desfavorables. Revise el detalle." };
  return { cls:"rating-desfavorable", label:"PRECAUCIÓN", desc:"Predominan los resultados desfavorables en las fuentes públicas." };
}

/* ---------- Empresas: relevancia, registros vigentes y puntaje v2 ---------- */
const COMPANY_STOP = new Set(["sas","sa","bic","ltda","cia","y","de","la","el","los","las","del","en"]);
function nameTokens(v) { return normName(v).split(" ").filter(t => t.length > 1 && !COMPANY_STOP.has(t)); }
function tokensMatch(queryTokens, text) {
  const words = normName(text).split(" ");
  return queryTokens.length > 0 && queryTokens.every(t => words.some(w => w === t || (t.length >= 3 && w.startsWith(t))));
}
/* Establecimientos cuya razón social contiene TODAS las palabras buscadas; agrupados y ordenados por cercanía. */
function relevantEstablishments(query, ests) {
  const qt = nameTokens(query);
  if (!qt.length) return [];
  const groups = new Map();
  const seen = new Set();
  for (const e of ests || []) {
    const name = e.razon_social || "";
    if (!tokensMatch(qt, name)) continue;
    const sig = [normName(name), e.nit || "", normName(e.linea_subcateggoria_de), normName(e.municipio), normName(e.estado_del_establecimiento)].join("|");
    if (seen.has(sig)) continue;
    seen.add(sig);
    const key = normName(name);
    if (!groups.has(key)) {
      const words = key.split(" ");
      groups.set(key, { nombre: name, items: [], rank: words[0] === qt[0] ? 0 : words.includes(qt[0]) ? 1 : 2 });
    }
    groups.get(key).items.push(e);
  }
  return [...groups.values()].sort((a, b) => a.rank - b.rank || b.items.length - a.items.length || a.nombre.localeCompare(b.nombre));
}
const regState = r => String(r.estadoregistro || "").toUpperCase();
const regIsActive = r => regState(r).includes("VIGENTE");
const regIsCancelled = r => /CANCEL|SUSPEND/.test(regState(r));
const regKey = r => normName(r.titular) + "|" + normName(r.producto).slice(0, 48);
/* Quita duplicados y los registros vencidos que fueron renovados (hay uno vigente con el mismo número o producto/titular). */
function currentRegistros(rows) {
  rows = Array.isArray(rows) ? rows.filter(r => r && typeof r === "object") : [];
  const activeNumbers = new Set(), activeKeys = new Set();
  for (const r of rows) if (regIsActive(r)) { if (r.rsynso) activeNumbers.add(String(r.rsynso).trim().toUpperCase()); activeKeys.add(regKey(r)); }
  const seen = new Set(), actuales = [];
  let renovados = 0;
  for (const r of rows) {
    const rs = String(r.rsynso || "").trim().toUpperCase();
    const dup = [rs, regState(r), String(r.fechavencimiento || "").slice(0, 10), normName(r.producto)].join("|");
    if (seen.has(dup)) continue;
    seen.add(dup);
    if (!regIsActive(r) && !regIsCancelled(r) && ((rs && activeNumbers.has(rs)) || activeKeys.has(regKey(r)))) { renovados++; continue; }
    actuales.push(r);
  }
  const order = r => regIsActive(r) ? 0 : regIsCancelled(r) ? 2 : 1;
  actuales.sort((a, b) => order(a) - order(b) || String(b.fechavencimiento || "").localeCompare(String(a.fechavencimiento || "")));
  const vigentes = actuales.filter(regIsActive).length, cancelados = actuales.filter(regIsCancelled).length;
  return { actuales, renovados, vigentes, cancelados, vencidos: actuales.length - vigentes - cancelados, total: actuales.length };
}
/* Registros relevantes para la búsqueda (titular o producto) y vigentes. */
function relevantRegistros(query, rows) {
  const qt = nameTokens(query);
  return currentRegistros((rows || []).filter(r => tokensMatch(qt, r.titular || "") || tokensMatch(qt, r.producto || "")));
}
/* Puntaje v2 (0–100). Cada factor se explica; sin datos devuelve score null.
   Base 50 · concepto sanitario ±30 · registros ±20 (+5 por volumen) · cancelados −5 c/u (máx. 15)
   · alertas INVIMA que nombran a la empresa −6 c/u (máx. 18) · sanciones públicas −8 c/u (máx. 16). */
function companyAssessment({ establecimientos = [], registros = null, alertas = [], sanciones = [] } = {}) {
  const factors = [];
  const concepts = establecimientos.map(e => String(e.concepto_sanitario_vigente || "").toUpperCase()).filter(Boolean);
  const reg = registros && registros.total > 0 ? registros : null;
  const hasData = concepts.length > 0 || Boolean(reg);
  if (!hasData && !alertas.length && !sanciones.length) return { score: null, factors, hasData: false };
  let score = 50;
  if (concepts.length) {
    const fav = concepts.filter(c => c.includes("FAVORABLE") && !c.includes("DESFAVORABLE") && !c.includes("CONDICIONAD")).length;
    const des = concepts.filter(c => c.includes("DESFAVORABLE")).length;
    const cond = concepts.filter(c => c.includes("CONDICIONAD") || c.includes("REQUERIMIENTO")).length;
    const d = Math.round(Math.max(-30, Math.min(30, 30 * (fav - 1.5 * des - 0.5 * cond) / concepts.length)));
    score += d; factors.push({ label: `Concepto sanitario (${fav} favorable, ${cond} condicionado, ${des} desfavorable)`, delta: d });
  }
  if (reg) {
    const considered = reg.vigentes + reg.vencidos + reg.cancelados;
    const d = Math.round(20 * (reg.vigentes / considered - 0.5) * 2) + Math.min(5, Math.floor(reg.vigentes / 10));
    score += d; factors.push({ label: `Registros vigentes ${reg.vigentes} de ${considered}${reg.renovados ? ` (${reg.renovados} renovados no cuentan)` : ""}`, delta: d });
    if (reg.cancelados) { const c = -Math.min(15, reg.cancelados * 5); score += c; factors.push({ label: `${reg.cancelados} registro(s) cancelado(s) o suspendido(s)`, delta: c }); }
  }
  if (alertas.length) { const d = -Math.min(18, alertas.length * 6); score += d; factors.push({ label: `${alertas.length} alerta(s) del INVIMA que nombran a la empresa`, delta: d }); }
  if (sanciones.length) { const d = -Math.min(16, sanciones.length * 8); score += d; factors.push({ label: `${sanciones.length} antecedente(s) sancionatorio(s) público(s)`, delta: d }); }
  return { score: Math.max(0, Math.min(100, Math.round(score))), factors, hasData: true };
}

/* ---------------- Reportes ciudadanos (localStorage) ---------------- */
const REPORTS_KEY = "canastaclara_reportes_v1";
const REPORT_TYPES = [
  'Sin registro sanitario visible', 'Etiquetado engañoso o incompleto',
  'Sellos frontales ausentes/incorrectos', 'Producto vencido o en mal estado',
  'Publicidad dirigida a menores', 'Otro'
];
function cleanText(value, max) {
  return typeof value === 'string' ? value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim().slice(0, max) : '';
}
function validGTIN(code) {
  if (!/^(?:\d{8}|\d{12,14})$/.test(code)) return false;
  const digits = [...code].map(Number), check = digits.pop();
  const sum = digits.reverse().reduce((total,n,index) => total + n * (index % 2 === 0 ? 3 : 1), 0);
  return (10 - sum % 10) % 10 === check;
}
function evidenceFields(rep) {
  const code = cleanText(rep.code || '', 32);
  if (code && !validGTIN(code)) throw new Error('El código de barras no tiene una longitud o dígito de control válido.');
  const observado = cleanText(rep.observado || '', 20);
  if (observado && (!/^\d{4}-\d{2}-\d{2}$/.test(observado) || !Number.isFinite(Date.parse(observado)) || new Date(observado).toISOString().slice(0,10) !== observado || observado > new Date().toISOString().slice(0,10))) throw new Error('La fecha de observación no es válida o es posterior a hoy.');
  let evidencia = cleanText(rep.evidencia || '', 500);
  if (evidencia) {
    let url;
    try { url = new URL(evidencia); } catch { throw new Error('La evidencia debe ser un enlace HTTPS válido.'); }
    if (url.protocol !== 'https:' || url.username || url.password) throw new Error('La evidencia debe ser HTTPS sin credenciales.');
    evidencia = url.href;
  }
  return {code, observado, evidencia, lote:cleanText(rep.lote,80), lugar:cleanText(rep.lugar,200)};
}
function nutrientPercent(value, reference) {
  const v = Number(value), r = Number(reference);
  return Number.isFinite(v) && Number.isFinite(r) && r > 0 ? Math.max(0,Math.min(100,v / r * 100)) : 0;
}
function normalizeReport(rep) {
  if (!rep || typeof rep !== 'object' || Array.isArray(rep)) return null;
  const producto = cleanText(rep.producto, 120), empresa = cleanText(rep.empresa, 120);
  if (!producto || !empresa || !REPORT_TYPES.includes(rep.tipo) || !['baja','media','alta'].includes(rep.gravedad)) return null;
  return {producto, empresa, code:cleanText(rep.code,32), observado:cleanText(rep.observado,20), evidencia:cleanText(rep.evidencia,500), lote:cleanText(rep.lote,80), lugar:cleanText(rep.lugar,200), tipo:rep.tipo, gravedad:rep.gravedad, detalle:cleanText(rep.detalle, 2000),
    id:typeof rep.id === 'string' && /^[a-z0-9-]{1,64}$/i.test(rep.id) ? rep.id : '',
    fecha:typeof rep.fecha === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(rep.fecha) ? rep.fecha : ''};
}
const ReportsState = reactive({ version: 0 });
const Reports = {
  subscribe(fn, node) { return watch(ReportsState, fn, node); },
  _touch() { ReportsState.version++; },
  all() {
    try {
      const list = JSON.parse(localStorage.getItem(REPORTS_KEY) || "[]");
      return Array.isArray(list) ? list.map(normalizeReport).filter(Boolean) : [];
    }
    catch { return []; }
  },
  add(rep) {
    const evidence = evidenceFields(rep);
    rep = normalizeReport(rep);
    if (!rep) throw new Error('Revise el producto, la empresa, el tipo y la gravedad del reporte.');
    Object.assign(rep, evidence);
    const list = Reports.all();
    if (list.length >= 100) throw new Error('Se alcanzó el máximo de 100 reportes. Exporte una copia y elimine alguno para continuar.');
    rep.id = crypto.randomUUID();
    rep.fecha = new Date().toISOString().slice(0, 10);
    list.unshift(rep);
    localStorage.setItem(REPORTS_KEY, JSON.stringify(list));
    Reports._touch();
    return rep;
  },
  remove(id) {
    localStorage.setItem(REPORTS_KEY, JSON.stringify(Reports.all().filter(r => r.id !== id)));
    Reports._touch();
  },
  forCompany(name) {
    const t = cleanText(name, 120).toUpperCase();
    return Reports.all().filter(r => (r.empresa || "").toUpperCase().includes(t));
  },
  exportJSON() {
    const blob = new Blob([JSON.stringify(Reports.all(), null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "canastaclara_reportes.json";
    a.click();
    URL.revokeObjectURL(a.href);
  }
};

/* Comparador en memoria de sesión */
const CompareStore = reactive({ a: null, b: null });
const Catalog = reactive({ version: 0 });   // sube cuando llegan aditivos nuevos desde fuentes oficiales
if (typeof window !== "undefined" && window.addEventListener) {
  window.addEventListener("storage", e => { if (e.key === REPORTS_KEY) Reports._touch(); });
}

/* ---------------- Helpers de formato ---------------- */
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
const fmt = (v, d = 1) => (v == null || isNaN(v)) ? "—" : Number(v).toFixed(d).replace(/\.0$/, "");
const cap = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;

function toast(msg) {
  let el = document.querySelector(".toast");
  if (!el) { el = document.createElement("div"); el.className = "toast"; document.body.appendChild(el); }
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove("show"), 2600);
}
// URL escaping alone cannot restrict schemes or third-party tracking hosts.
function safeProductImage(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname === 'images.openfoodfacts.org' && !url.username && !url.password ? url.href : '';
  } catch { return ''; }
}
