// Gives every song in the catalogue a stream count, so Guess the Song can rank and deal by streams.
// Songs that also appear in the original's list keep its real count; the rest get an estimate from the catalogue's own fields.
// Usage: node tools/merge-songs.mjs <original songs.json> [catalogue = games/guess-the-song/songs.json] [out = same file]
//   original songs.json: { songs: [[id, title, artist, year, streams, ...]] }  (kept outside this repo)
//   adds a[17] = streams, a[18] = 1 when the count is real, 0 when estimated, 2 when a Philippines-chart rank lifted it. Safe to re-run: old a[17]/a[18] are dropped first.
//   Songs from 2023 on count for more than their raw streams (AGE table), since they have had less time to build them (a[18] stays 1 for real counts; 2 means the Philippines chart lifted it).
//   a[19] = rank on the Philippines Spotify chart (optional). Such a song is ranked as if it sat at index 3 x rank of the original list, so locally familiar songs deal early and count as hits.
import { readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";

const [origPath, srcArg, outArg] = process.argv.slice(2);
if (!origPath) { console.error("usage: node tools/merge-songs.mjs <original songs.json> [catalogue] [out]"); process.exit(1); }
const SRC = srcArg ?? new URL("../games/guess-the-song/songs.json", import.meta.url);
const OUT = outArg ?? SRC;
const cat = JSON.parse(readFileSync(SRC, "utf8"));
const orig = JSON.parse(readFileSync(origPath, "utf8")).songs;

const norm = (s) => String(s).toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
  .replace(/\(.*?\)|\[.*?\]|- .*(remaster|version|edit|mix).*/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const primary = (a) => norm(String(a).split(/\s*(?:,|&|\band\b|\bfeat\.?|\bft\.?|\bwith\b|\bx\b)\s+/i)[0]);
const key = (title, artist) => norm(title) + "|" + primary(artist);

const real = new Map();
for (const s of orig) { const k = key(s[1], s[2]); real.set(k, Math.max(real.get(k) ?? 0, s[4])); }

const songs = cat.songs.map((a) => a.slice(0, 17)); // a[19] (Philippines chart rank, optional) is re-attached at the end
const streamsOf = songs.map((a) => real.get(key(a[1], cat.artists[a[2]].n)) ?? null);

// Popularity score from the catalogue's own fields, fitted to log10(real streams) on the matched songs (least squares).
// Fields: Deezer rank a[9], difficulty a[7], hit level a[13], flag a[14], chart rank a[12], year a[3].
const feats = (a) => { const d = (a[9] || 0) / 1e6; return [1, d, d * d, (a[7] ?? a[5] ?? 500) / 1000, +(a[13] === 1), +(a[13] === 2), +(a[13] === 3), +(a[14] === 1), +((a[12] || 0) > 0), (2026 - (a[3] || 2000)) / 50]; };
const X = [], y = [];
songs.forEach((a, i) => { if (streamsOf[i]) { X.push(feats(a)); y.push(Math.log10(streamsOf[i])); } });
const n = X[0].length, A = Array.from({ length: n }, () => Array(n + 1).fill(0));
X.forEach((r, k) => { for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) A[i][j] += r[i] * r[j]; A[i][n] += r[i] * y[k]; } });
for (let i = 0; i < n; i++) A[i][i] += 1e-6; // keeps a never-seen flag from making the system singular
for (let c = 0; c < n; c++) {
  const p = A.reduce((m, r, i) => (i >= c && Math.abs(r[c]) > Math.abs(A[m][c]) ? i : m), c);
  [A[c], A[p]] = [A[p], A[c]];
  for (let r = 0; r < n; r++) if (r !== c) { const f = A[r][c] / A[c][c]; for (let j = c; j <= n; j++) A[r][j] -= f * A[c][j]; }
}
const w = A.map((r, i) => r[n] / r[i]);
const score = songs.map((a) => feats(a).reduce((s, v, i) => s + v * w[i], 0));

// The model only saw hits (every original song has 250M+), so its numbers squeeze deep cuts upward.
// Use only its ordering: a song's estimate is what the original's own rank curve gives at its rank here,
// extended past the original's last song by a power law fitted to the curve's tail.
const curve = orig.map((s) => s[4]).sort((a, b) => b - a);
const tail = curve.map((v, i) => [Math.log(i + 1), Math.log(v)]).slice(Math.floor(curve.length / 2));
const mx = tail.reduce((s, p) => s + p[0], 0) / tail.length, my = tail.reduce((s, p) => s + p[1], 0) / tail.length;
const slope = tail.reduce((s, p) => s + (p[0] - mx) * (p[1] - my), 0) / tail.reduce((s, p) => s + (p[0] - mx) ** 2, 0);
const at = (r) => (r <= curve.length ? curve[r - 1] : Math.exp(my + slope * (Math.log(r) - mx)));
const order = songs.map((_, i) => i).sort((p, q) => score[q] - score[p]);
const sig = (v) => Number(v.toPrecision(3));
const phFloor = (rank) => (rank ? sig(at(3 * rank)) : 0);
// Recent songs have had less time to pile up streams, so a 2025 song with 350M is as big as an older one with 700M.
const AGE = { 2023: 1.05, 2024: 1.15, 2025: 1.25, 2026: 1.4 }; // tuned so hits per year stays roughly flat (about 130) instead of falling off for recent years
const ageBoost = (year) => AGE[year] ?? 1;
order.forEach((i, r) => {
  const raw = streamsOf[i] ?? sig(at(r + 1)), base = sig(raw * ageBoost(songs[i][3])), lift = phFloor(cat.songs[i][19]);
  songs[i][17] = Math.max(base, lift);
  songs[i][18] = lift > base ? 2 : streamsOf[i] ? 1 : 0;
  if (cat.songs[i][19]) { while (songs[i].length < 19) songs[i].push(null); songs[i][19] = cat.songs[i][19]; }
});

const matched = streamsOf.filter(Boolean).length, hits = songs.filter((a) => a[17] >= 7e8).length;
assert(matched > 5000, `only ${matched} songs matched the original`);
assert(slope < 0, "rank curve must fall");
assert(songs.every((a) => a[17] > 0), "every song needs a stream count");
writeFileSync(OUT, JSON.stringify({ ...cat, songs }));
console.log(`${songs.length} songs: ${matched} with real streams, ${songs.length - matched} estimated; ${hits} at 700M+ (Hits only)`);
