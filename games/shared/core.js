/* Shared by the games: song catalogue, who-knows-it ranking per country, pools, previews, colours. */
"use strict";
const DATA_V = "20261226h", BUILD = "BUILD-CY";
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const num = n => n.toLocaleString("en-US"), wait = ms => new Promise(r => setTimeout(r, ms));
const safeUrl = u => /^https:\/\//.test(u || "") ? u : "";
const ls = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(v)) } catch { return null } };
const kick = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls) };
const nk = s => String(s).toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/['’‘`]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
/* a title without "(feat. X)", "- Remastered" and the like: the same song under two names compares equal */
const baseT = t => nk(String(t).replace(/\s+-\s+[^-]*\b(remaster(ed)?|version|edit|mix|remix|live|feat|from|mono|stereo|deluxe|single|soundtrack|acoustic|demo|radio)\b.*$/i, "").replace(/\s*[([].*?[)\]]/g, "")) || nk(t);
const shuf = (a, rnd = Math.random) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a };
const seeded = str => { let h = 1779033703; for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 3432918353), h = h << 13 | h >>> 19; return () => { h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296 } };

/* ---------- catalogue: a.json has everything people know (enough to play at once), b.json is the long tail ---------- */
const Cat = { songs: [], artists: [], shows: [], alt: {}, genres: {}, gk: [], sizes: {}, anime: new Map(), total: 0, full: null };
const artUrl = (a, px = 96) => !a ? "" : a[0] == "d" ? `https://cdn-images.dzcdn.net/images/cover/${a.slice(2)}/${px}x${px}-000000-80-0-0.jpg` : `https://is${a[0]}-ssl.mzstatic.com/image/thumb/${a.slice(2)}/${px}x${px}bb.jpg`;
class Song {
  constructor(r, i) { this.i = i; this.id = r[0]; this.xid = r[1]; this.title = r[2]; this.cr = r[3]; this.ais = Array.isArray(r[4]) ? r[4] : [r[4]]; this.year = r[5]; this.f = r[6]; this.gm = r[7]; this.m = r[8]; this.a = r[9]; this.sh = r[10] ?? -1 }
  get explicit() { return !!(this.f & 1) }
  get anime() { return !!(this.f & 2) }
  get by() { return this.cr || this.ais.map(i => Cat.artists[i]).join(", ") }
  get show() { return this.sh < 0 ? "" : Cat.shows[this.sh].split("|")[0] }
  /* every season and film of a series counts as one: "Shingeki no Kyojin Season 3 Part 2" = "Shingeki no Kyojin" */
  get saga() { return this._g ??= this.show.toLowerCase().replace(/\(.*?\)/g, "").trim().split(": ")[0].replace(/\s+((the )?(final )?season|\d+(st|nd|rd|th)|part|movie|the movie|to the top|\d+|ii+|iv|vi*|aragoto|shippuu?den)\b.*$/, "").replace(/[^\p{L}\p{N}]+/gu, "") }
  get showInfo() { return this.sh < 0 ? "" : (Cat.shows[this.sh].split("|")[1] || "").replace("eps eps", "eps") }
  get art() { return artUrl(this.a) }
  get base() { return this._b ??= baseT(this.title) }
  get key() { return this._k ??= nk(this.title + " " + this.by + " " + this.show + " " + (Cat.alt[this.show] || "")) }
}
const getJson = async f => { const r = await fetch(`../data/${f}?v=${DATA_V}`); if (!r.ok) throw Error("cat"); return r.json() };
const addSongs = j => { Cat.artists.push(...j.artists); Cat.shows.push(...j.shows); for (const r of j.songs) Cat.songs.push(new Song(r, Cat.songs.length)) };
async function loadCatalogue() {
  const [j] = await Promise.all([getJson("a.json"), Region.load()]);
  Cat.genres = j.genres; Cat.gk = Object.keys(j.genres); Cat.total = j.total; Cat.sizes = j.sizes; Cat.anime = new Map(j.anime.map((s, k) => [s, k])); addSongs(j);
}
/* the rest arrives in the background; anything that needs it awaits loadAll() */
const warm = i => { for (const e = Math.min(Cat.songs.length, i + 1500); i < e; i++) { Cat.songs[i].key; Cat.songs[i].base } if (i < Cat.songs.length) setTimeout(warm, 30, i) }; // search keys, a slice at a time so typing never waits
const loadAll = () => Cat.full ||= getJson("b.json").then(j => { Cat.alt = j.alt; for (const s of Cat.songs) s._k = undefined; addSongs(j); warm(0) }).catch(e => { Cat.full = null; throw e });

