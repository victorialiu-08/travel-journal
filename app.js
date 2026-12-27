"use strict";
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const h = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const ic = (n, s = 20) => `<svg aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[n]}</svg>`;
const ls = { get(k, d) { try { return JSON.parse(localStorage.getItem("tj:" + k)) ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem("tj:" + k, JSON.stringify(v)); } catch (e) { /* private mode */ } }, del(k) { try { localStorage.removeItem("tj:" + k); } catch (e) { /* private mode */ } } };
const S = { trips: [], trip: null, p: 0, form: null, tf: null, day: null, tray: null, box: null, back: null };

// ------------------------------------------------------------------ dates and words
const DAY = 864e5, iso = (d) => d.toISOString().slice(0, 10), at = (s) => new Date(s + "T00:00:00Z"), okDate = (s) => typeof s === "string" && /^\d{4}-\d\d-\d\d$/.test(s) && !isNaN(at(s)) && iso(at(s)) === s;
const fmt = (s, o) => new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", ...o }).format(at(s));
const today = () => { const d = new Date(); return iso(new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))); };
const dayName = (s) => fmt(s, { weekday: "long" }), dayFull = (s) => dayName(s) + " " + fmt(s, { day: "numeric", month: "long" });
const span = (t) => {
  const a = t.start, b = t.end, y = a.slice(0, 4) === b.slice(0, 4), m = y && a.slice(5, 7) === b.slice(5, 7), full = { day: "numeric", month: "long", year: "numeric" };
  return a === b ? fmt(a, full) : (m ? fmt(a, { day: "numeric" }) : fmt(a, y ? { day: "numeric", month: "long" } : full)) + " to " + fmt(b, full);
};
const clock = (t) => { if (!t) return "Any time"; const [H, M] = t.split(":").map(Number); return ((H + 11) % 12 + 1) + ":" + String(M).padStart(2, "0") + (H < 12 ? " am" : " pm"); };
const part = (t) => !t || t < "12:00" ? 0 : t < "17:30" ? 1 : 2, PN = ["Morning", "Afternoon", "Night"], PI = ["rise", "sun", "moon"], PW = ["b-but", "b-blue", "b-lilac"];
const plural = (n, w) => n + " " + w + (n === 1 ? "" : "s");
const days = (t) => { const s = new Set(t.events.map((e) => e.date)); for (const d in t.days) if (t.days[d].title || t.days[d].temp !== "" || t.days[d].wx) s.add(d); for (let d = +at(t.start), n = 0; d <= +at(t.end) && n < 370; d += DAY, n++) s.add(iso(new Date(d))); return [...s].sort(); };
const eventsOn = (t, d) => t.events.filter((e) => e.date === d).sort((a, b) => a.t < b.t ? -1 : a.t > b.t ? 1 : a.at - b.at);
const dayInfo = (t, d) => t.days[d] || { title: "", temp: "", unit: "C", wx: "" };

// ------------------------------------------------------------------ keep only what we understand (used when a backup is brought back)
const str = (v, n) => typeof v === "string" ? v.slice(0, n) : "", okSt = (k) => typeof k === "string" && Object.hasOwn(STICKER_NAME, k);
const okPic = (k) => typeof k === "string" && (/^p:[a-z0-9]{8,30}$/.test(k) || (k.startsWith("s:") && okSt(k.slice(2)))), okCover = (k) => typeof k === "string" && (/^p:[a-z0-9]{8,30}$/.test(k) || (k.startsWith("c:") && Object.hasOwn(COVERS, k.slice(2))));
const clean = (t) => {
  if (!t || !/^[a-z0-9]{8,30}$/.test(t.id) || !okDate(t.start) || !okDate(t.end)) return null;
  const o = { id: t.id, name: str(t.name, 60) || "A trip", countries: (Array.isArray(t.countries) ? t.countries : []).filter((c) => Object.hasOwn(COUNTRY, c)), start: t.start, end: t.end < t.start ? t.start : t.end, who: str(t.who, 60), colour: Object.hasOwn(COLOURS, t.colour) ? t.colour : "blue", cover: okCover(t.cover) ? t.cover : "c:balloon", caption: str(t.caption, 40), stickers: (Array.isArray(t.stickers) ? t.stickers : []).filter(okSt).slice(0, 3), days: {}, events: [], updated: Number(t.updated) || 0 };
  for (const d in t.days || {}) if (okDate(d)) { const x = t.days[d] || {}; o.days[d] = { title: str(x.title, 60), temp: x.temp !== "" && x.temp != null && isFinite(x.temp) ? Number(x.temp) : "", unit: x.unit === "F" ? "F" : "C", wx: Object.hasOwn(WEATHER, x.wx) ? x.wx : "" }; }
  for (const e of Array.isArray(t.events) ? t.events : []) if (e && okDate(e.date)) o.events.push({ id: /^[a-z0-9]{8,30}$/.test(e.id) ? e.id : Store.uid(), date: e.date, t: /^([01]\d|2[0-3]):[0-5]\d$/.test(e.t) ? e.t : "", kind: e.kind === "ate" ? "ate" : "did", name: str(e.name, 80), place: str(e.place, 80), text: str(e.text, 5000), stk: okSt(e.stk) ? e.stk : "", pics: (Array.isArray(e.pics) ? e.pics : []).filter((q) => q && okPic(q.k)).map((q) => ({ k: q.k, cap: str(q.cap, 40) })), at: Number(e.at) || 0 });
  return o;
};

