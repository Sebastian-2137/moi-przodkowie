#!/usr/bin/env node
// node generator/generuj.js <folder> [html|pwa|artefakt|wszystko]
// Reads <folder>/drzewo.json and <folder>/skany/, writes the finished tree to <folder>/gotowe/. No libraries needed.
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const D=path.resolve(process.argv[2]||'.'),F=process.argv[3]||'wszystko',G=path.join(D,'gotowe');
const koniec=l=>{console.error('NOT BUILT:\n- '+[...new Set(l)].join('\n- '));process.exit(1)};
if(!['html','pwa','artefakt','wszystko'].includes(F))koniec(['format must be: html, pwa, artefakt or wszystko (all)']);
let J;try{J=JSON.parse(fs.readFileSync(path.join(D,'drzewo.json'),'utf8'))}catch(e){koniec(['drzewo.json: '+e.message])}
// All text is plain text: HTML tags are shown, not run.
const esc=x=>typeof x=='string'?x.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]):Array.isArray(x)?x.map(esc):x&&typeof x=='object'?Object.fromEntries(Object.entries(x).map(([k,v])=>[k,esc(v)])):x;
if(![undefined,'pl','en'].includes(J.jezyk))koniec(['"jezyk" (language) must be pl or en']);
const EN=J.jezyk==='en',zle=[],uwagi=[],O=J.osoby||{},IDA=/^[a-z0-9-]+$/,ma=(o,k)=>Object.hasOwn(o,k);
const PEW={skan:'s',indeks:'i',prawdopodobne:'b',rodzina:'r'},ROD={chrzest:'U',slub:'M',zgon:'Z',inne:'I'};
// people
const P={},zyja=new Set(),wDrzewie=new Set();
const idz=(k,g,droga)=>{if(!ma(O,k))return zle.push(`person "${k}" is missing`);if(droga.includes(k))return zle.push(`"${k}" is their own ancestor`);if(!/^[a-z0-9]+$/.test(k))return zle.push(`id "${k}": only a-z and digits`);wDrzewie.add(k);
 const p=O[k];if(!p.imie&&!p.nazwisko)zle.push(`"${k}" has no first name or surname`);
 if(p.zyje===true)zyja.add(k);else if(p.zyje!==false&&g<=4){zyja.add(k);uwagi.push(`${k}: not stated whether living, so details are hidden (set "zyje": false if they have certainly died)`)}
 if(!ma(PEW,p.pewnosc||'rodzina'))zle.push(`"${k}": unknown "pewnosc" value "${p.pewnosc}"`);
 for(const q of[p.ojciec,p.matka])if(q)idz(q,g+1,[...droga,k])};
if(!J.start)zle.push('the "start" field is missing');else idz(J.start,1,[]);
for(const k in O)if(!wDrzewie.has(k))uwagi.push(`${k}: not connected to the tree, skipped`);
if(zle.length)koniec(zle);
for(const k of wDrzewie){const p=O[k],z=zyja.has(k);P[k]={i:p.imie||'',n:p.nazwisko||'',d:z?'':p.daty||'',o:z?'':p.opis||'',c:PEW[p.pewnosc||'rodzina'],...(!z&&p.skad?{w:p.skad,b:p.brakuje||(EN?'Nothing noted.':'Nic nie zapisano.')}:{}),...(p.ojciec?{f:p.ojciec}:{}),...(p.matka?{m:p.matka}:{})}}
// people named in records and on the timeline
const kto=(l,gdzie)=>(l||[]).map(k=>{if(!wDrzewie.has(k))zle.push(`${gdzie}: person "${k}" does not exist`);else if(zyja.has(k))zle.push(`${gdzie}: "${k}" is living or unknown, remove this entry`);return k});
const pliki={},A=(J.akty||[]).map(a=>{const g=`record "${a.id}"`,sk=a.skan===true,plik=x=>path.join(D,'skany',x+'.jpg');
 if(!IDA.test(a.id||''))zle.push(`${g}: id can use only a-z, digits and hyphens`);if(!ma(ROD,a.rodzaj))zle.push(`${g}: "rodzaj" must be chrzest, slub, zgon or inne`);if(!a.rok||!a.tytul||!a.opis)zle.push(`${g}: "rok", "tytul" and "opis" are required`);
 let s=0;if(sk){if(!a.tlumaczenie)zle.push(`${g}: scan without "tlumaczenie" (translation)`);if(!fs.existsSync(plik(a.id)))zle.push(`${g}: missing file skany/${a.id}.jpg`);else{pliki[a.id]=plik(a.id);s=2;if(fs.existsSync(plik(a.id+'-strona'))){pliki[a.id+'-strona']=plik(a.id+'-strona');s=1}}}
 return{id:a.id,t:ROD[a.rodzaj],y:+a.rok,h:a.tytul,d:a.opis,o:a.oryginal||'',pl:a.tlumaczenie||'',p:kto(a.osoby,g),m:[].concat(a.miejsce||[]),...(s?{s}:{}),...(a.brak?{brak:a.brak}:{})}}).sort((a,b)=>a.y-b.y);
