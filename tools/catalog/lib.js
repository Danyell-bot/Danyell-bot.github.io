const fs=require('fs');
const dec=s=>s.replace(/<[^>]+>/g,'').replace(/&amp;/g,'&').replace(/&#0?39;/g,"'").replace(/&quot;/g,'"').replace(/&lt;/g,'<').replace(/&gt;/g,'>').trim();
const flat=s=>String(s||'').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/&/g,'and').replace(/\$/g,'s').replace(/[^\p{L}\p{N}]+/gu,'');
const SUF=/\s+-\s+[^-]*\b(remaster(ed)?|version|edit|mix|remix|live|feat|ft|from|mono|stereo|bonus|deluxe|single|soundtrack|ost|theme|acoustic|recorded|demo|radio|original|sped|slowed|session)\b.*$/i;
const base=t=>{const s=String(t).replace(SUF,'');const p=s.replace(/\s*[\(\[（【].*?[\)\]）】]/g,'').replace(/\s+(feat\.?|ft\.?)\s.*$/i,'');return flat(p)||flat(s)||flat(t)};
const VAR=/\b(remix|live|acoustic|instrumental|karaoke|sped|slowed|cover|demo|orchestral|lullaby|8.?bit|piano version|unplugged|stripped|mixed|nightcore|reverb|a cappella|acapella|commentary|interlude|skit|session|sessions|medley|mashup)\b/i;
const isVar=t=>{const m=String(t).match(/[\(\[（【].*?[\)\]）】]|\s-\s.*$/g);return !!m&&m.some(x=>VAR.test(x))};
const SPLIT=/\s*(?:,|&|;|\/|\band\b|\bfeat\.?|\bft\.?|\bfeaturing\b|\bwith\b|\bvs\.?|\bx\b|\+)\s+/i;
const fa=a=>a==='LISA'?'lisa of blackpink':flat(String(a).replace(/^the\s+/i,''));
const names=c=>{const w=fa(c),p=String(c).split(SPLIT).map(fa).filter(Boolean);return [...new Set([w,...p])]};
const lines=f=>fs.existsSync(f)?fs.readFileSync(f,'utf8').split('\n').filter(Boolean).map(l=>{try{return JSON.parse(l)}catch{return null}}).filter(Boolean):[];
function country(c){const h=fs.readFileSync('cc/'+c+'.html','utf8'),r=[];for(const x of h.matchAll(/artist\/(\w+)\.html">([^<]*)<\/a> - <a href="[^"]*track\/(\w+)\.html">([^<]*)<\/a>[\s\S]*?<\/tr>/g)){const n=[...x[0].matchAll(/<td>([\d,]+)<\/td>/g)].map(m=>+m[1].replace(/,/g,''));r.push({tid:x[3],aid:x[1],a:dec(x[2]),t:dec(x[4]),n:n.at(-1)})}return r}
module.exports={fs,dec,flat,base,isVar,names,fa,lines,country,SPLIT};