// ------------------------------------------------------------------ pictures
const stk = (k, cls = "", alt) => `<img class="${cls}" src="art/st/${h(k)}.webp" alt="${h(alt ?? STICKER_NAME[k] + " sticker")}" draggable="false">`;
const pic = (k, alt, cls = "", big) => k.startsWith("p:") ? `<img class="${cls}" data-ph="${h(k.slice(2))}"${big ? " data-big" : ""} alt="${h(alt)}" draggable="false">` : k.startsWith("c:") ? `<img class="${cls}" src="art/covers/${h(k.slice(2))}.webp" alt="${h(alt)}" draggable="false">` : `<img class="${cls} drawn" src="art/st/${h(k.slice(2))}.webp" alt="${h(alt)}" draggable="false">`;
const hydrate = (root) => { for (const i of $$("img[data-ph]", root)) { const id = i.dataset.ph, big = i.hasAttribute("data-big"); i.removeAttribute("data-ph"); Store.url(id, big).then((u) => { if (u) i.src = u; else i.classList.add("lost"); }); } };
const put = (el, html) => { el.innerHTML = html; hydrate(el); };
let toastT; const toast = (m) => { const e = $("#toast"); e.textContent = m; e.className = "on"; clearTimeout(toastT); toastT = setTimeout(() => { e.className = ""; }, 3200); };
const failed = (e) => { console.warn(e); toast(e && e.name === "QuotaExceededError" ? "Your phone is out of space, so that wasn't saved." : "That didn't save. Please try again."); };
const save = async (t) => { t.updated = Date.now(); await Store.putTrip(t); const i = S.trips.findIndex((x) => x.id === t.id); if (i < 0) S.trips.push(t); else S.trips[i] = t; };

// ------------------------------------------------------------------ one event, drawn the same on the page and in the preview
const eventHTML = (e, flip, live) => {
  const n = e.pics.length, text = (e.text || "").trim(), side = n === 1 && text && text.length <= 150, solo = n === 1 && !text, name = e.name.trim() || (e.kind === "ate" ? "Something tasty" : "Somewhere nice");
  const pics = e.pics.map((p, j) => {
    const cls = side ? "half tall" : solo ? (e.stk ? "w68" : "w82") : n === 1 ? "w82" : n % 2 && !j ? "w88" : "half", cap = (p.cap || "").trim(), tag = live ? "button" : "span";
    return `<${tag} class="pol ${cls}${cap ? " cap" : ""}${(j + (flip ? 1 : 0)) % 2 ? " r" : ""}"${live ? ` type="button" data-a="look" data-e="${h(e.id)}" data-i="${j}" aria-label="See ${h(cap || name)} bigger"` : ""}><span class="ph">${pic(p.k, cap || name)}</span>${cap ? `<span class="cp">${h(cap)}</span>` : ""}</${tag}>`;
  }).join("");
  return `<div class="ehead"><div class="grow"><p class="tm">${clock(e.t)}${e.kind === "ate" ? `<span class="ate">${ic("bowl", 16)}We ate</span>` : ""}</p><h4>${h(name)}</h4>${e.place ? `<p class="pl">${h(e.place)}</p>` : ""}</div>${e.stk && !solo ? stk(e.stk, "stop") : ""}${live ? `<button type="button" class="pen" data-a="edit" data-e="${h(e.id)}" aria-label="Change ${h(name)}">${ic("edit", 18)}</button>` : ""}</div>${pics || text ? `<div class="ebody${flip && side ? " flip" : ""}">${pics}${e.stk && solo ? stk(e.stk, "sside") : ""}${text ? `<p class="tx${side ? " half" : ""}">${h(text)}</p>` : ""}</div>` : ""}`;
};

// ------------------------------------------------------------------ my trips
const shelf = () => {
  const list = S.trips.slice().sort((a, b) => a.start < b.start ? 1 : a.start > b.start ? -1 : 0);
  put($("#app"), `<div class="paper"></div><div class="shelf"><header><div><h1>My trips</h1><p>${list.length ? plural(list.length, "book") : "No books yet"}</p></div>${stk("any-case", "", "")}<button type="button" class="round" data-a="settings" aria-label="Settings and backup">${ic("gear", 22)}</button></header>
${list.length ? `<main>${list.map((t) => { const c = COLOURS[t.colour]; return `<button type="button" class="book" data-a="open" data-v="${h(t.id)}" style="--c:${c.c};--s:${c.s}"><span class="bpic">${pic(t.cover, "")}</span><b>${h(t.name)}</b><span>${fmt(t.start, { month: "long", year: "numeric" })}</span><span>${plural(days(t).length, "day")}</span></button>`; }).join("")}</main>` : `<main class="none">${stk("any-hat", "", "")}<h2>Where did you go?</h2><p>Each trip gets its own book, with a page for every day.</p></main>`}
<footer><button type="button" class="big" data-a="new">${ic("plus")}Start a new book</button></footer></div>`);
};
const openTrip = (t, p = 0) => { S.trip = t; S.p = Math.max(0, Math.min(days(t).length, p)); book(); };
const closeTrip = () => { S.trip = null; Store.forget(); shelf(); };

