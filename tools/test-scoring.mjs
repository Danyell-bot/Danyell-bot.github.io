// Self-check for Guess the Song's scoring, rank titles and stage dealing. Run: node tools/test-scoring.mjs
// It pulls the rules out of the game page itself (games/guess-the-song/index.html), so it tests what ships.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const page = readFileSync(new URL("../games/guess-the-song/index.html", import.meta.url), "utf8");
const grab = (re) => { const m = page.match(re); assert.ok(m, `page is missing ${re}`); return m[0]; };
const g = new Function(
  `let lim=0.1,wrong=0;const shuf=a=>a.slice();${grab(/worth=t=>[^;]+;/).replace(/^/, "const ")}` +
  `${grab(/const BANDS=[^\n]+/)}\n${grab(/function slicesFor[\s\S]+?\/\/ several rounds/).replace(/ \/\/ several rounds$/, "")}\n` +
  `return {worth,rankFor,slicesFor,BANDS,HITS_MIN,now:(t,w)=>{lim=t;wrong=w;return now$()}};`)();

// points for a clip length (seconds): 10,000 at 0.1s down to 3,500 at 30s
for (const [s, pts] of [[0.1, 10000], [0.5, 7388], [1, 6417], [3, 5093], [10, 4006], [30, 3500]]) assert.equal(g.worth(s), pts, `points at ${s}s`);
assert.equal(g.worth(60), 3500, "clip length is capped at 30s");
// each wrong guess costs a flat 500, never below 0
assert.equal(g.now(0.1, 0), 10000);
assert.equal(g.now(0.1, 2), 9000);
assert.equal(g.now(30, 6), 500);
assert.equal(g.now(30, 8), 0);

// rank titles by share of the maximum score
const max = 50000;
for (const [score, title] of [[50000, "Music Genius"], [45000, "Music Genius"], [44999, "Music Expert"], [35000, "Music Expert"], [34999, "Music Buff"], [25000, "Music Buff"], [24999, "Radio Regular"], [15000, "Radio Regular"], [14999, "Shower Singer"], [1, "Shower Singer"], [0, "Silence Enjoyer"]]) {
  assert.equal(g.rankFor(score, max), title, `rank for ${score}/${max}`);
}

// the catalogue: every song has a stream count
const cat = JSON.parse(readFileSync(new URL("../games/guess-the-song/songs.json", import.meta.url), "utf8"));
const songs = cat.songs.map((a) => ({ id: a[0], streams: a[17], real: a[18] === 1 }));
assert.ok(songs.every((s) => s.streams > 0), "every song needs a stream count");
assert.ok(songs.filter((s) => s.real).length > 5000, "real stream counts are missing");
assert.deepEqual(g.BANDS, [1e9, 7e8, 5e8, 3.5e8, 2.5e8]);

// all songs: every stage deals from its own band, and rounds within a stage get harder
const inBand = (s, k) => s.streams >= g.BANDS[k] && (k === 0 || s.streams < g.BANDS[k - 1]);
const five = g.slicesFor(songs, 5);
assert.equal(five.length, 5);
five.forEach((sl, k) => assert.ok(sl.length && sl.every((s) => inBand(s, k)), `stage ${k} of 5 rounds`));
const ten = g.slicesFor(songs, 10); // 2 rounds per stage
assert.equal(ten.length, 10);
ten.forEach((sl, i) => assert.ok(sl.length && sl.every((s) => inBand(s, i >> 1)), `round ${i} of 10 stays in stage ${i >> 1}`));
const mean = (sl) => sl.reduce((t, s) => t + s.streams, 0) / sl.length;
for (let k = 0; k < 5; k++) assert.ok(mean(ten[2 * k]) > mean(ten[2 * k + 1]), `stage ${k}: second round is harder`);

// Hits only (700M+): the lower bands run out, so equal slices of the ranked pool, most familiar first
const hits = songs.filter((s) => s.streams >= g.HITS_MIN);
assert.ok(hits.length > 100, "hits-only pool is too small");
const hitsRun = g.slicesFor(hits, 5);
assert.ok(hitsRun.every((sl) => sl.length), "every hits-only round has songs");
for (let i = 1; i < 5; i++) assert.ok(mean(hitsRun[i - 1]) > mean(hitsRun[i]), `hits-only round ${i} is harder`);

console.log(`ok: points table, wrong guesses, rank titles, ${songs.length} songs with streams (${hits.length} hits-only), stages deal from their bands`);
