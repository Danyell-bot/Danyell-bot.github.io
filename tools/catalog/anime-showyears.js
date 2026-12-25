// air dates (AniList) for shows that only come from the older theme list, so their songs can't keep a reissue year -> show_years.json {name: [year, season]}
const fs = require('fs'), { flat } = require('./lib'), key = s => String(s).toLowerCase().normalize('NFKC').replace(/\s+/g, ' ').trim(), out = fs.existsSync('show_years.json') ? JSON.parse(fs.readFileSync('show_years.json')) : {};
const AT = new Set(JSON.parse(fs.readFileSync('anime.json')).map(x => key(x.show))), J = JSON.parse(fs.readFileSync(process.argv[2])), want = [...new Set((J.shows || []).filter(Boolean).map(s => s.split('|')[0]))].filter(n => !AT.has(key(n)) && !(n in out));
const sl = ms => new Promise(r => setTimeout(r, ms)), F = '{seasonYear season startDate{year} title{romaji english native} synonyms}';
(async () => {
  console.log('shows to look up', want.length); const t0 = Date.now();
  for (let i = 0; i < want.length && Date.now() - t0 < 12*60e3; i += 12) {
    const L = want.slice(i, i + 12), q = 'query(' + L.map((_, k) => `$q${k}:String`).join() + '){' + L.map((_, k) => `a${k}:Page(perPage:6){media(search:$q${k},type:ANIME)${F}}`).join(' ') + '}';
    const r = await fetch('https://graphql.anilist.co', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query: q, variables: Object.fromEntries(L.map((n, k) => ['q' + k, n])) }) });
    if (r.status == 429) { await sl(1000 * (+r.headers.get('retry-after') || 20)); i -= 12; continue } const d = (await r.json()).data; if (!d) { console.log('no data', r.status); await sl(3000); continue }
    L.forEach((n, k) => { const l = (d['a' + k] || {}).media || [], names = m => [m.title.romaji, m.title.english, m.title.native, ...(m.synonyms || [])].filter(Boolean), m = l.find(m => names(m).some(x => key(x) == key(n))) || l.find(m => names(m).some(x => flat(x) == flat(n))), y = m && (m.startDate.year || m.seasonYear); out[n] = y ? [y, m.season] : 0 });
    fs.writeFileSync('show_years.json', JSON.stringify(out)); await sl(2100);
  }
  console.log('DONE', Object.keys(out).length, 'left', want.filter(n => !(n in out)).length, 'not found', Object.entries(out).filter(x => !x[1]).map(x => x[0]).slice(0, 60).join(' | '));
})();
