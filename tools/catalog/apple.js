// explicit flag + metadata for every Apple-sourced song (the catalogue never had it)
const fs=require('fs');const OUT='apple.jsonl';const sl=ms=>new Promise(r=>setTimeout(r,ms));
const done=new Set(fs.existsSync(OUT)?fs.readFileSync(OUT,'utf8').split('\n').filter(Boolean).map(l=>JSON.parse(l)[0]):[]);
const ids=JSON.parse(fs.readFileSync(process.argv[2])).songs.map(s=>s[0]).filter(i=>i>0&&!done.has(i));
(async()=>{console.log('todo',ids.length);let c=0,w=2500;for(let i=0;i<ids.length;){const b=ids.slice(i,i+180);const r=await fetch('https://itunes.apple.com/lookup?entity=song&id='+b.join(','),{signal:AbortSignal.timeout(30000)}).catch(()=>null);
if(!r||!r.ok){w=Math.min(w+500,6000);console.log('throttled',r&&r.status,'at',i);await sl(15000);continue}
const j=await r.json();fs.appendFileSync(OUT,j.results.map(x=>JSON.stringify([x.trackId,x.trackExplicitness=='explicit'?1:x.trackExplicitness=='cleaned'?2:0,x.trackName,x.artistName,x.collectionName,x.primaryGenreName,(x.releaseDate||'').slice(0,10),x.trackTimeMillis,x.previewUrl?1:0])).join('\n')+'\n');i+=180;if(++c%10==0)console.log(i,'/',ids.length);await sl(w)}console.log('DONE')})();
