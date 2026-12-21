// Removes duplicate songs and merges duplicate artists ("The Chemical Brothers" / "Chemical Brothers") in the catalogue.
// Usage: node tools/dedupe-songs.mjs [catalogue = games/guess-the-song/songs.json]
// Two songs are the same recording when title and first-named artist match after normalising and their years are within 1 (a re-release).
// Of a duplicate pair the song with a real stream count, then a Philippines-chart rank, then more streams, then the earlier year is kept.
// Run tools/merge-songs.mjs again afterwards: removing songs shifts the estimated ranks.
import { readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";

const FILE = process.argv[2] ?? new URL("../games/guess-the-song/songs.json", import.meta.url);
const cat = JSON.parse(readFileSync(FILE, "utf8"));
const nt = (s) => String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\(.*?\)|\[.*?\]/g, "").replace(/ - .*$/, "").replace(/[^a-z0-9]+/g, "");
const tok = (s) => String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\(.*?\)|\[.*?\]/g, " ").replace(/^the /, "").split(/[^a-z0-9]+/).filter(Boolean);
const first = (a) => String(a).split(/\s*(?:,|&|\band\b|\bfeat\.?|\bft\.?|\bwith\b|\bx\b)\s+/i)[0];
const akey = (a) => tok(first(a)).sort().join("");

// 1) merge duplicate artists: the one with the most songs (then most fans) survives
const count = new Map();
cat.songs.forEach((s) => count.set(s[2], (count.get(s[2]) ?? 0) + 1));
const canon = new Map(), remap = new Map();
cat.artists.forEach((a, i) => {
  const k = akey(a.n);
  if (!k) return;
  const c = canon.get(k);
  if (c === undefined) canon.set(k, i);
  else {
    const better = (count.get(i) ?? 0) > (count.get(c) ?? 0) || ((count.get(i) ?? 0) === (count.get(c) ?? 0) && (a.f ?? 0) > (cat.artists[c].f ?? 0));
    if (better) { remap.set(c, i); canon.set(k, i); } else remap.set(i, c);
  }
});
const to = (i) => { while (remap.has(i)) i = remap.get(i); return i; };
cat.songs.forEach((s) => { s[2] = to(s[2]); });
for (const [from, into] of remap) cat.artists[into].g = [...new Set([...cat.artists[into].g, ...cat.artists[to(from)].g, ...cat.artists[from].g])];

// 2) drop duplicate songs
const score = (s) => [s[18] === 1 ? 1 : 0, s[19] ? 1 : 0, s[17] ?? 0, -(s[3] ?? 9999)];
const better = (a, b) => { const x = score(a), y = score(b); for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i] > y[i]; return false; };
const keep = new Map(), drop = new Set();
cat.songs.forEach((s, i) => {
  const k = nt(s[1]) + "|" + akey(cat.artists[s[2]].n);
  const group = keep.get(k) ?? [];
  const twin = group.find((j) => Math.abs(cat.songs[j][3] - s[3]) <= 1 || s[0] === cat.songs[j][0]);
  if (twin === undefined) { group.push(i); keep.set(k, group); return; }
  if (better(s, cat.songs[twin])) { drop.add(twin); group[group.indexOf(twin)] = i; } else drop.add(i);
});
const songs = cat.songs.filter((_, i) => !drop.has(i));

// 3) drop artists with no songs left and renumber
const used = [...new Set(songs.map((s) => s[2]))].sort((a, b) => a - b);
const newIdx = new Map(used.map((o, n) => [o, n]));
songs.forEach((s) => { s[2] = newIdx.get(s[2]); });
const artists = used.map((o) => cat.artists[o]);

assert(songs.length > 70000, "suspiciously few songs left");
writeFileSync(FILE, JSON.stringify({ ...cat, songs, artists }));
console.log(`${cat.songs.length} -> ${songs.length} songs (${drop.size} duplicates removed); ${cat.artists.length} -> ${artists.length} artists (${remap.size} merged, rest had no songs)`);
