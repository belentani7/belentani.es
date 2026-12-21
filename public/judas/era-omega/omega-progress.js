/* BELENTANI OMEGA: local portal fragments only; no identity or analytics data. */
(function (root, factory) {
  const api = factory(root);
  root.OmegaProgress = api;
  if (typeof module === "object" && module.exports) module.exports = api;
})(typeof window === "object" ? window : globalThis, function (root) {
  "use strict";
  const key = "belentani-omega-fragments-v1";
  const allowed = new Set(["Pedro", "Marcos", "Santos", "Belentani", "Humano"]);
  function storage(candidate) {
    if (candidate) return candidate;
    try { return root.localStorage || null; } catch { return null; }
  }
  function normalized(input) {
    if (!Array.isArray(input)) return [];
    return [...new Set(input.filter(item => typeof item === "string" && allowed.has(item)))];
  }
  function read(candidate) {
    try {
      const store = storage(candidate);
      return store ? normalized(JSON.parse(store.getItem(key) || "[]")) : [];
    } catch { return []; }
  }
  function write(input, candidate) {
    try {
      const store = storage(candidate);
      if (!store) return false;
      const values = normalized(Array.from(input));
      if (values.length) store.setItem(key, JSON.stringify(values));
      else store.removeItem(key);
      return true;
    } catch { return false; }
  }
  return Object.freeze({ key, read, write });
});
