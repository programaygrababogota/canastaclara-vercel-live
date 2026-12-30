/* =========================================================
   CanastaClara — enlaces dinámicos y plantillas de reporte
   · Investigación por componente: el código E y el nombre científico son intercambiables.
   · Fuentes oficiales por empresa y coincidencias con alertas INVIMA.
   · Quejas sanitizadas listas para los canales oficiales y kit de Open Food Facts.
   Solo definiciones. Todas las URLs salen de un registro fijo y se validan.
   ========================================================= */
"use strict";

/* ---------- utilidades ---------- */
function linkNorm(v) {
  return String(v == null ? "" : v).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}
function linkQuery(params) { return new URLSearchParams(params).toString(); }
/* Solo https, sin credenciales, host en la lista; puerto vacío o el 444 del formulario del INVIMA. */
function safeExternalUrl(value, hosts) {
  try {
    const u = new URL(value);
    const okPort = u.port === "" || (u.hostname === "sesuite.invima.gov.co" && u.port === "444");
    if (u.protocol !== "https:" || u.username || u.password || !okPort) return "";
    return hosts.includes(u.hostname) ? u.href : "";
  } catch { return ""; }
}

/* ---------- componentes: código E <-> nombre científico ---------- */
function resolveComponent(input) {
  const raw = String(input == null ? "" : input).replace(/[\u0000-\u001f\u007f<>]/g, "").trim().slice(0, 120);
  const out = { input: raw, code: null, scientific: null, spanish: null, terms: [], primary: raw };
  if (!raw) return out;
  const names = typeof SCIENCE_NAMES !== "undefined" ? SCIENCE_NAMES : {};
  const adds = typeof ADDITIVES !== "undefined" ? ADDITIVES : {};
  let code = null;
  const m = raw.match(/^e[\s-]*(\d{3,4}[a-z]{0,3})$/i);
  if (m) code = "e" + m[1].toLowerCase();
  else {
    const n = linkNorm(raw);
    for (const [k, v] of Object.entries(names)) if (linkNorm(v) === n) { code = k; break; }
    if (!code) for (const [k, a] of Object.entries(adds)) if (linkNorm(a.nombre) === n) { code = k; break; }
  }
  if (!code) { out.terms = [raw]; return out; }
  const base = code.replace(/[a-z]+$/, "");
  out.code = code;
  out.scientific = names[code] || names[base] || null;
  out.spanish = (adds[code] && adds[code].nombre) || null;
  const seen = new Set();
  out.terms = [out.scientific, out.spanish, code.toUpperCase()].filter(t => t && !seen.has(linkNorm(t)) && seen.add(linkNorm(t)));
  out.primary = out.scientific || out.spanish || code.toUpperCase();
  return out;
}

