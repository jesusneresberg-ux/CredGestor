const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../firebase-hosting');
const origin='http://127.0.0.1:8123';
const client={id:'a',name:'Cliente de teste',phone:'',level:'Bronze',guarantees:[],interactions:[],contracts:[{
  id:'k',title:'Contrato teste',active:true,initialPrincipal:1000,baseDueDay:10,interestRate:10,billingType:'interest',startDate:'2026-08-10',
  movements:[{id:'m',type:'amortization',amount:200,date:'2026-11-20',interestFromNextDue:true}],
  payments:[{id:'p1',reference:'2026-11',amount:100,paidAt:'2026-11-12'},{id:'p2',reference:'2026-12',amount:80,paidAt:'2026-11-22'}]
}]};
(async()=>{
  const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-zygote','--single-process','--disable-gpu']}: {})});
  try{
    const ctx=await browser.newContext({viewport:{width:390,height:844},timezoneId:'America/Belem',serviceWorkers:'block'});
    await ctx.route('**/*',async route=>{
      const u=new URL(route.request().url());
      if(u.origin!==origin)return route.abort();
      if(u.pathname==='/personal-login.js')return route.fulfill({contentType:'application/javascript',body:
        '(async()=>{document.getElementById("app").style.display="";document.body.dataset.v26Locked="false";document.getElementById("v261Boot").remove();for(const name of window.CREDIGESTOR_PERSONAL_SCRIPTS)await new Promise((resolve,reject)=>{const s=document.createElement("script");s.src=name;s.onload=resolve;s.onerror=reject;document.body.append(s);});window.testBooted=true;})()'});
      const p=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));
      if(!p.startsWith(root+path.sep)||!fs.existsSync(p))return route.abort();
      return route.fulfill({path:p});
    });
    const page=await ctx.newPage();page.setDefaultTimeout(8000);
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    let accept=false;page.on('dialog',d=>accept?d.accept():d.dismiss());
    await page.clock.install({time:new Date('2026-11-25T15:00:00Z')});
    await page.addInitScript(c=>{const key='credigestor_single_owner_v25';if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({clients:[c],paymentReferenceFixes:{fifoV1:{at:'2026-11-20'}}}));},client);
    await page.goto(origin);await page.waitForFunction(()=>window.testBooted);
    await page.locator('[data-view="loans"]').click();
    const open=async()=>{await page.locator('.v30-alt-btn:visible').first().click();await page.locator('#v30InitialCapital').click();};
    const input=page.locator('#v30InitialPrincipalInput'),save=page.locator('#v30InitialPrincipalSave');
    const read=()=>page.evaluate(()=>{const c=state.clients[0],k=c.contracts[0];return {k,balance:contractBalance(k),
      prev:chargeFor(c,k,2026,10).status,early:chargeFor(c,k,2026,11).status,next:chargeFor(c,k,2027,0).amount};});
    await open();
    const beforeEdit=await read();assert.equal(beforeEdit.prev,'paid');assert.equal(beforeEdit.early,'paid');
    await input.fill('0');await save.click();
    assert.match(await page.locator('#v30InitialPrincipalError').innerText(),/maior que zero/);
    await input.fill('100');await save.click();
    assert.match(await page.locator('#v30InitialPrincipalError').innerText(),/saldo sem capital/);
    await input.fill('1400');await save.click();
    assert.equal((await read()).k.initialPrincipal,1000,'cancelar não altera o cadastro');
    accept=true;await save.click();await save.waitFor({state:'hidden'});
    const r=await read();
    assert.equal(r.k.initialPrincipal,1400);assert.equal(r.balance,1200);assert.equal(r.next,120);
    assert.equal(r.prev,'paid');assert.equal(r.early,'paid');
    assert.deepEqual(r.k.movements,beforeEdit.k.movements);
    assert.deepEqual(r.k.payments,beforeEdit.k.payments);
    await page.reload();await page.waitForFunction(()=>window.testBooted);
    assert.deepEqual(await read(),r);
    const result=await page.evaluate(()=>{
      const cl=state.clients[0],k=cl.contracts[0];
      k.payments[1].amount=30;
      const original=JSON.stringify(k.payments);
      const row=(y,m)=>chargeFor(cl,k,y,m,'2026-11-25');
      const history=()=>[row(2026,10).amount,row(2026,11).amount,row(2026,11).remaining,ymd(row(2026,11).due)];
      const before=history();
      window.CrediGestorCapitalization.capitalizeManual(cl,k,{date:'2026-11-25',refs:['2026-10']});
      reviseContract(k,{interestRate:20,baseDueDay:18});
      const next=row(2027,0).amount;
      reviseContract(k,{billingType:'fixed',fixedAmount:250});
      return [before,history(),next,row(2027,0).amount,original===JSON.stringify(k.payments)];
    });
    assert.deepEqual(result,[[100,80,50,'2026-12-10'],[100,80,50,'2026-12-10'],260,250,true]);
    assert.deepEqual(errors,[]);
    console.log('PASS: correção no menu Alterações, validação, cancelamento, histórico e persistência.');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
