// The Anime genre. How popular the show is counts most (AniList members and its place in its season), then which song of the show it is, then plays.
// anime.json / anime_pop.json come from anime-score.js, anime_dz.jsonl from anime-fetch.js
const { fs, flat } = require('./lib'), { roma, bare, okArt } = require('./match');
// famous outside anime first: these stay only with a very popular show and a real hit
const WEST = /^(onerepublic|ellie goulding|zedd|the cure|aurora|yungblud|ashnikko|yes|petite meller|the bangles|radiohead|the who|savage garden|franz ferdinand|avril lavigne|duffy|jodeci|oasis|freddie mercury|enigma|pat metheny.*|dawid podsiad.*|backstreet boys|the script|imagine dragons|billie eilish|bon jovi|the calling|skillet|sum 41|good charlotte|green day|my chemical romance|linkin park|rosé|noel gallagher.*|beach house|bôa|coldplay|lady gaga|maroon 5|queen|the beatles|david bowie)$/i;
// the name people know, where AniList's differs a lot
const NAME = { 'Hagane no Renkinjutsushi: FULLMETAL ALCHEMIST': 'Fullmetal Alchemist: Brotherhood', 'Hagane no Renkinjutsushi': 'Fullmetal Alchemist' };
// AniList files these under another name
const AIRED = { 'School Rumble: Ichi Gakki Hoshuu': [2005, 'FALL'], 'BanG Dream! Movie: Episode of Roselia - I: Yakusoku': [2021, 'SPRING'], 'BanG Dream! Movie: Episode of Roselia - II: Song I Am.': [2021, 'SUMMER'], 'Udon no Kuni no Kiniro Kemari': [2016, 'FALL'], 'IDOLiSH7 Movie: LIVE 4bit - BEYOND THE PERiOD': [2023, 'SPRING'], 'Girls & Panzer: Kore ga Hontou no Anzio-sen desu!': [2014, 'SUMMER'], 'Aikatsu Stars!': [2016, 'SPRING'], 'Tentai Senshi Sunred 2nd Season': [2009, 'FALL'], 'Fate/stay night: Unlimited Blade Works Prologue': [2014, 'FALL'] };
// same rule as Song.saga in the games: every season and film of a series is one
const sagaOf = new Function('Cat', fs.readFileSync(process.env.GAMES + '/shared/core.js', 'utf8').match(/class Song \{[\s\S]+?\r?\n\}/)[0] + "\nreturn t => { Cat.shows = [t]; return new Song([0, 0, '', 0, 0, 0, 0, 0, 0, '', 0], 0).saga }")({});
const slot = i => i.split(' · ')[0].replace(/ 1$/, '');

