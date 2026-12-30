#!/usr/bin/env node
// node automat/geneteka.js <folder>
// Czyta <folder>/zapytania.json, pyta Genetekę po jednym zapytaniu co 15 sekund i zapisuje wyniki w <folder>/wyniki/.
// 15 sekund to minimum uzgodnione z administratorem Geneteki. Nie skracaj go i nie uruchamiaj kilku kopii naraz.
const fs=require('fs'),path=require('path'),os=require('os'),crypto=require('crypto');
const PRZERWA=15500,D=path.resolve(process.argv[2]||'.'),W=path.join(D,'wyniki'),ZEGAR=path.join(os.homedir(),'.geneteka-ostatnie'),BLOK=path.join(os.homedir(),'.geneteka-praca');
class Stop extends Error{}
const spij=ms=>new Promise(r=>setTimeout(r,ms)),RODZ={urodzenia:'B',sluby:'S',zgony:'D'};

const NAGŁÓWKI={'User-Agent':'moi-przodkowie/1.0 (wolny automat, 1 zapytanie na 15 s)','Accept':'application/json'};

const dtKolumny=()=>{const p=new URLSearchParams();for(let i=0;i<10;i++){const s=i<9;p.set(`columns[${i}][data]`,i);p.set(`columns[${i}][name]`,'');p.set(`columns[${i}][searchable]`,s);p.set(`columns[${i}][orderable]`,s);p.set(`columns[${i}][search][value]`,'');p.set(`columns[${i}][search][regex]`,'false')}p.set('order[0][column]','0');p.set('order[0][dir]','asc');p.set('order[1][column]','1');p.set('order[1][dir]','asc');p.set('order[2][column]','2');p.set('order[2][dir]','asc');p.set('search[value]','');p.set('search[regex]','false');return p};

const adres=(z,start,draw,plik='api/getAct.php')=>{const q=new URLSearchParams({op:'gt',lang:'pol',w:z.woj,bdm:RODZ[z.rodzaj],rid:z.parafia||RODZ[z.rodzaj],search_lastname:z.nazwisko||'',search_name:z.imie||'',search_lastname2:z.nazwisko2||'',search_name2:z.imie2||'',from_date:z.od||'',to_date:z.do||''});if(z.dokladnie)q.set('exac','1');if(plik.startsWith('api')){q.set('draw',String(draw||1));q.set('start',String(start));q.set('length','50');for(const[k,v]of dtKolumny())q.set(k,v)}return`https://geneteka.genealodzy.pl/${plik}?${q}`};

const linkWww=(z)=>{const q=new URLSearchParams({op:'gt',lang:'pol',w:z.woj,bdm:RODZ[z.rodzaj],rid:z.parafia||RODZ[z.rodzaj],search_lastname:z.nazwisko||'',search_name:z.imie||'',search_lastname2:z.nazwisko2||'',search_name2:z.imie2||'',from_date:z.od||'',to_date:z.do||''});if(z.dokladnie)q.set('exac','1');return`https://geneteka.genealodzy.pl/index.php?${q}`};

