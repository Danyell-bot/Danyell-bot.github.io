// Builds games/data from the raw files next to this one.
//   node build.js <old songs.json> <out dir>        (raw inputs: artists.jsonl cc/*.html apple.jsonl new.jsonl corpus.json xid.jsonl inst.jsonl)
const {fs,flat,base,isVar,names,fa,lines,SPLIT}=require('./lib');const {load,CC}=require('./model');const {roma,bare,ak}=require('./match'),YF=require('./yearfix'),JT=new Map(require('./jptitles').map(([a,t,j])=>[roma(bare(t))+'|'+ak(a),j]));
const [,,OLD,OUT]=process.argv;const J=JSON.parse(fs.readFileSync(OLD)),M=load(),A=J.artists,GK=Object.keys(J.genres),NOW=new Date().getFullYear();
const ap=new Map(lines('apple.jsonl').map(a=>[a[0],a])),xid=new Map(lines('xid.jsonl').map(x=>[x[0],x[1]])),mb=new Map();for(const f of ['mb.jsonl','years.jsonl'])for(const x of lines(f))if(x[1]&&!(mb.get(x[0])<=x[1]))mb.set(x[0],x[1]);const inst=new Set(lines('inst.jsonl').filter(x=>x[1]=='i').map(x=>x[0]));
const corpus=new Map();for(const t of JSON.parse(fs.readFileSync('corpus.json')).tracks){const k=base(t.t)+'|'+fa(t.a);if(!(corpus.get(k)?.r>t.r))corpus.set(k,t)}

/* ---------- what is not a song ---------- */
const BADT=/\b(immortal version|synthwave edition|motion picture collection|movie mix|smashup|dimitri from paris|intro|outro|interlude|skit|prelude|overture|reprise|main titles?|opening titles?|end (credits|titles)|score|suite|karaoke|instrumental|minus one|commentary|spoken word|freestyle session|megamix|mash-?up|medley|sound effects?|white noise|lullaby|nursery|bgm|type beat|a ?cappella|tv size|tv version|theme song|love theme|(theme)$)\b|^theme\b|\btheme\s*(\(|$)|^(untitled|track) ?\d+$/i;
const BADAL=/\b(karaoke|tribute|lullab(y|ies) (rendition|version)|rockabye|music box|8-?bit|piano (cover|rendition|version)s?|instrumentals?|workout|made famous|in the style of|as made|cover versions?|original (motion picture )?score|nursery rhymes|sleep|meditation|type beats?|kidz bop|glee cast)\b/i;
const BADA=/\b(orchestra|philharmonic|symphony|karaoke|tribute|kidz bop|glee cast|cocomelon|pinkfong|lullab|music box|lo-?fi (beats|girl)|white noise|rain sounds|sleep|piano (guys|dreamers|project)|vitamin string|baby shark|super simple|studio (allstars|group)|backing)\b|^(hans zimmer|ludovico einaudi|john williams|ramin djawadi|yiruma|ennio morricone|howard shore|danny elfman|michael giacchino|joe hisaishi|max richter|brian eno|kenny g|hiroyuki sawano \(score\)|yuki kajiura \(score\)|yoko shimomura|toby fox|c418|lena raine|two steps from hell|alan silvestri|james horner|klaus badelt|trent reznor (&|and) atticus ross|doriko)$/i;
const BADG=/original score|classical|new age|^instrumental|children|spoken|comedy|karaoke|video game|environment|meditation|lullab/i;
const VARX=/\b(remix(ed)?|rem\/x|rework(ed)?|flip|bootleg|rmx|live( (at|from|in|on|version|session).*)?$|en vivo|acoustic|instrumental|sped ?up|slowed|nightcore|demo|cover|unplugged|(arena|world|dome) tour|tour (19|20)\d\d|stripped|orchestral|piano|minus one|duet version|slow mix|dub|club mix|extended( mix| version)?|radio cut|leaked|8d|mashup|karaoke|reprise|sing.?along|a ?cappella|remake|vs\.? .* mix|jungle mix|dante ross mix)\b/i;
const variant=t=>{const m=String(t).match(/[\(\[（【].*?[\)\]）】]|\s-\s.*$/g);return !!m&&m.some(x=>VARX.test(x.replace(/[\)\]）】]$/,'')))};
const jp=new Map(lines('jp.jsonl').map(x=>[x[0],x]));const why={};const no=r=>{why[r]=(why[r]||0)+1;return true};
const junk=(t,cr,al,ge,dur)=>dur&&dur<75&&no('under 75s')||(BADT.test(t)&&no('title'))||(variant(t)&&no('remix/live/acoustic'))||(BADA.test(cr.replace(/electric light orchestra|orchestral man(o?eu|eu)vres in the dark/ig,""))&&no('artist'))||(al&&BADAL.test(al)&&no('album'))||(ge&&BADG.test(ge)&&no('genre'));

