#!/usr/bin/env node
// node scripts/geneteka.js <folder>
// Reads <folder>/queries.json, sends Geneteka one query every 15 seconds and saves results in <folder>/results/. The older names (zapytania.json, wyniki/, DO-OTWARCIA.md) still work.
// Do not shorten the delay and do not run several copies at once.
const fs=require('fs'),path=require('path'),os=require('os'),crypto=require('crypto');
const PRZERWA=15500,D=path.resolve(process.argv[2]||'.'),pickName=(name,oldName)=>!fs.existsSync(path.join(D,name))&&fs.existsSync(path.join(D,oldName))?oldName:name,QUERIES_FILE=pickName('queries.json','zapytania.json'),TO_OPEN_FILE=pickName('TO-OPEN.md','DO-OTWARCIA.md'),W=path.join(D,pickName('results','wyniki')),ZEGAR=path.join(os.homedir(),'.geneteka-ostatnie'),BLOK=path.join(os.homedir(),'.geneteka-praca');
class Stop extends Error{}
const spij=ms=>new Promise(r=>setTimeout(r,ms)),RODZ={urodzenia:'B',sluby:'S',zgony:'D'};

const NAGŁÓWKI={'User-Agent':'moi-przodkowie/1.0 (slow script, 1 query per 15 s)','Accept':'application/json'};

const dtKolumny=()=>{const p=new URLSearchParams();for(let i=0;i<10;i++){const s=i<9;p.set(`columns[${i}][data]`,i);p.set(`columns[${i}][name]`,'');p.set(`columns[${i}][searchable]`,s);p.set(`columns[${i}][orderable]`,s);p.set(`columns[${i}][search][value]`,'');p.set(`columns[${i}][search][regex]`,'false')}p.set('order[0][column]','0');p.set('order[0][dir]','asc');p.set('order[1][column]','1');p.set('order[1][dir]','asc');p.set('order[2][column]','2');p.set('order[2][dir]','asc');p.set('search[value]','');p.set('search[regex]','false');return p};

const adres=(z,start,draw,plik='api/getAct.php')=>{const q=new URLSearchParams({op:'gt',lang:'pol',w:z.woj,bdm:RODZ[z.rodzaj],rid:z.parafia||RODZ[z.rodzaj],search_lastname:z.nazwisko||'',search_name:z.imie||'',search_lastname2:z.nazwisko2||'',search_name2:z.imie2||'',from_date:z.od||'',to_date:z.do||''});if(z.dokladnie)q.set('exac','1');if(plik.startsWith('api')){q.set('draw',String(draw||1));q.set('start',String(start));q.set('length','50');for(const[k,v]of dtKolumny())q.set(k,v)}return`https://geneteka.genealodzy.pl/${plik}?${q}`};

const linkWww=(z)=>{const q=new URLSearchParams({op:'gt',lang:'pol',w:z.woj,bdm:RODZ[z.rodzaj],rid:z.parafia||RODZ[z.rodzaj],search_lastname:z.nazwisko||'',search_name:z.imie||'',search_lastname2:z.nazwisko2||'',search_name2:z.imie2||'',from_date:z.od||'',to_date:z.do||''});if(z.dokladnie)q.set('exac','1');return`https://geneteka.genealodzy.pl/index.php?${q}`};

