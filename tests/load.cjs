/* Carga los scripts del navegador en un contexto vm compartido (sin DOM). */
const fs = require("fs"), vm = require("vm"), path = require("path");
module.exports = function load(files, exposed, extra) {
  const store = new Map();
  const ctx = vm.createContext({ console, URL, URLSearchParams, AbortController, setTimeout, clearTimeout, Date, Blob, Promise,
    localStorage: { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)) },
    crypto: { randomUUID: () => "id-" + Math.random().toString(16).slice(2) }, ...(extra || {}) });
  const read = f => fs.readFileSync(path.join(__dirname, "..", "js", f), "utf8");
  vm.runInContext(files.map(read).join("\n") + ";this.api={" + exposed.join(",") + "}", ctx);
  return ctx.api;
};
