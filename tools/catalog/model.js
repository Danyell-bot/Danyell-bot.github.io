// songs + real totals -> how well each song is known in each country
const {fs,flat,base,isVar,names,fa,lines,country}=require('./lib');
const CC=['ph','us','gb','ca','au','sg','my'];
const BASE={ph:.0015,us:.012,gb:.003,ca:.0022,au:.0022,sg:.0003,my:.0003};
function load(){
 const T=new Map(),AN=new Map();
 for(const a of lines('artists.jsonl')){AN.set(a.id,a.name);for(const [tid,t,g,d,feat] of a.s){let x=T.get(tid);if(!x)T.set(tid,x={tid,t,g,d,as:[],aids:[]});if(!feat){x.lead=a.name;x.lid=a.id}x.as.push(a.name);x.aids.push(a.id)}}
 for(const c of CC)for(const r of country(c)){let x=T.get(r.tid);if(!x)T.set(r.tid,x={tid:r.tid,t:r.t,g:0,d:0,as:[r.a],aids:[r.aid],lead:r.a,lid:r.aid});(x.p||={})[c]=r.n;if(!x.lead){x.lead=r.a;x.lid=r.aid}}
 // one song = same base title by the same lead; versions add up, remixes/live/karaoke don't count
 const S=new Map();for(const x of T.values()){if(isVar(x.t))continue;const lead=x.lead||x.as[0],k=base(x.t)+'|'+fa(lead);let s=S.get(k);if(!s)S.set(k,s={k,t:x.t,lead,lid:x.lid||x.aids[0],g:0,best:0,p:{},as:new Set()});s.g=Math.max(s.g,x.g);for(const c in x.p||{})s.p[c]=Math.max(s.p[c]||0,x.p[c]);for(const a of x.as)s.as.add(a);if(x.g>=s.best){s.best=x.g;s.t=x.t;s.tid=x.tid}}
 for(const s of S.values())for(const c in s.p)if(s.g<s.p[c])s.g=s.p[c];
 // share of an artist's streams that comes from each country
 const AG=new Map(),AP={};for(const c of CC)AP[c]=new Map();for(const s of S.values()){const a=fa(s.lead);AG.set(a,(AG.get(a)||0)+s.g);for(const c in s.p)AP[c].set(a,(AP[c].get(a)||0)+s.p[c])}
 const share=(c,a)=>{const g=AG.get(a)||0,p=AP[c].get(a)||0;return p/(g+3e7)};
 const known=(s,c,local)=>{const a=fa(s.lead),sh=Math.min(.6,Math.max(BASE[c],share(c,a)*.7,local?.35:0));return Math.max(s.p[c]||0,s.g*sh)};
 const full=t=>flat(String(t).replace(/\s*[\(\[](feat|ft|with|from)\b.*?[\)\]]/ig,"").replace(/\s+-\s+.*$/,""));const FX=new Map(),IX=new Map();for(const x of T.values()){if(isVar(x.t))continue;const s=S.get(base(x.t)+"|"+fa(x.lead||x.as[0]));for(const a of new Set([x.lead||x.as[0],...x.as].map(fa))){const k=full(x.t)+"|"+a,o=FX.get(k);if(s&&(!o||s.g>o.g))FX.set(k,s)}}for(const s of S.values()){const b=base(s.t);for(const a of new Set([s.lead,...s.as].map(fa))){const k=b+'|'+a,o=IX.get(k);if(!o||s.g>o.g)IX.set(k,s)}const b2=flat(s.t.replace(/\s+-\s+.*$/,''));for(const a of new Set([s.lead,...s.as].map(fa))){const k=b2+'|'+a;if(!IX.has(k))IX.set(k,s)}}
 const find=(title,credit,artist)=>{let best=null;const ns=[...new Set([...names(credit||''),...names(artist||'')])].filter(Boolean),bs=[base(title),flat(String(title).replace(/\s+-\s+.*$/,''))];for(const n of ns){const w=FX.get(full(title)+"|"+n);if(w&&(!best||w.g>best.g))best=w}if(best)return best;for(const b of bs){for(const n of ns){const w=IX.get(b+'|'+n);if(w&&(!best||w.g>best.g))best=w}if(best)break}return best};
 return{T,S,known,share,find,AG}}
module.exports={load,CC,BASE};
