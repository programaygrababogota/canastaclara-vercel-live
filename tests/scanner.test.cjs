/* Lector de códigos de barras: reglas propias y lectura real con la biblioteca incluida en /vendor. */
const { test } = require("node:test"), assert = require("node:assert/strict");
const fs = require("fs"), path = require("path"), vm = require("vm");
const load = require("./load.cjs");
const root = path.join(__dirname, "..");
const { pickBarcode, scanConfirmer, visibleRegion, SCAN_LIB, SCAN_OPTIONS } = load(["api.js", "scanner.js"], ["pickBarcode", "scanConfirmer", "visibleRegion", "SCAN_LIB", "SCAN_OPTIONS"]);

/* Dibuja un código EAN-13 en una imagen RGBA. */
function ean13(code, { px = 3, h = 120, rotate = false } = {}) {
  const L = ["0001101", "0011001", "0010011", "0111101", "0100011", "0110001", "0101111", "0111011", "0110111", "0001011"];
  const R = L.map(s => s.replace(/./g, c => c === "0" ? "1" : "0")), G = R.map(s => [...s].reverse().join(""));
  const P = ["LLLLLL", "LLGLGG", "LLGGLG", "LLGGGL", "LGLLGG", "LGGLLG", "LGGGLL", "LGLGLG", "LGLGGL", "LGGLGL"][code[0]];
  const bits = "0".repeat(12) + "101" + [...code.slice(1, 7)].map((d, i) => (P[i] === "L" ? L : G)[d]).join("") + "01010" + [...code.slice(7)].map(d => R[d]).join("") + "101" + "0".repeat(12);
  const len = bits.length * px, [w, hh] = rotate ? [h, len] : [len, h], data = new Uint8ClampedArray(w * hh * 4).fill(255);
  for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) if (bits[Math.floor((rotate ? y : x) / px)] === "1") data.fill(0, (y * w + x) * 4, (y * w + x) * 4 + 3);
  return { data, width: w, height: hh };
}

test("solo se aceptan códigos comerciales con dígito de control correcto", () => {
  assert.equal(pickBarcode([{ text: "7702004003508", isValid: true }]), "7702004003508");
  assert.equal(pickBarcode([{ text: "96385074", isValid: true }]), "96385074");
  assert.equal(pickBarcode([{ text: "036000291452", isValid: true }]), "0036000291452");
  assert.equal(pickBarcode([{ text: "7702004003509", isValid: true }]), "");
  assert.equal(pickBarcode([{ text: "https://ejemplo.com" }, { text: "7702004003508", isValid: true }]), "7702004003508");
  assert.equal(pickBarcode([]), ""); assert.equal(pickBarcode(null), "");
});
test("la cámara exige dos lecturas iguales seguidas", () => {
  const c = scanConfirmer();
  assert.equal(c("7702004003508"), ""); assert.equal(c("96385074"), ""); assert.equal(c(""), "");
  assert.equal(c("96385074"), "96385074");
});
test("se analiza solo la parte visible del video", () => {
  assert.deepEqual({ ...visibleRegion(1280, 720, 400, 300) }, { x: 160, y: 0, w: 960, h: 720 });
  assert.deepEqual({ ...visibleRegion(720, 1280, 400, 300) }, { x: 0, y: 370, w: 720, h: 540 });
});
test("la biblioteca incluida lee un código horizontal y uno vertical", async () => {
  const dir = path.join(root, SCAN_LIB);
  class ImageData { constructor(i) { Object.assign(this, i); } }
  const ctx = vm.createContext({ WebAssembly, URL, TextDecoder, TextEncoder, console, ImageData, Blob, setTimeout, clearTimeout, performance, queueMicrotask, Uint8Array, ArrayBuffer });
  vm.runInContext(fs.readFileSync(path.join(dir, "reader.js"), "utf8") + ";this.lib=ZXingWASM", ctx);
  ctx.lib.prepareZXingModule({ overrides: { wasmBinary: fs.readFileSync(path.join(dir, "zxing_reader.wasm")) } });
  for (const rotate of [false, true]) {
    const r = await ctx.lib.readBarcodes(new ImageData(ean13("7702004003508", { rotate })), SCAN_OPTIONS);
    assert.equal(pickBarcode(r), "7702004003508");
  }
  assert.equal(pickBarcode(await ctx.lib.readBarcodes(new ImageData({ data: new Uint8ClampedArray(200 * 200 * 4).fill(255), width: 200, height: 200 }), SCAN_OPTIONS)), "");
});
test("los archivos del lector existen y la página lo carga", () => {
  for (const f of ["reader.js", "zxing_reader.wasm", "LICENSE"]) assert.ok(fs.existsSync(path.join(root, SCAN_LIB, f)), f);
  assert.match(fs.readFileSync(path.join(root, "index.html"), "utf8"), /js\/scanner\.js/);
});