const tekst=x=>{const s=String(x??''),t=[...s.matchAll(/(?:title|alt)="([^"]+)"/g)].map(m=>m[1]);return[s.replace(/<[^>]*>/g,' '),...new Set(t)].join(' ').replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim()};

const pobierz=async(u,z)=>{let kiedy=0;try{kiedy=+fs.readFileSync(ZEGAR,'utf8')||0}catch{}const c=kiedy+PRZERWA-Date.now();if(c>0)await spij(Math.min(c,PRZERWA));fs.writeFileSync(ZEGAR,String(Date.now()));
 let r;try{r=await fetch(u,{headers:NAGŁÓWKI,redirect:'manual',signal:AbortSignal.timeout(60000)})}catch(e){throw new Stop('no connection: '+e.message)}finally{fs.writeFileSync(ZEGAR,String(Date.now()))}
 const t=await r.text();if(r.status!=200)throw new Stop(`the site answered with code ${r.status}`);let j;try{j=JSON.parse(t)}catch{throw new Stop('got a different page instead of results (maybe a captcha or a block)')}
 if(!Array.isArray(j.data)||!Number.isFinite(+j.recordsFiltered))throw new Stop('unknown response layout');return j};

const szukaj=async z=>{const w=[];let ile=null,draw=0;const max=z.max||500;do{draw++;const j=await pobierz(adres(z,w.length,draw),z),n=+j.recordsFiltered;if(ile!==null&&n!=ile)throw new Stop(`the counter changed from ${ile} to ${n}`);ile=n;const ma=Math.min(50,ile-w.length);w.push(...j.data.map(x=>Object.values(x).map(tekst)));if(j.data.length!=ma)return{ile,niepelne:true,wiersze:w}}while(w.length<ile&&w.length<max);return{ile,wiersze:w}};

const kontrola=async(k,kiedy)=>{const r=await szukaj(k);if(r.niepelne||r.ile!=k.oczekiwane||(k.zawiera||[]).some(s=>!JSON.stringify(r.wiersze).includes(s)))throw new Stop(`control query ${kiedy} does not match: ${r.ile} rows, expected ${k.oczekiwane}`);console.log(`control query ${kiedy}: OK (${r.ile})`)};

const main=async()=>{const Q=JSON.parse(fs.readFileSync(path.join(D,QUERIES_FILE),'utf8'));if(!Q.kontrola?.oczekiwane)throw new Stop(QUERIES_FILE+': a "kontrola" query with an "oczekiwane" field is required');
 for(const z of[Q.kontrola,...Q.zapytania]){if(!RODZ[z.rodzaj]||!/^\d\d[a-z]{2}$/.test(z.woj||''))throw new Stop('every query needs "rodzaj" (urodzenia, sluby, zgony) and "woj", e.g. 13sk');if((z.nazwisko||'').length<2)throw new Stop('every query needs "nazwisko" (surname)')}
 fs.mkdirSync(W,{recursive:true});const klucz=z=>crypto.createHash('sha256').update(adres(z,0,1)+(z.max||500)).digest('hex').slice(0,12),nowe=Q.zapytania.filter(z=>!fs.existsSync(path.join(W,klucz(z)+'.json')));
 if(!nowe.length)return console.log('Everything has already been checked.');const min=Math.ceil((nowe.length+1)*16/60);console.log(`New queries: ${nowe.length}, at least ${min} min.`);
 const swieze=[],reczne=[];try{await kontrola(Q.kontrola,'at the start');for(const z of nowe){const r=await szukaj(z),f=path.join(W,klucz(z)+'.json');fs.writeFileSync(f+'.unconfirmed',JSON.stringify({kiedy:new Date().toISOString(),zapytanie:z,link:linkWww(z),...r},null,1));swieze.push(f);if(r.niepelne)reczne.push(`- [ ] ${z.rodzaj} ${[z.imie,z.nazwisko,z.nazwisko2&&'+ '+z.nazwisko2].filter(Boolean).join(' ')} ${z.od||''}-${z.do||''}: ${r.ile} exist, the script got ${r.wiersze.length}. ${linkWww(z)}`);console.log(`${z.rodzaj} ${z.nazwisko}${z.nazwisko2?' + '+z.nazwisko2:''}: ${r.ile}${r.wiersze.length<r.ile?`, fetched ${r.wiersze.length}${r.niepelne?' (INCOMPLETE, open by hand)':''}`:''}`)}
  await kontrola(Q.kontrola,'at the end');for(const f of swieze)fs.renameSync(f+'.unconfirmed',f);if(reczne.length)fs.appendFileSync(path.join(D,TO_OPEN_FILE),reczne.join('\n')+'\n');console.log('Done, results in '+W+(reczne.length?`. To open by hand: ${reczne.length}, list in ${TO_OPEN_FILE}`:''))}catch(e){if(swieze.length)console.error('Results from this session were kept as .unconfirmed.');throw e}};

let moj=false;const zwolnij=()=>{if(moj)try{fs.unlinkSync(BLOK)}catch{}};process.on('exit',zwolnij);for(const s of['SIGINT','SIGTERM'])process.on(s,()=>process.exit(130));
(async()=>{try{fs.writeFileSync(BLOK,String(process.pid),{flag:'wx'});moj=true}catch{throw new Stop(`the script is already running (if you are sure it is not, delete ${BLOK})`)}await main()})().catch(e=>{console.error('STOP: '+e.message+(e instanceof Stop?'\nDo not retry right away and do not bypass a block. Check in a normal browser.':''));process.exitCode=1});
