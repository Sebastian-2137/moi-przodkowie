#!/usr/bin/env node
// node generator/generuj.js <folder> [html|pwa|artefakt|wszystko]
// Czyta <folder>/drzewo.json i <folder>/skany/, zapisuje gotowe drzewo w <folder>/gotowe/. Bez żadnych bibliotek.
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const D=path.resolve(process.argv[2]||'.'),F=process.argv[3]||'wszystko',G=path.join(D,'gotowe');
const koniec=l=>{console.error('NIE ZROBIONO:\n- '+[...new Set(l)].join('\n- '));process.exit(1)};
if(!['html','pwa','artefakt','wszystko'].includes(F))koniec(['format to: html, pwa, artefakt albo wszystko']);
let J;try{J=JSON.parse(fs.readFileSync(path.join(D,'drzewo.json'),'utf8'))}catch(e){koniec(['drzewo.json: '+e.message])}
// Cały tekst jest zwykłym tekstem: znaczniki HTML są pokazywane, a nie wykonywane.
const esc=x=>typeof x=='string'?x.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]):Array.isArray(x)?x.map(esc):x&&typeof x=='object'?Object.fromEntries(Object.entries(x).map(([k,v])=>[k,esc(v)])):x;
const zle=[],uwagi=[],O=J.osoby||{},IDA=/^[a-z0-9-]+$/,ma=(o,k)=>Object.hasOwn(o,k);
const PEW={skan:'s',indeks:'i',prawdopodobne:'b',rodzina:'r'},ROD={chrzest:'U',slub:'M',zgon:'Z',inne:'I'};
// osoby
const P={},zyja=new Set(),wDrzewie=new Set();
const idz=(k,g,droga)=>{if(!ma(O,k))return zle.push(`brak osoby „${k}”`);if(droga.includes(k))return zle.push(`„${k}” jest własnym przodkiem`);if(!/^[a-z0-9]+$/.test(k))return zle.push(`identyfikator „${k}”: tylko małe litery bez ogonków i cyfry`);wDrzewie.add(k);
 const p=O[k];if(!p.imie&&!p.nazwisko)zle.push(`„${k}” nie ma imienia ani nazwiska`);
 if(p.zyje===true)zyja.add(k);else if(p.zyje!==false&&g<=4){zyja.add(k);uwagi.push(`${k}: nie podano, czy żyje, więc ukryto szczegóły (wpisz "zyje": false, jeśli na pewno nie żyje)`)}
 if(!ma(PEW,p.pewnosc||'rodzina'))zle.push(`„${k}”: nieznana pewność „${p.pewnosc}”`);
 for(const q of[p.ojciec,p.matka])if(q)idz(q,g+1,[...droga,k])};
if(!J.start)zle.push('brak pola „start”');else idz(J.start,1,[]);
for(const k in O)if(!wDrzewie.has(k))uwagi.push(`${k}: osoba niepołączona z drzewem, pominięta`);
if(zle.length)koniec(zle);
for(const k of wDrzewie){const p=O[k],z=zyja.has(k);P[k]={i:p.imie||'',n:p.nazwisko||'',d:z?'':p.daty||'',o:z?'':p.opis||'',c:PEW[p.pewnosc||'rodzina'],...(!z&&p.skad?{w:p.skad,b:p.brakuje||'Nic nie zapisano.'}:{}),...(p.ojciec?{f:p.ojciec}:{}),...(p.matka?{m:p.matka}:{})}}
// osoby wymienione w aktach i na osi czasu
const kto=(l,gdzie)=>(l||[]).map(k=>{if(!wDrzewie.has(k))zle.push(`${gdzie}: nie ma osoby „${k}”`);else if(zyja.has(k))zle.push(`${gdzie}: „${k}” żyje albo nie wiadomo, usuń ten wpis`);return k});
const pliki={},A=(J.akty||[]).map(a=>{const g=`akt „${a.id}”`,sk=a.skan===true,plik=x=>path.join(D,'skany',x+'.jpg');
 if(!IDA.test(a.id||''))zle.push(`${g}: identyfikator to małe litery bez ogonków, cyfry i myślnik`);if(!ma(ROD,a.rodzaj))zle.push(`${g}: rodzaj to chrzest, slub, zgon albo inne`);if(!a.rok||!a.tytul||!a.opis)zle.push(`${g}: potrzebne rok, tytul i opis`);
 let s=0;if(sk){if(!a.tlumaczenie)zle.push(`${g}: skan bez tłumaczenia`);if(!fs.existsSync(plik(a.id)))zle.push(`${g}: brak pliku skany/${a.id}.jpg`);else{pliki[a.id]=plik(a.id);s=2;if(fs.existsSync(plik(a.id+'-strona'))){pliki[a.id+'-strona']=plik(a.id+'-strona');s=1}}}
 return{id:a.id,t:ROD[a.rodzaj],y:+a.rok,h:a.tytul,d:a.opis,o:a.oryginal||'',pl:a.tlumaczenie||'',p:kto(a.osoby,g),m:[].concat(a.miejsce||[]),...(s?{s}:{}),...(a.brak?{brak:a.brak}:{})}}).sort((a,b)=>a.y-b.y);
