// real Spotify totals per song from Kworb artist pages; resumable, 5 at a time
const fs=require('fs');const OUT='artists.jsonl';const sl=ms=>new Promise(r=>setTimeout(r,ms));
const done=new Set(fs.existsSync(OUT)?fs.readFileSync(OUT,'utf8').split('\n').filter(Boolean).map(l=>JSON.parse(l).id):[]);
const dec=s=>s.replace(/<[^>]+>/g,'').replace(/&amp;/g,'&').replace(/&#39;|&#039;/g,"'").replace(/&quot;/g,'"').replace(/&lt;/g,'<').replace(/&gt;/g,'>').trim();
const m=new Map();for(const f of ['spotify_listeners.html','spotify_artists.html']){for(const x of fs.readFileSync(f,'utf8').matchAll(/artist\/(\w+)_songs\.html">([^<]+)</g))if(!m.has(x[1]))m.set(x[1],dec(x[2]))}
// every artist that charts in the Philippines, most-streamed first
const ph=new Map();for(const x of fs.readFileSync('spotify_country_ph_daily_totals.html','utf8').matchAll(/artist\/(\w+)\.html">([^<]+)</g))if(!m.has(x[1]))ph.set(x[1],dec(x[2]));
const {country}=require("./lib");const mm=new Map();for(const c of ["jp","kr","us","gb","ca","au","sg","my"])for(const r of country(c))if(!done.has(r.aid)){const o=mm.get(r.aid)||[r.a,0];o[1]+=r.n*(c=="jp"?3:1);mm.set(r.aid,o)}const q=[...mm].sort((a,b)=>b[1][1]-a[1][1]).map(([i,o])=>[i,o[0]]);console.log("todo",q.length);let n=0,bad=0;
async function w(){while(q.length){const [id,name]=q.shift();for(let t=0;t<3;t++){try{const r=await fetch('https://kworb.net/spotify/artist/'+id+'_songs.html',{headers:{'User-Agent':'Mozilla/5.0'},signal:AbortSignal.timeout(20000)});if(r.status==404){bad++;fs.appendFileSync(OUT,JSON.stringify({id,name,s:[]})+'\n');break}if(!r.ok){await sl(4000);continue}
const h=await r.text();const s=[];for(const x of h.matchAll(/<td class="text"><div>(\*?)\s*<a href="[^"]*track\/(\w+)[^"]*"[^>]*>([\s\S]*?)<\/a><\/div><\/td>\s*<td>([\d,]+)<\/td>\s*<td>([\d,]*)<\/td>/g))s.push([x[2],dec(x[3]),+x[4].replace(/,/g,''),+x[5].replace(/,/g,'')||0,x[1]?1:0]);
fs.appendFileSync(OUT,JSON.stringify({id,name,s})+'\n');break}catch{await sl(1500)}}if(++n%200==0)console.log(n,'left',q.length,'404',bad);await sl(120)}}
Promise.all([1,2,3,4,5].map(w)).then(()=>console.log('DONE',n,'404',bad));