// ------------------------------------------------------------------ the book
const cover = (t) => {
  const c = COLOURS[t.colour], n = [...t.name].length, long = Math.max(...t.name.split(/\s+/).map((w) => [...w].length)), size = Math.min(60, n <= 7 ? 60 : n <= 12 ? 46 : n <= 24 ? 36 : 28, Math.floor(440 / long));
  return `<div class="cover" style="--s:${c.s}"><div class="paper"></div><i class="spine"></i><div class="cin"><div class="ctitle"><img src="art/${c.w}.webp" alt=""><h1 style="font-size:${size}px">${h(t.name)}</h1><p>${h(span(t))}${t.who ? ", with " + h(t.who) : ""}</p></div><div class="cphoto${t.caption ? " cap" : ""}">${pic(t.cover, "Cover picture")}${t.caption ? `<p>${h(t.caption)}</p>` : ""}</div><div class="cst">${t.stickers.map((k) => stk(k)).join("")}</div><button type="button" class="pill" data-a="editTrip">${ic("edit", 18)}Change the cover</button></div></div>`;
};
const dayPage = (t, d, j) => {
  const i = dayInfo(t, d), evs = eventsOn(t, d); let c = 0, m = 0;
  const parts = [0, 1, 2].map((q) => { const l = evs.filter((e) => part(e.t) === q); if (!l.length) return ""; const road = m++ ? `<img class="road" src="art/seg${(m % 2) + 1}.webp" alt="">` : ""; return `<section>${road}<h3 class="part"><img src="art/${PW[q]}.webp" alt="">${ic(PI[q], 24)}<span>${PN[q]}</span></h3>${l.map((e) => `<article class="ev" id="e-${h(e.id)}" data-a="edit" data-e="${h(e.id)}">${eventHTML(e, c++ % 2 === 1, true)}</article>`).join("")}</section>`; }).join("");
  const wx = i.wx || i.temp !== "";
  return `<div class="day"><div class="dhead"><div class="grow"><p class="tm">Day ${j}</p><h2>${h(dayFull(d))}</h2>${i.title ? `<p class="dt">${h(i.title)}</p>` : ""}</div><button type="button" class="pill" data-a="day" aria-label="Weather and title of the day${wx ? ": " + h((WEATHER[i.wx] || "") + " " + i.temp) : ""}">${i.wx ? ic(i.wx, 22) : wx ? "" : ic("sun", 22) + "Add"}${i.temp !== "" ? `<span>${h(i.temp)}<i class="deg">°</i>${i.unit}</span>` : ""}</button></div>${parts || `<div class="blank">${stk("any-case", "", "")}<h3>What did you do first?</h3><button type="button" class="soft" data-a="add">Start this page</button></div>`}</div>`;
};
const sheetHTML = (j) => { const t = S.trip, d = days(t); return `<div class="scroll">${j ? dayPage(t, d[j - 1], j) : cover(t)}</div><i class="fold"></i>`; };
const mkSheet = (j) => { const e = document.createElement("article"); e.className = "leaf"; e.dataset.j = j; e.style.zIndex = 1000 - j; put(e, sheetHTML(j)); return e; };
const leaf = (j) => $(`.leaf[data-j="${j}"]`), ang = (e, a, fast) => { if (e) { e.style.transition = fast ? "none" : ""; e.style.transform = a ? `rotateY(${a}deg)` : ""; } };
const TABS = ["#fbe3a3", "#f9c9d2", "#c9eadb", "#bfdcf5", "#dccff6", "#fbd3c4"];
const book = () => {
  const t = S.trip, D = days(t);
  put($("#app"), `<div class="paper"></div><div class="bookv" style="--s:${COLOURS[t.colour].s}"><nav class="tabs" aria-label="Days"><button type="button" class="home" data-a="home" aria-label="All my trips">${ic("book", 26)}</button><div class="tscroll">${D.map((d, j) => `<button type="button" data-a="go" data-v="${j + 1}" aria-label="${h(dayFull(d))}" style="--c:${TABS[j % 6]}"><span>${fmt(d, { weekday: "short" })}</span><b>${+d.slice(8)}</b></button>`).join("")}</div></nav><div class="stage"><i class="b1"></i><i class="b2"></i></div><nav class="foot" aria-label="Turn the page"><button type="button" class="round" data-a="prev" aria-label="Page before">${ic("back", 22)}</button><button type="button" class="big" data-a="main"></button><button type="button" class="round" data-a="next" aria-label="Next page">${ic("next", 22)}</button></nav></div>`);
  settle(); swipe($(".stage"));
};
let settleT;
const settle = () => { // only the open page and its two neighbours are kept
  clearTimeout(settleT); if (!S.trip) return; const st = $(".stage"), n = days(S.trip).length, p = S.p; if (!st) return;
  for (const e of $$(".leaf", st)) if (Math.abs(e.dataset.j - p) > 1) e.remove();
  for (const j of [p - 1, p, p + 1]) if (j >= 0 && j <= n) { let e = leaf(j); if (!e) st.append(e = mkSheet(j)); ang(e, j < p ? -120 : 0, true); e.inert = j !== p; e.setAttribute("aria-hidden", j !== p); }
  chrome();
};
const chrome = () => {
  const D = days(S.trip), p = S.p;
  $$(".tscroll button").forEach((b, j) => { b.classList.toggle("on", j + 1 === p); b.setAttribute("aria-pressed", j + 1 === p); });
  const on = $(".tscroll .on"), box = $(".tscroll"); if (box) box.scrollTo({ left: on ? on.offsetLeft - box.clientWidth / 2 + 24 : 0, behavior: "smooth" });
  $(".foot .big").textContent = p ? "Add to " + dayName(D[p - 1]) : "Open the book"; $("[data-a=prev]").disabled = !p; $("[data-a=next]").disabled = p >= D.length;
};
const turn = (to) => {
  const n = days(S.trip).length, p = S.p, st = $(".stage"); to = Math.max(0, Math.min(n, to));
  if (to === p) { ang(leaf(p), 0); ang(leaf(p - 1), -120); settleT = setTimeout(settle, 480); return; }
  clearTimeout(settleT);
  if (!leaf(to)) { const e = mkSheet(to); ang(e, to < p ? -120 : 0, true); st.append(e); }
  for (const e of $$(".leaf", st)) if (+e.dataset.j !== p && +e.dataset.j !== to) e.remove();
  void st.offsetWidth; S.p = to; if (to > p) { ang(leaf(p), -120); ang(leaf(to), 0); } else ang(leaf(to), 0);
  chrome(); settleT = setTimeout(settle, 480);
};
const redraw = (id) => { const y = $(".scroll", leaf(S.p) || document)?.scrollTop || 0; book(); const s = $(".scroll", leaf(S.p)); s.scrollTop = y; if (id) { const e = document.getElementById("e-" + id); if (e) { const r = e.getBoundingClientRect(), q = s.getBoundingClientRect(); if (r.top < q.top || r.bottom > q.bottom) s.scrollTop += r.top - q.top - 70; } } };
let moved = false;
const swipe = (st) => {
  let d = null; const n = () => days(S.trip).length;
  st.addEventListener("pointerdown", (e) => { moved = false; if (d && d.on) return; d = { x: e.clientX, y: e.clientY, id: e.pointerId, on: false, dx: 0 }; });
  st.addEventListener("pointermove", (e) => {
    if (!d || e.pointerId !== d.id) return; const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (!d.on) { if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy) * 1.3) return; clearTimeout(settleT); settle(); d.on = moved = true; try { st.setPointerCapture(e.pointerId); } catch (x) { /* pointer already gone */ } }
    d.dx = dx; const k = Math.min(1, Math.abs(dx) / st.clientWidth), p = S.p;
    if (dx < 0) { ang(leaf(p - 1), -120, true); ang(leaf(p), p < n() ? -110 * k : -12 * k, true); } else { ang(leaf(p), 0, true); if (p) ang(leaf(p - 1), -110 + 110 * k, true); }
  });
  const end = (ok) => () => { const q = d; d = null; if (!q || !q.on) return; setTimeout(() => { moved = false; }, 60); void st.offsetWidth; turn(ok && q.dx < -50 ? S.p + 1 : ok && q.dx > 50 ? S.p - 1 : S.p); };
  st.addEventListener("pointerup", end(true)); st.addEventListener("pointercancel", end(false));
};