if(new Set(A.map(a=>a.id)).size!=A.length)zle.push('dwa akty mają ten sam identyfikator');
const skan=(id,g)=>{if(id&&!ma(pliki,id))zle.push(`${g}: akt „${id}” nie ma skanu`);return id||null};
const OS=(J.os||[]).map(o=>[String(o.rok),o.tytul,o.tekst,skan(o.akt,'oś '+o.rok),kto(o.osoby,'oś '+o.rok),o.tlo?'w':'']);
const HI=(J.historia||[]).map(h=>({n:h.lata||'',t:h.tytul,b:(h.tekst||[]).map(b=>typeof b=='string'?b:b.akt?{a:skan(b.akt,'historia'),c:b.podpis||''}:b.podtytul?{h:b.podtytul}:b.lista?{l:b.lista}:b.tabela?{t:b.tabela}:{q:b.ciekawostka||''})}));
// mapa: z szerokości i długości geograficznej, bez pobierania czegokolwiek
const M=Object.entries(J.miejsca||{}),WSIE={};for(const[k,m]of M)if(!Number.isFinite(m.szer)||!Number.isFinite(m.dl))zle.push(`miejsce „${k}”: potrzebne liczby szer i dl`);
for(const a of A)for(const m of a.m)if(!ma(J.miejsca||{},m))zle.push(`akt „${a.id}”: nie ma miejsca „${m}”`);
if(zle.length)koniec(zle);
const RZEKI={},rzeki={};let mapa=[0,0,1000,700];if(M.length){const sz=M.map(x=>x[1].szer),dl=M.map(x=>x[1].dl),k=Math.cos((Math.min(...sz)+Math.max(...sz))/2*Math.PI/180),S=800/Math.max((Math.max(...dl)-Math.min(...dl))*k,Math.max(...sz)-Math.min(...sz),.02);
 for(const[n,m]of M)WSIE[n]=[+((m.dl-Math.min(...dl))*k*S).toFixed(1),+((Math.max(...sz)-m.szer)*S).toFixed(1)];const X=Object.values(WSIE),xy=([a,b])=>`${((b-Math.min(...dl))*k*S).toFixed(1)} ${((Math.max(...sz)-a)*S).toFixed(1)}`;for(const[n,r]of Object.entries(J.rzeki||{})){RZEKI[n]=(r.linie||[]).map(l=>'M'+l.map(xy).join('L')).join('');rzeki[n]=[r.grubosc||5,...(r.podpis?xy(r.podpis).split(' ').map(Number):[])]}mapa=[-130,-90,Math.max(...X.map(x=>x[0]))+330,Math.max(...X.map(x=>x[1]))+180]}
