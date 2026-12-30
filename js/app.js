/* =========================================================
   CanastaClara — router y arranque SPA
   ========================================================= */
"use strict";

(function () {
  const view = document.getElementById("view");
  const nav = document.getElementById("mainNav");
  const toggle = document.getElementById("navToggle");

  // Contador reactivo de la comparación en el menú (se omite si el estado no está disponible).
  const compareBadge = document.getElementById("compareCount");
  if (compareBadge && typeof CompareStore !== "undefined" && typeof watch === "function") {
    const paintBadge = () => { compareBadge.textContent = (CompareStore.a ? 1 : 0) + (CompareStore.b ? 1 : 0) || ""; };
    watch(CompareStore, paintBadge);
    paintBadge();
  }

  if (typeof Scanner !== "undefined") Scanner.init();

  initNewsBanner();
  updateNewsBanner();
  setInterval(updateNewsBanner,900000);

  function setMenu(open){
    nav.classList.toggle('open',open);
    document.body.classList.toggle('menu-open',open);
    toggle.setAttribute('aria-expanded',String(open));
    toggle.setAttribute('aria-label',open?'Cerrar menú':'Abrir menú');
    view.inert=open;
    document.querySelector('.footer').inert=open;
    if(open)nav.querySelector('a').focus();
  }
  toggle.addEventListener('click',()=>setMenu(!nav.classList.contains('open')));
  nav.addEventListener('click',event=>{if(event.target.closest('a'))setMenu(false);});
  document.addEventListener('keydown',event=>{
    if(!nav.classList.contains('open'))return;
    if(event.key==='Escape'){setMenu(false);toggle.focus();}
    if(event.key==='Tab'){
      const controls=[...nav.querySelectorAll('a'),document.getElementById('themeToggle'),toggle];
      const index=controls.indexOf(document.activeElement);
      event.preventDefault();controls[(index+(event.shiftKey?-1:1)+controls.length)%controls.length].focus();
    }
  });
  window.matchMedia('(max-width:1000px)').addEventListener('change',event=>{if(!event.matches)setMenu(false);});

  function parseHash() {
    const raw = location.hash.replace(/^#\/?/, "");
    const [path, qs] = raw.split("?");
    const segs = path.split("/").filter(Boolean);
    return { segs, params: new URLSearchParams(qs || "") };
  }

  async function route() {
    const { segs, params } = parseHash();
    const page = segs[0] || "";
    nav.querySelectorAll("a").forEach(a =>
      a.classList.toggle("active", a.dataset.nav === (page || "inicio-home")));
    view.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });

    try {
      switch (page) {
        case "":           await Views.home(view); break;
        case "buscar":      await Views.buscar(view, params); break;
        case "producto":    await Views.producto(view, segs[1]); break;
        case "investigar":  await Views.investigar(view, params); break;
        case "componentes": await Views.componentes(view, segs[1]); break;
        case "empresas":    await Views.empresas(view, params); break;
        case "comparar":    await Views.comparar(view); break;
        case "noticias":    await Views.noticias(view); break;
        case "guia":        await Views.guia(view); break;
        case "reportar":    await Views.reportar(view, params); break;
        default:
          view.innerHTML = `<div class="empty"><h4>Página no encontrada</h4><p>La dirección «${esc(page)}» no corresponde a ninguna sección.</p></div>
             <p style="text-align:center"><a class="btn btn-ghost" href="#/">Ir al inicio</a></p>`;
      }
    } catch (err) {
      console.error(err);
      view.innerHTML = `<div class="error-box"><b>No se pudo mostrar esta página.</b><br><span class="muted">${esc(err.message || err)}</span></div>`;
    }
  }

  window.addEventListener("hashchange", route);
  route();
})();
