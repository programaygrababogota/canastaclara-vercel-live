/* =========================================================
   CanastaClara — vistas (SPA con hash routing)
   Solo definiciones: nada se ejecuta al cargar el archivo.
   Los componentes se actualizan solos con reactive()/watch() (api.js).
   ========================================================= */
"use strict";

const Views = {};

/* ---------- componentes compartidos ---------- */
function nutriscoreBadge(g) {
  if (typeof g !== 'string' || !/^[a-e]$/i.test(g)) return '<span class="badge na">Nutri-Score sin dato</span>';
  return `<span class="badge ${g.toLowerCase()}">Nutri-Score ${g.toUpperCase()}</span>`;
}
function novaBadge(n) {
  if (![1, 2, 3, 4].includes(n)) return '<span class="badge na">NOVA sin dato</span>';
  const names = { 1:"NOVA 1, sin procesar", 2:"NOVA 2, ingrediente", 3:"NOVA 3, procesado", 4:"NOVA 4, ultraprocesado" };
  return `<span class="badge nova n${n}">${names[n]}</span>`;
}
function productCard(p) {
  const img = safeProductImage(p.image_front_small_url)
    ? `<img src="${esc(safeProductImage(p.image_front_small_url))}" alt="" loading="lazy" decoding="async">`
    : `<span class="no-img">Sin foto</span>`;
  const sc = productScore(p);
  return `<a class="pcard" href="#/producto/${esc(p.code)}" aria-label="${esc(p.product_name || "Producto")}: ${esc(LEVEL_TEXT[sc.level].titulo)}">
    <div class="pcard-img">${img}</div>
    <div class="pcard-name">${esc(p.product_name || "Sin nombre")}</div>
    <div class="pcard-brand">${esc((p.brands || "Marca no registrada").split(",")[0])}${p.quantity ? ", " + esc(p.quantity) : ""}</div>
    <div class="pcard-badges"><span class="badge"><i class="dot ${sc.level}"></i>${sc.score == null ? "Sin datos" : sc.score + "/100"}</span>${nutriscoreBadge(p.nutriscore_grade)}</div>
  </a>`;
}
function skeletonCards(n = 8, cls = "") {
  return `<div class="grid">${Array.from({ length: n }, () => `<div class="skeleton ${cls}"></div>`).join("")}</div>`;
}
/* Botón del lector de códigos de barras (js/scanner.js). */
function scanButton(target) {
  return `<button class="scan-btn" type="button" data-scan="${esc(target)}" aria-label="Escanear código de barras" title="Escanear código de barras"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8V5a2 2 0 0 1 2-2h3M16 3h3a2 2 0 0 1 2 2v3M21 16v3a2 2 0 0 1-2 2h-3M8 21H5a2 2 0 0 1-2-2v-3M7.5 8v8M10.5 8v8M13.5 8v8M16.5 8v8"/></svg><span>Escanear</span></button>`;
}
function errorBox(msg, hint) {
  return `<div class="error-box"><b>No se pudo cargar.</b> ${esc(msg)}<br>
    <span class="muted">${esc(hint || "Revise su conexión e inténtelo de nuevo.")}</span></div>`;
}
function emptyState(titulo, texto) {
  return `<div class="empty"><h4>${esc(titulo)}</h4><p>${esc(texto)}</p></div>`;
}
function riskChip(a) {
  return `<a class="ing r-${esc(a.riesgo)}" href="#/componentes/${esc(a.key)}" title="${esc(RISK_LABEL[a.riesgo] || "Sin clasificar")}">${esc(a.nombre)} (${esc(a.codigo)})</a>`;
}
const RISK_LEGEND = '<div class="legend"><span><i class="l-bajo"></i>Bajo</span><span><i class="l-mod"></i>Moderado o en debate</span><span><i class="l-alto"></i>Alta precaución</span><span><i class="l-na"></i>Sin clasificar</span></div>';
function verdictCard(sc, mini) {
  const t = LEVEL_TEXT[sc.level];
  return `<div class="verdict ${sc.level}${mini ? " mini" : ""}" role="group" aria-label="Semáforo: ${esc(t.titulo)}">
    <div class="verdict-dial"><div><b>${sc.score == null ? "—" : sc.score}</b><small>de 100</small></div></div>
    <div><h3>${esc(t.titulo)}</h3>${mini ? "" : `<p>${esc(t.desc)}</p>`}
      <div class="reasons">${sc.reasons.map(r => `<span class="badge">${esc(r)}</span>`).join("")}${sc.missing.length ? `<span class="badge na">Falta: ${esc(sc.missing.join(", "))}</span>` : ""}</div></div>
  </div>`;
}
function sealHTML(s) {
  const m = s.sello.match(/^(EXCESO EN|CONTIENE) (.+)$/);
  const word = m ? m[2] : s.sello;
  return `<div class="seal${word.length > 10 ? " long" : ""}" role="img" aria-label="${esc(s.sello)}"><small>${esc(m ? m[1] : "")}</small><b>${esc(word)}</b></div>`;
}
function registrosTable(rows, max) {
  return `<div class="tbl-wrap"><table class="tbl">
    <thead><tr><th>Producto</th><th>Registro</th><th>Estado</th><th>Titular</th><th>Vence</th></tr></thead>
    <tbody>${rows.slice(0, max).map(r => `<tr>
      <td>${esc(cap((r.producto || "").toLowerCase()))}</td>
      <td class="mono">${esc(r.rsynso || "—")}</td>
      <td>${/vigente/i.test(r.estadoregistro || "") ? '<span class="badge ok">Vigente</span>' : '<span class="badge danger">' + esc(r.estadoregistro || "?") + "</span>"}</td>
      <td>${esc(r.titular || "—")}</td>
      <td class="mono">${esc((r.fechavencimiento || "").slice(0, 10) || "—")}</td></tr>`).join("")}</tbody></table></div>`;
}
function sancionesHTML(name) {
  const list = sancionesFor(name);
  if (!list.length) return "";
  return list.map(s => `<div class="sanction">
    <h5>Antecedente público: ${esc(s.autoridad)}, ${esc(s.ref)}</h5>
    <p>${esc(s.tema)}. ${esc(s.monto)}.</p>
    <p class="meta">${esc(s.estado)} Coincidencia por nombre; verifique en la fuente. <a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">Ver fuente ↗</a></p></div>`).join("");
}
function conceptoBadge(c) {
  const t = (c || "").toUpperCase();
  if (!t) return '<span class="badge na">Sin concepto</span>';
  if (t.includes("DESFAVORABLE")) return `<span class="badge danger">${esc(c)}</span>`;
  if (t.includes("CONDICIONAD") || t.includes("REQUERIMIENTO")) return `<span class="badge warn">${esc(c)}</span>`;
  if (t.includes("FAVORABLE")) return `<span class="badge ok">${esc(c)}</span>`;
  return `<span class="badge na">${esc(c)}</span>`;
}

/* Enlaces de investigación: el código E y el nombre científico son intercambiables (links.js). */
function researchLinksHTML(term, title) {
  const links = researchLinks(term);
  if (!links.length) return "";
  const r = resolveComponent(term);
  const alias = [r.code && r.code.toUpperCase(), r.scientific, r.spanish].filter(Boolean);
  return `<div class="research-links"><h3>${esc(title || "Buscar en fuentes")}</h3>
    ${alias.length > 1 ? `<p class="field-hint">Se busca por: ${esc(alias.join(", "))}</p>` : ""}
    <div class="ext-links">${links.map(l => `<a class="ext-link" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer" title="${esc(l.kind)}">${esc(l.label)} ↗</a>`).join("")}</div></div>`;
}

