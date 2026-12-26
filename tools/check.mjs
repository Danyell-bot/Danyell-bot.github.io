// Self-check for both games: scoring, stages and the generated catalogue. Run: node tools/check.mjs
import assert from "node:assert/strict"; import { readFileSync, readdirSync } from "node:fs";
const read = f => readFileSync(new URL("../games/" + f, import.meta.url), "utf8"), json = f => JSON.parse(read("data/" + f));
const page = read("guess-the-song/index.html"), grab = re => { const m = page.match(re); assert.ok(m, "page is missing " + re); return m[0] };
const g = new Function(`const shuf=a=>a.slice(),seen=null;${grab(/const SLICE = [^\n]+/)}\n${grab(/const RANKS = [^\n]+/)}\n${grab(/const worth = [^\n]+/)}\n${grab(/(const|function) stageOf[^\n]+/)}\n${grab(/function buildRun[\s\S]+?return out;\n}/)}\nreturn {worth,rankFor,buildRun,stageOf}`)();

for (const [s, pts] of [[.1, 10000], [.5, 7388], [1, 6417], [3, 5093], [30, 3500], [60, 3500]]) assert.equal(g.worth(s), pts, `points at ${s}s`);
for (const [sc, t] of [[45000, "Music Genius"], [44999, "Music Expert"], [34999, "Music Buff"], [24999, "Radio Regular"], [14999, "Shower Singer"], [0, "Silence Enjoyer"]]) assert.equal(g.rankFor(sc, 50000), t);

// rounds get harder, with no artist or show twice
const pool = Array.from({ length: 500 }, (_, i) => ({ i, ais: [i], show: 0 }));
for (const n of [3, 5, 10]) { const run = g.buildRun(pool, n); assert.equal(run.length, n); for (let r = 1; r < n; r++) assert.ok(run[r][0].i > run[r - 1][0].i, `round ${r + 1} of ${n} is harder`); assert.equal(new Set(run.flat()).size, 2 * n) }
assert.equal(g.buildRun(pool.slice(0, 6), 5).length, 5, "a tiny pool still deals five rounds");