if(new Set(A.map(a=>a.id)).size!=A.length)zle.push('two records have the same id');
const skan=(id,g)=>{if(id&&!ma(pliki,id))zle.push(`${g}: record "${id}" has no scan`);return id||null};
const OS=(J.os||[]).map(o=>[String(o.rok),o.tytul,o.tekst,skan(o.akt,'timeline '+o.rok),kto(o.osoby,'timeline '+o.rok),o.tlo?'w':'']);
const HI=(J.historia||[]).map(h=>({n:h.lata||'',t:h.tytul,b:(h.tekst||[]).map(b=>typeof b=='string'?b:b.akt?{a:skan(b.akt,'story'),c:b.podpis||''}:b.podtytul?{h:b.podtytul}:b.lista?{l:b.lista}:b.tabela?{t:b.tabela}:{q:b.ciekawostka||''})}));
// map: drawn from latitude and longitude, nothing is downloaded
const M=Object.entries(J.miejsca||{}),WSIE={};for(const[k,m]of M)if(!Number.isFinite(m.szer)||!Number.isFinite(m.dl))zle.push(`place "${k}": "szer" (latitude) and "dl" (longitude) must be numbers`);
for(const a of A)for(const m of a.m)if(!ma(J.miejsca||{},m))zle.push(`record "${a.id}": place "${m}" does not exist`);
if(zle.length)koniec(zle);
const RZEKI={},rzeki={};let mapa=[0,0,1000,700];if(M.length){const sz=M.map(x=>x[1].szer),dl=M.map(x=>x[1].dl),k=Math.cos((Math.min(...sz)+Math.max(...sz))/2*Math.PI/180),S=800/Math.max((Math.max(...dl)-Math.min(...dl))*k,Math.max(...sz)-Math.min(...sz),.02);
 for(const[n,m]of M)WSIE[n]=[+((m.dl-Math.min(...dl))*k*S).toFixed(1),+((Math.max(...sz)-m.szer)*S).toFixed(1)];const X=Object.values(WSIE),xy=([a,b])=>`${((b-Math.min(...dl))*k*S).toFixed(1)} ${((Math.max(...sz)-a)*S).toFixed(1)}`;for(const[n,r]of Object.entries(J.rzeki||{})){RZEKI[n]=(r.linie||[]).map(l=>'M'+l.map(xy).join('L')).join('');rzeki[n]=[r.grubosc||5,...(r.podpis?xy(r.podpis).split(' ').map(Number):[])]}mapa=[-130,-90,Math.max(...X.map(x=>x[0]))+330,Math.max(...X.map(x=>x[1]))+180]}