// ------------------------------------------------------------------ full-screen forms
const field = (l, x) => `<label class="f"><span>${l}</span>${x}</label>`, group = (l, x) => `<div class="f"><span>${l}</span>${x}</div>`;
const panel = (title, body, foot) => { put($("#sheet"), `<section class="panel" role="dialog" aria-modal="true" aria-label="${h(title)}"><header><h2>${h(title)}</h2><button type="button" class="round" data-a="close" aria-label="Close">${ic("x")}</button></header><div class="pbody">${body}</div>${foot ? `<footer>${foot}</footer>` : ""}</section>`); $("#app").inert = true; };
const shut = () => { $("#sheet").innerHTML = ""; $("#app").inert = false; S.form = S.tf = S.day = null; ls.del("draft"); };
const over = (html) => { put($("#top"), `<div class="dim" data-a="topclose"></div>${html}`); $("#sheet").inert = true; $("#app").inert = true; };
const topClose = () => { $("#top").innerHTML = ""; $("#sheet").inert = false; $("#app").inert = !!$("#sheet").firstChild; S.tray = S.view = null; if (S.box) { const f = S.box; S.box = null; f(false); } };
const ask = (q, yes, no = "Keep it") => new Promise((ok) => { over(`<section class="ask" role="alertdialog" aria-modal="true" aria-label="${h(q)}"><p>${h(q)}</p><button type="button" class="big red" data-a="yes">${h(yes)}</button><button type="button" class="soft" data-a="topclose">${h(no)}</button></section>`); S.box = ok; });

// stickers: the trip's own countries first, then everywhere, then any other country
const setsFor = (cs) => [...cs.filter((c) => STICKER_SETS[c]), "any"];
const setName = (c) => c === "any" ? "Everywhere" : COUNTRY[c];
const strip = (cs, cur, a, x = "") => `<div class="strips">${setsFor(cs).map((c) => `<div><p class="cn">${h(setName(c))}</p><div class="grid">${STICKER_SETS[c].map((k) => tile(k, cur, a)).join("")}</div></div>`).join("")}${cur.filter((k) => !setsFor(cs).includes(k.split("-")[0])).length ? `<div><p class="cn">From another country</p><div class="grid">${cur.filter((k) => !setsFor(cs).includes(k.split("-")[0])).map((k) => tile(k, cur, a)).join("")}</div></div>` : ""}<button type="button" class="soft wide" data-a="more" data-v="${a}">Stickers from other countries</button>${x}</div>`;
const tile = (k, cur, a) => `<button type="button" class="tile" data-a="${a}" data-v="${k}" aria-label="${h(STICKER_NAME[k])}" aria-pressed="${cur.includes(k)}">${stk(k, "", "")}</button>`;
const tray = (use, own) => { // use: sticker | cover | picture
  S.tray = { use }; const cs = tripCountries(), rest = Object.keys(STICKER_SETS).filter((c) => c !== "any" && !cs.includes(c)).sort((a, b) => COUNTRY[a].localeCompare(COUNTRY[b])), list = own ? [...setsFor(cs), ...rest] : rest;
  over(`<section class="tray" role="dialog" aria-modal="true" aria-label="Choose a drawing"><header><h2>${own ? "Choose a drawing" : "Other countries"}</h2><button type="button" class="round" data-a="topclose" aria-label="Close">${ic("x")}</button></header><div class="tbody">${list.map((c) => `<p class="cn">${h(setName(c))}</p><div class="grid">${STICKER_SETS[c].map((k) => tile(k, [], "take")).join("")}</div>`).join("")}</div></section>`);
};
const tripCountries = () => (S.tf ? S.tf.t.countries : S.trip ? S.trip.countries : []);