// the catalogue
const a = json("a.json"), b = json("b.json"), S = [...a.songs, ...b.songs], AR = [...a.artists, ...b.artists]; assert.equal(S.length, a.total);
assert.equal(new Set(S.map(s => s[0])).size, S.length, "song ids are unique"); const now = new Date().getFullYear();
for (const s of S) { assert.ok(s[2] && s[5] > 1900 && s[5] <= now && s[7] > 0, "bad row " + JSON.stringify(s)); for (const i of [].concat(s[4])) assert.ok(AR[i], "unknown artist in " + s[2]) }
assert.ok(S.filter(s => !s[9]).length < 100, "covers are missing");
for (const cc of ["ph", "us", "gb", "ca", "au", "sg", "my", "world"]) { const { idx } = json(`regions/${cc}.json`); assert.equal(new Set(idx).size, idx.length); assert.ok(idx.length > 8000 && idx.every(i => S[i]), cc) }
const find = (t, by) => S.find(s => s[2].toLowerCase() == t && [].concat(s[4]).some(i => AR[i].toLowerCase() == by)), year = (t, by, y) => assert.equal((find(t, by) || [])[5], y, `${t} is from ${y}`);
year("bohemian rhapsody", "queen", 1975); year("perfect", "ed sheeran", 2017); assert.ok(find("humble.", "kendrick lamar")[6] & 1, "HUMBLE. is explicit");
const ph = json("regions/ph.json").idx.slice(0, 100).filter(i => S[i][7] >> Object.keys(a.genres).indexOf("opm") & 1).length; assert.ok(ph > 25, `only ${ph} Filipino songs in the Philippine top 100`);
for (const [t, y] of [["Mr. Blue Sky", 1977], ["Roxanne", 1978], ["Le Freak", 1978], ["Waterloo Sunset", 1967]]) assert.ok(S.some(s => s[2] == t && s[5] == y), t + " should be " + y);
year("we are!", "hiroshi kitadani", 1999); year("last game", "zwei", 2018); year("history maker", "dean fujioka", 2016); year("drawing days", "splay", 2006); // a theme can't be newer than the episode it first played in: stores often only have a reissue
// one genre per song: OPM stays in OPM, K-Pop in K-Pop
const G = Object.keys(a.genres), of = n => [...new Set(S.filter(s => AR[[].concat(s[4])[0]] == n).map(s => G[Math.log2(s[7])]))].join(); assert.ok(S.every(s => Number.isInteger(Math.log2(s[7]))), "a song has more than one genre");
for (const [n, g] of [["Eraserheads", "opm"], ["SB19", "opm"], ["Ben&Ben", "opm"], ["BTS", "kpop"], ["LISA", "kpop"], ["Céline Dion", "pop"], ["Creed", "rock"]]) assert.equal(of(n), g, n);
// anime: the show's popularity leads, famous Western songs don't, and a series counts once however many seasons it has
const an = a.anime, bit = Object.keys(a.genres).indexOf("anime"); assert.ok(an.length > 1500 && new Set(an).size == an.length && an.every(i => S[i][7] >> bit & 1), "anime ranking");
const at = t => { const k = an.findIndex(i => S[i][2].toLowerCase().startsWith(t)); return k < 0 ? Infinity : k }; for (const t of ["gurenge", "kaikai kitan", "kick back", "unravel", "blue bird"]) assert.ok(at(t) < 30, t + " should be near the top of anime");
for (const t of ["paranoid android", "my generation", "walk like an egyptian"]) assert.equal(at(t), Infinity, t + " is not in the anime genre"); assert.ok(at("roundabout") < Infinity);
const core = read("shared/core.js"), cls = core.match(/class Song \{[\s\S]+?\r?\n\}/)[0], saga = new Function("Cat", cls + "\nreturn t => { Cat.shows = [t]; return new Song([0, 0, '', 0, 0, 0, 0, 0, 0, '', 0], 0).saga }")({});
for (const [x, y] of [["Shingeki no Kyojin", "Shingeki no Kyojin Season 3 Part 2"], ["NARUTO", "NARUTO: Shippuuden"], ["JoJo no Kimyou na Bouken (TV)", "JoJo no Kimyou na Bouken: Stone Ocean"], ["Boku no Hero Academia", "Boku no Hero Academia 2"], ["Haikyuu!!", "Haikyuu!! TO THE TOP"]]) assert.equal(saga(x), saga(y), y); assert.notEqual(saga("Bleach"), saga("Black Clover"));
// Guess the Show: points per clue, stages, and clues that never say the answer
const ga = read("guess-the-show/index.html"), take = re => { const m = ga.match(re); assert.ok(m, "the page is missing " + re); return m[0] };
const q = new Function(`const shuf=a=>a.slice();${take(/const PER = [^\n]+/)}\n${take(/const SLICE = [^\n]+/)}\n${take(/const stageOf[^\n]+/)}\n${take(/const COST = [^\n]+/)}\n${take(/const worth = [^\n]+/)}\n${take(/function buildRun[\s\S]+?return out;\r?\n}/)}\nreturn {worth,buildRun,COST}`)();
const K = Object.keys(q.COST), costs = Object.values(q.COST); assert.equal(q.worth([], 0), 10000, "a round costs nothing until you ask for help"); assert.equal(new Set(costs).size, K.length, "no two clues cost the same"); assert.deepEqual(costs, [...costs].sort((a, b) => a - b)); assert.ok(costs.reduce((a, b) => a + b) >= 15000 && costs.every(c => c >= 500 && c <= 5000), "clues are dear enough that you have to choose"); assert.deepEqual([1, 2, 3, 4].map(w => q.worth([], w)), [9000, 7000, 4000, 0], "wrong guesses cost more each time"); assert.equal(q.worth(["Song", "Poster"], 0), 1000);
// mascot stickers: every name the games can ask for is a file, and every file is used
const art = new Set(readdirSync(new URL("../games/shared/art/", import.meta.url)).map(f => f.replace(".webp", ""))), M = new Function(read("shared/miku.js") + "\nreturn Mascot")(), w = (o, p = "") => Object.values(o).flatMap(x => x.split(" ").map(n => p + n)); const asked = new Set([...M.STAGE.flatMap(o => w(o)), ...w(M.ANY), ...w(M.TETO, "teto-"), ...w([M.DUO], "duo-"), ...M.CUT.flatMap(o => Object.keys(M.ANY).map(m => `cut-${o}-${m}`)), ...w(M.POP, "pop-"), ...w([M.BOTH], "both-")]); assert.deepEqual([...asked].filter(n => !art.has(n)), [], "sticker files are missing"); assert.deepEqual([...art].filter(n => !asked.has(n)), [], "sticker files nobody uses");
// the player profile: nothing is kept before the player agrees, and deleting it clears every game's scores
const box = new Map(); globalThis.localStorage = { getItem: k => box.has(k) ? box.get(k) : null, setItem: (k, v) => box.set(k, String(v)), removeItem: k => box.delete(k) }; const Me = new Function(read("shared/profile.js") + "\nreturn Me")();
assert.equal(Me.add("song", 5000, 50000), false); assert.equal(box.size, 0, "nothing is saved before agreeing"); const who = Me.agree().name; assert.match(who, /^[A-Za-z]+\d\d$/); assert.equal(Me.agree().name, who, "the username stays");
Me.add("song", 30000, 50000); Me.add("song", 40000, 200000); Me.add("anime", 9000, 10000); Me.add("saveone", 0, 0, "A by B"); Me.add("nope", 1, 1); assert.deepEqual(Me.load().g, { song: { runs: 2, total: 70000, best: 30000, of: 50000, won: "" }, saveone: { runs: 1, total: 0, best: 0, of: 0, won: "A by B" }, anime: { runs: 1, total: 9000, best: 9000, of: 10000, won: "" } });
box.set("so1", "{}"); Me.wipe(); assert.deepEqual([...box.keys()], ["kt_me_no"], "deleting clears the scores"); assert.equal(Me.add("song", 1, 10), false); box.set("kt_me", '{"name":"<b>","g":5}'); assert.equal(Me.load(), null, "damaged data is ignored");
for (const n of [1, 5, 12]) { const run = q.buildRun(pool, n).map(s => s.i); assert.equal(new Set(run).size, n); assert.deepEqual(run, [...run].sort((x, y) => x - y), "later rounds are harder") } assert.equal(q.buildRun(pool.slice(0, 3), 5).length, 3);
const quiz = [json("anime-quiz.json").shows, json("movie-quiz.json").shows], shows = quiz.flat(), flat = s => s.toLowerCase().normalize("NFKD").replace(/[^\p{L}\p{N}]+/gu, " ").trim(); assert.ok(quiz[0].length > 300 && quiz[1].length > 200 && new Set(shows.map(s => s.i)).size == shows.length);
for (const s of shows) { for (const k of ["f", "t", "r", "x", "d", "c", "g", "o"]) assert.ok(s[k] && s[k].length, s.n + " has no " + k); assert.ok(!s.f.some(t => /music by/i.test(t)), s.n + " gives away the composer"); assert.ok(s.n && s.a && s.b && s.t.length == 3 && s.r.every(r => r[3] >= 1 && r[3] <= 100 && (s.i > 0 || /^[\da-f]+$/.test(r[2])) && r[1] && r[2]) && s.y >= 1960 && s.y <= now, "bad show " + s.n); for (const name of [s.n, s.e].filter(Boolean).map(flat).filter(n => s.i > 0 ? n.length > 3 : !/^(it|up|her)$/.test(n))) for (const clue of [...s.f, ...s.t, ...s.d, ...s.r.map(r => r[0]), ...s.x, ...s.c, ...s.g]) assert.ok(!(" " + flat(clue) + " ").includes(" " + name + " "), `${s.n} is named in its own clue: ${clue}`) }
assert.match(read("guess-the-anime/index.html"), /url=\/games\/guess-the-show\//, "the old address still redirects"); assert.ok(!/[0-9a-f]{32}/.test(read("data/movie-quiz.json") + ga), "no API key in public files");

console.log(`ok: points, titles, stages, ${S.length} songs (${a.songs.length} in the first load), ${ph} Filipino songs in the Philippine top 100, ${quiz[0].length} anime and ${quiz[1].length} movies to guess`);
