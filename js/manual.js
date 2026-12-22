/* =========================================================
   CanastaClara — manual: galería de guías <-> vista única
   Cada guía tiene su propia dirección (/manual#buscar, /manual#buscar-3), así que
   funcionan el botón Atrás, los enlaces directos y los marcadores.
   Sin este script el manual se lee completo, una guía debajo de otra.
   ========================================================= */
"use strict";
(function () {
  const root = document.documentElement;
  const TITLE = "Manual · CanastaClara";
  root.classList.add("manual-js"); // antes de pintar: evita que se vean todas las guías un instante

  /* "#buscar-3" -> { guide: <article id="buscar">, target: <li id="buscar-3"> } */
  function resolve(hash) {
    let id = "";
    try { id = decodeURIComponent(String(hash || "").slice(1)); } catch { /* fragmento mal escrito: galería */ }
    const target = id ? document.getElementById(id) : null;
    const guide = target ? target.closest(".guide") : null;
    return { guide, target };
  }

  function init() {
    const guides = [...document.querySelectorAll(".guide")];
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let current = null, homeY = 0;

    function show(guide) {
      root.classList.toggle("guide-open", Boolean(guide));
      guides.forEach(g => g.classList.toggle("is-open", g === guide));
      document.title = guide ? guide.querySelector("h2").textContent + " · " + TITLE : TITLE;
    }
    function place(guide, target, previous) {
      if (guide) {
        if (target !== guide) {
          for (let d = target.closest("details"); d; d = d.parentElement.closest("details")) d.open = true;
          target.scrollIntoView({ block: "start", behavior: "instant" });
          target.tabIndex = -1;
          target.focus({ preventScroll: true });
        } else {
          window.scrollTo({ top: 0, behavior: "instant" });
          guide.querySelector("h2").focus({ preventScroll: true });
        }
      } else if (previous) {
        const card = document.querySelector('[data-guide="' + previous.id + '"]');
        window.scrollTo({ top: homeY, behavior: "instant" });
        if (card) card.focus({ preventScroll: true });
      } else if (target) target.scrollIntoView({ block: "start", behavior: "instant" });
    }

    function render(first) {
      const { guide, target } = resolve(location.hash);
      const previous = current;
      if (guide === previous) { if (!first && target) place(guide, target, null); return; }
      if (!previous) homeY = first ? 0 : window.scrollY;
      current = guide;
      const update = () => { show(guide); place(guide, target, previous); };
      if (first || reduced.matches || !document.startViewTransition) { update(); return; }
      // La tarjeta se convierte en el encabezado de la guía, y al salir ocurre lo contrario.
      const cardOf = g => g && document.querySelector('[data-guide="' + g.id + '"]');
      const from = previous ? previous.querySelector(".guide-head") : cardOf(guide);
      const to = guide ? guide.querySelector(".guide-head") : cardOf(previous);
      if (from) from.style.viewTransitionName = "guia";
      const t = document.startViewTransition(() => {
        if (from) from.style.viewTransitionName = "";
        if (to) to.style.viewTransitionName = "guia";
        update();
      });
      t.finished.finally(() => { if (to) to.style.viewTransitionName = ""; });
    }

    window.addEventListener("hashchange", () => render(false));
    document.addEventListener("keydown", e => {
      if (e.key === "Escape" && current && !e.defaultPrevented) location.hash = "guias";
    });

    /* Desplegar o cerrar todos los casos de la guía */
    guides.forEach(guide => {
      const button = guide.querySelector("[data-cases]"), cases = [...guide.querySelectorAll(".case")];
      const paint = () => { button.textContent = cases.every(d => d.open) ? "Cerrar todos los casos" : "Desplegar todos los casos"; };
      button.hidden = false;
      button.addEventListener("click", () => { const open = !cases.every(d => d.open); cases.forEach(d => { d.open = open; }); });
      cases.forEach(d => d.addEventListener("toggle", paint));
    });

    /* Al imprimir se abren los casos de la guía visible y luego quedan como estaban. */
    let opened = [];
    window.addEventListener("beforeprint", () => {
      opened = current ? [...current.querySelectorAll(".case:not([open])")] : [];
      opened.forEach(d => { d.open = true; });
    });
    window.addEventListener("afterprint", () => { opened.forEach(d => { d.open = false; }); opened = []; });

    render(true);
  }
  document.addEventListener("DOMContentLoaded", init);
})();