const T=J.tytul||(EN?'Our family tree':'Nasze drzewo'),CFG={tytul:T,logo:J.logo||T,lead:J.wstep||'',start:J.start,srodek:J.srodek||(EN?'You':'Ty'),przed:J.przed||(EN?'you':'Tobą'),droga:J.droga||(EN?'Path to you':'Droga do Ciebie'),galezie:J.galezie||[],tropy:(J.akty||[]).filter(a=>a.trop).map(a=>a.id),wsie:Object.fromEntries(M.map(([k,m])=>[k,m.opis||''])),rzeki,wlewo:M.filter(x=>x[1].podpis=='lewo').map(x=>x[0]),mapa,mapaTel:mapa};
const js=x=>JSON.stringify(esc(x)).replace(/</g,'\\u003c').replace(/\u2028|\u2029/g,' ');
const zloz=(skany,glowa)=>{const w={TYTUL:esc(T),LOGO:esc(CFG.logo),GLOWA:glowa,DANE:`const CFG=${js(CFG)},P=${js(P)},A=${js(A)},RZEKI=${js(RZEKI)},WSIE=${js(WSIE)},OS=${js(OS)},HI=${js(HI)},SKANY=${js(skany)};`};
 let s=fs.readFileSync(path.join(__dirname,'szablon.html'),'utf8');if(EN)for(const[a,b]of require('./en.js')){if(!s.includes(a))koniec([`en.js: phrase not found in szablon.html: ${a}`]);s=s.split(a).join(b)}
 return s.replace(/\{\{(\w+)\}\}/g,(_,k)=>w[k])};
const wsrodku=()=>zloz(Object.fromEntries(Object.entries(pliki).map(([k,f])=>[k,'data:image/jpeg;base64,'+fs.readFileSync(f).toString('base64')])),'');
const zapisz=(f,t)=>{fs.mkdirSync(path.dirname(path.join(G,f)),{recursive:true});fs.writeFileSync(path.join(G,f),t);console.log(`${path.relative(process.cwd(),path.join(G,f))}  ${(Buffer.byteLength(t)/1048576).toFixed(2)} MB`)};
const chce=f=>F==f||F=='wszystko';
if(chce('html'))zapisz('drzewo.html',wsrodku());
if(chce('artefakt')){const t=wsrodku(),n=Object.keys(pliki).length;if(Buffer.byteLength(t)>16*1048576)koniec(['an artifact can be at most 16 MB. Make the scans smaller or choose html or pwa.']);if(n>200)uwagi.push(`the artifact has ${n} scans in one file and may not be shareable outside your account`);zapisz('artefakt.html',t)}
if(chce('pwa')){const ik=['ikona.svg','ikona-192.png','ikona-512.png'],sk=Object.keys(pliki).map(k=>`skany/${k}.jpg`);
 fs.rmSync(path.join(G,'pwa'),{recursive:true,force:true});
 const h=zloz(Object.fromEntries(Object.keys(pliki).map(k=>[k,`skany/${k}.jpg`])),'\n<link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="ikona.svg"><link rel="apple-touch-icon" href="ikona-192.png"><meta name="theme-color" content="#f8f7f2">').replace('</body>','<script>if("serviceWorker"in navigator&&location.protocol.startsWith("http"))navigator.serviceWorker.register("sw.js").catch(()=>{})</script></body>');
 zapisz('pwa/index.html',h);zapisz('pwa/manifest.webmanifest',JSON.stringify({name:T,short_name:CFG.logo.slice(0,20),lang:EN?'en':'pl',start_url:'./',scope:'./',display:'standalone',background_color:'#f8f7f2',theme_color:'#f8f7f2',icons:[192,512].map(n=>({src:`ikona-${n}.png`,sizes:`${n}x${n}`,type:'image/png'}))}));
 for(const f of ik)fs.copyFileSync(path.join(__dirname,f),path.join(G,'pwa',f));fs.mkdirSync(path.join(G,'pwa/skany'),{recursive:true});for(const k in pliki)fs.copyFileSync(pliki[k],path.join(G,'pwa/skany',k+'.jpg'));
 const suma=crypto.createHash('sha256').update(h);for(const k in pliki)suma.update(fs.readFileSync(pliki[k]));const c='drzewo-'+suma.digest('hex').slice(0,10);
 zapisz('pwa/sw.js',`const C='${c}',L=${JSON.stringify(['./','manifest.webmanifest',...ik,...sk])};
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(L)))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('drzewo-')&&x!=C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method=='GET'&&new URL(e.request.url).origin==location.origin)e.respondWith(fetch(e.request).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||Response.error())))});
`)}
console.log(`People: ${wDrzewie.size}, living with details hidden: ${zyja.size}, records: ${A.length}, scans: ${A.filter(a=>a.s).length}`);
if(uwagi.length)console.log('Notes:\n- '+uwagi.join('\n- '));
