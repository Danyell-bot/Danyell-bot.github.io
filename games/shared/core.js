/* Shared by the games: song catalogue, who-knows-it ranking per country, pools, previews, colours. */
"use strict";
const DATA_V = "20261225a", BUILD = "BUILD-CA";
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
const Cat = { songs: [], artists: [], shows: [], alt: {}, genres: {}, gk: [], sizes: {}, total: 0, full: null };
const artUrl = (a, px = 96) => !a ? "" : a[0] == "d" ? `https://cdn-images.dzcdn.net/images/cover/${a.slice(2)}/${px}x${px}-000000-80-0-0.jpg` : `https://is${a[0]}-ssl.mzstatic.com/image/thumb/${a.slice(2)}/${px}x${px}bb.jpg`;
class Song {
  constructor(r, i) { this.i = i; this.id = r[0]; this.xid = r[1]; this.title = r[2]; this.cr = r[3]; this.ais = Array.isArray(r[4]) ? r[4] : [r[4]]; this.year = r[5]; this.f = r[6]; this.gm = r[7]; this.m = r[8]; this.a = r[9]; this.sh = r[10] ?? -1 }
  get explicit() { return !!(this.f & 1) }
  get anime() { return !!(this.f & 2) }
  get by() { return this.cr || this.ais.map(i => Cat.artists[i]).join(", ") }
  get show() { return this.sh < 0 ? "" : Cat.shows[this.sh].split("|")[0] }
  get showInfo() { return this.sh < 0 ? "" : (Cat.shows[this.sh].split("|")[1] || "").replace("eps eps", "eps") }
  get art() { return artUrl(this.a) }
  get base() { return this._b ??= baseT(this.title) }
  get key() { return this._k ??= nk(this.title + " " + this.by + " " + this.show + " " + (Cat.alt[this.show] || "")) }
}
const getJson = async f => { const r = await fetch(`../data/${f}?v=${DATA_V}`); if (!r.ok) throw Error("cat"); return r.json() };
const addSongs = j => { Cat.artists.push(...j.artists); Cat.shows.push(...j.shows); for (const r of j.songs) Cat.songs.push(new Song(r, Cat.songs.length)) };
async function loadCatalogue() {
  const [j] = await Promise.all([getJson("a.json"), Region.load()]);
  Cat.genres = j.genres; Cat.gk = Object.keys(j.genres); Cat.total = j.total; Cat.sizes = j.sizes; addSongs(j);
}
/* the rest arrives in the background; anything that needs it awaits loadAll() */
const warm = i => { for (const e = Math.min(Cat.songs.length, i + 1500); i < e; i++) { Cat.songs[i].key; Cat.songs[i].base } if (i < Cat.songs.length) setTimeout(warm, 30, i) }; // search keys, a slice at a time so typing never waits
const loadAll = () => Cat.full ||= getJson("b.json").then(j => { Cat.alt = j.alt; for (const s of Cat.songs) s._k = undefined; addSongs(j); warm(0) }).catch(e => { Cat.full = null; throw e });

/* on a good connection, fetch the rest once the page has settled */
const loadSoon = then => { const c = navigator.connection || {}; if (!c.saveData && !/2g|3g/.test(c.effectiveType || "")) setTimeout(() => loadAll().then(then, () => { }), 2500) };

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

/* ---------- pools ----------
   hits: everyone here knows it. popular: most people do. all: the whole catalogue.
   A narrow choice (one genre, one decade, one artist) keeps its best known songs so there is always a real game in it. */