// ---- something we did or ate
const newEvent = (d) => { const l = eventsOn(S.trip, d).map((e) => e.t).filter(Boolean).pop(); return { id: "", date: d, t: l ? String(Math.min(23, +l.slice(0, 2) + 1)).padStart(2, "0") + ":00" : "09:00", kind: "did", name: "", place: "", pics: [], text: "", stk: "", at: 0 }; };
const openForm = (e, fresh = [], was) => { S.form = { e: JSON.parse(JSON.stringify(e)), fresh, was: was ?? JSON.stringify(e) }; drawForm(); };
const drawForm = () => {
  const f = S.form.e, food = f.kind === "ate", D = days(S.trip);
  panel(f.id ? "Change this" : "Add to " + dayName(f.date), `<div class="row two">${[["did", "What we did", "pin"], ["ate", "What we ate", "bowl"]].map(([k, n, i]) => `<button type="button" class="seg ${k}" data-a="kind" data-v="${k}" aria-pressed="${f.kind === k}">${ic(i, 22)}${n}</button>`).join("")}</div>
<div class="row"><div class="tw">${field("What time", `<input type="time" data-f="t" value="${h(f.t)}">`)}</div><div class="grow">${field("Which day", `<select data-f="date">${D.map((d) => `<option value="${d}"${d === f.date ? " selected" : ""}>${h(fmt(d, { weekday: "short", day: "numeric", month: "short" }))}</option>`).join("")}</select>`)}</div></div><p class="where" id="where"></p>
${field(food ? "What was it" : "Where, or what", `<input data-f="name" maxlength="80" placeholder="${food ? "Type what you ate" : "Type the place"}" value="${h(f.name)}">`)}${food ? field("Where", `<input data-f="place" maxlength="80" placeholder="If you want to remember it" value="${h(f.place)}">`) : ""}
${group("Pictures", `<label class="addp">${ic("cam", 24)}<span id="addt">Add photos</span><input type="file" accept="image/*" multiple data-pick="event"></label><button type="button" class="soft wide" data-a="draw">${ic("smile", 22)}Use a drawing instead</button><ol id="pics"></ol>`)}
${field("Write about it, if you like", `<textarea data-f="text" maxlength="5000" rows="4">${h(f.text)}</textarea>`)}
${group("A sticker, if you like", `<div id="stks"></div>`)}${group("On the page", `<div class="pv" id="pv"></div>`)}`, (f.id ? `<button type="button" class="red" data-a="delEvent">Take out</button>` : "") + `<button type="button" class="big" data-a="saveEvent">Put it on the page</button>`);
  drawPics(); drawStk(); live();
};
const drawPics = () => { const l = S.form.e.pics; put($("#pics"), l.map((p, j) => `<li>${pic(p.k, "", "th")}<input data-cap="${j}" maxlength="40" aria-label="Caption for picture ${j + 1}" placeholder="Caption, if you like" value="${h(p.cap)}">${j ? `<button type="button" data-a="picUp" data-i="${j}" aria-label="Move picture ${j + 1} up">${ic("up", 18)}</button>` : ""}<button type="button" data-a="picDel" data-i="${j}" aria-label="Take picture ${j + 1} out">${ic("x", 18)}</button></li>`).join("")); };
const drawStk = () => put($("#stks"), strip(S.trip.countries, S.form.e.stk ? [S.form.e.stk] : [], "stick"));
const live = () => { const f = S.form.e, b = eventsOn(S.trip, f.date).filter((e) => e.id !== f.id && e.t <= f.t).pop(); $("#where").textContent = PN[part(f.t)] + (b ? ", after " + (b.name || "the last one") : ", first on the page"); put($("#pv"), eventHTML(f, false, false)); keep(); };
let keepT; const keep = () => { clearTimeout(keepT); keepT = setTimeout(keepNow, 300); };
const keepNow = () => { clearTimeout(keepT); if (S.form && S.trip) ls.set("draft", { trip: S.trip.id, ...S.form }); };
const dirty = () => S.form && JSON.stringify(S.form.e) !== S.form.was;
const dropFresh = async (ids, inUse) => { for (const id of ids) if (!inUse.has(id)) await Store.delPhoto(id).catch(() => {}); };
const saveEvent = async () => {
  const { e, fresh } = S.form, t = structuredClone(S.trip), now = { ...e, id: e.id || Store.uid(), at: e.at || Date.now(), name: e.name.trim(), place: e.kind === "ate" ? e.place.trim() : "", text: e.text.trim() };
  if (!now.name && !now.text && !now.pics.length && !now.stk) { toast("Add a name, a picture or a few words first."); return; }
  const before = Store.used(S.trip), i = t.events.findIndex((x) => x.id === now.id); if (i < 0) t.events.push(now); else t.events[i] = now;
  try { await save(t); } catch (x) { failed(x); return; }
  S.trip = t; S.p = days(t).indexOf(now.date) + 1; shut(); redraw(now.id); await dropFresh([...fresh, ...before], Store.used(t));
};
const delEvent = async () => {
  if (!await ask("Take this out of the book? Its pictures and words go too.", "Take it out")) return;
  const { e, fresh } = S.form, t = structuredClone(S.trip), before = Store.used(t); t.events = t.events.filter((x) => x.id !== e.id);
  try { await save(t); } catch (x) { failed(x); return; }
  const D = days(t); S.trip = t; S.p = Math.min(S.p, D.length); shut(); redraw(); await dropFresh([...fresh, ...before], Store.used(t));
};
const pick = async (input) => {
  const files = [...input.files], use = input.dataset.pick; input.value = ""; if (!files.length) return;
  if (use === "restore") { bring(files[0]); return; }
  const o = use === "event" ? S.form : S.tf, lab = $("#addt"), old = lab && lab.textContent; let bad = 0;
  if (o.busy) return; o.busy = true;
  for (const [i, f] of files.entries()) {
    if (lab) lab.textContent = files.length > 1 ? `Adding ${i + 1} of ${files.length}` : "Adding";
    try {
      const id = await Store.addPhoto(f); if (o !== S.form && o !== S.tf) { await Store.delPhoto(id); return; }
      o.fresh.push(id);
      if (use === "event") { o.e.pics.push({ k: "p:" + id, cap: "" }); drawPics(); live(); } else { o.t.cover = "p:" + id; drawCover(); }
    } catch (e) { if (e && e.name === "QuotaExceededError") { failed(e); break; } bad++; }
  }
  o.busy = false; if (lab && lab.isConnected) lab.textContent = old; if (bad) toast(bad === 1 ? "One picture couldn't be opened." : bad + " pictures couldn't be opened.");
};

