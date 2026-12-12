/* localStorage wrapper — namespaced, JSON-safe */
const Store = (() => {
  const PREFIX = 'hsa_';
  const key = k => PREFIX + k;
  return {
    get(k, fallback = null) {
      try { const v = localStorage.getItem(key(k)); return v ? JSON.parse(v) : fallback; }
      catch { return fallback; }
    },
    set(k, val) { try { localStorage.setItem(key(k), JSON.stringify(val)); } catch {} },
    push(k, item) { const arr = this.get(k, []); arr.push(item); this.set(k, arr); return arr; },
    update(k, fn, fallback = null) { const cur = this.get(k, fallback); this.set(k, fn(cur)); return this.get(k); },
    remove(k) { localStorage.removeItem(key(k)); },
    clearAll() { Object.keys(localStorage).filter(x => x.startsWith(PREFIX)).forEach(x => localStorage.removeItem(x)); }
  };
})();