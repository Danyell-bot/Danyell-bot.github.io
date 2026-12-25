// AniList: the 50 most popular shows of every season, one request a year -> shows.json
const fs=require('fs'),sl=ms=>new Promise(r=>setTimeout(r,ms));const OUT='shows.json',have=JSON.parse(fs.readFileSync(OUT)),S=['WINTER','SPRING','SUMMER','FALL'];
(async()=>{for(let y=2026;y>=1985;y--){if(S.every(s=>have[y+s]))continue;const Q=`{${S.map(s=>`${s}:Page(perPage:50){media(type:ANIME,season:${s},seasonYear:${y},sort:POPULARITY_DESC,isAdult:false){id idMal format popularity averageScore title{romaji english native} synonyms}}`).join(' ')}}`;
for(let i=0;i<5;i++){const r=await fetch('https://graphql.anilist.co',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({query:Q}),signal:AbortSignal.timeout(20000)}).catch(()=>null);
if(!r||r.status==429||r.status>=500){const w=+(r&&r.headers.get('retry-after'))||8;console.log(y,r&&r.status,'wait',w);await sl(w*1000);continue}const j=await r.json();if(!j.data){console.log(y,JSON.stringify(j).slice(0,200));break}
for(const s of S)have[y+s]=j.data[s].media.map((m,k)=>({id:m.id,mal:m.idMal,y,s,k:k+1,f:m.format,pop:m.popularity,sc:m.averageScore,n:[m.title.romaji,m.title.english,m.title.native,...m.synonyms].filter(Boolean)}));fs.writeFileSync(OUT,JSON.stringify(have));await sl(2100);break}}
console.log('DONE',Object.keys(have).length,Object.values(have).flat().length)})();