/* ---------- genres: per song from Apple, falling back to what most of that artist's songs are ---------- */
const GM=[[/k-pop|korean/i,'kpop'],[/pilipino|pinoy/i,'opm'],[/hip-?hop|\brap\b/i,'hiphop'],[/metal/i,'metal'],[/soundtrack|musicals/i,'movies'],[/country|bluegrass|americana/i,'country'],[/latin|urbano|música|musica|reggaeton|baladas|brazilian|salsa/i,'latin'],[/r&b|soul|motown|funk/i,'rnb'],[/dance|electronic|house|trance|techno|jungle|dubstep|breakbeat|disco/i,'dance'],[/altern|indie|new wave|punk|emo|britpop|singer|folk/i,'alt'],[/rock/i,'rock'],[/pop|vocal|standards|easy|adult|kayokyoku|worldwide|reggae|jazz|blues|christian|gospel/i,'pop']];
const gOf=x=>{const g=[];if(!x||/^anime$/i.test(x))return g;for(const [r,k] of GM)if(r.test(x)){g.push(k);break}if(/hard rock|pop\/rock|alternative rock|indie rock|folk-rock|blues-rock/i.test(x)&&!g.includes('rock'))g.push('rock');if(/indie pop|pop punk|electropop/i.test(x)&&!g.includes('pop'))g.push('pop');return g};
const CK={rnb:'rnb',hiphop:'hiphop',pop:'pop',rock:'rock',country:'country',latin:'latin',electronic:'dance',dance:'dance',edm:'dance',kpop:'kpop',alternative:'alt',indie:'alt',metal:'metal',soul:'rnb',rap:'hiphop'};
const tally=new Map(),oldG=new Map();for(const a of A)oldG.set(fa(a.n),a.g);
for(const s of J.songs){const a=ap.get(s[0]);if(a){const k=fa(A[s[2]].n);let t=tally.get(k);if(!t)tally.set(k,t={n:0});t.n++;for(const g of gOf(a[5]))t[g]=(t[g]||0)+1}}
const ID=['kpop','vocal','latin','metal','country'];
const G1=require('./genre1');
function genres(lead,own,anime){const k=fa(lead),t=tally.get(k),og=/living tombstone/i.test(lead)?["dance"]:oldG.get(k)||[],g=new Set(own);
 if(!g.size&&t&&t.n>3)for(const x in t)if(x!='n'&&t[x]/t.n>=.3)g.add(x);if(!g.size)og.filter(x=>x!='opm'&&x!='anime').slice(0,2).forEach(x=>g.add(x));
 for(const x of ID)if(og.includes(x)&&(x=='vocal'||(t&&t.n>3?(t[x]||0)/t.n>=.4:!own.length)))g.add(x);
 const ag=M.AG.get(k)||0,sh=M.share('ph',k);if(G1.isOpm(k,sh,ag,og.includes('opm'),g.has('opm')))g.add('opm');else g.delete('opm');
 if(g.has('kpop')&&!own.length)g.delete('pop');if(anime)g.add('anime');if(!g.size)g.add('pop');return g}

