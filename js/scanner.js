/* =========================================================
   CanastaClara — lector de códigos de barras
   Usa la cámara o una fotografía. La imagen se procesa en el dispositivo con
   ZXing (/vendor), que se descarga solo cuando se abre el lector.
   ========================================================= */
"use strict";

const SCAN_LIB = "/vendor/zxing-wasm-3.1.9/";
const SCAN_OPTIONS = { formats: ["EAN13", "EAN8", "UPCA", "UPCE"], tryInvert: false, maxNumberOfSymbols: 4 };
const SCAN_MESSAGES = {
  NotAllowedError: "No hay permiso para usar la cámara. Actívelo en la configuración del navegador o use una foto.",
  NotFoundError: "No se encontró una cámara en este equipo. Puede usar una foto.",
  OverconstrainedError: "No se encontró una cámara compatible. Puede usar una foto.",
  NotReadableError: "Otra aplicación está usando la cámara. Ciérrela y vuelva a intentarlo, o use una foto.",
  unsupported: "Este navegador no permite usar la cámara. Puede usar una foto.",
  library: "No se pudo cargar el lector. Revise la conexión o escriba el número del código en el buscador."
};

/* Devuelve el primer código comercial válido (8, 12, 13 o 14 dígitos con dígito de control correcto). */
function pickBarcode(results) {
  for (const r of results || []) {
    const code = String((r && r.text) || "").replace(/\D/g, "");
    if (r && r.isValid !== false && validGTIN(code)) return code.length === 12 ? "0" + code : code;
  }
  return "";
}
/* Con la cámara se exigen dos lecturas iguales seguidas para evitar errores. */
function scanConfirmer(times = 2) {
  let last = "", count = 0;
  return code => {
    if (!code) return "";
    count = code === last ? count + 1 : 1;
    last = code;
    return count >= times ? code : "";
  };
}
/* Parte del video que se ve en pantalla cuando se muestra con object-fit: cover. */
function visibleRegion(videoW, videoH, boxW, boxH) {
  const scale = Math.max(boxW / videoW, boxH / videoH);
  const w = Math.min(videoW, Math.round(boxW / scale)), h = Math.min(videoH, Math.round(boxH / scale));
  return { x: Math.round((videoW - w) / 2), y: Math.round((videoH - h) / 2), w, h };
}