/* Registro de fuentes: agregar una fuente nueva es agregar un objeto aquí. */
const RESEARCH_SOURCES = [
  { id: "pubmed", label: "PubMed", kind: "Literatura", host: "pubmed.ncbi.nlm.nih.gov",
    build: r => "https://pubmed.ncbi.nlm.nih.gov/?" + linkQuery({ term: boolTerms(r) }) },
  { id: "europepmc", label: "Europe PMC", kind: "Literatura", host: "europepmc.org",
    build: r => "https://europepmc.org/search?" + linkQuery({ query: boolTerms(r) }) },
  { id: "sciencedirect", label: "ScienceDirect", kind: "Literatura", host: "www.sciencedirect.com",
    build: r => "https://www.sciencedirect.com/search?" + linkQuery({ qs: r.primary + " food safety" }) },
  { id: "doi", label: "Crossref (DOI)", kind: "Literatura", host: "search.crossref.org",
    build: r => "https://search.crossref.org/?" + linkQuery({ q: r.primary + " food safety" }) },
  { id: "efsa", label: "EFSA Journal", kind: "Evaluación oficial", host: "efsa.onlinelibrary.wiley.com",
    build: r => "https://efsa.onlinelibrary.wiley.com/action/doSearch?" + linkQuery({ AllField: r.primary }) },
  { id: "pubchem", label: "PubChem", kind: "Química", host: "pubchem.ncbi.nlm.nih.gov",
    build: r => "https://pubchem.ncbi.nlm.nih.gov/#query=" + encodeURIComponent(r.primary) },
  { id: "invima", label: "Sala Especializada del INVIMA", kind: "Colombia", host: "www.invima.gov.co",
    build: () => "https://www.invima.gov.co/productos-vigilados/alimentos/sala-especializada" },
  { id: "openfoodtox", label: "EFSA OpenFoodTox", kind: "Evaluación oficial", host: "www.efsa.europa.eu",
    build: () => "https://www.efsa.europa.eu/en/data-report/chemical-hazards-database-openfoodtox" },
  { id: "ue", label: "Base de aditivos de la Unión Europea", kind: "Unión Europea", host: "food.ec.europa.eu",
    build: () => "https://food.ec.europa.eu/food-safety/food-improvement-agents/additives/database_en" }
];
function boolTerms(r) {
  return "(" + r.terms.map(t => '"' + t.replace(/["\\]/g, "") + '"').join(" OR ") + ")";
}
function researchLinks(input, sources) {
  const r = resolveComponent(input);
  if (!r.primary) return [];
  return (sources || RESEARCH_SOURCES).flatMap(s => {
    const url = safeExternalUrl(s.build(r), [s.host]);
    return url ? [{ id: s.id, label: s.label, kind: s.kind, url, query: r.primary }] : [];
  });
}

/* ---------- empresas: fuentes oficiales y alertas ---------- */
const COMPANY_SOURCES = [
  { id: "invima-alertas", label: "Alertas sanitarias INVIMA", kind: "Alertas", url: "https://www.invima.gov.co/alertas-sanitarias" },
  { id: "invima-rs", label: "Registros sanitarios (datos.gov.co)", kind: "Registros", url: "https://www.datos.gov.co/d/ui32-p9f2" },
  { id: "invima-est", label: "Establecimientos vigilados", kind: "Inspección", url: "https://www.datos.gov.co/d/uhs6-qp53" },
  { id: "sic", label: "Superintendencia de Industria y Comercio", kind: "Sanciones", url: "https://www.sic.gov.co/tema/proteccion-del-consumidor" },
  { id: "rama", label: "Rama Judicial, consulta de procesos", kind: "Procesos", url: "https://consultaprocesos.ramajudicial.gov.co/" },
  { id: "rues", label: "Registro Único Empresarial y Social", kind: "Registro", url: "https://www.rues.org.co/" }
];
const COMPANY_HOSTS = ["www.invima.gov.co", "www.datos.gov.co", "www.sic.gov.co", "consultaprocesos.ramajudicial.gov.co", "www.rues.org.co"];
function companyLinks() {
  return COMPANY_SOURCES.flatMap(s => { const url = safeExternalUrl(s.url, COMPANY_HOSTS); return url ? [{ ...s, url }] : []; });
}
const NAME_STOP = new Set(["sas", "sa", "bic", "ltda", "cia", "y", "de", "la", "el", "los", "las", "productos", "producto", "alimentos", "alimenticios", "industria", "industrias", "colombia", "colombiana", "comercial", "empresa", "grupo", "hijos", "limitada", "sociedad", "anonima", "del", "en"]);
function companyKeywords(name) {
  const all = linkNorm(name).split(" ").filter(t => t.length >= 3);
  const sig = all.filter(t => !NAME_STOP.has(t));
  return sig.length ? sig : all;
}
/* Alertas cuyo título o resumen nombra a la empresa (palabra completa). La coincidencia debe confirmarse en la alerta. */
function matchAlerts(items, names) {
  const keys = [...new Set((names || []).flatMap(companyKeywords))].filter(k => k.length >= 4);
  if (!keys.length) return [];
  return (items || []).filter(it => {
    const hay = " " + linkNorm((it.title || "") + " " + (it.summary || "")) + " ";
    return keys.some(k => hay.includes(" " + k + " "));
  });
}

/* ---------- reportes: opciones sugeridas, canales y quejas sanitizadas ---------- */
const OFFICIAL_CHANNELS = {
  invima: [
    { label: "Formulario PQRSDF del INVIMA", url: "https://sesuite.invima.gov.co:444/Pqrsd/peticiones/solicitud", host: "sesuite.invima.gov.co" },
    { label: "Canales de atención del INVIMA", url: "https://www.invima.gov.co/atencion-al-ciudadano", host: "www.invima.gov.co" }
  ],
  sic: [{ label: "Superintendencia de Industria y Comercio", url: "https://www.sic.gov.co/tema/proteccion-del-consumidor", host: "www.sic.gov.co" }]
};
const REPORT_OPTIONS = [
  { id: "sin-registro", tipo: "Sin registro sanitario visible", titulo: "Sin registro sanitario", destino: ["invima"], gravedad: "alta",
    pista: "El empaque no muestra el número de registro, permiso o notificación sanitaria.", pasos: ["Foto del empaque completo", "Foto del lugar donde debería ir el registro", "Código de barras y lote"] },
  { id: "etiqueta", tipo: "Etiquetado engañoso o incompleto", titulo: "Etiqueta engañosa", destino: ["sic", "invima"], gravedad: "media",
    pista: "La información del frente no coincide con la tabla nutricional o la lista de ingredientes.", pasos: ["Foto del frente y de la tabla nutricional", "Texto exacto que se considera engañoso", "Precio y establecimiento de compra"] },
  { id: "sellos", tipo: "Sellos frontales ausentes/incorrectos", titulo: "Sellos incorrectos", destino: ["invima"], gravedad: "media",
    pista: "Falta un sello de advertencia o aparece uno que no corresponde, según la Resolución 2492 de 2022.", pasos: ["Foto del frente", "Foto de la tabla nutricional", "Código de barras"] },
  { id: "vencido", tipo: "Producto vencido o en mal estado", titulo: "Vencido o en mal estado", destino: ["invima"], gravedad: "alta",
    pista: "El producto está vencido, abierto, inflado o con olor anormal. Si le causó malestar, solicite atención médica.", pasos: ["Foto de la fecha y el lote", "Foto del estado del producto", "Empaque y factura originales"] },
  { id: "menores", tipo: "Publicidad dirigida a menores", titulo: "Publicidad a menores", destino: ["sic"], gravedad: "media",
    pista: "Personajes, obsequios o mensajes dirigidos a niños en productos con sellos de advertencia.", pasos: ["Captura de pantalla o fotografía del anuncio", "Fecha y medio en que se publicó", "Producto y marca"] },
  { id: "otro", tipo: "Otro", titulo: "Otro hallazgo", destino: ["invima", "sic"], gravedad: "baja",
    pista: "Situación que no corresponde a las opciones anteriores.", pasos: ["Descripción de lo observado y del lugar", "Evidencia pública, si está disponible"] }
];
const ZERO_WIDTH = /[\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g;
/* Campo de texto: sin control, sin marcado, sin direcciones de correo ni teléfonos (datos personales). */
function complaintText(value, max, multiline) {
  let t = typeof value === "string" ? value.slice(0, 4000).normalize("NFC") : "";
  t = t.replace(ZERO_WIDTH, "").replace(/[<>]/g, "");
  t = multiline ? t.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").replace(/\r\n?/g, "\n").replace(/\n{3,}/g, "\n\n")
                : t.replace(/[\u0000-\u001f\u007f]/g, " ");
  t = t.replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, "[correo omitido]")
       .replace(/\+\d{1,3}[\s.-]?\d[\d\s.-]{6,12}\d/g, "[teléfono omitido]")
       .replace(/\b(?:3\d{2}|60\d)[\s.-]?\d{3}[\s.-]?\d{4}\b/g, "[teléfono omitido]");
  t = multiline ? t.split("\n").map(l => l.replace(/[ \t]+/g, " ").trim()).join("\n").trim() : t.replace(/\s+/g, " ").trim();
  return t.slice(0, max);
}
function complaintUrl(value) {
  try {
    const u = new URL(String(value || ""));
    return u.protocol === "https:" && !u.username && !u.password && u.href.length <= 500 ? u.href : "";
  } catch { return ""; }
}
function gtinText(value) {
  const code = String(value || "").replace(/\s/g, "");
  if (!code) return "";
  if (!/^\d{8,14}$/.test(code)) return "";
  if (typeof validGTIN === "function" && !validGTIN(code)) return "";
  return code;
}
function complaintChannels(option) {
  const dest = (option && option.destino) || [];
  return dest.flatMap(d => (OFFICIAL_CHANNELS[d] || []).flatMap(c => {
    const url = safeExternalUrl(c.url, [c.host]);
    return url ? [{ label: c.label, url, entidad: d }] : [];
  }));
}
function buildComplaint(report, option) {
  const r = report || {};
  const lines = [
    "Asunto: " + complaintText((option && option.titulo) || r.tipo || "Hallazgo en alimento empacado", 100),
    "",
    "Respetados señores:",
    "Reporto una presunta irregularidad en un alimento empacado para que verifiquen el caso según su competencia.",
    "",
    "Producto: " + (complaintText(r.producto, 120) || "No indicado"),
    "Marca o empresa: " + (complaintText(r.empresa, 120) || "No indicada"),
    "Tipo de hallazgo: " + (complaintText(r.tipo, 80) || "No indicado")
  ];
  const code = gtinText(r.code), lote = complaintText(r.lote, 80), fecha = complaintText(r.observado, 10), lugar = complaintText(r.lugar, 200);
  if (code) lines.push("Código de barras: " + code);
  if (lote) lines.push("Lote: " + lote);
  if (/^\d{4}-\d{2}-\d{2}$/.test(fecha)) lines.push("Fecha de observación: " + fecha);
  if (lugar) lines.push("Lugar o comercio: " + lugar);
  const detalle = complaintText(r.detalle, 1500, true);
  if (detalle) lines.push("", "Descripción:", detalle);
  const ev = complaintUrl(r.evidencia);
  if (ev) lines.push("", "Evidencia (enlace público): " + ev);
  lines.push("", "Información aportada por un ciudadano y no verificada. Quedo atento a su respuesta.");
  return lines.join("\n").slice(0, 3000);
}

/* ---------- Open Food Facts: kit para contribuir con la cuenta propia ---------- */
/* Ficha original de un producto. Solo dígitos: el código llega desde la dirección de la página. */
function offProductUrl(code) {
  const c = String(code == null ? "" : code);
  return /^\d{8,14}$/.test(c) ? "https://world.openfoodfacts.org/product/" + c : "";
}
function offKit(input) {
  const f = input || {};
  const raw = String(f.code || "").replace(/\s/g, "");
  const errors = [];
  let code = "";
  if (raw) { code = gtinText(raw); if (!code) errors.push("El código de barras no es válido."); }
  const nombre = complaintText(f.nombre, 120), marca = complaintText(f.marca, 120), cantidad = complaintText(f.cantidad, 40), ingredientes = complaintText(f.ingredientes, 1500, true);
  if (!nombre && !raw) errors.push("Indique al menos el nombre o el código de barras.");
  const lines = ["Datos para Open Food Facts:"];
  if (code) lines.push("Código de barras: " + code);
  if (nombre) lines.push("Nombre del producto: " + nombre);
  if (marca) lines.push("Marca: " + marca);
  if (cantidad) lines.push("Cantidad: " + cantidad);
  lines.push("País de venta: Colombia");
  if (ingredientes) lines.push("Ingredientes (tal como en el empaque):", ingredientes);
  const links = [];
  if (code) links.push({ label: "Ver o editar este producto", url: offProductUrl(code) });
  links.push({ label: "Abrir Open Food Facts", url: "https://world.openfoodfacts.org/" });
  return { ok: errors.length === 0, errors, code, text: lines.join("\n"), links: links.filter(l => safeExternalUrl(l.url, ["world.openfoodfacts.org"])) };
}