/* Expediente de empresa: registros vigentes (sin renovados), alertas, sanciones y puntaje v2. */
async function companyIntel(name, preset) {
  const tokens = nameTokens(name);
  const first = tokens[0] || name;
  const [ests, rows, news] = await Promise.all([
    preset && preset.ests ? preset.ests : INVIMA.establecimientos(first, 120).catch(() => []),
    preset && preset.rows ? preset.rows : INVIMA.registrosPorTitular(name, 120).catch(() => []),
    preset && preset.news !== undefined ? preset.news : loadOfficial("news").catch(() => null)
  ]);
  return buildIntel(name, ests, rows, news);
}
function buildIntel(name, ests, rows, news) {
  const own = nameTokens(name).slice(0, 2);
  const groups = relevantEstablishments(own.join(" "), ests);
  const establecimientos = groups.flatMap(g => g.items);
  const registros = currentRegistros((rows || []).filter(r => tokensMatch(own, r.titular || "")));
  const feed = ((news && news.sources) || []).find(x => x.id === "alerts");
  const alertas = matchAlerts(feed && feed.items, [name]);
  const sanciones = sancionesFor(name);
  const assessment = companyAssessment({ establecimientos, registros, alertas, sanciones });
  return { name, establecimientos, registros, alertas, sanciones, assessment, alertsChecked: Boolean(feed && feed.items) };
}
function companyIntelHTML(intel) {
  const a = intel.assessment, rating = scoreToRating(a.score, a.hasData || a.score != null);
  const reg = intel.registros;
  return `<div class="rating-badge ${rating.cls}"><span class="dot"></span>${rating.label}${a.score != null ? ", " + a.score + "/100" : ""}</div>
    <p class="muted" style="margin:8px 0">${esc(rating.desc)}</p>
    ${sancionesHTML(intel.name)}
    ${intel.alertas.length ? `<div class="sanction"><h5>Alertas del INVIMA que nombran a la empresa</h5>${intel.alertas.slice(0, 4).map(x => `<p><a href="${esc(officialUrl(x.url) || "#")}" target="_blank" rel="noopener noreferrer">${esc(x.title)} ↗</a><br><span class="meta">${esc(timeLabel(x.publishedAt))}. Coincidencia por nombre; consulte en la alerta el producto y el lote.</span></p>`).join("")}</div>` : ""}
    <details><summary>Detalle del puntaje</summary>
      ${a.factors.length ? `<ul class="factors">${a.factors.map(f => `<li><b class="${f.delta < 0 ? "neg" : "pos"}">${f.delta > 0 ? "+" : ""}${f.delta}</b> ${esc(f.label)}</li>`).join("")}</ul>` : '<p class="muted">Sin datos suficientes para puntuar.</p>'}
      <p class="field-hint">El puntaje inicial es 50. Los registros vencidos que ya fueron renovados no se tienen en cuenta. ${intel.alertsChecked ? "Alertas revisadas en el listado reciente del INVIMA." : "No se pudo revisar el listado de alertas."} <a href="#/guia">Cómo se calcula</a></p>
    </details>
    ${reg && reg.total ? `<details><summary>Registros INVIMA vigentes (${reg.vigentes}${reg.vencidos ? `, ${reg.vencidos} vencidos sin renovar` : ""}${reg.cancelados ? `, ${reg.cancelados} cancelados` : ""})</summary>${registrosTable(reg.actuales, 12)}${reg.renovados ? `<p class="field-hint">${reg.renovados} registro(s) vencido(s) ya renovado(s) no se muestran.</p>` : ""}</details>` : ""}
    <details><summary>Otras fuentes de verificación</summary><div class="ext-links">${companyLinks().map(l => `<a class="ext-link" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer" title="${esc(l.kind)}">${esc(l.label)} ↗</a>`).join("")}</div>
      <p class="field-hint">Busque «${esc(intel.name)}» en cada fuente. Los procesos judiciales no se consultan desde CanastaClara; revíselos en la página de la Rama Judicial.</p></details>`;
}

/* ---------- INICIO ---------- */
Views.home = async function (el) {
  el.innerHTML = `
  <section class="hero">
    <h1>Consulta de alimentos empacados</h1>
    <p class="lede">Escriba el nombre o la marca de un producto, o escanee su código de barras, para ver su semáforo, sus sellos de advertencia, sus aditivos y los datos de la empresa.</p>
    <form class="search-box" id="homeSearch" role="search">
      <input type="search" name="q" placeholder="Producto, marca o código" autocomplete="off" aria-label="Buscar producto">
      ${scanButton("producto")}
      <button class="btn btn-primary" type="submit">Buscar</button>
    </form>
    <div class="quick-chips" id="quickCats"></div>
  </section>

  <div class="stat-strip">
    <div class="stat"><b class="c-mint" id="statOff">…</b><span>snacks registrados en Colombia</span></div>
    <div class="stat"><b class="c-amber" id="statAdd">${Object.keys(ADDITIVES).length}</b><span>aditivos en el catálogo</span></div>
    <div class="stat"><b class="c-cyan" id="statReports">0</b><span>reportes guardados</span></div>
  </div>

  <div class="section-label">Funciones principales</div>
  <div class="steps">
    <a class="step" href="#/buscar"><h3>Buscar un producto</h3><p>Semáforo de 0 a 100, sellos, nutrientes y aditivos.</p></a>
    <a class="step" href="#/comparar"><h3>Comparar dos productos</h3><p>Puntaje, sellos y nutrientes en una misma tabla.</p></a>
    <a class="step" href="#/empresas"><h3>Consultar una empresa</h3><p>Registros del INVIMA, alertas y sanciones públicas.</p></a>
  </div>`;

  const qc = document.getElementById("quickCats");
  qc.innerHTML = QUICK_CATEGORIES.slice(0, 8).map(c => `<button class="chip" data-tag="${esc(c.tag)}">${esc(c.label)}</button>`).join("");
  qc.addEventListener("click", e => {
    const b = e.target.closest("[data-tag]");
    if (b) location.hash = "#/buscar?cat=" + encodeURIComponent(b.dataset.tag) + "&label=" + encodeURIComponent(b.textContent);
  });
  document.getElementById("homeSearch").addEventListener("submit", e => {
    e.preventDefault();
    const q = e.target.q.value.trim();
    if (q) location.hash = "#/buscar?q=" + encodeURIComponent(q);
  });

  const reportsEl = document.getElementById("statReports"), addEl = document.getElementById("statAdd");
  const paint = () => { reportsEl.textContent = Reports.all().length; addEl.textContent = Object.keys(ADDITIVES).length; };
  paint();
  Reports.subscribe(paint, el);
  watch(Catalog, paint, el);

  OFF.byCategory("en:snacks", { pageSize: 1 }).then(d => {
    const s = document.getElementById("statOff");
    if (s) s.textContent = d.count ? d.count.toLocaleString("es-CO") : "—";
  }).catch(() => { const s = document.getElementById("statOff"); if (s) s.textContent = "—"; });
};

/* ---------- BUSCAR ---------- */
Views.buscar = async function (el, params) {
  const q = params.get("q") || "";
  const cat = params.get("cat") || "";
  const label = params.get("label") || "";
  let page = parseInt(params.get("page") || "1", 10);
  // Estado reactivo: los filtros de Nutri-Score/NOVA se aplican sin volver a pedir datos.
  const st = reactive({ colombiaOnly: params.get("co") !== "0", nutriscore: "", nova: "", items: null, count: 0, pageSize: 24 });

  el.innerHTML = `
  <h1 class="page-title">${cat ? esc(label) : (q ? "Resultados para «" + esc(q) + "»" : "Buscar productos")}</h1>
  <form class="search-box" id="searchForm" role="search">
    <input type="search" name="q" value="${esc(q)}" placeholder="Ejemplo: papas limón, leche entera, 7702001" autocomplete="off" aria-label="Buscar producto">
    ${scanButton("producto")}
    <button class="btn btn-primary" type="submit">Buscar</button>
  </form>
  <div class="filters" role="group" aria-label="Filtros">
    <button class="chip" data-f="co">Solo Colombia</button>
    ${["a","b","c","d","e"].map(g => `<button class="chip" data-f="ns" data-v="${g}">Nutri ${g.toUpperCase()}</button>`).join("")}
    <button class="chip" data-f="nova" data-v="4">Ultraprocesados</button>
    <button class="chip" data-f="nova" data-v="1">Sin procesar</button>
  </div>
  <div id="results" aria-live="polite">${q || cat ? "" : '<p class="muted">Escriba el nombre de un producto o seleccione una categoría en la página de inicio.</p>'}</div>
  <aside class="off-cta" id="offCta" hidden>
    <div><b>El producto no aparece</b><br><span class="muted">Puede agregarlo a Open Food Facts con su cuenta. Aparecerá en la búsqueda cuando esa base se actualice.</span></div>
    <div class="ext-links"><a class="btn btn-primary btn-sm" id="offCtaKit" href="#/reportar">Preparar datos</a><a class="btn btn-ghost btn-sm" href="https://world.openfoodfacts.org/" target="_blank" rel="noopener noreferrer">Abrir Open Food Facts ↗</a></div>
  </aside>
  <div class="pager" id="pager" hidden>
    <button class="btn btn-ghost" id="pgPrev">Anterior</button>
    <span class="pg-info" id="pgInfo"></span>
    <button class="btn btn-ghost" id="pgNext">Siguiente</button>
  </div>`;

  const resultsEl = document.getElementById("results");
  const pager = document.getElementById("pager");

  function paintFilters() {
    el.querySelector('[data-f="co"]').classList.toggle("active", st.colombiaOnly);
    el.querySelectorAll('[data-f="ns"]').forEach(x => x.classList.toggle("active", x.dataset.v === st.nutriscore));
    el.querySelectorAll('[data-f="nova"]').forEach(x => x.classList.toggle("active", x.dataset.v === st.nova));
  }
  function paintList() {
    if (!st.items) return;
    const list = st.items.filter(p => (!st.nutriscore || (p.nutriscore_grade || "") === st.nutriscore) && (!st.nova || String(p.nova_group || "") === st.nova));
    if (!list.length) {
      resultsEl.innerHTML = emptyState("Sin resultados", st.items.length ? "Ningún producto de esta página cumple los filtros seleccionados." : "Use otro término o desactive el filtro «Solo Colombia».");
    } else {
      resultsEl.innerHTML = `<p class="muted">${list.length} de ${st.items.length} en esta página, ${st.count.toLocaleString("es-CO")} en total</p><div class="grid">${list.map(productCard).join("")}</div>`;
    }
    document.getElementById("offCta").hidden = false;
    document.getElementById("offCtaKit").href = "#/reportar?off=1" + (q ? "&producto=" + encodeURIComponent(q.slice(0, 120)) : "");
    pager.hidden = st.count <= st.pageSize;
    document.getElementById("pgInfo").textContent = "Página " + page + " de " + Math.max(1, Math.ceil(Math.min(st.count, 2400) / st.pageSize));
  }
  async function run() {
    resultsEl.innerHTML = skeletonCards(8, "tall");
    pager.hidden = true;
    document.getElementById("offCta").hidden = true;
    try {
      if (q && /^\d{8,13}$/.test(q)) {
        const p = await OFF.product(q);
        if (p) { location.hash = "#/producto/" + q; return; }
      }
      const d = cat ? await OFF.byCategory(cat, { page, colombiaOnly: st.colombiaOnly })
                    : await OFF.search(q, { page, colombiaOnly: st.colombiaOnly });
      st.count = d.count; st.pageSize = d.pageSize || 24;
      st.items = d.products;
    } catch (err) {
      st.items = null;
      resultsEl.innerHTML = errorBox(err.message, "Open Food Facts no respondió. Repita la consulta en unos segundos.");
    }
  }
  watch(st, key => {
    if (key === "colombiaOnly") { page = 1; if (q || cat) run(); }
    paintFilters();
    if (key === "items" || key === "nutriscore" || key === "nova") paintList();
  }, el);

  document.getElementById("searchForm").addEventListener("submit", e => {
    e.preventDefault();
    location.hash = "#/buscar?q=" + encodeURIComponent(e.target.q.value.trim()) + (st.colombiaOnly ? "" : "&co=0");
  });
  el.querySelector(".filters").addEventListener("click", e => {
    const b = e.target.closest("[data-f]");
    if (!b) return;
    if (b.dataset.f === "co") st.colombiaOnly = !st.colombiaOnly;
    else if (b.dataset.f === "ns") st.nutriscore = st.nutriscore === b.dataset.v ? "" : b.dataset.v;
    else st.nova = st.nova === b.dataset.v ? "" : b.dataset.v;
  });
  document.getElementById("pgPrev").addEventListener("click", () => { if (page > 1) { page--; run(); } });
  document.getElementById("pgNext").addEventListener("click", () => { page++; run(); });

  paintFilters();
  if (q || cat) await run();
};

/* ---------- FICHA DE PRODUCTO ---------- */
const NUTRI_ROWS = [
  ["energy-kcal_100g", "Energía", "kcal", 400],
  ["fat_100g", "Grasas totales", "g", 20],
  ["saturated-fat_100g", "Grasas saturadas", "g", 5],
  ["trans-fat_100g", "Grasas trans", "g", 1],
  ["carbohydrates_100g", "Carbohidratos", "g", 60],
  ["sugars_100g", "Azúcares", "g", 22.5],
  ["fiber_100g", "Fibra", "g", 6, true],
  ["proteins_100g", "Proteínas", "g", 10, true],
  ["salt_100g", "Sal", "g", 1.25],
  ["sodium_100g", "Sodio", "mg", 500, false, 1000]
];

Views.producto = async function (el, code) {
  el.innerHTML = `<a class="crumb" href="#/buscar">Volver a Buscar</a><div class="skeleton tall"></div>`;
  let p;
  try { p = await OFF.product(code); }
  catch (err) { el.innerHTML = errorBox(err.message); return; }
  if (!el.isConnected) return;
  if (!p) {
    el.innerHTML = emptyState("Producto no encontrado", "El código " + code + " no está en Open Food Facts. Puede agregarlo con su cuenta.") +
      `<div class="empty-actions">${/^\d{8,14}$/.test(code || "") ? `<a class="btn btn-primary" href="#/reportar?off=1&code=${esc(code)}">Preparar datos</a>` : ""}<button class="btn btn-ghost" type="button" data-scan="producto">Escanear otro código</button><a class="btn btn-ghost" href="#/buscar">Volver a la búsqueda</a></div>`;
    return;
  }

  const n = p.nutriments || {};
  const additives = extractAdditives(p);
  const ingredients = extractIngredients(p);
  const sellos = computeSellos(p);
  const score = productScore(p);
  const allergens = (p.allergens_tags || []).map(a => a.replace(/^en:/, "").replace(/-/g, " "));
  const brand = (p.brands || "").split(",")[0].trim();
  const applied = sellos.filter(s => s.aplica === true);
  const unknown = sellos.filter(s => s.aplica === null).length;

  const nutriRows = NUTRI_ROWS.map(([key, label, un, ref, good, factor]) => {
    let v = n[key];
    if (v == null) return `<tr><td>${label}</td><td class="num muted">—</td><td></td></tr>`;
    if (factor) v = v * factor;
    const pct = nutrientPercent(v, ref);
    const over = !good && v >= ref;
    return `<tr class="${over ? "row-flag" : ""}"><td>${label}</td><td class="num">${fmt(v)} ${un}</td>
      <td><div class="nbar ${good ? "good" : over ? "flag" : ""}" role="meter" aria-label="Nivel de ${esc(label)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(pct)}"><i style="width:${pct}%"></i></div></td></tr>`;
  }).join("");

  el.innerHTML = `
  <a class="crumb" href="#/buscar">Volver a Buscar</a>
  <div class="dossier-head">
    <div class="dossier-img">${safeProductImage(p.image_front_url) ? `<img src="${esc(safeProductImage(p.image_front_url))}" alt="${esc(p.product_name || "")}">` : '<span class="muted">Sin foto</span>'}</div>
    <div class="dossier-title">
      <h2>${esc(p.product_name || "Producto sin nombre")}</h2>
      <p class="dossier-meta">${esc(brand || "Marca no registrada")}${p.quantity ? ", " + esc(p.quantity) : ""}</p>
      <div class="pcard-badges">${nutriscoreBadge(p.nutriscore_grade)}${novaBadge(p.nova_group)}${allergens.length ? `<span class="badge danger">Alérgenos: ${esc(allergens.join(", "))}</span>` : ""}</div>
      <div class="dossier-actions">
        <button class="btn btn-primary" id="btnCompare" type="button">Comparar</button>
        <a class="btn btn-ghost" href="#/reportar?code=${encodeURIComponent(code)}&producto=${encodeURIComponent(p.product_name || "")}&marca=${encodeURIComponent(brand)}">Reportar</a>
      </div>
      ${offProductUrl(code) ? `<p class="dossier-source"><a href="${esc(offProductUrl(code))}" target="_blank" rel="noopener noreferrer">Ver ficha original en Open Food Facts ↗</a></p>` : ""}
    </div>
  </div>

  ${verdictCard(score)}

  <div class="panel">
    <h3>Sellos de advertencia <span class="muted" style="font-weight:400">(estimados)</span></h3>
    ${applied.length ? `<div class="seals">${applied.map(sealHTML).join("")}</div>`
      : `<div class="none-ok">No se estima ningún sello de advertencia.</div>`}
    <p class="field-hint" style="margin-top:10px">Estimación según la Resolución 2492 de 2022 y los datos de Open Food Facts${unknown ? `; faltan datos para ${unknown} criterio(s)` : ""}. El sello oficial lo define el fabricante. <a href="#/guia">Cómo se calcula</a></p>
  </div>

  <details open><summary>Nutrientes por 100 g o ml</summary>
    <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Nutriente</th><th class="num">Valor</th><th style="width:34%">Nivel</th></tr></thead><tbody>${nutriRows}</tbody></table></div>
  </details>

  <details ${additives.length ? "open" : ""}><summary>Aditivos (${additives.length})</summary>
    ${additives.length ? `<div class="ing-list">${additives.map(riskChip).join("")}</div>${RISK_LEGEND}`
      : '<p class="muted">El producto no declara aditivos o no tiene registrados sus ingredientes.</p>'}
  </details>

  <details><summary>Ingredientes (${ingredients.length})</summary>
    ${ingredients.length ? `<div class="ing-list">${ingredients.map(i => `<a class="ing" href="${esc(ingredientStudyLink(i))}">${esc(i)}</a>`).join("")}</div>` : '<p class="muted">Lista no disponible.</p>'}
    ${p.ingredients_text ? `<p class="field-hint" style="margin-top:12px">Texto de la etiqueta: ${esc(p.ingredients_text)}</p>` : ""}
  </details>

  <details id="euDetails"><summary>Evidencia: Unión Europea y Colombia</summary><div id="euBody"></div></details>

  <div class="panel" id="companyPanel"><div class="skeleton short"></div></div>
  <details id="invimaDetails"><summary>Registros sanitarios INVIMA</summary><div id="invimaBody"><div class="skeleton short"></div></div></details>`;

  // Sección pesada: se construye solo cuando la persona la abre.
  document.getElementById("euDetails").addEventListener("toggle", function (ev) {
    const d = ev.target; if (!d.open || d.dataset.ready) return;
    d.dataset.ready = "1";
    document.getElementById("euBody").innerHTML = jurisdictionDisclosure() +
      (additives.length ? additives.map(a => componentEvidence(a.key)).join("") : "<p>No hay aditivos declarados para comparar.</p>") +
      '<div id="officialProductDocuments" class="field-hint">Consultando fuentes oficiales…</div>';
    renderOfficialDocuments(document.getElementById("officialProductDocuments"), additives.map(a => a.key));
  });

  // Botón de comparación reactivo
  const btn = document.getElementById("btnCompare");
  const paintBtn = () => {
    const inside = CompareStore.a?.code === p.code || CompareStore.b?.code === p.code;
    btn.textContent = inside ? "Quitar de comparar" : "Comparar";
    btn.classList.toggle("btn-ghost", inside); btn.classList.toggle("btn-primary", !inside);
  };
  paintBtn();
  watch(CompareStore, paintBtn, el);
  btn.addEventListener("click", () => {
    if (CompareStore.a?.code === p.code) { CompareStore.a = null; toast("Producto retirado de la comparación"); }
    else if (CompareStore.b?.code === p.code) { CompareStore.b = null; toast("Producto retirado de la comparación"); }
    else if (!CompareStore.a) { CompareStore.a = p; toast("Producto agregado. Seleccione el segundo"); }
    else if (!CompareStore.b) { CompareStore.b = p; location.hash = "#/comparar"; }
    else { CompareStore.b = p; location.hash = "#/comparar"; }
  });

  // ---- Empresa + INVIMA ----
  const companyPanel = document.getElementById("companyPanel");
  const invimaBody = document.getElementById("invimaBody");
  function renderCompany(intel) {
    companyPanel.innerHTML = `<h3><span class="k">Empresa</span>${esc(intel.name)}</h3>${companyIntelHTML(intel)}
      <p id="repLine"></p><div class="ext-links"><a class="ext-link" href="#/empresas?q=${encodeURIComponent(intel.name)}">Ver ficha completa</a></div>`;
    const line = document.getElementById("repLine");
    const paint = () => { const k = Reports.forCompany(intel.name).length; line.innerHTML = k ? `<span class="badge warn">${k} reporte(s) guardado(s)</span>` : ""; };
    paint();
    Reports.subscribe(paint, line);
  }
  if (!brand) {
    invimaBody.innerHTML = '<p class="muted">El producto no tiene marca registrada, por lo que no se puede buscar en los registros del INVIMA.</p>';
    companyPanel.innerHTML = '<h3><span class="k">Empresa</span>Sin marca asociada</h3><p class="muted">Open Food Facts no registra la marca de este producto.</p>';
    return;
  }
  INVIMA.registros(brand, 60).then(raw => {
    if (!invimaBody.isConnected) return;
    const rel = relevantRegistros(brand, raw);
    if (!rel.total) {
      invimaBody.innerHTML = `<p class="muted">No hay registros vigentes que coincidan con «${esc(brand)}». Es posible que el registro esté a nombre de otra razón social; consúltelo en el INVIMA.</p>`;
      companyIntel(brand).then(i => { if (companyPanel.isConnected) renderCompany(i); });
      return;
    }
    invimaBody.innerHTML = `<p class="field-hint">${rel.vigentes} vigentes${rel.vencidos ? `, ${rel.vencidos} vencidos sin renovar` : ""}${rel.renovados ? `, ${rel.renovados} renovados que no se muestran` : ""}.</p>${registrosTable(rel.actuales, 12)}
      <p class="field-hint" style="margin-top:8px">Fuente: <a href="https://www.datos.gov.co/d/ui32-p9f2" target="_blank" rel="noopener noreferrer">datos.gov.co</a></p>`;
    const titular = rel.actuales[0].titular || brand;
    companyIntel(titular).then(i => { if (companyPanel.isConnected) renderCompany(i); });
  }).catch(err => {
    if (!invimaBody.isConnected) return;
    invimaBody.innerHTML = errorBox(err.message, "datos.gov.co no respondió.");
    companyIntel(brand, { ests: [], rows: [] }).then(i => { if (companyPanel.isConnected) renderCompany(i); });
  });
};

/* ---------- COMPONENTES (aditivos) ---------- */
Views.componentes = async function (el, key) {
  if (key) {
    const normalized = componentCode(key);
    if (!normalized) { el.innerHTML = emptyState("Código inválido", "Use un código E, por ejemplo E211."); return; }
    const a = ADDITIVES[normalized];
    el.innerHTML = `<a class="crumb" href="#/componentes">Volver a Aditivos</a>
      <h1 class="page-title">${esc(a?.nombre || SCIENCE_NAMES[normalized] || "Sin ficha")} (${esc(normalized.toUpperCase())})</h1>
      <p class="page-sub">${esc(a?.funcion || "Función no verificada")}</p>
      ${a?.riesgo ? `<p><span class="badge ${a.riesgo === "alto" ? "danger" : a.riesgo === "bajo" ? "ok" : "warn"}">${esc(RISK_LABEL[a.riesgo] || "Sin clasificar")}</span></p>` : ""}
      <div class="panel">${componentEvidence(normalized)}</div>
      <div class="panel" style="margin-top:12px">${researchLinksHTML(normalized, "Buscar en otras fuentes")}</div>
      <details open><summary>Estudios y evaluaciones</summary><div id="componentResearch" role="status">Consultando las fuentes…</div></details>
      <details><summary>Marcos generales</summary><div id="officialComponentDocuments">Consultando…</div></details>`;
    renderResearch(document.getElementById("componentResearch"), researchTerm(normalized), normalized);
    document.querySelector("#officialComponentDocuments").closest("details").addEventListener("toggle", function (ev) {
      if (ev.target.open && !ev.target.dataset.ready) { ev.target.dataset.ready = "1"; renderOfficialDocuments(document.getElementById("officialComponentDocuments"), [normalized]); }
    });
    return;
  }

  el.innerHTML = `
  <h1 class="page-title">Aditivos</h1>
  <p class="page-sub">Función de cada aditivo, grado de precaución y referencias oficiales.</p>
  <form class="search-box" id="addSearch" role="search">
    <input type="search" name="q" placeholder="Código (E211) o nombre" autocomplete="off" aria-label="Buscar aditivo">
    <button class="btn btn-primary" type="submit">Filtrar</button>
  </form>
  <div class="filters" role="group" aria-label="Filtrar por precaución">
    <button class="chip active" data-risk="">Todos</button>
    <button class="chip" data-risk="alto">Alta precaución</button>
    <button class="chip" data-risk="moderado">Moderado</button>
    <button class="chip" data-risk="debate">En debate</button>
    <button class="chip" data-risk="bajo">Bajo</button>
  </div>
  <div class="grid" id="addGrid"></div>
  <p id="componentSync" class="field-hint" style="margin-top:14px"></p>
  <p style="margin-top:10px"><a class="ext-link" href="#/investigar">Consultar otro ingrediente</a></p>`;

  // Estado reactivo: la cuadrícula se repinta al filtrar y cuando llegan aditivos nuevos de fuentes oficiales.
  const st = reactive({ term: "", risk: "" });
  const grid = document.getElementById("addGrid");
  function render() {
    const items = Object.entries(ADDITIVES).filter(([k, a]) =>
      (!st.term || k.includes(st.term) || a.nombre.toLowerCase().includes(st.term)) && (!st.risk || a.riesgo === st.risk));
    grid.innerHTML = items.map(([k, a]) => `<a class="pcard" href="#/componentes/${k}">
      <span class="badge ${a.riesgo === "alto" ? "danger" : a.riesgo === "bajo" ? "ok" : a.riesgo === "desconocido" ? "na" : "warn"}">${esc(k.toUpperCase())}</span>
      <div class="pcard-name">${esc(a.nombre)}</div>
      <div class="pcard-brand">${esc(a.funcion || "")}</div>
      ${a.officialReference ? '<span class="badge src">Referencia EFSA</span>' : ""}</a>`).join("") || emptyState("Sin coincidencias", "Use otro nombre o código.");
    el.querySelectorAll("[data-risk]").forEach(b => b.classList.toggle("active", b.dataset.risk === st.risk));
  }
  watch(st, render, el);
  watch(Catalog, render, el);
  render();

  const sync = document.getElementById("componentSync");
  loadOfficial("documents").then(data => {
    if (!sync.isConnected) return;
    const added = integrateOfficialComponents(data);
    sync.textContent = `Fuentes consultadas: ${timeLabel(data.fetchedAt)}${added ? `, ${added} aditivos nuevos` : ""}.`;
  }).catch(() => { if (sync.isConnected) sync.textContent = "Sin conexión con las fuentes oficiales; se muestra el catálogo local."; });
  document.getElementById("addSearch").addEventListener("submit", e => { e.preventDefault(); st.term = e.target.q.value.trim().toLowerCase(); });
  document.getElementById("addSearch").q.addEventListener("input", e => { st.term = e.target.value.trim().toLowerCase(); });
  el.querySelector(".filters").addEventListener("click", e => { const b = e.target.closest("[data-risk]"); if (b) st.risk = b.dataset.risk; });
};

/* ---------- EMPRESAS ---------- */
Views.empresas = async function (el, params) {
  const q0 = params.get("q") || "";
  el.innerHTML = `
  <h1 class="page-title">Empresas</h1>
  <p class="page-sub">Concepto sanitario, registros vigentes, alertas y antecedentes públicos de cada empresa.</p>
  <form class="search-box" id="compSearch" role="search">
    <input type="search" name="q" value="${esc(q0)}" placeholder="Razón social o marca" autocomplete="off" aria-label="Buscar empresa">
    <button class="btn btn-primary" type="submit">Buscar</button>
  </form>
  <div id="compResults" style="margin-top:22px" aria-live="polite"></div>
  <p class="field-hint" style="margin-top:20px">El puntaje se calcula automáticamente con datos abiertos y no constituye una acusación. Verifique la información en el INVIMA, la Superintendencia de Industria y Comercio o el Registro Único Empresarial y Social.</p>`;

  const resultsEl = document.getElementById("compResults");
  async function run(q) {
    if (!q.trim()) { resultsEl.innerHTML = ""; return; }
    resultsEl.innerHTML = '<div class="skeleton"></div>';
    try {
      const [ests, registros, news] = await Promise.all([
        INVIMA.establecimientos(nameTokens(q)[0] || q, 120),
        INVIMA.registros(q, 120),
        loadOfficial("news").catch(() => null)
      ]);
      if (!resultsEl.isConnected) return;
      const groups = relevantEstablishments(q, ests);
      const rel = relevantRegistros(q, registros);
      const parts = [];
      const shown = groups.slice(0, 8);
      for (const g of shown) {
        const intel = buildIntel(g.nombre, g.items, registros, news);
        parts.push(`<article class="company-card">
          <div class="company-top"><div><h4>${esc(g.nombre)}</h4>
            <div class="company-meta">${g.items[0].nit ? `<span>NIT ${esc(g.items[0].nit)}</span>` : ""}${g.items[0].municipio ? `<span>${esc(g.items[0].municipio)}${g.items[0].departamento ? ", " + esc(g.items[0].departamento) : ""}</span>` : ""}<span>${g.items.length} establecimiento(s)</span><span class="rep-slot" data-company="${esc(g.nombre)}"></span></div></div></div>
          ${companyIntelHTML(intel)}
          <details><summary>Establecimientos (${g.items.length})</summary><div class="tbl-wrap"><table class="tbl">
            <thead><tr><th>Línea</th><th>Estado</th><th>Concepto sanitario</th><th>Lugar</th></tr></thead>
            <tbody>${g.items.slice(0, 8).map(e => `<tr><td>${esc(cap((e.linea_subcateggoria_de || "—").toLowerCase()))}</td><td>${esc(cap((e.estado_del_establecimiento || "—").toLowerCase()))}</td><td>${conceptoBadge(e.concepto_sanitario_vigente)}</td><td>${esc(e.municipio || "")}</td></tr>`).join("")}</tbody></table></div></details>
          <div class="ext-links"><a class="ext-link" href="#/reportar?empresa=${encodeURIComponent(g.nombre)}">Reportar</a></div>
        </article>`);
      }
      if (!shown.length && sancionesFor(q).length) parts.push(`<div class="company-card"><h4>${esc(q)}</h4>${sancionesHTML(q)}</div>`);
      if (groups.length > shown.length) parts.push(`<p class="field-hint">Se muestran ${shown.length} de ${groups.length} empresas. Agregue otra palabra para reducir la lista.</p>`);
      if (rel.total) {
        parts.push(`<details><summary>Registros sanitarios vigentes (${rel.vigentes}${rel.vencidos ? `, ${rel.vencidos} vencidos sin renovar` : ""})</summary>${registrosTable(rel.actuales, 20)}${rel.renovados ? `<p class="field-hint">${rel.renovados} registro(s) vencido(s) ya renovado(s) no se muestran.</p>` : ""}</details>`);
      }
      resultsEl.innerHTML = parts.length ? parts.join("") : emptyState("Sin coincidencias", "No hay empresas ni registros que contengan todas las palabras de «" + q + "». Use la razón social exacta.");
      const paint = () => resultsEl.querySelectorAll(".rep-slot").forEach(sl => { const k = Reports.forCompany(sl.dataset.company).length; sl.innerHTML = k ? `<span class="badge warn">${k} reporte(s) guardado(s)</span>` : ""; });
      paint();
      Reports.subscribe(paint, resultsEl);
    } catch (err) {
      resultsEl.innerHTML = errorBox(err.message, "datos.gov.co no respondió.");
    }
  }
  document.getElementById("compSearch").addEventListener("submit", e => { e.preventDefault(); run(e.target.q.value); });
  if (q0) run(q0);
};

/* ---------- COMPARAR ---------- */
Views.comparar = async function (el) {
  el.innerHTML = `
  <h1 class="page-title">Comparar</h1>
  <p class="page-sub">Seleccione dos productos para comparar su puntaje, sus sellos, sus aditivos y sus nutrientes.</p>
  <div class="compare-slots">
    <div class="compare-slot" id="slotA"></div><div class="vs-badge">y</div><div class="compare-slot" id="slotB"></div>
  </div>
  <div id="compareOut" aria-live="polite"></div>`;

  function slotHTML(slotEl, p) {
    slotEl.classList.toggle("filled", Boolean(p));
    if (!p) {
      slotEl.innerHTML = `<form class="search-box"><input type="search" name="q" placeholder="Producto o código" autocomplete="off" aria-label="Buscar producto">${scanButton("form")}<button class="btn btn-primary btn-sm" type="submit">Buscar</button></form><div class="mini-results"></div>`;
      slotEl.querySelector("form").addEventListener("submit", async e => {
        e.preventDefault();
        const q = e.target.q.value.trim(); if (!q) return;
        const box = slotEl.querySelector(".mini-results");
        box.innerHTML = '<div class="skeleton tiny"></div>';
        try {
          if (/^\d{8,13}$/.test(q)) { const p2 = await OFF.product(q); if (p2) { setSlot(p2); return; } }
          const d = await OFF.search(q, { pageSize: 5 });
          box.innerHTML = d.products.length ? d.products.map(x => `<button type="button" class="mini-result" data-code="${esc(x.code)}">
              ${safeProductImage(x.image_front_small_url) ? `<img src="${esc(safeProductImage(x.image_front_small_url))}" alt="">` : ""}
              <span><span class="n">${esc(x.product_name || "Sin nombre")}</span><br><span class="b">${esc((x.brands || "").split(",")[0])}</span></span></button>`).join("")
            : '<p class="muted">Sin resultados.</p>';
        } catch (err) { box.innerHTML = `<p class="muted">Error: ${esc(err.message)}</p>`; }
      });
      slotEl.addEventListener("click", async e => {
        const b = e.target.closest("[data-code]"); if (!b) return;
        const p2 = await OFF.product(b.dataset.code).catch(() => null);
        if (p2) setSlot(p2); else toast("No se pudo cargar el producto");
      });
    } else {
      slotEl.innerHTML = `<div class="slot-head">${safeProductImage(p.image_front_small_url) ? `<img src="${esc(safeProductImage(p.image_front_small_url))}" alt="">` : ""}
        <div><strong>${esc(p.product_name || "Sin nombre")}</strong> <span class="muted">(${CompareStore.a === p ? "1.º" : "2.º"})</span><div class="pcard-brand">${esc((p.brands || "").split(",")[0])}</div></div></div>
        <div class="pcard-badges">${nutriscoreBadge(p.nutriscore_grade)}${novaBadge(p.nova_group)}</div>
        <button class="btn btn-ghost btn-sm" type="button" data-clear style="align-self:flex-start">Quitar</button>`;
      slotEl.querySelector("[data-clear]").addEventListener("click", () => { if (slotEl.id === "slotA") CompareStore.a = null; else CompareStore.b = null; });
    }
  }
  function setSlot(p) { if (!CompareStore.a) CompareStore.a = p; else CompareStore.b = p; }

  let shown = { a: undefined, b: undefined };
  function renderAll() {
    const A = CompareStore.a, B = CompareStore.b;
    if (shown.a !== A) { slotHTML(document.getElementById("slotA"), A); shown.a = A; }
    if (shown.b !== B) { slotHTML(document.getElementById("slotB"), B); shown.b = B; }
    const out = document.getElementById("compareOut");
    if (!A || !B) { out.innerHTML = '<p class="muted" style="margin-top:18px">Seleccione dos productos para ver la comparación.</p>'; return; }
    const sA = productScore(A), sB = productScore(B);
    const winner = sA.score != null && sB.score != null && sA.score !== sB.score ? (sA.score > sB.score ? "A" : "B") : "";
    const rows = NUTRI_ROWS.map(([key, label, un, , good, factor]) => {
      let va = (A.nutriments || {})[key], vb = (B.nutriments || {})[key];
      if (factor) { va = va != null ? va * factor : null; vb = vb != null ? vb * factor : null; }
      const w = va != null && vb != null && va !== vb ? (good ? (va > vb ? "A" : "B") : (va < vb ? "A" : "B")) : "";
      return `<tr><td>${label}</td><td class="num">${va == null ? "—" : fmt(va) + " " + un}${w === "A" ? '<span class="winner-tag">más favorable</span>' : ""}</td><td class="num">${vb == null ? "—" : fmt(vb) + " " + un}${w === "B" ? '<span class="winner-tag">más favorable</span>' : ""}</td></tr>`;
    }).join("");
    const addA = extractAdditives(A), addB = extractAdditives(B);
    const selA = computeSellos(A).filter(s => s.aplica === true), selB = computeSellos(B).filter(s => s.aplica === true);
    out.innerHTML = `
    <div class="cmp-verdicts">
      <div class="${winner === "A" ? "cmp-win" : ""}">${verdictCard(sA, true)}${winner === "A" ? '<p style="margin:6px 0 0"><span class="winner-tag" style="margin:0">Mayor puntaje</span></p>' : ""}</div>
      <div class="${winner === "B" ? "cmp-win" : ""}">${verdictCard(sB, true)}${winner === "B" ? '<p style="margin:6px 0 0"><span class="winner-tag" style="margin:0">Mayor puntaje</span></p>' : ""}</div>
    </div>
    <div class="panel"><div class="tbl-wrap"><table class="tbl">
      <thead><tr><th></th><th class="num" title="${esc(A.product_name || "")}">1.º</th><th class="num" title="${esc(B.product_name || "")}">2.º</th></tr></thead>
      <tbody>
        <tr><td>Sellos estimados</td><td class="num">${selA.length}</td><td class="num">${selB.length}</td></tr>
        <tr><td>Aditivos</td><td class="num">${addA.length}</td><td class="num">${addB.length}</td></tr>
        <tr><td>NOVA</td><td class="num">${esc(A.nova_group || "—")}</td><td class="num">${esc(B.nova_group || "—")}</td></tr>
        ${rows}
      </tbody></table></div>
      <p class="field-hint" style="margin-top:10px">El puntaje combina Nutri-Score, NOVA, sellos y aditivos. No reemplaza la orientación de un profesional en nutrición. <a href="#/guia">Cómo se calcula</a></p></div>
    <div class="dossier-grid" style="margin-top:14px">
      <details open><summary>Aditivos del 1.º</summary><div class="ing-list">${addA.length ? addA.map(riskChip).join("") : '<span class="muted">Ninguno declarado</span>'}</div></details>
      <details open><summary>Aditivos del 2.º</summary><div class="ing-list">${addB.length ? addB.map(riskChip).join("") : '<span class="muted">Ninguno declarado</span>'}</div></details>
    </div>`;
  }
  watch(CompareStore, renderAll, el);
  renderAll();
};

/* ---------- NOTICIAS ---------- */
Views.noticias = async function (el) {
  el.innerHTML = `
  <h1 class="page-title">Noticias y normas</h1>
  <p class="page-sub">Publicaciones recientes de la EFSA y el INVIMA, con fecha y enlace a la fuente.</p>
  <div id="officialNews" class="official-news">Consultando fuentes oficiales…</div>
  <div class="news-grid">
    <div>
      <div class="section-label">Normativa aplicable</div>
      ${NORMATIVAS.map(n => `<div class="news-item law"><h5><a href="${esc(n.url)}" target="_blank" rel="noopener noreferrer">${esc(n.titulo)} ↗</a></h5><p>${esc(n.resumen)}</p><div class="meta">${esc(n.entidad)}, ${esc(n.anio)}</div></div>`).join("")}
    </div>
    <div>
      <div class="section-label">Sanciones públicas</div>
      ${SANCIONES.map(s => `<div class="news-item"><h5><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.autoridad)}, ${esc(s.ref)} ↗</a></h5><p>${esc(s.tema)}. ${esc(s.monto)}.</p><div class="meta">${esc(s.estado)}</div></div>`).join("")}
      <div class="section-label">Portales de consulta</div>
      ${NEWS_SOURCES.map(s => `<div class="news-item"><h5><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.nombre)} ↗</a></h5><p>${esc(s.desc)}</p></div>`).join("")}
      <div class="alert-row crit"><h5>Si un producto presenta un problema</h5><p>Conserve el empaque, el número de lote y la factura, y presente el caso ante el INVIMA o la Superintendencia de Industria y Comercio.</p>
        <div class="meta"><a href="https://www.invima.gov.co/atencion-al-ciudadano" target="_blank" rel="noopener noreferrer">INVIMA ↗</a> <a href="https://www.sic.gov.co" target="_blank" rel="noopener noreferrer">Superintendencia de Industria y Comercio ↗</a></div></div>
    </div>
  </div>`;
  renderOfficialNews(document.getElementById("officialNews"));
};

/* ---------- GUÍA: cómo se calcula (texto corto) ---------- */
Views.guia = async function (el) {
  el.innerHTML = `
  <h1 class="page-title">Cómo se calcula</h1>
  <p class="page-sub">Los resultados son estimaciones hechas con datos públicos y tienen carácter orientativo.</p>
  <div class="prose">
  <details open><summary>Semáforo del producto (0–100)</summary>
    <div class="tbl-wrap"><table class="tbl rule-table"><thead><tr><th>Criterio</th><th class="num">Máximo</th></tr></thead><tbody>
      <tr><td>Nutri-Score (A a E)</td><td class="num">40</td></tr>
      <tr><td>NOVA (1 a 4)</td><td class="num">30</td></tr>
      <tr><td>Sin sellos de advertencia</td><td class="num">20</td></tr>
      <tr><td>Sin aditivos de precaución</td><td class="num">10</td></tr></tbody></table></div>
    <p><span class="badge ok">70 o más</span> resultado favorable, <span class="badge warn">45 a 69</span> resultado intermedio, <span class="badge danger">menos de 45</span> resultado desfavorable. Si falta un dato, se usa un valor neutro y se informa en la ficha.</p>
  </details>
  <details><summary>Sellos de advertencia</summary>
    <p>Se aplica la Resolución 2492 de 2022, corregida por la Resolución 254 de 2023. Un sello se estima cuando el producto supera alguno de estos límites por 100 g o 100 ml:</p>
    <div class="tbl-wrap"><table class="tbl rule-table"><thead><tr><th>Sello</th><th>Umbral</th></tr></thead><tbody>
      <tr><td>Azúcares</td><td>10 % o más de la energía</td></tr>
      <tr><td>Grasas saturadas</td><td>10 % o más de la energía</td></tr>
      <tr><td>Grasas trans</td><td>1 % o más de la energía</td></tr>
      <tr><td>Sodio</td><td>1 mg por kcal o 300 mg en sólidos; 40 mg en bebidas sin energía</td></tr>
      <tr><td>Edulcorantes</td><td>Presencia de cualquier edulcorante</td></tr></tbody></table></div>
    <p class="field-hint">Open Food Facts no registra los azúcares libres por separado. El cálculo usa los azúcares totales, por lo que un alimento con azúcar natural puede recibir un sello que no le corresponde. El sello oficial lo define el fabricante. El Ministerio de Salud publicó un borrador (2026) que podría cambiar estas reglas.</p>
  </details>
  <details><summary>Calificación de empresas</summary>
    <p>El puntaje inicial es 50 y cambia según estas fuentes públicas:</p>
    <ul><li><b>Concepto sanitario</b> de sus establecimientos: de −30 a +30.</li>
    <li><b>Registros INVIMA vigentes</b> frente a vencidos: de −20 a +25. Un registro vencido que ya fue renovado no cuenta.</li>
    <li><b>Cancelados o suspendidos:</b> −5 cada uno (máximo −15).</li>
    <li><b>Alertas del INVIMA</b> que nombran a la empresa: −6 cada una (máximo −18).</li>
    <li><b>Sanciones públicas</b> con fuente: −8 cada una (máximo −16).</li></ul>
    <p><span class="badge ok">75 o más</span> confiable, <span class="badge warn">50 a 74</span> observación, <span class="badge danger">menos de 50</span> precaución. El cálculo de cada empresa aparece en «Detalle del puntaje».</p>
  </details>
  <details><summary>Antecedentes y alertas</summary>
    <p>Se muestran las sanciones con fuente pública y las alertas recientes del INVIMA que mencionan el nombre de la empresa. La relación se hace por coincidencia de nombre, por lo que debe confirmarse en la fuente. Los procesos judiciales no se consultan automáticamente; para revisarlos están los enlaces a la Rama Judicial y a la Superintendencia de Industria y Comercio.</p>
  </details>
  <details><summary>Enlaces de investigación</summary>
    <p>Cada aditivo se busca en PubMed, Europe PMC, ScienceDirect, Crossref, EFSA y otras fuentes. Puede escribir el código (E955) o el nombre (sucralosa o sucralose); la aplicación reconoce ambos.</p>
  </details>
  <details><summary>Fuentes y limitaciones</summary>
    <ul><li>Productos: Open Food Facts (base colaborativa que puede estar incompleta).</li><li>Registros y establecimientos: Instituto Nacional de Vigilancia de Medicamentos y Alimentos (INVIMA), en datos.gov.co.</li><li>Aditivos: Autoridad Europea de Seguridad Alimentaria (EFSA), Comisión Europea y Colombia (Resolución 2606 de 2009). Las referencias de cada jurisdicción no constituyen una aprobación conjunta.</li><li>Códigos de barras: se leen en el dispositivo con la biblioteca de código abierto ZXing. Las imágenes no se guardan ni se envían.</li><li>Los reportes se guardan únicamente en su navegador.</li></ul>
  </details>
  </div>`;
};

/* ---------- REPORTAR ---------- */
function copyText(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text).then(() => true, () => false);
  return Promise.resolve(false);
}
function channelsHTML(option) {
  const ch = complaintChannels(option);
  return ch.length ? `<div class="ext-links">${ch.map(c => `<a class="ext-link" href="${esc(c.url)}" target="_blank" rel="noopener noreferrer">${esc(c.label)} ↗</a>`).join("")}</div>` : "";
}
Views.reportar = async function (el, params) {
  const producto = (params.get("producto") || "").slice(0, 120);
  const marca = (params.get("marca") || params.get("empresa") || "").slice(0, 120);
  const code0 = (params.get("code") || "").slice(0, 14);
  // Estado reactivo del borrador: la queja y el kit de Open Food Facts se redibujan al escribir.
  const draft = reactive({ option: REPORT_OPTIONS[0].id, producto, empresa: marca, tipo: REPORT_OPTIONS[0].tipo, gravedad: "alta", detalle: "", code: code0, lote: "", observado: "", lugar: "", evidencia: "" });
  const off = reactive({ code: code0, nombre: producto, marca, cantidad: "", ingredientes: "" });

  el.innerHTML = `
  <h1 class="page-title">Reportar y contribuir</h1>
  <p class="page-sub">Registre una irregularidad, prepare el texto de una queja para el INVIMA o la Superintendencia de Industria y Comercio, o reúna los datos de un producto para Open Food Facts.</p>

  <div class="section-label">1. Tipo de hallazgo</div>
  <div class="option-grid" id="repOptions" role="radiogroup" aria-label="Tipo de hallazgo">
    ${REPORT_OPTIONS.map(o => `<button type="button" class="option-card" role="radio" data-opt="${o.id}" aria-checked="false"><b>${esc(o.titulo)}</b><span>${esc(o.pista)}</span></button>`).join("")}
  </div>
  <div class="notice" id="repHint"></div>

  <div class="dossier-grid">
    <div class="panel">
      <h3>2. Datos del hallazgo</h3>
      <form id="repForm" class="form-grid">
        <div class="field"><label for="repProducto">Producto</label><input id="repProducto" maxlength="120" name="producto" value="${esc(producto)}" required placeholder="Papas sabor limón x 45 g"></div>
        <div class="field"><label for="repEmpresa">Marca o empresa</label><input id="repEmpresa" maxlength="120" name="empresa" value="${esc(marca)}" required placeholder="Snacks del Valle S.A.S."></div>
        <div class="field"><label for="repTipo">Tipo</label><select id="repTipo" name="tipo">${REPORT_TYPES.map(t => `<option>${esc(t)}</option>`).join("")}</select></div>
        <div class="field"><label>Gravedad</label>
          <div class="severity-picker" role="radiogroup" aria-label="Gravedad">
            <label class="chip"><input type="radio" name="gravedad" value="baja"> Baja</label>
            <label class="chip"><input type="radio" name="gravedad" value="media"> Media</label>
            <label class="chip"><input type="radio" name="gravedad" value="alta" checked> Alta</label>
          </div></div>
        <div class="field full"><label for="reportDetalle">Descripción</label><textarea id="reportDetalle" maxlength="2000" name="detalle" placeholder="Describa lo observado y el lugar. No incluya datos personales."></textarea></div>
        <div class="field full"><details><summary>Más datos (opcional)</summary>
          <div class="form-grid" style="padding-bottom:6px">
            <div class="field"><label for="reportCode">Código de barras</label><div class="input-scan"><input id="reportCode" name="code" inputmode="numeric" pattern="[0-9]{8}|[0-9]{12,14}" maxlength="14" value="${esc(code0)}" placeholder="7802225510196">${scanButton("#reportCode")}</div></div>
            <div class="field"><label for="reportBatch">Lote</label><input id="reportBatch" name="lote" maxlength="80"></div>
            <div class="field"><label for="reportDate">Fecha</label><input id="reportDate" name="observado" type="date" max="${new Date().toISOString().slice(0, 10)}"></div>
            <div class="field"><label for="reportPlace">Comercio y ciudad</label><input id="reportPlace" name="lugar" maxlength="200"></div>
            <div class="field full"><label for="reportEvidence">Enlace de evidencia (HTTPS)</label><input id="reportEvidence" name="evidencia" type="url" pattern="https://.*" maxlength="500" placeholder="https://…"><p class="field-hint">La aplicación guarda el enlace, no la imagen.</p></div>
          </div></details></div>
        <div class="field full"><button class="btn btn-primary" type="submit">Guardar en este navegador</button></div>
      </form>
    </div>

    <div class="panel">
      <h3>3. Texto de la queja</h3>
      <p class="field-hint">El texto omite correos y teléfonos. Cópielo y péguelo en el canal oficial.</p>
      <textarea id="complaintText" class="complaint" readonly aria-label="Texto de la queja" rows="12"></textarea>
      <div class="ext-links"><button class="btn btn-primary btn-sm" id="copyComplaint" type="button">Copiar texto</button></div>
      <div id="complaintChannels"></div>
      <p class="field-hint" style="margin-top:10px">CanastaClara no envía la queja. El formulario oficial exige identificarse, por lo que debe presentarla directamente.</p>
    </div>

    <div class="panel span2" id="offPanel">
      <h3>Contribuir a Open Food Facts</h3>
      <p class="muted">Complete los datos y péguelos en Open Food Facts con su cuenta. CanastaClara no solicita su usuario ni su contraseña.</p>
      <div class="form-grid">
        <div class="field"><label for="offCode">Código de barras</label><div class="input-scan"><input id="offCode" inputmode="numeric" maxlength="14" value="${esc(code0)}" placeholder="7702001000011">${scanButton("#offCode")}</div></div>
        <div class="field"><label for="offNombre">Nombre del producto</label><input id="offNombre" maxlength="120" value="${esc(producto)}"></div>
        <div class="field"><label for="offMarca">Marca</label><input id="offMarca" maxlength="120" value="${esc(marca)}"></div>
        <div class="field"><label for="offCantidad">Cantidad</label><input id="offCantidad" maxlength="40" placeholder="250 g"></div>
        <div class="field full"><label for="offIngredientes">Ingredientes (como en el empaque)</label><textarea id="offIngredientes" maxlength="1500"></textarea></div>
      </div>
      <pre class="kit" id="offText" aria-live="polite"></pre>
      <div class="ext-links" id="offLinks"></div>
      <div class="ext-links"><button class="btn btn-primary btn-sm" id="copyOff" type="button">Copiar datos</button>
        <a id="openFoodFactsWeb" class="btn btn-ghost btn-sm" href="https://world.openfoodfacts.org/" target="_blank" rel="noopener noreferrer">Abrir Open Food Facts ↗</a></div>
    </div>

    <div class="panel span2">
      <h3>Reportes guardados <span class="badge" id="repCount">0</span></h3>
      <div id="repList"></div>
      <div class="ext-links"><button class="ext-link" id="repExport" type="button">Exportar JSON</button></div>
    </div>
  </div>`;

  /* --- opción sugerida --- */
  const optEl = document.getElementById("repOptions"), hint = document.getElementById("repHint");
  const form = document.getElementById("repForm");
  function paintOption() {
    const o = REPORT_OPTIONS.find(x => x.id === draft.option) || REPORT_OPTIONS[0];
    optEl.querySelectorAll("[data-opt]").forEach(b => { const on = b.dataset.opt === o.id; b.classList.toggle("active", on); b.setAttribute("aria-checked", String(on)); });
    hint.innerHTML = `<b>Documentos sugeridos:</b> ${o.pasos.map(p => esc(p.charAt(0).toLowerCase() + p.slice(1))).join("; ")}.`;
  }
  optEl.addEventListener("click", e => {
    const b = e.target.closest("[data-opt]"); if (!b) return;
    const o = REPORT_OPTIONS.find(x => x.id === b.dataset.opt);
    draft.option = o.id; draft.tipo = o.tipo; draft.gravedad = o.gravedad;
    form.tipo.value = o.tipo; form.gravedad.value = o.gravedad;
  });

  /* --- queja reactiva --- */
  const complaint = document.getElementById("complaintText"), channels = document.getElementById("complaintChannels");
  function paintComplaint() {
    const o = REPORT_OPTIONS.find(x => x.id === draft.option) || REPORT_OPTIONS[0];
    complaint.value = buildComplaint(draft, o);
    channels.innerHTML = channelsHTML(o);
  }
  form.addEventListener("input", () => {
    draft.producto = form.producto.value; draft.empresa = form.empresa.value; draft.tipo = form.tipo.value; draft.gravedad = form.gravedad.value;
    draft.detalle = form.detalle.value; draft.code = form.code.value; draft.lote = form.lote.value; draft.observado = form.observado.value; draft.lugar = form.lugar.value; draft.evidencia = form.evidencia.value;
    const match = REPORT_OPTIONS.find(x => x.tipo === form.tipo.value); if (match) draft.option = match.id;
  });
  watch(draft, () => { paintOption(); paintComplaint(); }, el);
  document.getElementById("copyComplaint").addEventListener("click", async () => toast(await copyText(complaint.value) ? "Texto copiado" : "No se pudo copiar. Seleccione el texto manualmente"));

  /* --- kit de Open Food Facts reactivo --- */
  const offText = document.getElementById("offText"), offLinks = document.getElementById("offLinks");
  function paintOff() {
    const kit = offKit(off);
    offText.textContent = kit.errors.length ? kit.errors.join(" ") : kit.text;
    offText.classList.toggle("bad", !kit.ok);
    offLinks.innerHTML = kit.ok ? kit.links.map(l => `<a class="ext-link" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">${esc(l.label)} ↗</a>`).join("") : "";
    document.getElementById("copyOff").disabled = !kit.ok;
  }
  watch(off, paintOff, el);
  for (const [id, key] of [["offCode", "code"], ["offNombre", "nombre"], ["offMarca", "marca"], ["offCantidad", "cantidad"], ["offIngredientes", "ingredientes"]])
    document.getElementById(id).addEventListener("input", e => { off[key] = e.target.value; });
  document.getElementById("copyOff").addEventListener("click", async () => toast(await copyText(offKit(off).text) ? "Datos copiados" : "No se pudo copiar"));

  /* --- reportes guardados --- */
  const SEV = { alta: "crit", media: "", baja: "good" };
  function renderList() {
    const list = Reports.all();
    document.getElementById("repCount").textContent = list.length;
    document.getElementById("repList").innerHTML = list.length ? list.map(r => `
      <div class="alert-row ${SEV[r.gravedad] || ""}">
        <h5>${esc(r.producto)} <span class="muted">(${esc(r.empresa)})</span></h5>
        <p>${esc(r.tipo)}${r.detalle ? ". " + esc(r.detalle) : ""}</p>
        ${r.code || r.lote || r.observado || r.lugar ? `<p class="field-hint">${esc([r.code && "GTIN " + r.code, r.lote && "Lote " + r.lote, r.observado, r.lugar].filter(Boolean).join(", "))}</p>` : ""}
        <div class="meta">${esc(r.fecha)}, gravedad ${esc(r.gravedad)} <a href="#" data-load="${esc(r.id)}">Preparar queja</a> <a href="#" data-del="${esc(r.id)}" style="color:var(--bad)">Eliminar</a></div>
      </div>`).join("") : '<p class="muted">No hay reportes guardados.</p>';
  }
  renderList();
  Reports.subscribe(renderList, el);
  form.addEventListener("submit", e => {
    e.preventDefault();
    const f = e.target;
    try { Reports.add({ producto: f.producto.value.trim(), empresa: f.empresa.value.trim(), tipo: f.tipo.value, gravedad: f.gravedad.value, detalle: f.detalle.value.trim(), code: f.code.value, lote: f.lote.value, observado: f.observado.value, lugar: f.lugar.value, evidencia: f.evidencia.value }); }
    catch (err) { toast(err.message); return; }
    toast("Guardado en este navegador");
  });
  document.getElementById("repList").addEventListener("click", e => {
    const d = e.target.closest("[data-del]"), l = e.target.closest("[data-load]");
    if (d) { e.preventDefault(); Reports.remove(d.dataset.del); }
    if (l) {
      e.preventDefault();
      const r = Reports.all().find(x => x.id === l.dataset.load); if (!r) return;
      const o = REPORT_OPTIONS.find(x => x.tipo === r.tipo) || REPORT_OPTIONS[0];
      Object.assign(draft, { option: o.id, producto: r.producto, empresa: r.empresa, tipo: r.tipo, gravedad: r.gravedad, detalle: r.detalle || "", code: r.code || "", lote: r.lote || "", observado: r.observado || "", lugar: r.lugar || "", evidencia: r.evidencia || "" });
      toast("Se cargó el texto de la queja"); complaint.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  });
  document.getElementById("repExport").addEventListener("click", () => Reports.exportJSON());

  paintOption(); paintComplaint(); paintOff();
  if (params.get("off") === "1") document.getElementById("offPanel").scrollIntoView({ block: "start" });
};