const Scanner = {
  _lib: null,
  _session: 0,
  _stream: null,
  _timer: 0,

  library() {
    if (!Scanner._lib) {
      Scanner._lib = new Promise((resolve, reject) => {
        const s = document.createElement("script");
        s.src = SCAN_LIB + "reader.js";
        s.onload = resolve;
        s.onerror = () => { s.remove(); reject(new Error("library")); };
        document.head.appendChild(s);
      }).then(async () => {
        await ZXingWASM.prepareZXingModule({ overrides: { locateFile: (path, prefix) => path.endsWith(".wasm") ? SCAN_LIB + path : prefix + path }, fireImmediately: true });
        return ZXingWASM;
      }).catch(() => { Scanner._lib = null; throw new Error("library"); });
    }
    return Scanner._lib;
  },

  /* Copia una imagen o un cuadro de video a un lienzo y busca el código. */
  async read(source, region, max) {
    const lib = await Scanner.library();
    const k = Math.min(1, max / Math.max(region.w, region.h));
    const canvas = Scanner._canvas || (Scanner._canvas = document.createElement("canvas"));
    canvas.width = Math.max(1, Math.round(region.w * k));
    canvas.height = Math.max(1, Math.round(region.h * k));
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(source, region.x, region.y, region.w, region.h, 0, 0, canvas.width, canvas.height);
    return pickBarcode(await lib.readBarcodes(ctx.getImageData(0, 0, canvas.width, canvas.height), SCAN_OPTIONS));
  },

  async readFile(file) {
    const bitmap = await createImageBitmap(file);
    try {
      const all = { x: 0, y: 0, w: bitmap.width, h: bitmap.height };
      // Una foto grande se intenta primero reducida, que es más rápido, y luego con más detalle.
      return await Scanner.read(bitmap, all, 1280) || (Math.max(all.w, all.h) > 1280 ? await Scanner.read(bitmap, all, 2600) : "");
    } finally { bitmap.close(); }
  },

  dialog() {
    let d = document.getElementById("scanDialog");
    if (d) return d;
    d = document.createElement("dialog");
    d.id = "scanDialog";
    d.className = "scan-dialog";
    d.setAttribute("aria-labelledby", "scanTitle");
    d.innerHTML = `
      <h2 id="scanTitle">Escanear código de barras</h2>
      <div class="scan-view" id="scanView"><video id="scanVideo" playsinline muted></video><div class="scan-frame" aria-hidden="true"></div></div>
      <p class="scan-status" id="scanStatus" role="status"></p>
      <div class="scan-actions">
        <button class="btn btn-ghost" type="button" id="scanTorch" aria-pressed="false" hidden>Encender linterna</button>
        <button class="btn btn-ghost" type="button" id="scanPhoto">Usar una foto</button>
        <button class="btn btn-ghost" type="button" id="scanClose">Cancelar</button>
        <input type="file" id="scanFile" accept="image/*" hidden>
      </div>
      <p class="field-hint">La imagen se procesa en este dispositivo. No se guarda ni se envía.</p>`;
    document.body.appendChild(d);
    d.querySelector("#scanClose").addEventListener("click", () => d.close());
    d.querySelector("#scanPhoto").addEventListener("click", () => d.querySelector("#scanFile").click());
    d.querySelector("#scanFile").addEventListener("change", e => {
      const file = e.target.files[0];
      e.target.value = "";
      if (file) Scanner.photo(file);
    });
    d.querySelector("#scanTorch").addEventListener("click", () => Scanner.torch());
    d.addEventListener("close", () => { Scanner.stop(); Scanner._onCode = null; });
    return d;
  },
  status(text, bad) {
    const el = document.getElementById("scanStatus");
    if (!el) return;
    el.textContent = text;
    el.classList.toggle("bad", Boolean(bad));
  },

  open(onCode) {
    const d = Scanner.dialog();
    if (typeof d.showModal !== "function") { toast("Este navegador no permite abrir el lector. Escriba el número del código"); return; }
    if (d.open) return;
    Scanner._onCode = onCode;
    d.showModal();
    Scanner.start();
  },
  finish(code) {
    const done = Scanner._onCode, d = document.getElementById("scanDialog");
    if (navigator.vibrate) navigator.vibrate(60);
    d.close();
    if (done) done(code);
  },

  async start() {
    Scanner.stop();
    const session = Scanner._session, active = () => session === Scanner._session;
    const video = document.getElementById("scanVideo"), box = document.getElementById("scanView"), torch = document.getElementById("scanTorch");
    box.hidden = false;
    Scanner.status("Abriendo la cámara…");
    Scanner.library().catch(() => { if (active()) { Scanner.stop(); box.hidden = true; Scanner.status(SCAN_MESSAGES.library, true); } });
    let stream;
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw Object.assign(new Error(), { name: "unsupported" });
      stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } } });
      if (!active()) { stream.getTracks().forEach(t => t.stop()); return; }
      Scanner._stream = stream;
      video.srcObject = stream;
      await video.play();
    } catch (err) {
      if (!active()) return;
      Scanner.stop();
      box.hidden = true;
      Scanner.status(SCAN_MESSAGES[err.name] || "No se pudo abrir la cámara. Puede usar una foto.", true);
      return;
    }
    if (!active()) return;
    const track = stream.getVideoTracks()[0], caps = track.getCapabilities ? track.getCapabilities() : {};
    if ((caps.focusMode || []).includes("continuous")) track.applyConstraints({ advanced: [{ focusMode: "continuous" }] }).catch(() => {});
    torch.hidden = !caps.torch;
    track.addEventListener("ended", () => { if (active()) { Scanner.stop(); box.hidden = true; Scanner.status("La cámara se desconectó. Puede usar una foto.", true); } });

    Scanner.status("Ubique el código de barras dentro del recuadro.");
    const confirm = scanConfirmer(), started = Date.now();
    const tick = async () => {
      let code = "";
      try {
        if (video.readyState >= 2 && video.videoWidth)
          code = confirm(await Scanner.read(video, visibleRegion(video.videoWidth, video.videoHeight, box.clientWidth, box.clientHeight), 1280));
      } catch { /* si falla la descarga del lector, el aviso ya se mostró */ }
      if (!active()) return;
      if (code) { Scanner.finish(code); return; }
      if (Date.now() - started > 12000) Scanner.status("Aún no se reconoce el código. Acerque el empaque, busque más luz o use una foto.");
      Scanner._timer = setTimeout(tick, 120);
    };
    tick();
  },
  stop() {
    Scanner._session++;
    clearTimeout(Scanner._timer);
    if (Scanner._stream) Scanner._stream.getTracks().forEach(t => t.stop());
    Scanner._stream = null;
    const video = document.getElementById("scanVideo"), torch = document.getElementById("scanTorch");
    if (video) video.srcObject = null;
    if (torch) { torch.hidden = true; torch.setAttribute("aria-pressed", "false"); torch.textContent = "Encender linterna"; }
  },
  async torch() {
    const track = Scanner._stream && Scanner._stream.getVideoTracks()[0], b = document.getElementById("scanTorch");
    if (!track) return;
    const on = b.getAttribute("aria-pressed") !== "true";
    try { await track.applyConstraints({ advanced: [{ torch: on }] }); } catch { b.hidden = true; return; }
    b.setAttribute("aria-pressed", String(on));
    b.textContent = on ? "Apagar linterna" : "Encender linterna";
  },
  async photo(file) {
    Scanner.stop();
    const session = Scanner._session;
    document.getElementById("scanView").hidden = true;
    Scanner.status("Leyendo la foto…");
    let code = "", message = "No se encontró un código de barras en la foto. Use una imagen más cercana, nítida y sin reflejos.";
    try { code = await Scanner.readFile(file); }
    catch (err) { message = err.message === "library" ? SCAN_MESSAGES.library : "No se pudo abrir la foto. Use una imagen JPG o PNG."; }
    if (session !== Scanner._session) return;
    if (code) Scanner.finish(code); else Scanner.status(message, true);
  },

  /* data-scan indica el destino: "producto" abre la ficha, "form" envía el buscador y "#id" llena un campo. */
  deliver(button, code) {
    const target = button.dataset.scan;
    if (target === "producto") { location.hash = "#/producto/" + code; return; }
    const form = button.closest("form");
    const input = target === "form" ? form && form.elements.q : document.querySelector(target);
    if (!input) return;
    input.value = code;
    input.dispatchEvent(new Event("input", { bubbles: true }));
    if (target === "form") form.requestSubmit(); else { input.focus(); toast("Código agregado: " + code); }
  },
  init() {
    document.addEventListener("click", e => {
      const b = e.target.closest("[data-scan]");
      if (b) Scanner.open(code => Scanner.deliver(b, code));
    });
    window.addEventListener("hashchange", () => { const d = document.getElementById("scanDialog"); if (d && d.open) d.close(); });
    // La cámara se libera al cambiar de pestaña y se vuelve a abrir al regresar.
    document.addEventListener("visibilitychange", () => {
      const d = document.getElementById("scanDialog");
      if (!d || !d.open) return;
      if (document.hidden) { if (Scanner._stream) { Scanner.stop(); Scanner._paused = true; } }
      else if (Scanner._paused) { Scanner._paused = false; Scanner.start(); }
    });
  }
};