/* ---------- every version we hold, grouped into songs ---------- */
const UNSURE=/remaster|best of|greatest|\bhits\b|collection|anthology|essential|anniversary|ultimate|compilation|the very|years of|reissue|re-?record|playlist|classics|now that/i;
const art=new Map(lines('art.jsonl'));const dz=new Map(lines('dz.jsonl').map(x=>[x[0],x]));let recredited=0;
// "Hall of Fame (feat. will.i.am)" by The Script: the guest belongs in the credit, not the title
const FEAT=/\s*(?:[\(\[]\s*(?:feat|ft)\.?\s+|\s(?:featuring|feat\.|ft\.)\s+)([^)\]]*)[\)\]]?/i;const guest=(t,cr)=>{const m=t.match(FEAT);if(!m)return cr;const have=names(cr),add=m[1].split(SPLIT).map(x=>x.trim()).filter(x=>x&&!have.includes(fa(x)));return add.length?cr+', '+add.join(', '):cr};
const V=[];const lead1=c=>String(c).split(SPLIT)[0].trim();
const had=new Set();for(const s of J.songs){if(had.has(s[0]))continue;had.add(s[0]);const a=ap.get(s[0]),D=dz.get(s[0]);let n=A[s[2]].n,cr=s[8]||n,t=s[1];if(D){if(!D[1])continue;const all=[...new Map([D[2],...D[3]].map(x=>[fa(x),x])).values()].slice(0,4).join(', ');if(fa(lead1(cr))!=fa(lead1(all)))recredited++;cr=all;n=D[2]}cr=guest(t,cr);if(junk(t,cr,a?a[4]:D&&D[8],a&&a[5],a&&a[7]/1000))continue;if(a&&!a[8])continue;
 const j=jp.get(s[0]);V.push({id:s[0],t,cr,n,t2:j&&j[1],n2:j&&j[2],y:s[3]||0,ay:a?+String(a[6]).slice(0,4):0,ys:!!(s[12]||s[15]),yu:!!(s[14]||UNSURE.test(t)||(a&&UNSURE.test(a[4]))||(D&&UNSURE.test(D[8]||''))),e:a?a[1]>0:D?!!D[5]:!!s[4],cl:a&&a[1]==2,art:s[6]||art.get(s[0]),own:a?gOf(a[5]):[],an:s[10]===1,sh:s[11],bb:s[12]||0,ph:s[19]||0,hot:s[9]||0,real:s[18]===1?s[17]:0,old:s[17]||0})}
let added=0;const have=new Set(V.map(v=>v.id));for(const x of lines('new.jsonl')){if(!x.id||!x.md||have.has(-x.id))continue;have.add(-x.id);const cr=guest(x.t,[...new Map([x.a,...(x.c||[])].map(z=>[fa(z),z])).values()].slice(0,4).join(', '));if(junk(x.t,cr,x.al,'',x.dur))continue;added++;V.push({id:-x.id,t:x.t,cr,n:x.a,y:x.y||0,ys:false,yu:UNSURE.test(x.al+' '+x.t),e:!!x.e,art:'d/'+x.md,own:[],hot:x.rank||0,w:x.k,isNew:1})}
// theme songs of popular anime, looked up on Deezer
for(const x of lines('anime_dz.jsonl')){if(!x.id||!x.md)continue;const old=V.find(v=>v.id==-x.id);if(old){old.an=true;old.th=x.k;continue}const cr=guest(x.t,[...new Map([x.a,...(x.c||[])].map(z=>[fa(z),z])).values()].slice(0,4).join(', '));if(junk(x.t,cr,x.al,'',x.dur))continue;added++;V.push({id:-x.id,t:x.t,cr,n:x.a,y:x.y||0,ys:false,yu:UNSURE.test(x.al+' '+x.t),e:!!x.e,art:'d/'+x.md,own:[],hot:x.rank||0,an:true,th:x.k,isNew:1})}
const firstY=new Map();for(const v of V)if(v.y>1900&&!v.yu){const k=fa(v.n);firstY.set(k,Math.min(firstY.get(k)||9999,v.y))}
for(const v of V)if(!v.ys&&v.y>=2004&&(firstY.get(fa(v.n))||9999)<1996)v.yu=true; // an old act's "2009" track on Deezer is usually a reissue
// "A - B" and "A (B)" by one artist are the same title
{const T=new Map();for(const v of V){const k=flat(v.t)+"|"+fa(lead1(v.cr));if(T.has(k))v.t=T.get(k);else T.set(k,v.t)}}
const SG=new Map();for(const v of V){const alt=v.t2||JT.get(roma(bare(v.t))+'|'+ak(v.n)),w=[v.w&&M.S.get(v.w),M.find(v.t,v.cr,v.n),alt&&M.find(alt,v.cr+(v.n2?', '+v.n2:''),v.n),JT.has(roma(bare(v.t))+'|'+ak(v.n))&&M.find(JT.get(roma(bare(v.t))+'|'+ak(v.n)),v.cr,v.n)].filter(Boolean).sort((a,b)=>b.g-a.g)[0]||null;v.s=w;const k=w?w.k:base(v.t)+'|'+fa(lead1(v.cr));(SG.get(k)||SG.set(k,[]).get(k)).push(v)}
/* same title + any shared artist = the same song, however it was credited */
const sb=t=>flat(String(t).replace(/\s*[\(\[][^)\]]*\b(feat|ft|with|from|remaster(ed)?|version|ver|edit|mix|deluxe|explicit|clean|bonus|mono|stereo|soundtrack|ost)\b[^)\]]*[\)\]]/ig,"").replace(/\s+-\s+.*$/,""))||base(t);const IX=new Map();for(const [k,g] of SG)for(const v of g){const b=sb(v.t);for(const n of names(v.cr)){const q=b+'|'+n,o=IX.get(q);if(!o)IX.set(q,k);else if(o!=k&&SG.has(o)&&SG.has(k)){const O=SG.get(o);O.push(...SG.get(k));SG.delete(k);for(const [a,z] of IX)if(z==k)IX.set(a,o);break}}if(!SG.has(k))break}