/* ---------- INVESTIGAR ---------- */
Views.investigar = async function (el, params) {
  const query = (params.get("q") || "").trim().slice(0, 120);
  el.innerHTML = `<a class="crumb" href="#/componentes">Volver a Aditivos</a><h1 class="page-title">Evidencia por ingrediente</h1>
  <p class="page-sub">Evaluaciones de la Unión Europea, documentos del Gobierno colombiano y publicaciones científicas con DOI.</p>
  <form class="search-box" id="researchSearch" role="search"><input name="q" type="search" minlength="2" maxlength="120" required aria-label="Ingrediente o componente" value="${esc(query)}" placeholder="Ejemplo: sucralosa, ácido cítrico"><button class="btn btn-primary">Consultar</button></form>
  ${query.length >= 2 ? researchLinksHTML(query, "Buscar en otras fuentes") : ""}
  <div class="panel" id="ingredientResearch" role="status" style="margin-top:16px">${query.length >= 2 ? "Consultando fuentes…" : "Escriba un ingrediente para consultar."}</div>`;
  document.getElementById("researchSearch").addEventListener("submit", event => { event.preventDefault(); location.hash = ingredientStudyLink(event.target.q.value.trim()); });
  if (query.length >= 2) renderResearch(document.getElementById("ingredientResearch"), query);
};