/* on a good connection, fetch the rest once the page has settled */
const loadSoon = then => { const c = navigator.connection || {}; if (!c.saveData && !/2g|3g/.test(c.effectiveType || "")) setTimeout(() => loadAll().then(then, () => { }), 5000) };

/* ---------- how well a song is known where the player lives. idx = song numbers, best known first ---------- */
const Region = {
  names: { ph: "Philippines", us: "United States", gb: "United Kingdom", ca: "Canada", au: "Australia", sg: "Singapore", my: "Malaysia", world: "Worldwide" },
  cc: "world", rank: null,
  get where() { return this.cc == "world" ? "worldwide" : "in " + (["ph", "us", "gb"].includes(this.cc) ? "the " : "") + this.names[this.cc] },
  guess() { let z = ""; try { z = Intl.DateTimeFormat().resolvedOptions().timeZone } catch { } if (z == "Asia/Manila") return "ph"; if (z == "Asia/Singapore") return "sg"; if (/Kuala_Lumpur|Kuching/.test(z)) return "my"; if (z == "Europe/London") return "gb"; if (/^Australia\//.test(z)) return "au"; if (/Toronto|Vancouver|Edmonton|Winnipeg|Halifax|St_Johns|Regina/.test(z)) return "ca"; if (/^America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Detroit|Anchorage|Boise|Indiana|Kentucky)/.test(z) || z == "Pacific/Honolulu") return "us"; return "world" },
  async load(cc) {
    cc ||= ls("g_region"); if (!this.names[cc]) cc = this.guess();
    const j = await getJson(`regions/${cc}.json`); const r = new Map(); j.idx.forEach((s, k) => r.set(s, k)); this.cc = cc; this.rank = r;
  },
  of(s) { return this.rank.get(s.i) ?? 1e5 + s.i },
  /* the picker is the same in both games */
  async mount(sel, onChange) {
    sel.innerHTML = Object.entries(this.names).map(([k, n]) => `<option value="${k}">${n}</option>`).join(""); sel.value = this.cc;
    sel.onchange = async () => { const was = this.cc; try { await this.load(sel.value); ls("g_region", this.cc) } catch { sel.value = was; return } onChange() };
  }
};

/* place in the ranking, best known first. Anime on its own goes by how popular the show is; everything else by where the player lives */
const onlyAnime = genres => genres.length == 1 && genres[0] == "anime";
const fame = (s, genres = []) => onlyAnime(genres) ? Cat.anime.get(s.i) ?? 1e5 + s.i : Region.of(s);

/* ---------- pools ----------
   hits: everyone here knows it. popular: most people do. all: the whole catalogue.
   A narrow choice (one genre, one decade, one artist) keeps its best known songs so there is always a real game in it. */
const LEVEL = { hits: { top: 2500, share: .15, lo: 150, hi: 500, minA: 25 }, popular: { top: 8000, share: .4, lo: 400, hi: 2000, minA: 60 }, all: { top: Infinity } };
function filterSongs({ genres = [], artists = [], shows = [], lo = 0, hi = 9999, expl = true }) {
  const gm = genres.reduce((m, g) => m | 1 << Cat.gk.indexOf(g), 0), as = new Set(artists), sg = new Set(shows), any = !as.size && !sg.size;
  return Cat.songs.filter(s => s.year >= lo && s.year <= hi && (expl || !s.explicit) && (!gm || s.gm & gm) && (any || s.ais.some(i => as.has(Cat.artists[i])) || s.sh >= 0 && sg.has(s.saga)));
}
function levelCut(list, level, byArtist, genres = []) {
  const L = LEVEL[level], by = list.map(s => [fame(s, genres), s]).sort((a, b) => a[0] - b[0]);
  let n = by.findIndex(x => x[0] >= L.top); if (n < 0) n = by.length; if (onlyAnime(genres) && level != "all") n = 0; // no countrywide cut here: the best known slice below
  if (n < by.length) {
    let min = L.minA; // an artist's best known; otherwise a slice of the genre as big as the genre, scaled down for a short span of years
    if (!byArtist) { const gm = genres.reduce((m, g) => m | 1 << Cat.gk.indexOf(g), 0), size = genres.length ? genres.reduce((t, g) => t + Cat.sizes[g], 0) : Cat.total, here = genres.length ? Cat.songs.reduce((t, s) => t + (s.gm & gm ? 1 : 0), 0) : Cat.songs.length; min = Math.max(100, Math.round(Math.min(L.hi, Math.max(L.lo, size * L.share)) * Math.min(1, list.length / here))) }
    n = Math.max(n, Math.min(by.length, min));
  }
  return by.slice(0, n).map(x => x[1]);
}

/* remembers what was played so songs don't come back until the rest of the pool has had a turn */
const memory = (key, cap = 3000) => { let a = ls(key); if (!Array.isArray(a)) a = []; const s = new Set(a); return { has: x => s.has(x.id), add(list) { for (const { id } of list) if (!s.has(id)) { s.add(id); a.push(id) } while (a.length > cap) s.delete(a.shift()); ls(key, a) } } };

/* ---------- previews. Apple ids are positive (one batched call), Deezer negative (one call each: their links expire in minutes).
   Apple only serves censored audio, so an explicit song plays its Deezer original when we have it. ---------- */
let jid = 0;
const jsonp = url => new Promise((ok, no) => { const n = "_cb" + jid++, s = document.createElement("script"), end = () => { clearTimeout(t); delete window[n]; s.remove() }, t = setTimeout(() => { end(); window[n] = () => { }; no(Error("timeout")) }, 8000); window[n] = d => { end(); ok(d) }; s.onerror = () => { end(); no(Error("network")) }; s.src = url + "&callback=" + n; document.head.append(s) });
const apiTry = async url => { try { return await jsonp(url) } catch { await wait(900); return jsonp(url) } };
const bigArt = u => safeUrl(u).replace(/\/\d+x\d+bb/, "/600x600bb");
async function lookup(songs) {
  const out = new Map(), bad = [];
  const dz = (s, id) => apiTry(`https://api.deezer.com/track/${id}?output=jsonp`).then(r => { if (r && safeUrl(r.preview)) { out.set(s, { url: r.preview, art: safeUrl(r.album && r.album.cover_big) || artUrl(s.a, 600) }); return true } }, () => { });
  const ap = async list => { if (!list.length) return; try { const d = await apiTry(`https://itunes.apple.com/lookup?id=${list.map(s => s.id).join(",")}&country=${list[0].cc || "US"}`), m = new Map(d.results.map(r => [r.trackId, r])); for (const s of list) { const r = m.get(s.id); if (r && safeUrl(r.previewUrl)) out.set(s, { url: r.previewUrl, art: bigArt(r.artworkUrl100) || artUrl(s.a, 600) }) } } catch { } };
  await Promise.all([
    ap(songs.filter(s => s.id > 0 && !s.xid)),
    ...songs.filter(s => s.id < 0 || s.xid).map(s => dz(s, s.xid || -s.id).then(ok => { if (!ok && s.id > 0) bad.push(s) }))
  ]);
  await ap(bad); return out;
}

/* ---------- sound: previews are decoded and played through one audio context, so lengths and fades are exact on every device ---------- */
const A = { ctx: null, src: null, buf: null, t0: 0, len: 0, on: false, cache: new Map() };
try { if (navigator.audioSession) navigator.audioSession.type = "playback" } catch { } // iPhone: play even with the ring switch on silent
function actx() { const C = window.AudioContext || window.webkitAudioContext; if (!A.ctx) A.ctx = new C({ latencyHint: "interactive" }); if (A.ctx.state != "running") A.ctx.resume().catch(() => { }); return A.ctx }
const getAudio = url => fetch(url).then(r => { if (!r.ok) throw Error("audio"); return r.arrayBuffer() }), decode = b => new Promise((ok, no) => actx().decodeAudioData(b, ok, no));

/* ---------- finding songs by typing: every word must match; titles first, best known first ---------- */
const artistKeys = () => { for (let i = (Cat.ak ||= []).length; i < Cat.artists.length; i++) Cat.ak.push(nk(Cat.artists[i])); return Cat.ak };
function findSongs(list, q, n = 30, genres = []) {
  q = nk(q); if (!q) return []; const ws = q.split(" "), hit = [], cq = q.replace(/ /g, "");
  const by = new Set(); artistKeys().forEach((a, i) => { if (a == q || (cq.length > 3 && a.length < q.length + 4 && a.replace(/ /g, "") == cq)) by.add(i) }); // "jhope" is j-hope
  for (const s of list) { const k = s.key; let ok = true; for (const w of ws) if (!k.includes(w)) { ok = false; break } const mine = by.size && s.ais.some(i => by.has(i)); if (!ok && !mine) continue; const b = s.base; hit.push([(b == q || mine ? 0 : b.startsWith(q) ? 1 : (" " + b).includes(" " + q) ? 2 : (" " + k).includes(" " + q) ? 3 : 4) * 1e7 + fame(s, genres), s]) }
  return hit.sort((a, b) => a[0] - b[0]).slice(0, n).map(x => x[1]);
}
const sameSong = (a, b) => a === b || a.base == b.base && a.ais.some(i => b.ais.includes(i));
const copyText = async (btn, text) => { const s = btn.querySelector("span") || btn, was = s.dataset.was ||= s.textContent; try { await navigator.clipboard.writeText(text); s.textContent = "Copied" } catch { s.textContent = "Couldn't copy" } setTimeout(() => s.textContent = was, 1500) };

/* ---------- the filter panel: one box finds artists, anime and songs; tapping a result adds it to the picks ----------
   picks() = {artists: [names], shows: [saga keys], songs: [ids]}; base() = {all, hit}: the songs the other filters leave, and which of those are hits */
const byId = id => { if (Cat.idn != Cat.songs.length) { Cat.ids = new Map(Cat.songs.map(s => [s.id, s])); Cat.idn = Cat.songs.length } return Cat.ids.get(id) };
const icon = n => `<svg class="ic" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const english = show => { const en = (Cat.alt[show] || "").split("; ")[0]; return en && nk(en) != nk(show) ? en : "" };
const sagaName = key => { if (Cat.sgn != Cat.songs.length) { Cat.sg = new Map(); for (const s of Cat.songs) if (s.sh >= 0) { const o = Cat.sg.get(s.saga); if (!o || s.show.length < o.length) Cat.sg.set(s.saga, s.show) } Cat.sgn = Cat.songs.length } return Cat.sg.get(key) || key };
const Picker = {
  A: new Map(), W: new Map(),
  mount(o) {
    Object.assign(this, o); const q = $("asearch"), press = (id, f) => $(id).onclick = e => { const b = e.target.closest("button"); if (b) f(b) };
    q.oninput = () => { if (q.value.trim() && Cat.songs.length < Cat.total) this.more(); this.draw(); $("alist").scrollTop = 0 };
    q.onkeydown = e => { if (e.key == "Enter") { const b = nk(q.value) && $("alist").querySelector("[data-p]"); if (b) b.click() } else if (e.key == "Escape" && q.value) { e.preventDefault(); this.wipe() } };
    $("aclr").onclick = () => { this.wipe(); q.focus() };
    press("alist", b => b.dataset.p ? this.toggle(b.dataset.p, b.dataset.v) : this.suggest(b));
    press("achips", b => b.dataset.p ? this.toggle(b.dataset.p, b.dataset.v) : this.clear());
    $("openopts").onclick = () => document.body.classList.add("sheet"); $("closeopts").onclick = $("pdone").onclick = () => document.body.classList.remove("sheet");
    $("reset").onclick = $("fsx").onclick = () => { this.wipe(); this.reset() }; $("fsopen").onclick = () => $("openopts").click();
  },
  wipe() { $("asearch").value = ""; this.draw() },
  toggle(kind, v) { if (kind == "songs") v = +v; const a = this.picks()[kind], i = a.indexOf(v); if (i < 0) a.push(v); else a.splice(i, 1); this.change(kind, v, i < 0) },
  clear() { const p = this.picks(); p.artists.length = p.shows.length = p.songs.length = 0; this.change() },
  labels() { const p = this.picks(); return [...p.artists.map(a => ["artists", a, a]), ...p.shows.map(k => ["shows", k, sagaName(k)]), ...p.songs.map(id => ["songs", id, (byId(id) || {}).title || "Song"])] },
  /* the filters changed: count again. Typing only draws */
  refresh() {
    const { all, hit } = this.base(), add = (m, k, h) => { const c = m.get(k) || m.set(k, [0, 0]).get(k); c[0]++; if (h) c[1]++ }; this.A = new Map(); this.W = new Map(); this.hit = !!hit;
    for (const s of all) { const h = hit && hit.has(s); for (const i of s.ais) add(this.A, i, h); if (s.sh >= 0) add(this.W, s.saga, h) } this.draw();
  },
  draw() {
    const raw = $("asearch").value.trim(), q = nk(raw), cq = q.replace(/ /g, ""), p = this.picks(), n = c => this.hit && !this.full ? Math.max(c[1], Math.min(c[0], LEVEL.hits.minA)) : c[0], top = (a, b) => b.h - a.h || b.n - a.n || a.t.localeCompare(b.t);
    $("aclr").hidden = !$("asearch").value; $("asearch").closest(".panel").classList.toggle("typing", !!q);
    const near = k => k == q || k.replace(/ /g, "") == cq ? 0 : k.startsWith(q) ? 1 : (" " + k).includes(" " + q) ? 2 : k.includes(q) ? 3 : 9, ak = artistKeys();
    const artists = [...this.A].map(([i, c]) => ({ v: Cat.artists[i], t: Cat.artists[i], n: n(c), h: c[1], r: q ? near(ak[i]) : c[1] || !this.hit ? 0 : 9 })).filter(x => x.r < 9).sort((a, b) => a.r - b.r || top(a, b)).slice(0, q ? 6 : 120);
    const shows = q || this.anime() ? [...this.W].map(([k, c]) => { const t = sagaName(k); return { v: k, t, sub: english(t), n: n(c), h: c[1], r: q ? Math.min(near(nk(t)), ...(Cat.alt[t] || "").split("; ").filter(Boolean).map(a => near(nk(a)))) : 0 } }).filter(x => x.r < 9).sort((a, b) => a.r - b.r || top(a, b)).slice(0, q ? 5 : 120) : [];
    const songs = q ? findSongs(this.only ? Cat.songs.filter(this.only) : Cat.songs, raw, 25) : this.idle ? this.idle() : null;
    const row = (kind, v, t, sub, end, art) => { const on = p[kind].includes(v); return `<button class="pk${on ? " on" : ""}" data-p="${kind}" data-v="${esc(v)}" aria-pressed="${on}">${art === undefined ? "" : art ? `<img src="${esc(art)}" alt="" loading="lazy">` : '<i class="noart"></i>'}<div><b>${esc(t)}</b>${sub ? `<span>${esc(sub)}</span>` : ""}</div>${end ? `<em>${end}</em>` : ""}${icon(on ? "check" : "plus")}</button>` };
    const part = (name, rows) => rows.length ? (name ? `<h4>${name}</h4>` : "") + rows.join("") : "", song = s => row("songs", s.id, s.title, s.by + (s.show ? " · " + s.show : ""), s.year || "", s.art), who = a => row("artists", a.v, a.t, "", num(a.n)), show = w => row("shows", w.v, w.t, w.sub, num(w.n));
    let h = q ? part("Artists", artists.map(who)) + part("Anime", shows.map(show)) + part("Songs", songs.map(song)) : songs ? part("", songs.map(song)) : this.anime() ? part("", shows.map(show)) : part("", artists.map(who));
    if (!h) h = `<p class="none">${Cat.songs.length < Cat.total ? "Searching…" : q ? "Not in the game yet." : "Nothing here."}</p>`;
    if (q.length > 1) { const done = (ls("gts_sug") || []).some(x => x.k == q); h += `<button class="pk add"${done ? " disabled" : ""}><div><b>${done ? "Suggested" : "Suggest “" + esc(raw.slice(0, 40)) + "”"}</b></div>${icon(done ? "check" : "plus")}</button>` }
    $("alist").innerHTML = h; const l = this.labels();
    $("achips").innerHTML = l.map(([k, v, t]) => `<button class="chip on" data-p="${k}" data-v="${esc(v)}" aria-label="Remove ${esc(t)}"><span>${esc(t)}</span>${icon("x")}</button>`).join("") + (l.length ? '<button class="txt">Clear</button>' : "");
  },
  /* the filters in a few words, for screens where the panel is tucked away. dirty = Reset has something to do */
  summary(words, dirty) { const l = this.labels().map(x => x[2]), t = [...words, ...l.slice(0, 2), l.length > 2 ? "+" + (l.length - 2) : ""].filter(Boolean).join(" · "); $("fsum").hidden = !dirty; $("fsopen").textContent = t; $("reset").hidden = !dirty },
  /* opens a prefilled GitHub issue; the repo's Issues tab is the list of songs to add */
  suggest(b) {
    const raw = $("asearch").value.trim().slice(0, 120), l = document.createElement("a"); l.href = "https://github.com/Danyell-bot/Danyell-bot.github.io/issues/new?title=" + encodeURIComponent("[Song] " + raw) + "&body=" + encodeURIComponent("Suggested from the search in " + this.game + ".\n\nName: " + raw) + "&labels=song-suggestion"; l.target = "_blank"; l.rel = "noopener"; l.click();
    ls("gts_sug", [...(ls("gts_sug") || []), { k: nk(raw) }].slice(-200)); b.disabled = true; b.querySelector("b").textContent = "Press “Submit new issue” on GitHub";
  }
};

/* ---------- shared by the guessing games: stage colours, counting numbers, matched letters, the phone keyboard ---------- */
const TIER=[["#8cf0b0","#35d0b5","#20b377","#1c9bb5"],["#8ec9ff","#5b8cff","#3b78ff","#6a5cff"],["#ffcf6b","#ff9a3d","#ff9a1f","#ffb347"],["#f5a0ff","#b36bff","#b043ff","#ff4fd0"],["#ff8a8a","#ff3d4f","#ff2d3d","#ff6a2d"]];
const tween=(el,to,f=num)=>{const from=el._v??to;el._v=to;cancelAnimationFrame(el._r);if(from==to){el.textContent=f(to);return}
 const t0=performance.now(),st=n=>{const p=Math.min(1,(n-t0)/380),e=1-Math.pow(1-p,3);el.textContent=f(Math.round(from+(to-from)*e));if(p<1)el._r=requestAnimationFrame(st)};el._r=requestAnimationFrame(st)};
const hl=(t,q)=>{const i=q?t.toLowerCase().indexOf(q.toLowerCase()):-1;return i<0?esc(t):esc(t.slice(0,i))+"<mark>"+esc(t.slice(i,i+q.length))+"</mark>"+esc(t.slice(i+q.length))};
if(window.visualViewport&&$("gi")){let w=0,tall=0;const vv=visualViewport,f=()=>{if(innerWidth!=w){w=innerWidth;tall=0}tall=Math.max(tall,innerHeight);const kb=vv.scale<1.05&&vv.height<tall*.75; /* Android shrinks the page itself, so compare with the tallest it has been */ document.body.classList.toggle("kb",kb);document.documentElement.style.setProperty("--vh",vv.height+"px");document.body.style.height=kb?vv.height+"px":"";if(kb)scrollTo(0,0)};f();vv.addEventListener("resize",f);vv.addEventListener("scroll",()=>{if(document.body.classList.contains("kb"))scrollTo(0,0)})}

/* a newer build id in ver.txt makes a stale cached page reload once with a fresh URL */
fetch("../ver.txt?t=" + Date.now(), { cache: "no-store" }).then(r => r.ok ? r.text() : "").then(v => { v = v.trim(); if (v && v != BUILD && !location.search.includes("b=" + v)) location.replace(location.pathname + "?b=" + v + location.hash) }).catch(() => { });