const T=J.tytul||'Nasze drzewo',CFG={tytul:T,logo:J.logo||T,lead:J.wstep||'',start:J.start,srodek:J.srodek||'Ty',przed:J.przed||'Tobą',droga:J.droga||'Droga do Ciebie',galezie:J.galezie||[],tropy:(J.akty||[]).filter(a=>a.trop).map(a=>a.id),wsie:Object.fromEntries(M.map(([k,m])=>[k,m.opis||''])),rzeki,wlewo:M.filter(x=>x[1].podpis=='lewo').map(x=>x[0]),mapa,mapaTel:mapa};
const js=x=>JSON.stringify(esc(x)).replace(/</g,'\\u003c').replace(/\u2028|\u2029/g,' ');
const zloz=(skany,glowa)=>{const w={TYTUL:esc(T),LOGO:esc(CFG.logo),GLOWA:glowa,DANE:`const CFG=${js(CFG)},P=${js(P)},A=${js(A)},RZEKI=${js(RZEKI)},WSIE=${js(WSIE)},OS=${js(OS)},HI=${js(HI)},SKANY=${js(skany)};`};
 return fs.readFileSync(path.join(__dirname,'szablon.html'),'utf8').replace(/\{\{(\w+)\}\}/g,(_,k)=>w[k])};
const wsrodku=()=>zloz(Object.fromEntries(Object.entries(pliki).map(([k,f])=>[k,'data:image/jpeg;base64,'+fs.readFileSync(f).toString('base64')])),'');
const zapisz=(f,t)=>{fs.mkdirSync(path.dirname(path.join(G,f)),{recursive:true});fs.writeFileSync(path.join(G,f),t);console.log(`${path.relative(process.cwd(),path.join(G,f))}  ${(Buffer.byteLength(t)/1048576).toFixed(2)} MB`)};
const chce=f=>F==f||F=='wszystko';
if(chce('html'))zapisz('drzewo.html',wsrodku());
if(chce('artefakt')){const t=wsrodku(),n=Object.keys(pliki).length;if(Buffer.byteLength(t)>16*1048576)koniec(['artefakt może mieć najwyżej 16 MB. Zmniejsz skany albo wybierz html lub pwa.']);if(n>200)uwagi.push(`artefakt ma ${n} skanów w jednym pliku i może nie dać się udostępnić poza konto`);zapisz('artefakt.html',t)}
if(chce('pwa')){const ik=['ikona.svg','ikona-192.png','ikona-512.png'],sk=Object.keys(pliki).map(k=>`skany/${k}.jpg`);
 fs.rmSync(path.join(G,'pwa'),{recursive:true,force:true});
 const h=zloz(Object.fromEntries(Object.keys(pliki).map(k=>[k,`skany/${k}.jpg`])),'\n<link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="ikona.svg"><link rel="apple-touch-icon" href="ikona-192.png"><meta name="theme-color" content="#f8f7f2">').replace('</body>','<script>if("serviceWorker"in navigator&&location.protocol.startsWith("http"))navigator.serviceWorker.register("sw.js").catch(()=>{})</script></body>');
 zapisz('pwa/index.html',h);zapisz('pwa/manifest.webmanifest',JSON.stringify({name:T,short_name:CFG.logo.slice(0,20),lang:'pl',start_url:'./',scope:'./',display:'standalone',background_color:'#f8f7f2',theme_color:'#f8f7f2',icons:[192,512].map(n=>({src:`ikona-${n}.png`,sizes:`${n}x${n}`,type:'image/png'}))}));
 for(const f of ik)fs.copyFileSync(path.join(__dirname,f),path.join(G,'pwa',f));fs.mkdirSync(path.join(G,'pwa/skany'),{recursive:true});for(const k in pliki)fs.copyFileSync(pliki[k],path.join(G,'pwa/skany',k+'.jpg'));
 const suma=crypto.createHash('sha256').update(h);for(const k in pliki)suma.update(fs.readFileSync(pliki[k]));const c='drzewo-'+suma.digest('hex').slice(0,10);
 zapisz('pwa/sw.js',`const C='${c}',L=${JSON.stringify(['./','manifest.webmanifest',...ik,...sk])};
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(L)))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('drzewo-')&&x!=C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method=='GET'&&new URL(e.request.url).origin==location.origin)e.respondWith(fetch(e.request).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||Response.error())))});
`)}
console.log(`Osób: ${wDrzewie.size}, ukryte szczegóły żyjących: ${zyja.size}, aktów: ${A.length}, skanów: ${A.filter(a=>a.s).length}`);
if(uwagi.length)console.log('Uwagi:\n- '+uwagi.join('\n- '));