module.exports = function rankAnime(songs, SHOWS, lead1) {
  const AT = JSON.parse(fs.readFileSync('anime.json')), AP = JSON.parse(fs.readFileSync('anime_pop.json')), byT = new Map(), byK = new Map(), byS = new Map();
  const put = (m, k, x) => (m.get(k) || m.set(k, []).get(k)).push(x);
  for (const x of AT) {
    for (const t of new Set([x.ti, x.na].filter(Boolean).flatMap(t => [roma(bare(t)), roma(t)]))) put(byT, t, x);
    put(byK, x.ti + '|' + x.ar[0], x); put(byS, flat(x.show) + '|' + slot(x.info), x);
  }
  const odd = [], west = [];
  for (const S of songs) {
    const c = new Set(), old = S.sh != null ? SHOWS[S.sh] : null;
    for (const v of S.g) {
      if (v.th) (byK.get(v.th) || []).forEach(x => c.add(x));
      for (const t of [v.t, v.t2]) if (t) for (const x of byT.get(roma(bare(t))) || []) if (okArt(x, [v.cr, v.n, v.n2].filter(Boolean).join(', '))) c.add(x);
    }
    if (!c.size && old) { // same show, same slot, same artist: only the title is spelled differently
      const [n, i = ''] = old.split('|'), pn = AP[flat(n)], l = byS.get(flat(pn ? pn[2] : n) + '|' + slot(i)) || [], m = l.filter(x => okArt(x, S.cr));
      if (m.length) m.forEach(x => c.add(x)); else if (l.length) odd.push(`${S.t} – ${S.cr} [${old}] vs ${l[0].ti} – ${l[0].ar[0]}`);
    }
    S.th = [...c].sort((a, b) => b.v - a.v)[0];
    if (!S.th && !S.an) continue;
    S.an = true; S.G.add('anime'); if (S.th) S.th.show = NAME[S.th.show] || S.th.show; S.show = S.th ? S.th.show + '|' + S.th.info : old;
    let v = .12;
    if (S.th) v = S.th.v; else if (old) { const p = AP[flat(old.split('|')[0])]; if (p) v = Math.max(0, (Math.log10(p[0]) - 3) / 3) * .7 + Math.max(0, 1 - Math.log2(p[1]) / 5.7) * .18 + .04 }
    const w = WEST.test(lead1(S.cr)) || WEST.test(S.cr), plays = S.str ? Math.min(1, Math.max(0, (Math.log10(S.str) - 5.5) / 3.5)) : Math.min(1, S.hot / 1e6) * .55;
    S.av = v * .74 + (w ? .1 : plays * .26);
    if (w) { const ok = S.th && S.th.pop >= 2e5 && (S.str >= 9e7 || /^roundabout/i.test(S.t)); /* Kworb has no figure for Yes */ west.push(`${ok ? 'KEEP' : 'drop'} ${S.t} – ${S.cr} ${S.str / 1e6 | 0}M ${S.th ? S.th.show + ' ' + S.th.pop : '?'}`); if (!ok) S.G.delete('anime'); if (!S.G.size) S.G.add('rock') }
    if (/miura jam|^aklo$/i.test(S.cr)) { S.an = false; S.G.delete('anime'); if (!S.G.size) S.G.add('rock'); S.show = null } // a cover act
  }
  // stores often only have a reissue ("We Are!" said 2024): a theme can't be newer than the episode it first played in
  const key = x => String(x).toLowerCase().normalize('NFKC').replace(/\s+/g, ' ').trim(), SY = fs.existsSync('show_years.json') ? JSON.parse(fs.readFileSync('show_years.json')) : {}, YR = new Map(), YF = new Map();
  for (const [n, v] of [...Object.entries(SY), ...Object.entries(AIRED)]) if (v) YR.set(key(n), v);
  for (const x of AT) { YR.set(key(x.show), [x.y, x.ses]); const f = flat(x.show), o = YF.get(f); if (!o || x.y > o[0]) YF.set(f, [x.y, x.ses]) } // seasons can share a flattened name (Gintama, Gintama', Gintama°): the newest is the safe guess
  const late = [], dateless = new Set();
  for (const S of songs) if (S.an && S.y) {
    const [n, info = ''] = S.th ? [S.th.show, S.th.info] : (S.show || '').split('|'); if (!n) continue;
    const a = S.th ? [S.th.y, S.th.ses] : YR.get(key(n)) || YF.get(flat(n)); if (!a) { dateless.add(n); continue }
    const e = (info.match(/eps (\d+)/) || [, '1'])[1], ep = +(e.length > 4 ? e.slice(0, e.length >> 1) : e), at = a[0] + Math.floor(({ WINTER: 0, SPRING: .25, SUMMER: .5, FALL: .75 }[a[1]] || 0) + (ep - 1) / 52);
    if (S.y > at + (/gundam uc/i.test(n) ? 5 : ep > 60 ? 2.5 + ep / 250 : 1)) { late.push(S.t + ' ' + S.y + '→' + at + ' ' + n + ' ' + info + (S.th ? '' : ' *')); S.y = at; S.yu = false }
  }
  console.log('anime: shows with no air date', dateless.size, [...dateless].join(' | '));
  console.log('anime: year later than the show', late.length, '\n  ' + late.join('\n  '));
  // one opening held twice ("Idol" and "アイドル"): keep the better known row
  const m = new Map(), gone = new Set(), latin = t => /^[\x00-\u024f\u2010-\u2027]*$/.test(t);
  for (const S of songs) if (S.th) {
    const k = S.th.show + S.th.info + S.th.ti, o = m.get(k); if (!o) { m.set(k, S); continue }
    if (!okArt(S.th, o.cr) || !okArt(S.th, S.cr)) continue;
    const [a, b] = o.str >= S.str ? [o, S] : [S, o]; for (const c in a.k) a.k[c] = Math.max(a.k[c], b.k[c] || 0);
    if (!latin(a.t) && latin(b.t)) a.t = b.t; a.av = Math.max(a.av, b.av); m.set(k, a); gone.add(b);
  }
  // long series have dozens of songs: each further one counts a little less, so the top isn't all Naruto
  const nth = new Map(); for (const S of songs.filter(s => s.av && s.show && !gone.has(s)).sort((a, b) => b.av - a.av)) { const g = sagaOf(S.show), k = nth.get(g) || 0; nth.set(g, k + 1); S.av -= Math.min(.4, .022 * k) }
  console.log('anime: one theme held twice', gone.size, [...gone].slice(0, 30).map(s => s.t + ' – ' + s.cr).join(' | '));
  console.log('anime: title or artist disagrees', odd.length, '\n  ' + odd.slice(0, 40).join('\n  ')); console.log('WESTERN\n  ' + west.join('\n  '));
  return songs.filter(s => !gone.has(s));
};