const LEVEL = { hits: { top: 2500, share: .15, lo: 150, hi: 500, minA: 25 }, popular: { top: 8000, share: .4, lo: 400, hi: 2000, minA: 60 }, all: { top: Infinity } };
function filterSongs({ genres = [], artists = [], lo = 0, hi = 9999, expl = true }) {
  const gm = genres.reduce((m, g) => m | 1 << Cat.gk.indexOf(g), 0), as = new Set(artists);
  return Cat.songs.filter(s => s.year >= lo && s.year <= hi && (expl || !s.explicit) && (!gm || s.gm & gm) && (!as.size || s.ais.some(i => as.has(Cat.artists[i]))));
}
function levelCut(list, level, byArtist, genres = []) {
  const L = LEVEL[level], by = list.map(s => [Region.of(s), s]).sort((a, b) => a[0] - b[0]);
  let n = by.findIndex(x => x[0] >= L.top); if (n < 0) n = by.length;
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
  const ap = async list => { if (!list.length) return; try { const d = await apiTry(`https://itunes.apple.com/lookup?id=${list.map(s => s.id).join(",")}&country=US`), m = new Map(d.results.map(r => [r.trackId, r])); for (const s of list) { const r = m.get(s.id); if (r && safeUrl(r.previewUrl)) out.set(s, { url: r.previewUrl, art: bigArt(r.artworkUrl100) || artUrl(s.a, 600) }) } } catch { } };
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

/* ---------- colour of a cover, as a readable accent on the dark page ---------- */
const colours = new Map();
function coverHue(url) {
  if (!url) return Promise.resolve(null); if (colours.has(url)) return colours.get(url);
  const p = new Promise(ok => {
    const im = new Image(); im.crossOrigin = "anonymous"; im.onerror = () => ok(null);
    im.onload = () => {
      try {
        const c = document.createElement("canvas"); c.width = c.height = 24; const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(im, 0, 0, 24, 24);
        const d = x.getImageData(0, 0, 24, 24).data, B = Array.from({ length: 18 }, () => ({ w: 0, h: 0 }));
        for (let i = 0; i < d.length; i += 4) { const r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255, M = Math.max(r, g, b), m = Math.min(r, g, b), D = M - m; if (D < .12) continue; const h = 60 * (M == r ? ((g - b) / D + 6) % 6 : M == g ? (b - r) / D + 2 : (r - g) / D + 4), w = D * D; const k = B[Math.min(17, Math.floor(h / 20))]; k.w += w; k.h += w * h }
        const k = B.reduce((a, b) => b.w > a.w ? b : a); ok(k.w < 4 ? { h: 60, c: .03 } : { h: k.h / k.w, c: .15 })
      } catch { ok(null) }
    }; im.src = url
  }); colours.set(url, p); return p;
}
/* hsl hue in, evenly light accent out (light enough to carry dark text) */
const accent = hue => hue ? hue.c < .1 ? "#e9dfd2" : `hsl(${Math.round(hue.h)} 88% ${hue.h > 200 && hue.h < 300 ? 76 : hue.h > 40 && hue.h < 190 ? 60 : 68}%)` : "";
const setAccent = c => { const r = document.documentElement.style; c ? r.setProperty("--ac", c) : r.removeProperty("--ac") };

/* ---------- finding songs by typing: every word must match; titles first, best known first ---------- */
function findSongs(list, q, n = 30) {
  q = nk(q); if (!q) return []; const ws = q.split(" "), hit = [], cq = q.replace(/ /g, "");
  for (let i = (Cat.ak ||= []).length; i < Cat.artists.length; i++) Cat.ak.push(nk(Cat.artists[i])); const by = new Set(); Cat.ak.forEach((a, i) => { if (a == q || (cq.length > 3 && a.length < q.length + 4 && a.replace(/ /g, "") == cq)) by.add(i) }); // "jhope" is j-hope
  for (const s of list) { const k = s.key; let ok = true; for (const w of ws) if (!k.includes(w)) { ok = false; break } const mine = by.size && s.ais.some(i => by.has(i)); if (!ok && !mine) continue; const b = s.base; hit.push([(b == q || mine ? 0 : b.startsWith(q) ? 1 : (" " + b).includes(" " + q) ? 2 : (" " + k).includes(" " + q) ? 3 : 4) * 1e7 + Region.of(s), s]) }
  return hit.sort((a, b) => a[0] - b[0]).slice(0, n).map(x => x[1]);
}
const sameSong = (a, b) => a === b || a.base == b.base && a.ais.some(i => b.ais.includes(i));
const mark = (t, q) => { const i = q ? t.toLowerCase().indexOf(q.toLowerCase()) : -1; return i < 0 ? esc(t) : esc(t.slice(0, i)) + "<mark>" + esc(t.slice(i, i + q.length)) + "</mark>" + esc(t.slice(i + q.length)) };
const img = (u, cls = "") => u ? `<img src="${esc(u)}" alt="" loading="lazy" decoding="async"${cls && ` class="${cls}"`}>` : `<i class="ph"></i>`;
const songRow = (s, q = "", extra = "") => `${img(s.art)}<span><b>${mark(s.title, q)}</b><small>${mark(s.by, q)}${s.year ? " · " + s.year : ""}${s.show ? " · " + esc(s.show) : ""}</small></span>${extra}`;

/* genre tiles with a cover of the best known song in each; onPick gets the genre key ("" = everything) */
function drawTiles(box, picked, count, onPick) {
  const top = {}; const by = [...Region.rank.keys()].map(i => Cat.songs[i]).filter(Boolean), used = new Set();
  for (const [g, k] of Cat.gk.map((g, k) => [g, k])) { const s = by.find(s => s.gm & 1 << k && s.a && !used.has(s.a)) || Cat.songs.find(s => s.gm & 1 << k && s.a); if (s) { used.add(s.a); top[g] = s } }
  const all = by.find(s => !used.has(s.a));
  box.innerHTML = [["", "Everything", all], ...Cat.gk.map(g => [g, Cat.genres[g], top[g]])].map(([g, n, s]) => { const c = count(g); return `<button class="tile" data-g="${g}" aria-pressed="${g ? picked.includes(g) : !picked.length}"${c === 0 ? " disabled" : ""}>${img(s && s.art)}<span><b>${esc(n)}</b><small>${typeof c == "number" ? c ? num(c) : "none" : c}</small></span></button>` }).join("");
  box.onclick = e => { const b = e.target.closest(".tile"); if (b) onPick(b.dataset.g) };
}
const copyText = async (btn, text) => { const s = btn.querySelector("span") || btn, was = s.dataset.was ||= s.textContent; try { await navigator.clipboard.writeText(text); s.textContent = "Copied" } catch { s.textContent = "Couldn't copy" } setTimeout(() => s.textContent = was, 1500) };

/* a newer build id in ver.txt makes a stale cached page reload once with a fresh URL */
fetch("../ver.txt?t=" + Date.now(), { cache: "no-store" }).then(r => r.ok ? r.text() : "").then(v => { v = v.trim(); if (v && v != BUILD && !location.search.includes("b=" + v)) location.replace(location.pathname + "?b=" + v + location.hash) }).catch(() => { });