const tekst=x=>{const s=String(x??''),t=[...s.matchAll(/(?:title|alt)="([^"]+)"/g)].map(m=>m[1]);return[s.replace(/<[^>]*>/g,' '),...new Set(t)].join(' ').replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim()};

const pobierz=async(u,z)=>{let kiedy=0;try{kiedy=+fs.readFileSync(ZEGAR,'utf8')||0}catch{}const c=kiedy+PRZERWA-Date.now();if(c>0)await spij(Math.min(c,PRZERWA));fs.writeFileSync(ZEGAR,String(Date.now()));
 let r;try{r=await fetch(u,{headers:NAGŁÓWKI,redirect:'manual',signal:AbortSignal.timeout(60000)})}catch(e){throw new Stop('brak połączenia: '+e.message)}finally{fs.writeFileSync(ZEGAR,String(Date.now()))}
 const t=await r.text();if(r.status!=200)throw new Stop(`serwis odpowiedział kodem ${r.status}`);let j;try{j=JSON.parse(t)}catch{throw new Stop('zamiast wyników przyszła inna strona (może captcha albo blokada)')}
 if(!Array.isArray(j.data)||!Number.isFinite(+j.recordsFiltered))throw new Stop('odpowiedź ma nieznany układ');return j};

const szukaj=async z=>{const w=[];let ile=null,draw=0;const max=z.max||500;do{draw++;const j=await pobierz(adres(z,w.length,draw),z),n=+j.recordsFiltered;if(ile!==null&&n!=ile)throw new Stop(`licznik zmienił się z ${ile} na ${n}`);ile=n;const ma=Math.min(50,ile-w.length);w.push(...j.data.map(x=>Object.values(x).map(tekst)));if(j.data.length!=ma)return{ile,niepelne:true,wiersze:w}}while(w.length<ile&&w.length<max);return{ile,wiersze:w}};

const kontrola=async(k,kiedy)=>{const r=await szukaj(k);if(r.niepelne||r.ile!=k.oczekiwane||(k.zawiera||[]).some(s=>!JSON.stringify(r.wiersze).includes(s)))throw new Stop(`kontrola ${kiedy} niezgodna: wierszy ${r.ile}, oczekiwano ${k.oczekiwane}`);console.log(`kontrola ${kiedy}: zgodna (${r.ile})`)};

const main=async()=>{const Q=JSON.parse(fs.readFileSync(path.join(D,'zapytania.json'),'utf8'));if(!Q.kontrola?.oczekiwane)throw new Stop('zapytania.json: potrzebna kontrola z polem „oczekiwane"');
 for(const z of[Q.kontrola,...Q.zapytania]){if(!RODZ[z.rodzaj]||!/^\d\d[a-z]{2}$/.test(z.woj||''))throw new Stop('każde zapytanie: rodzaj (urodzenia, sluby, zgony) i woj, np. 13sk');if((z.nazwisko||'').length<2)throw new Stop('każde zapytanie musi mieć nazwisko')}
 fs.mkdirSync(W,{recursive:true});const klucz=z=>crypto.createHash('sha256').update(adres(z,0,1)+(z.max||500)).digest('hex').slice(0,12),nowe=Q.zapytania.filter(z=>!fs.existsSync(path.join(W,klucz(z)+'.json')));
 if(!nowe.length)return console.log('Wszystko już sprawdzone.');const min=Math.ceil((nowe.length+1)*16/60);console.log(`Nowych zapytań: ${nowe.length}, najkrócej ${min} min.`);
 const swieze=[],reczne=[];try{await kontrola(Q.kontrola,'na początku');for(const z of nowe){const r=await szukaj(z),f=path.join(W,klucz(z)+'.json');fs.writeFileSync(f+'.niepewne',JSON.stringify({kiedy:new Date().toISOString(),zapytanie:z,link:linkWww(z),...r},null,1));swieze.push(f);if(r.niepelne)reczne.push(`- [ ] ${z.rodzaj} ${[z.imie,z.nazwisko,z.nazwisko2&&'+ '+z.nazwisko2].filter(Boolean).join(' ')} ${z.od||''}-${z.do||''}: jest ${r.ile}, automat dostał ${r.wiersze.length}. ${linkWww(z)}`);console.log(`${z.rodzaj} ${z.nazwisko}${z.nazwisko2?' + '+z.nazwisko2:''}: ${r.ile}${r.wiersze.length<r.ile?`, pobrano ${r.wiersze.length}${r.niepelne?' (NIEPEŁNE, otwórz ręcznie)':''}`:''}`)}
  await kontrola(Q.kontrola,'na końcu');for(const f of swieze)fs.renameSync(f+'.niepewne',f);if(reczne.length)fs.appendFileSync(path.join(D,'DO-OTWARCIA.md'),reczne.join('\n')+'\n');console.log('Gotowe, wyniki w '+W+(reczne.length?`. Do otwarcia ręcznie: ${reczne.length}, lista w DO-OTWARCIA.md`:''))}catch(e){if(swieze.length)console.error('Wyniki z tej sesji zostały jako .niepewne.');throw e}};

let moj=false;const zwolnij=()=>{if(moj)try{fs.unlinkSync(BLOK)}catch{}};process.on('exit',zwolnij);for(const s of['SIGINT','SIGTERM'])process.on(s,()=>process.exit(130));
(async()=>{try{fs.writeFileSync(BLOK,String(process.pid),{flag:'wx'});moj=true}catch{throw new Stop(`automat już pracuje (jeśli na pewno nie, usuń ${BLOK})`)}await main()})().catch(e=>{console.error('STOP: '+e.message+(e instanceof Stop?'\nNie ponawiaj od razu i nie obchodź blokady. Sprawdź w zwykłej przeglądarce.':''));process.exitCode=1});
