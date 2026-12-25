// finds the missing songs on Deezer (artist + title must agree), with year, explicit flag, credits. Resumable.
const {fs,base,isVar,fa,names,lines}=require('./lib');const {load,CC}=require('./model');const OUT='new.jsonl';const M=load();
const done=new Set(lines(OUT).map(x=>x.k)),rk=new Map();const all=[...M.S.values()];
for(const c of [...CC,'w'])all.map(s=>[c=='w'?s.g:M.known(s,c),s.k]).sort((a,b)=>b[0]-a[0]).slice(0,9000).forEach((x,i)=>{const v=i*(c=='ph'?.4:1);if(!(rk.get(x[1])<=v))rk.set(x[1],v)});
const q=JSON.parse(fs.readFileSync('want.json')).filter(x=>!done.has(x[0])&&(rk.has(x[0])||x[3]>=150)).sort((a,b)=>(rk.get(a[0])??1e5)-(rk.get(b[0])??1e5));
console.log('queue',q.length);let next=Date.now(),n=0,ok=0;const gate=async()=>{const t=Math.max(Date.now(),next);next=t+118;await new Promise(r=>setTimeout(r,t-Date.now()))};
async function dz(p){for(let i=0;i<4;i++){await gate();try{const r=await fetch('https://api.deezer.com/'+p,{signal:AbortSignal.timeout(12000)});const j=await r.json();if(j.error&&j.error.code==4){next=Date.now()+2500;continue}return j}catch{}}return null}
const clean=t=>t.replace(/\s*[\(\[].*?[\)\]]/g,'').replace(/\s+-\s+.*$/,'').replace(/"/g,'').trim()||t;
async function w(){while(q.length){const [k,t,lead]=q.shift(),b=base(t),Ls=names(lead);let hit=null;
 for(const s of [`artist:"${lead}" track:"${clean(t)}"`,`${lead} ${clean(t)}`]){const r=await dz('search?limit=12&q='+encodeURIComponent(s));const c=(r&&r.data||[]).filter(x=>x.preview&&base(x.title)==b&&!isVar(x.title)&&Ls.some(l=>names(x.artist.name).includes(l))&&x.duration>70&&!/karaoke|tribute|lullab|cover|instrumental/i.test(x.album.title));if(c.length){hit=c.sort((a,b)=>(b.explicit_lyrics?1:0)-(a.explicit_lyrics?1:0)||b.rank-a.rank)[0];break}}
 let o={k};if(hit){const d=await dz('track/'+hit.id);if(d&&d.id){ok++;o={k,id:d.id,t:d.title,y:+(d.release_date||'0').slice(0,4),e:d.explicit_lyrics?1:0,al:d.album.title,alid:d.album.id,md:d.album.md5_image||hit.md5_image,rank:d.rank,dur:d.duration,a:d.artist.name,c:(d.contributors||[]).map(x=>x.name)}}}
 fs.appendFileSync(OUT,JSON.stringify(o)+'\n');if(++n%250==0)console.log(n,'found',ok,'left',q.length)}}
Promise.all([1,2,3,4,5].map(w)).then(()=>console.log('DONE',n,'found',ok));
