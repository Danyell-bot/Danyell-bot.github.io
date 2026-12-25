/* Shared by the games: song catalogue, who-knows-it ranking per country, pools, previews, colours. */
"use strict";
const DATA_V = "20261225h", BUILD = "BUILD-CH";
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
function filterSongs({ genres = [], artists = [], lo = 0, hi = 9999, expl = true }) {
  const gm = genres.reduce((m, g) => m | 1 << Cat.gk.indexOf(g), 0), as = new Set(artists);
  return Cat.songs.filter(s => s.year >= lo && s.year <= hi && (expl || !s.explicit) && (!gm || s.gm & gm) && (!as.size || s.ais.some(i => as.has(Cat.artists[i]))));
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

/* ---------- finding songs by typing: every word must match; titles first, best known first ---------- */
function findSongs(list, q, n = 30) {
  q = nk(q); if (!q) return []; const ws = q.split(" "), hit = [], cq = q.replace(/ /g, "");
  for (let i = (Cat.ak ||= []).length; i < Cat.artists.length; i++) Cat.ak.push(nk(Cat.artists[i])); const by = new Set(); Cat.ak.forEach((a, i) => { if (a == q || (cq.length > 3 && a.length < q.length + 4 && a.replace(/ /g, "") == cq)) by.add(i) }); // "jhope" is j-hope
  for (const s of list) { const k = s.key; let ok = true; for (const w of ws) if (!k.includes(w)) { ok = false; break } const mine = by.size && s.ais.some(i => by.has(i)); if (!ok && !mine) continue; const b = s.base; hit.push([(b == q || mine ? 0 : b.startsWith(q) ? 1 : (" " + b).includes(" " + q) ? 2 : (" " + k).includes(" " + q) ? 3 : 4) * 1e7 + Region.of(s), s]) }
  return hit.sort((a, b) => a[0] - b[0]).slice(0, n).map(x => x[1]);
}
const sameSong = (a, b) => a === b || a.base == b.base && a.ais.some(i => b.ais.includes(i));
const copyText = async (btn, text) => { const s = btn.querySelector("span") || btn, was = s.dataset.was ||= s.textContent; try { await navigator.clipboard.writeText(text); s.textContent = "Copied" } catch { s.textContent = "Couldn't copy" } setTimeout(() => s.textContent = was, 1500) };

/* a newer build id in ver.txt makes a stale cached page reload once with a fresh URL */
fetch("../ver.txt?t=" + Date.now(), { cache: "no-store" }).then(r => r.ok ? r.text() : "").then(v => { v = v.trim(); if (v && v != BUILD && !location.search.includes("b=" + v)) location.replace(location.pathname + "?b=" + v + location.hash) }).catch(() => { });
