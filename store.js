// Everything is kept in this phone's own storage (IndexedDB). Nothing is sent anywhere.
const Store = (() => {
  let dbp;
  const open = () => dbp || (dbp = new Promise((ok, no) => {
    const r = indexedDB.open("travel-journal", 1);
    r.onupgradeneeded = () => { r.result.createObjectStore("trips", { keyPath: "id" }); r.result.createObjectStore("photos", { keyPath: "id" }); };
    r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); dbp = null; }; r.result.onclose = () => { dbp = null; }; ok(r.result); };
    r.onerror = () => { dbp = null; no(r.error); };
  }));
  const run = async (store, mode, fn) => {
    const go = async () => { const db = await open(); return new Promise((ok, no) => { const t = db.transaction(store, mode), q = fn(t.objectStore(store)); t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => no(t.error || new Error("storage")); }); };
    try { return await go(); } catch (e) { if (e && e.name === "InvalidStateError") { dbp = null; return go(); } throw e; }
  };
  const trips = () => run("trips", "readonly", (s) => s.getAll());
  const putTrip = (t) => run("trips", "readwrite", (s) => s.put(t));
  const delTrip = (id) => run("trips", "readwrite", (s) => s.delete(id));
  const photo = (id) => run("photos", "readonly", (s) => s.get(id));
  const photoIds = () => run("photos", "readonly", (s) => s.getAllKeys());
  const putPhoto = (p) => run("photos", "readwrite", (s) => s.put(p));
  const delPhoto = (id) => run("photos", "readwrite", (s) => s.delete(id));
  const uid = () => { const b = crypto.getRandomValues(new Uint8Array(9)); return Date.now().toString(36) + Array.from(b, (x) => x.toString(36).padStart(2, "0")).join("").slice(0, 10); };

  // ---- pictures: made smaller, turned the right way up, and redrawn so hidden details such as the location are dropped
  const loadImg = (file) => new Promise((ok, no) => { const u = URL.createObjectURL(file), i = new Image(); i.onload = () => ok([i, u]); i.onerror = () => { URL.revokeObjectURL(u); no(new Error("picture")); }; i.src = u; });
  const shrink = (img, max, q) => new Promise((ok, no) => {
    const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
    const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = "high"; x.drawImage(img, 0, 0, c.width, c.height);
    c.toBlob(async (b) => { const w = c.width, h = c.height; c.width = c.height = 0; b ? ok({ buf: await b.arrayBuffer(), w, h }) : no(new Error("picture")); }, "image/jpeg", q);
  });
  const addPhoto = async (file) => {
    const [img, u] = await loadImg(file);
    try {
      const big = await shrink(img, 1800, .86), small = await shrink(img, 800, .82), p = { id: uid(), at: Date.now(), type: "image/jpeg", w: big.w, h: big.h, buf: big.buf, th: small.buf };
      await putPhoto(p); return p.id;
    } finally { URL.revokeObjectURL(u); img.src = ""; }
  };
  const cache = new Map();
  const url = (id, big) => {
    const k = id + (big ? "+" : "");
    if (!cache.has(k)) cache.set(k, photo(id).then((p) => p ? URL.createObjectURL(new Blob([big ? p.buf : p.th], { type: p.type })) : "").catch(() => { cache.delete(k); return ""; }));
    return cache.get(k);
  };
  const forget = () => { for (const p of cache.values()) p.then((u) => u && URL.revokeObjectURL(u)); cache.clear(); };

  // ---- backup: a plain zip file with trips.json and the pictures
  const T = new Uint32Array(256).map((_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n; });
  const crc = (a) => { let c = ~0; for (let i = 0; i < a.length; i++) c = T[(c ^ a[i]) & 255] ^ (c >>> 8); return ~c >>> 0; };
  const zip = async (files) => {
    const parts = [], dir = []; let off = 0, n = 0;
    for await (const [name, data] of files) {
      const nm = new TextEncoder().encode(name), a = new Uint8Array(data), h = new DataView(new ArrayBuffer(30)), c = crc(a);
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(12, 33, true); h.setUint32(14, c, true); h.setUint32(18, a.length, true); h.setUint32(22, a.length, true); h.setUint16(26, nm.length, true);
      const d = new DataView(new ArrayBuffer(46)); d.setUint32(0, 0x02014b50, true); d.setUint16(4, 20, true); d.setUint16(6, 20, true); d.setUint16(8, 0x0800, true); d.setUint16(14, 33, true); d.setUint32(16, c, true); d.setUint32(20, a.length, true); d.setUint32(24, a.length, true); d.setUint16(28, nm.length, true); d.setUint32(42, off, true);
      parts.push(new Blob([h.buffer, nm, a])); dir.push(d.buffer, nm); off += 30 + nm.length + a.length; n++;
      if (off > 4e9 || n > 65000) throw new Error("too big");
    }
    const cd = new Blob(dir), e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, n, true); e.setUint16(10, n, true); e.setUint32(12, cd.size, true); e.setUint32(16, off, true);
    return new Blob([...parts, cd, e.buffer], { type: "application/zip" });
  };
  const unzip = async (file) => {
    const view = async (a, b) => new DataView(await file.slice(a, b).arrayBuffer()), from = Math.max(0, file.size - 66000), v = await view(from, file.size);
    let e = v.byteLength - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw new Error("not a backup");
    const n = v.getUint16(e + 10, true), size = v.getUint32(e + 12, true), start = v.getUint32(e + 16, true), d = await view(start, start + size), out = new Map(); let p = 0;
    for (let i = 0; i < n; i++) {
      if (d.getUint32(p, true) !== 0x02014b50 || d.getUint16(p + 10, true) !== 0) throw new Error("not a backup");
      const len = d.getUint32(p + 24, true), nl = d.getUint16(p + 28, true), xl = d.getUint16(p + 30, true), cl = d.getUint16(p + 32, true), at = d.getUint32(p + 42, true), c = d.getUint32(p + 16, true);
      const name = new TextDecoder().decode(new Uint8Array(d.buffer, p + 46, nl));
      out.set(name, async () => { const l = await view(at, at + 30), s = at + 30 + l.getUint16(26, true) + l.getUint16(28, true), b = await file.slice(s, s + len).arrayBuffer(); if (b.byteLength !== len || crc(new Uint8Array(b)) !== c) throw new Error("damaged"); return b; });
      p += 46 + nl + xl + cl;
    }
    return out;
  };
  const used = (t) => { const s = new Set(); const add = (k) => { if (k && k.startsWith("p:")) s.add(k.slice(2)); }; add(t.cover); for (const e of t.events) for (const q of e.pics) add(q.k); return s; };
  const backup = async (step) => {
    const all = await trips(), ids = [...new Set(all.flatMap((t) => [...used(t)]))];
    async function* files() {
      yield ["trips.json", new TextEncoder().encode(JSON.stringify({ app: "travel-journal", v: 1, made: new Date().toISOString(), trips: all }))];
      let i = 0; for (const id of ids) { step && step(++i, ids.length); const p = await photo(id); if (p) { yield ["photos/" + id + ".jpg", p.buf]; yield ["small/" + id + ".jpg", p.th]; } }
    }
    return zip(files());
  };
  const restore = async (file, clean, step) => {
    const z = await unzip(file), j = z.get("trips.json"); if (!j) throw new Error("not a backup");
    const o = JSON.parse(new TextDecoder().decode(await j())); if (!o || o.app !== "travel-journal" || !Array.isArray(o.trips)) throw new Error("not a backup");
    const now = new Map((await trips()).map((t) => [t.id, t])), have = new Set(await photoIds()), list = o.trips.map(clean).filter(Boolean), res = { added: 0, kept: 0 };
    const ids = [...new Set(list.flatMap((t) => [...used(t)]))].filter((id) => !have.has(id) && z.has("photos/" + id + ".jpg") && z.has("small/" + id + ".jpg")); let i = 0;
    for (const id of ids) { step && step(++i, ids.length); await putPhoto({ id, at: Date.now(), type: "image/jpeg", buf: await z.get("photos/" + id + ".jpg")(), th: await z.get("small/" + id + ".jpg")() }); }
    for (const t of list) { const old = now.get(t.id); if (old && old.updated >= t.updated) { res.kept++; continue; } await putTrip(t); res.added++; }
    return res;
  };
  const tidy = async (alsoKeep) => { // drop pictures nothing uses any more
    const keep = new Set(alsoKeep); for (const t of await trips()) for (const id of used(t)) keep.add(id);
    for (const id of await photoIds()) if (!keep.has(id)) { const p = await photo(id); if (p && Date.now() - p.at > 864e5) await delPhoto(id); }
  };
  return { trips, putTrip, delTrip, delPhoto, addPhoto, url, forget, uid, backup, restore, used, tidy };
})();
