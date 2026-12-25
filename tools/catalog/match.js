// one song under several spellings: "Konomi Suzuki" = "Suzuki Konomi", romaji or Japanese title
const {base,flat,names}=require('./lib');
const AL={'vickeblanka':'VK Blanka','zutto mayonaka de ii no ni.':'ZUTOMAYO','zutto mayonaka de ii noni.':'ZUTOMAYO','ikimono-gakari':'Ikimonogakari','ziyoou-vachi':'Queen Bee','hige driver':'HIGEDRIVER','kenshi yonedzu':'Kenshi Yonezu'};
const ak=a=>String(AL[String(a).toLowerCase()]||a).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/\(.*?\)/g,' ').replace(/ou/g,'o').replace(/uu/g,'u').replace(/oo/g,'o').split(/[^\p{L}\p{N}]+/u).filter(Boolean).sort().join('');
const roma=t=>base(t).replace(/ou/g,'o').replace(/uu/g,'u').replace(/wo/g,'o').replace(/oo/g,'o').replace(/dzu/g,'zu').replace(/ha(?=[^a-z]|$)/g,'wa');
const arts=c=>[...new Set([ak(c),...String(c).split(/\s*(?:,|&|;|\/|\bfeat\.?|\bft\.?|\bwith\b|\bvs\.?|×|\bx\b|\+)\s*/i).map(ak)])].filter(Boolean);
const bare=t=>String(t).replace(/\s+(feat|ft)\.?\s.*$/i,'').replace(/\s*[~〜～].*[~〜～]\s*$/,'');
const titles=x=>[...new Set([x.ti,x.na].filter(Boolean).flatMap(t=>[roma(bare(t)),roma(t)]))].filter(Boolean);
const okArt=(x,credit)=>{const c=arts(credit),t=x.ar.flatMap(arts);return t.some(a=>c.some(b=>a==b||(a.length>5&&b.length>5&&(a.includes(b)||b.includes(a)))))};
const lev=(a,b)=>{let p=Array.from({length:b.length+1},(_,i)=>i);for(let i=1;i<=a.length;i++){const c=[i];for(let j=1;j<=b.length;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]==b[j-1]?0:1));p=c}return p[b.length]};
const near=(a,b)=>a==b||(Math.min(a.length,b.length)>5&&1-lev(a,b)/Math.max(a.length,b.length)>=.82);
module.exports={AL,near,ak,roma,bare,arts,titles,okArt};
