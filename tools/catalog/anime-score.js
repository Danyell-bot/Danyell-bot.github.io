// every opening/ending of a well-known show -> anime.json, best known show first
const fs=require('fs'),{flat}=require('./lib');const sh=Object.values(JSON.parse(fs.readFileSync(__dirname+'/shows.json'))).flat(),th=JSON.parse(fs.readFileSync(__dirname+'/themes.json'));
const byMal=new Map(),byAl=new Map(),byN=new Map();for(const s of sh){if(s.mal)byMal.set(s.mal,s);byAl.set(s.id,s);for(const n of s.n.slice(0,3))if(!byN.has(flat(n)))byN.set(flat(n),s)}
const out=[];let miss=0;for(const y in th)for(const a of th[y]){const id=t=>a.resources.nodes.filter(r=>r.site==t).map(r=>r.externalId);const s=id('MAL').map(i=>byMal.get(i)).find(Boolean)||id('ANILIST').map(i=>byAl.get(i)).find(Boolean)||byN.get(flat(a.title.romaji));if(!s){miss++;continue}
 const many={};for(const t of a.animethemes)many[t.type]=(many[t.type]||0)+1;
 for(const t of a.animethemes){if(!t.song||!t.song.title.romaji)continue;const ar=[...new Set(t.song.performances.sort((x,y)=>x.relevance-y.relevance).flatMap(p=>[p.as,p.artist&&p.artist.name.main]).filter(Boolean))];if(!ar.length)continue;
  const n=t.sequence||1,ep=t.animethemeentries.map(e=>e.episodes).filter(Boolean)[0]||'';
  // 0..1 each: how many people have the show on their list, how high it placed in its season, which song of the show it is
  const pop=Math.min(1,Math.max(0,(Math.log10(s.pop||1)-3)/3)),sea=Math.max(0,1-Math.log2(s.k)/5.7),slot=t.type=='OP'?(n==1?1:.8):t.type=='ED'?(n==1?.6:.45):.5;
  out.push({show:s.n[0],en:[...new Set(s.n.slice(1))].slice(0,5),info:t.type+(many[t.type]>1?' '+n:'')+(ep&&many[t.type]>1&&/\d/.test(ep)?' · eps '+ep:''),ti:t.song.title.romaji,na:t.song.title.native,ar,pop:s.pop,k:s.k,y:+y,ses:s.s,v:+(pop*.7+sea*.18+slot*.12).toFixed(4)})}}
out.sort((a,b)=>b.v-a.v);fs.writeFileSync(__dirname+'/anime.json',JSON.stringify(out));console.log('themes',out.length,'shows without popularity',miss);if(require.main===module)console.log(out.slice(0,25).map(x=>x.v+' '+x.show+' '+x.info+' '+x.ti+' – '+x.ar.join('/')+' '+x.pop+' #'+x.k).join('\n'));

// popularity by show name, for songs whose theme entry isn't found
{const p={};for(const s of sh)for(const n of s.n.slice(0,3)){const k=flat(n);if(!p[k]||p[k][0]<s.pop)p[k]=[s.pop,s.k,s.n[0]]}fs.writeFileSync(__dirname+'/anime_pop.json',JSON.stringify(p))}