// ---- the day's title and weather
const openDay = (d) => {
  S.day = { d, ...dayInfo(S.trip, d), unit: S.trip.days[d]?.unit || ls.get("unit", "C") }; const i = S.day;
  panel(dayFull(d), `${field("A title for the day", `<input data-d="title" maxlength="60" placeholder="Rain all day, or anything" value="${h(i.title)}">`)}${group("How warm", `<div class="row"><div class="step"><button type="button" data-a="temp" data-v="-1" aria-label="Colder">${ic("minus")}</button><input type="number" step="any" data-d="temp" aria-label="Temperature" placeholder="Type it" value="${h(i.temp)}"><button type="button" data-a="temp" data-v="1" aria-label="Warmer">${ic("plus")}</button></div><div class="row units">${["C", "F"].map((u) => `<button type="button" class="seg" data-a="unit" data-v="${u}" aria-pressed="${i.unit === u}"><span><i class="deg">°</i>${u}</span></button>`).join("")}</div></div>`)}${group("Weather", `<div class="row">${Object.keys(WEATHER).map((k) => `<button type="button" class="seg wx" data-a="wx" data-v="${k}" aria-label="${WEATHER[k]}" aria-pressed="${i.wx === k}">${ic(k, 24)}</button>`).join("")}</div>`)}`, `<button type="button" class="big" data-a="saveDay">Done</button>`);
};
const saveDay = async () => { const { d, title, temp, unit, wx } = S.day, t = structuredClone(S.trip); t.days[d] = { title: title.trim(), temp: temp === "" ? "" : Number(temp), unit, wx }; ls.set("unit", unit); try { await save(t); } catch (x) { failed(x); return; } S.trip = t; shut(); redraw(); };

// ---- a trip
const blankTrip = () => ({ id: "", name: "", countries: [], start: today(), end: today(), who: "", colour: Object.keys(COLOURS)[S.trips.length % 6], cover: "c:balloon", caption: "", stickers: [], days: {}, events: [], updated: 0 });
const openTripForm = (t) => {
  S.tf = { t: structuredClone(t), fresh: [], was: JSON.stringify(t), own: !!t.id }; const f = S.tf.t;
  panel(f.id ? "Change this book" : "A new book", `${field("Where are you going", `<input data-t="name" maxlength="60" placeholder="Kyoto, or any name" value="${h(f.name)}">`)}<div id="cty"></div>
<div class="row two">${field("First day", `<input type="date" data-t="start" value="${f.start}">`)}${field("Last day", `<input type="date" data-t="end" value="${f.end}">`)}</div>
${field("With whom, if you like", `<input data-t="who" maxlength="60" placeholder="Names" value="${h(f.who)}">`)}
${group("Colour of the book", `<div class="row cols">${Object.entries(COLOURS).map(([k, c]) => `<button type="button" data-a="colour" data-v="${k}" aria-label="${c.n}" aria-pressed="${f.colour === k}" style="--c:${c.c};--s:${c.s}"></button>`).join("")}</div>`)}
${group("Picture on the cover", `<div id="cov"></div><label class="addp">${ic("cam", 24)}<span id="addt">Use my own photo</span><input type="file" accept="image/*" data-pick="cover"></label>`)}
${field("Words under the picture, if you like", `<input data-t="caption" maxlength="40" placeholder="Our spring trip" value="${h(f.caption)}">`)}
${group("Up to three stickers for the cover", `<div id="stks"></div>`)}${f.id ? `<button type="button" class="red wide" data-a="delTrip">Delete this book</button>` : ""}`, `<button type="button" class="big" data-a="saveTrip">${f.id ? "Done" : "Make the book"}</button>`);
  drawCountry(); drawCover();
};
const drawCountry = () => {
  const f = S.tf.t; put($("#cty"), group("Which country", `${f.countries.length ? `<div class="chips">${f.countries.map((c) => `<span>${h(COUNTRY[c])}<button type="button" data-a="noCountry" data-v="${c}" aria-label="Take out ${h(COUNTRY[c])}">${ic("x", 16)}</button></span>`).join("")}</div>` : ""}<select data-country aria-label="Choose a country"><option value="">${f.countries.length ? "Add another country" : "Choose a country"}</option>${COUNTRY_LIST.filter((c) => !f.countries.includes(c)).map((c) => `<option value="${c}">${h(COUNTRY[c])}</option>`).join("")}</select><p class="note">${f.countries.length ? h(f.countries.some((c) => STICKER_SETS[c]) ? "You'll get stickers for " + f.countries.filter((c) => STICKER_SETS[c]).map((c) => COUNTRY[c]).join(" and ") + "." : "There are no stickers just for here yet. You can use the ones for everywhere, or borrow from another country.") : "This decides which stickers you get."}</p>`));
  put($("#stks"), strip(f.countries, f.stickers, "tstick"));
};
const drawCover = () => { const f = S.tf.t, own = f.cover.startsWith("p:"); put($("#cov"), `<div class="covs">${own ? `<button type="button" aria-label="My photo" aria-pressed="true">${pic(f.cover, "")}</button>` : ""}${Object.keys(COVERS).map((k) => `<button type="button" data-a="cover" data-v="c:${k}" aria-label="${COVERS[k]}" aria-pressed="${f.cover === "c:" + k}"><img src="art/covers/${k}.webp" alt=""></button>`).join("")}</div>`); const on = $("#cov [aria-pressed=true]"), b = $(".covs"); if (on) b.scrollLeft = on.offsetLeft - 40; };
const saveTrip = async () => {
  const { t, fresh, was } = S.tf; t.name = t.name.trim(); t.who = t.who.trim(); t.caption = t.caption.trim();
  if (!t.name) { toast("Give the book a name first."); $("[data-t=name]").focus(); return; }
  if (!okDate(t.start) || !okDate(t.end)) { toast("Choose the first and last day."); return; }
  if (t.end < t.start) { toast("The last day is before the first day."); return; }
  if ((at(t.end) - at(t.start)) / DAY > 365) { toast("One book can hold up to a year. Please check the dates."); return; }
  const isNew = !t.id, old = JSON.parse(was); if (isNew) t.id = Store.uid();
  try { await save(t); } catch (x) { if (isNew) t.id = ""; failed(x); return; }
  shut(); if (isNew) openTrip(t, 0); else { S.trip = t; S.p = Math.min(S.p, days(t).length); redraw(); }
  await dropFresh([...fresh, ...(isNew ? [] : Store.used(old))], Store.used(t));
  if (isNew && navigator.storage?.persist) navigator.storage.persist().catch(() => {});
};
const delTrip = async () => {
  const t = S.trip; if (!await ask(`Delete “${t.name}” and everything in it? This can't be undone.`, "Delete the book")) return;
  try { await Store.delTrip(t.id); } catch (x) { failed(x); return; }
  const fresh = S.tf.fresh; S.trips = S.trips.filter((x) => x.id !== t.id); shut(); closeTrip(); await dropFresh([...fresh, ...Store.used(t)], new Set()); toast("The book is gone.");
};

