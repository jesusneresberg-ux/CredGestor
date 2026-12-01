const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=require('node:path').resolve(__dirname,'../firebase-hosting');
const server=http.createServer((req,res)=>{const name=new URL(req.url,'http://l').pathname;const file=path.join(root,name==='/'?'index.html':name);fs.readFile(file,(e,d)=>{if(e){res.writeHead(404).end();return;}res.setHeader('Content-Type',file.endsWith('.js')?'application/javascript':file.endsWith('.css')?'text/css':'text/html');res.end(d);});});
const lib=fs.readFileSync(__dirname+'/contrast-audit.js','utf8');
const mk=(id,name,late)=>({id,name,phone:'11999999999',level:'Ouro',creditLimit:10000,guarantees:[],contracts:[{id:id+'-k',title:'Empréstimo '+name,active:true,initialPrincipal:1000,interestRate:10,billingType:'percent',startDate:late?'2026-06-05':'2026-10-20',baseDueDay:5,movements:[],payments:late?[]:[{id:'p'+id,reference:'2026-11',amount:100,paidAt:'2026-11-05',method:'PIX'}]}]});
const clients=[mk('a','Ana Souza',true),mk('b','Bruno Lima',false),mk('c','Carla Dias',true)];
const themes=('noite,oliva,meianoite,galaxia,noturna,ouro,contrasteescuro,aurora,oceano,turquesa,papel').split(',');
const views=['dashboard','clients','loans','charges','crm','simulator','settings'];
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const b=await chromium.launch();
 const ctx=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block',timezoneId:'America/Sao_Paulo'});
 await ctx.route(/https:\/\//,r=>r.abort());
 await ctx.route('**/personal-login.js*',r=>r.fulfill({contentType:'application/javascript',body:'(async()=>{document.getElementById("app").style.display="";document.body.dataset.v26Locked="false";document.getElementById("v261Boot").remove();for(const name of window.CREDIGESTOR_PERSONAL_SCRIPTS)await new Promise((resolve,reject)=>{const s=document.createElement("script");s.src=name;s.onload=resolve;s.onerror=reject;document.body.appendChild(s);});window.testBooted=true;})()'}));
 const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>d.accept());
 await p.addInitScript(([c,lib])=>{localStorage.setItem('credigestor_single_owner_v25',JSON.stringify({clients:c}));window.open=()=>null;eval(lib);},[clients,lib]);
 await p.clock.install({time:new Date('2026-12-01T13:00:00Z')});
 await p.goto('http://127.0.0.1:'+server.address().port);await p.waitForFunction(()=>window.testBooted);
 const summary={};
 for(const t of themes){await p.evaluate(t=>chooseTheme(t),t);
  for(const v of views){const sel=`[data-view="${v}"]`;if(await p.locator(sel).count())await p.click(sel);else continue;await p.waitForTimeout(400);
   const r=await p.evaluate(()=>{const v=document.getElementById('view');const out=[];document.querySelectorAll('dialog[open]').forEach(d=>{out.push(...__audit(d).map(x=>({...x,cls:'DLG '+x.cls})));const b=d.querySelector('button');if(d.id!=='modal'&&b)b.click();else d.close();});v.scrollTop=0;const H=v.scrollHeight;for(let y=0;y<H;y+=700){v.scrollTop=y;out.push(...__audit(document.getElementById('app')));}return out;});
   for(const x of r){const k=x.tag+'.'+x.cls.split(' ').slice(0,2).join('.')+' "'+x.text+'"';summary[k]=summary[k]||{n:0,themes:new Set(),ex:x};summary[k].n++;summary[k].themes.add(t);}
  }
  await p.evaluate(()=>openClientDetail('a'));await p.waitForTimeout(400);
  const r=await p.evaluate(()=>__audit(document.getElementById('modal')));for(const x of r){const k='MODAL '+x.tag+'.'+x.cls.split(' ').slice(0,2).join('.')+' "'+x.text+'"';summary[k]=summary[k]||{n:0,themes:new Set(),ex:x};summary[k].n++;summary[k].themes.add(t);}
  await p.evaluate(()=>closeModal());
 }
 const rows=Object.entries(summary).filter(([k])=>!/^INPUT/.test(k)&&!/INPUT\./.test(k)).sort((a,b)=>b[1].n-a[1].n);
 console.log('TOTAL distinct',rows.length,'occurrences',rows.reduce((s,r)=>s+r[1].n,0));
 for(const [k,v] of rows.slice(0,+(process.env.N||70)))console.log(v.n,k,'|',v.ex.ratio,v.ex.fg,'on',v.ex.bg,'|',[...v.themes].join('+'));
 await b.close();server.close();if(rows.length||errs.length){console.error('FAIL: textos com pouco contraste',errs);process.exit(1);}console.log('PASS: todos os textos legíveis nos temas escuros e claros principais.');})().catch(e=>{console.error(e);process.exit(1)});