const songs=[];let dropped=0;
for(const g of SG.values()){
 const w=g.map(v=>v.s).filter(Boolean).sort((a,b)=>b.g-a.g)[0],co=corpus.get(base(g[0].t)+'|'+fa(lead1(g[0].cr))),bb=Math.min(...g.map(v=>v.bb||1e9)),ph=Math.min(...g.map(v=>v.ph||1e9)),hot=Math.max(...g.map(v=>v.hot)),an=g.some(v=>v.an)&&!/lil peep/i.test(g[0].cr);
 let str=Math.max(w?w.g:0,co?co.r:0,...g.map(v=>v.real||0));
 const og=oldG.get(fa(g[0].n))||[],keep=an||og.includes('vocal')||og.includes('opm');
 if(!str&&bb==1e9&&ph==1e9&&!keep&&hot<350000){dropped++;continue}
 if(str&&str<4e5&&bb==1e9&&!keep){dropped++;continue}
 const ex=g.some(v=>v.e)||!!(co&&co.e);
 const score=v=>(v.t.length>(w?w.t.length:0)+14?-3:0)+(UNSURE.test(v.t)?-2:0)+(v.id>0?2:0)+(ex?(v.id<0&&v.e?4:v.cl?1:0):0)+(v.an?3:0)-(v.isNew?.5:0);
 const v=[...g].sort((a,b)=>score(b)-score(a)||b.old-a.old)[0];
 const sure=g.filter(x=>x.ys&&x.y),ok=g.filter(x=>!x.yu&&x.y>1900),any=g.filter(x=>x.y>1900);let y=Math.min(...(sure.length?sure:ok.length?ok:any).map(x=>x.y));const ay=g.map(z=>z.ay).filter(z=>z>1900);if(co&&co.y>1900){if(ay.some(z=>Math.abs(z-co.y)<=1)&&y<co.y-1&&co.y>=1995)y=co.y;else if(co.y<y&&!sure.length)y=co.y}let yu=!sure.length&&!ok.length;const oldAct=y>=2004&&(firstY.get(fa(g[0].n))||9999)<1996&&!sure.length;if(oldAct)yu=true;else if(yu&&co&&Math.abs(co.y-y)<=1&&y>=1995)yu=false;const my=g.map(z=>mb.get(z.id)).find(Boolean);if(my&&my<=y+1){if(yu||my<=y-2)y=Math.min(y,my);yu=false}if(/taylor.?s version/i.test(g[0].t))y=Math.max(y,2021);const yf=g.map(z=>YF.get(z.id)).find(Boolean);if(yf){y=yf;yu=false}if(!(y<=NOW))continue;
 const x=ex?(xid.get(v.id)||(v.id>0?-(g.find(z=>z.id<0&&z.e)||{id:0}).id:0)):0;
 const own=[...new Set([v,...g].flatMap(z=>z.own))];if(!own.length&&co&&CK[co.k]&&co.k!='kpop')own.push(CK[co.k]);
 const L=w&&names(v.cr).includes(fa(w.lead))?w.lead:lead1(v.cr),G=genres(names(v.cr).includes(fa(v.n))?v.n:L,own.slice(0,2),an);
 const S={v,w,t:v.t.replace(FEAT,'').replace(/\s*[\(\[][^)\]]*\b(remaster(ed)?|album version|single version|radio edit|radio version|explicit|clean|mono|stereo|original mix|(radio|single|album|7" ?) ?mix|bonus track)\b[^)\]]*[\)\]]/ig,'').replace(/\s+-\s+[^-]*\bremaster(ed)?\b.*$/i,'').trim()||v.t,cr:v.cr,y,ex,x,G,own,gk:fa(names(v.cr).includes(fa(v.n))?v.n:L),an,sh:g.map(z=>z.sh).find(z=>z!=null),str,bb,ph,hot,old:v.old,yu,k:{},g};
 const local=G.has('opm');for(const c of CC){let n=w?M.known(w,c,local&&c=="ph"):str*(c=='us'?.02:.002)*(1);if(bb<1e9)n=Math.max(n,(c=='us'?3e6:c=='ca'||c=='gb'||c=='au'?3e5:4e4)/Math.pow(bb,.35));if(!w&&c=='ph'){if(ph<1e9)n=Math.max(n,6e6/Math.pow(ph,.4));else if(local)n=Math.max(n,hot)}S.k[c]=n}
 S.k.world=Math.max(str,bb<1e9?6e7/Math.pow(bb,.35):0);songs.push(S)}

/* ---------- instrumentals found by the lyrics check, then ranks per country ---------- */
const clean=require('./anime')(songs,J.shows,lead1).filter(s=>!inst.has(s.v.id)&&!G1.isScore(s.gk,s.t));for(const s of clean)s.G=new Set([G1.one({G:s.G,own:s.own,k:s.gk,og:oldG.get(s.gk)||[],t:tally.get(s.gk),title:s.t})]);const REG=[...CC,'world'],rank={};
for(const c of REG)rank[c]=clean.filter(s=>s.k[c]>0).sort((a,b)=>b.k[c]-a.k[c]);
const core=new Set();for(const c of REG){rank[c].slice(0,2700).forEach(s=>core.add(s));for(const g of GK)rank[c].filter(s=>s.G.has(g)).slice(0,c=='ph'||c=='world'?500:260).forEach(s=>core.add(s))}
const ani=clean.filter(s=>s.G.has('anime')).sort((a,b)=>b.av-a.av);ani.slice(0,600).forEach(s=>core.add(s));
const tail=s=>s.k.world+Math.max(s.k.ph*20,s.hot*2,s.an||s.G.has('vocal')?s.old*.02:0);const byTail=(a,b)=>tail(b)-tail(a);
const a=clean.filter(s=>core.has(s)).sort(byTail),b=clean.filter(s=>!core.has(s)).sort(byTail),all=[...a,...b];all.forEach((s,i)=>s.i=i);
const known=new Map();for(const s of clean)for(const n of [s.v.n,lead1(s.cr),s.w&&s.w.lead].filter(Boolean))if(!known.has(fa(n)))known.set(fa(n),n);
const AR=[],ai=new Map(),SH=[],si=new Map(),aId=n=>{const k=fa(n);if(!ai.has(k)){ai.set(k,AR.length);AR.push(known.get(k)||n)}return ai.get(k)},sId=x=>{if(x==null)return-1;if(!si.has(x)){si.set(x,SH.length);SH.push(x)}return si.get(x)};
const row=s=>{const parts=[fa(s.cr),...String(s.cr).split(SPLIT).map(fa)].filter((k,i,z)=>k&&z.indexOf(k)==i&&known.has(k));let ids=(known.has(fa(s.cr))&&fa(s.cr)!=fa(lead1(s.cr))&&fa(s.cr)==fa(s.v.n)?[fa(s.cr)]:parts).map(k=>aId(known.get(k)));if(!ids.length)ids=[aId(s.v.n)];const cr=ids.length==1&&AR[ids[0]]==s.cr?0:ids.map(i=>AR[i]).join(', ')==s.cr?0:s.cr;let gm=0;s.G.forEach(g=>{const k=GK.indexOf(g);if(k>=0)gm|=1<<k});const sh=sId(s.an?s.show:null),r=[s.v.id,s.x||0,s.t,cr,ids.length==1?ids[0]:ids,s.y,(s.ex?1:0)|(s.an?2:0)|(s.bb<1e9?4:0)|(s.yu?8:0),gm,Math.round(s.str/1e6),s.v.art];if(sh>=0)r.push(sh);return r};
fs.mkdirSync(OUT+'/regions',{recursive:true});
const ra=a.map(row),na=AR.length,ns=SH.length,rb=b.map(row);
const wr=(f,o)=>{const t=JSON.stringify(o);fs.writeFileSync(OUT+'/'+f,t);return (t.length/1e6).toFixed(2)+'MB/'+(require('zlib').gzipSync(t).length/1e3|0)+'KB gz'};
console.log('a.json',ra.length,wr('a.json',{genres:{...J.genres,opm:'OPM',vocal:'Vocaloid',movies:'Movies'},total:all.length,anime:ani.map(s=>s.i),sizes:Object.fromEntries(GK.map(g=>[g,all.filter(s=>s.G.has(g)).length])),artists:AR.slice(0,na),shows:SH.slice(0,ns),songs:ra}),'| b.json',rb.length,wr('b.json',{artists:AR.slice(na),shows:SH.slice(ns),alt:{...J.alt,...Object.fromEntries(clean.filter(s=>s.th).map(s=>[s.th.show,s.th.en.join(' ')]))},songs:rb}));
const NM={ph:'Philippines',us:'United States',gb:'United Kingdom',ca:'Canada',au:'Australia',sg:'Singapore',my:'Malaysia',world:'Worldwide'};for(const c of REG)wr('regions/'+c+'.json',{n:NM[c],idx:rank[c].slice(0,12000).map(s=>s.i)});

/* ---------- report ---------- */
console.log('ANIME',ani.length,'\n'+ani.slice(0,60).map((s,i)=>(i+1)+' '+s.av.toFixed(3)+' '+s.t+' – '+s.cr+' ['+s.show+'] '+(s.str/1e6|0)+'M').join('\n'));
console.log('removed as not songs',why,'| merged duplicates',V.length-SG.size,'| no evidence anyone knows it',dropped,'| new songs used',added,'| instrumentals',songs.length-clean.length);
console.log('explicit',clean.filter(s=>s.ex).length,'with explicit audio',clean.filter(s=>s.ex&&(s.x||s.v.id<0)).length,'| core explicit without',a.filter(s=>s.ex&&!s.x&&s.v.id>0).length);
const T=s=>s.t+' – '+s.cr+' ('+s.y+')';for(const c of ['ph','us','world']){if(c=='ph')console.log('recredited',recredited);console.log('\n#',c,'top',rank[c].slice(0,14).map(T).join(' | '));for(const [x,y] of [[1000,1010],[2400,2410],[6000,6008]])console.log('  ',x,rank[c].slice(x,y).map(T).join(' | '))}
console.log('\ngenre: total / in PH top 2500 / PH top 8000');console.log(GK.map(g=>{const f=l=>l.filter(s=>s.G.has(g)).length;return g+' '+f(clean)+'/'+f(rank.ph.slice(0,2500))+'/'+f(rank.ph.slice(0,8000))}).join(' | '));
for(const g of ['opm','anime','vocal','metal','movies','kpop','latin'])console.log('PH',g,rank.ph.filter(s=>s.G.has(g)).slice(0,14).map(T).join(' | '));
const yr={};rank.ph.slice(0,8000).forEach(s=>{if(!s.yu)yr[s.y]=(yr[s.y]||0)+1});console.log('PH popular per year',Object.entries(yr).map(x=>x.join(':')).join(' '));
fs.writeFileSync('core.json',JSON.stringify(a.map(s=>[s.v.id,s.t,s.cr,s.ex?1:0,s.x||0,[...s.G],s.yu?1:0,Math.min(...REG.map(c=>{const i=rank[c].indexOf(s);return i<0?1e6:i}))])));