// ---- looking at a picture
const look = (id, i) => { const e = S.trip.events.find((x) => x.id === id); if (!e) return; S.view = { id, i }; const p = e.pics[i], n = e.pics.length; over(`<section class="look" role="dialog" aria-modal="true" aria-label="Picture ${i + 1} of ${n}">${pic(p.k, p.cap || e.name, "", true)}${p.cap ? `<p>${h(p.cap)}</p>` : ""}<div class="row">${n > 1 ? `<button type="button" class="round" data-a="lookBy" data-v="-1" aria-label="Picture before"${i ? "" : " disabled"}>${ic("back", 22)}</button>` : ""}<button type="button" class="soft" data-a="topclose">Close</button>${n > 1 ? `<button type="button" class="round" data-a="lookBy" data-v="1" aria-label="Next picture"${i < n - 1 ? "" : " disabled"}>${ic("next", 22)}</button>` : ""}</div></section>`); };

// ---- settings and backup
const standalone = () => navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;
const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const appLink = () => new URL("./", location.href).href.split(/[?#]/)[0];
const settings = () => {
  const b = ls.get("backup", 0);
  panel("Settings", `<div class="card"><div class="ct"><h3>Keep a copy</h3>${stk("any-case", "", "")}</div><p>Your books live only on this phone. If the phone is lost, or the app is deleted, they go with it. A backup is one file with every book and photo, which you can keep in Files or iCloud.</p><p class="note">${b ? "Last backup: " + h(new Intl.DateTimeFormat("en-GB", { dateStyle: "long" }).format(new Date(b))) : "No backup yet."}</p><button type="button" class="big" data-a="backup" id="bk">Make a backup</button><label class="soft wide pickf">Bring back a backup<input type="file" accept=".zip,application/zip" data-pick="restore"></label></div>
<div class="card"><h3>Give it to a friend</h3><p>Send them the link. They get their own empty journal on their own phone. They can't see your books, and you can't see theirs.</p><button type="button" class="soft wide" data-a="share">${ic("share")}Send the link</button></div>
<div class="card"><h3>What leaves your phone</h3><p>Nothing you write, and none of your photos. You type the place and the temperature yourself. Photos lose their hidden location when you add them.</p></div>`);
};
const backup = async (btn) => {
  if (S.back) { const f = S.back; try { if (navigator.canShare?.({ files: [f] })) await navigator.share({ files: [f] }); else { const a = document.createElement("a"), u = URL.createObjectURL(f); a.href = u; a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 6e4); } ls.set("backup", Date.now()); S.back = null; settings(); toast("Backup saved."); } catch (e) { if (e.name !== "AbortError") { console.warn(e); toast("That didn't save. Please try again."); } } return; }
  if (!S.trips.length) { toast("There are no books to back up yet."); return; }
  btn.disabled = true; btn.textContent = "Packing your books";
  try { const z = await Store.backup((i, n) => { btn.textContent = `Packing photo ${i} of ${n}`; }); S.back = new File([z], `travel-journal-${today()}.zip`, { type: "application/zip" }); btn.textContent = "Save the backup file"; } catch (e) { console.warn(e); btn.textContent = "Make a backup"; toast("The backup couldn't be made. Please try again."); }
  btn.disabled = false;
};
const bring = async (file) => {
  toast("Opening the backup");
  try { const r = await Store.restore(file, clean, (i, n) => toast(`Bringing back photo ${i} of ${n}`)); S.trips = await Store.trips(); shut(); shelf(); toast(r.added ? plural(r.added, "book") + " brought back." : "Everything in that backup is already here."); } catch (e) { console.warn(e); if (e && e.name === "QuotaExceededError") failed(e); else toast("That file isn't a travel journal backup, or it's damaged."); }
};
const share = async () => { const url = appLink(); try { if (navigator.share) await navigator.share({ title: "Travel Journal", url }); else { await navigator.clipboard.writeText(url); toast("Link copied."); } } catch (e) { if (e.name !== "AbortError") toast(url); } };
const welcome = () => put($("#app"), `<div class="paper"></div><div class="wel"><div>${stk("any-hat", "", "")}${stk("any-case", "", "")}${stk("any-cat", "", "")}</div><h1>Travel Journal</h1><p>Before you start, put this on your Home Screen. The app there keeps its own books, separate from this page, so begin there.</p><ol><li>Tap the <b>Share</b> button ${ic("share")} in Safari. You may need to tap <b>•••</b> first.</li><li>Choose <b>Add to Home Screen</b>, then <b>Add</b>.</li><li>Open <b>Travel Journal</b> from your Home Screen.</li></ol><button type="button" class="soft" data-a="here">Use it here anyway</button></div>`);

// ------------------------------------------------------------------ taps
const tryClose = async () => {
  if (S.form && dirty()) { if (!await ask("Close without putting this on the page?", "Throw it away", "Keep writing")) return; }
  else if (S.tf && JSON.stringify(S.tf.t) !== S.tf.was && !await ask("Close without saving the changes?", "Throw them away", "Keep going")) return;
  const o = S.form || S.tf, used = S.trip ? Store.used(S.trip) : new Set(); S.back = null; shut(); if (o) dropFresh(o.fresh, used);
};
const A = {
  open: (b) => { const t = S.trips.find((x) => x.id === b.dataset.v); if (t) openTrip(t); }, home: closeTrip, settings, new: () => openTripForm(blankTrip()), editTrip: () => openTripForm(S.trip), here: () => { ls.set("here", 1); shelf(); },
  go: (b) => turn(+b.dataset.v), prev: () => turn(S.p - 1), next: () => turn(S.p + 1), main: () => S.p ? A.add() : turn(1), add: () => openForm(newEvent(days(S.trip)[S.p - 1])), edit: (b) => { const e = S.trip.events.find((x) => x.id === b.dataset.e); if (e) openForm(e); }, day: () => openDay(days(S.trip)[S.p - 1]), look: (b) => look(b.dataset.e, +b.dataset.i), lookBy: (b) => look(S.view.id, S.view.i + +b.dataset.v),
  close: tryClose, topclose: topClose, yes: () => { const f = S.box; S.box = null; topClose(); f && f(true); },
  kind: (b) => { S.form.e.kind = b.dataset.v; const y = $(".pbody").scrollTop; drawForm(); $(".pbody").scrollTop = y; }, draw: () => tray("picture", true), more: (b) => tray(b.dataset.v === "tstick" ? "cover" : "sticker", false),
  stick: (b) => { const e = S.form.e; e.stk = e.stk === b.dataset.v ? "" : b.dataset.v; drawStk(); live(); },
  tstick: (b) => { const l = S.tf.t.stickers, i = l.indexOf(b.dataset.v); if (i >= 0) l.splice(i, 1); else if (l.length < 3) l.push(b.dataset.v); else { toast("Three is the most. Tap one to take it off."); return; } put($("#stks"), strip(S.tf.t.countries, l, "tstick")); },
  take: (b) => { const k = b.dataset.v, use = S.tray.use; topClose(); if (use === "picture") { S.form.e.pics.push({ k: "s:" + k, cap: "" }); drawPics(); live(); } else if (use === "sticker") { S.form.e.stk = k; drawStk(); live(); } else if (!S.tf.t.stickers.includes(k)) A.tstick(b); },
  picDel: (b) => { S.form.e.pics.splice(+b.dataset.i, 1); drawPics(); live(); }, picUp: (b) => { const l = S.form.e.pics, i = +b.dataset.i; l.splice(i - 1, 0, l.splice(i, 1)[0]); drawPics(); live(); }, saveEvent, delEvent,
  temp: (b) => { const i = S.day, v = i.temp === "" ? (i.unit === "C" ? 20 : 68) : Math.round(Number(i.temp)) + +b.dataset.v; i.temp = v; $("[data-d=temp]").value = v; }, unit: (b) => { S.day.unit = b.dataset.v; press(b); }, wx: (b) => { S.day.wx = S.day.wx === b.dataset.v ? "" : b.dataset.v; press(b, S.day.wx); }, saveDay,
  colour: (b) => { S.tf.t.colour = b.dataset.v; press(b); }, cover: (b) => { S.tf.t.cover = b.dataset.v; S.tf.own = true; $$("#cov button").forEach((x) => x.setAttribute("aria-pressed", x === b)); }, noCountry: (b) => { const f = S.tf.t; f.countries = f.countries.filter((c) => c !== b.dataset.v); drawCountry(); }, saveTrip, delTrip, backup, share
};
const press = (b, on = true) => { for (const x of b.parentElement.children) x.setAttribute("aria-pressed", x === b && !!on); };
let busy = false;
document.addEventListener("click", async (ev) => {
  $("#toast").className = "";
  const b = ev.target.closest("[data-a]"); if (!b || b.disabled) return; if (moved && b.closest(".stage")) return;
  const a = b.dataset.a, slow = /^(save|del|backup)/.test(a); if (slow && busy) return; if (/^save/.test(a) && (S.form || S.tf)?.busy) { toast("Still adding your photos. One moment."); return; }
  if (slow) busy = true; try { await A[a](b); } finally { if (slow) busy = false; }
});
document.addEventListener("input", (ev) => {
  const e = ev.target, d = e.dataset;
  if (d.f && S.form) { S.form.e[d.f] = e.value; live(); } else if (d.cap && S.form) { S.form.e.pics[+d.cap].cap = e.value; live(); } else if (d.d && S.day) S.day[d.d] = e.value;
  else if (d.t && S.tf) { S.tf.t[d.t] = e.value; if (d.t === "start" && okDate(e.value) && S.tf.t.end < e.value) { S.tf.t.end = e.value; $("[data-t=end]").value = e.value; } }
});
document.addEventListener("change", (ev) => {
  const e = ev.target; if (e.dataset.pick) pick(e);
  else if ("country" in e.dataset && e.value) { const f = S.tf.t; f.countries.push(e.value); if (!S.tf.own && f.countries.length === 1 && COVER_FOR[e.value]) f.cover = "c:" + COVER_FOR[e.value]; drawCountry(); drawCover(); }
});
document.addEventListener("keydown", (ev) => { if (ev.key === "Escape") goBack(); else if (S.trip && !$("#sheet").firstChild && !$("#top").firstChild) { if (ev.key === "ArrowRight") turn(S.p + 1); if (ev.key === "ArrowLeft") turn(S.p - 1); } });
const goBack = () => { if ($("#top").firstChild) topClose(); else if ($("#sheet").firstChild) tryClose(); else if (S.trip) closeTrip(); else return false; return true; };
addEventListener("popstate", () => { if (goBack()) history.pushState({ in: 1 }, ""); }); // the phone's back gesture steps back inside the app
addEventListener("visibilitychange", () => { if (document.hidden) keepNow(); }); addEventListener("pagehide", keepNow);

(async () => {
  if (!history.state?.in) history.pushState({ in: 1 }, "");
  try { S.trips = await Store.trips(); } catch (e) { console.warn(e); put($("#app"), `<div class="paper"></div><div class="wel"><h1>Travel Journal</h1><p>This browser won't let the journal keep anything on your phone. If you are in a private tab, open the link in a normal one.</p></div>`); return; }
  const d = ls.get("draft", null), t = d && S.trips.find((x) => x.id === d.trip);
  if (isIOS() && !standalone() && !S.trips.length && !ls.get("here", 0)) welcome();
  else if (t && d.e && okDate(d.e.date)) { S.trip = t; S.p = Math.max(1, days(t).indexOf(d.e.date) + 1); book(); openForm(d.e, d.fresh || [], d.was); toast("Here is what you were writing."); } else shelf();
  Store.tidy(t && d ? d.fresh : []).catch(() => {});
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch((e) => console.warn(e));
})();
