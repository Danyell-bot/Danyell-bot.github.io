// who really made it: Deezer's own record for songs first filed under the page they were found on. Best known first, resumable. node dz.js [how many]
const {fs,lines}=require('./lib');const done=new Set(lines('dz.jsonl').map(x=>x[0]));const q=JSON.parse(fs.readFileSync('dzq.json')).slice(0,+process.argv[2]||1e9).filter(i=>!done.has(i));console.log('queue',q.length);let next=Date.now(),n=0;
const gate=async()=>{const t=Math.max(Date.now(),next);next=t+115;await new Promise(r=>setTimeout(r,t-Date.now()))};
async function w(){while(q.length){const id=q.shift();let j=null;for(let i=0;i<4&&!j;i++){await gate();try{const r=await(await fetch('https://api.deezer.com/track/'+-id,{signal:AbortSignal.timeout(12000)})).json();if(r.error&&r.error.code==4){next=Date.now()+2500;continue}j=r}catch{}}
if(!j)continue;fs.appendFileSync('dz.jsonl',JSON.stringify(j.id?[id,j.title,j.artist.name,(j.contributors||[]).map(c=>c.name),+(j.release_date||'0').slice(0,4),j.explicit_lyrics?1:0,j.rank,j.preview?1:0,j.album&&j.album.title]:[id])+'\n');if(++n%500==0)console.log(n,'left',q.length)}}
Promise.all([1,2,3,4,5,6].map(w)).then(()=>console.log('DONE',n));
