const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const app=fs.readFileSync('firebase-hosting/app.js','utf8');
const model=app.slice(app.indexOf('function ymd('),app.indexOf('function allChargesAround('));
const client={id:'c',name:'Cliente',contracts:[]};
const context={Date,Math,console,window:{},state:{clients:[client]},document:{getElementById:()=>null},openModal(){},saveState(){},uid:()=>String(Math.random()),DB_KEY:'test',
 PaymentMethods:{details:()=>({})},PaymentDiscount:{validate:()=>0},
 dueDateFor:(y,m,d)=>new Date(y,m,Math.min(Number(d)||1,30,new Date(y,m+1,0).getDate()),12)};
context.localStorage={getItem:()=>JSON.stringify(context.state)};
vm.createContext(context);vm.runInContext(model,context);
vm.runInContext(fs.readFileSync('firebase-hosting/early-close.js','utf8'),context);
const fresh=(date='2026-10-15',day=15)=>({id:'k',active:true,initialPrincipal:1000,interestRate:10,billingType:'interest',startDate:date,baseDueDay:day,payments:[],movements:[]});
const quote=date=>context.window.earlyCloseStatement('c','k',date);
let k=fresh();client.contracts=[k];
for(const date of ['2026-10-15','2026-10-16','2026-11-01','2026-11-14','2026-11-15']){
 const q=quote(date);assert.equal(q.currentInterest,10000,date);assert.equal(q.total,110000,date);
}
assert.equal(quote('2026-11-15').period.ref,'2026-11','vencimento não cobra antecipadamente a referência seguinte');
k.payments.push({reference:'2026-11',amount:25,paidAt:'2026-11-01'});
assert.equal(quote('2026-11-14').currentInterest,7500,'AV abate os juros mensais');
k.payments.push({reference:'2026-11',amount:75,paidAt:'2026-11-03'});
assert.equal(quote('2026-11-14').currentInterest,0,'mês quitado não é cobrado novamente');
const snapshot=JSON.stringify(k);quote('2026-11-14');assert.equal(JSON.stringify(k),snapshot,'consulta não altera histórico');
k=fresh('2026-01-30',30);client.contracts=[k];
for(const date of ['2026-02-01','2026-02-14','2026-02-28'])assert.equal(quote(date).total,110000,'fevereiro sem rateio');
k=fresh('2027-12-15');client.contracts=[k];assert.equal(quote('2028-01-01').total,110000,'virada do ano');
k=fresh('2028-01-30',30);client.contracts=[k];assert.equal(quote('2028-02-29').total,110000,'fevereiro bissexto');
k.billingType='fixed';k.fixedAmount=77;assert.equal(quote('2028-02-14').currentInterest,7700,'parcela fixa preservada');
k.billingType='amortization';assert.equal(quote('2028-02-14').currentInterest,0,'sem juros permanece sem juros');
k=fresh();k.chargeAdjustments={'2026-11':{amount:33,reason:'Juros proporcionais já pagos sobre o capital anterior'}};client.contracts=[k];
assert.equal(quote('2026-11-04').total,110000,'ajustes antigos por dias não entram nas novas cobranças');
const r=context.window.registerEarlyClose('c','k','2026-11-04',600,'PIX','');
assert.equal(r.principalAfter,50000);assert.equal(context.contractBalance(k),500);assert.equal(k.payments[0].amount,100);assert.equal(k.payments[0].status,'paid');
assert.equal(context.chargeFor(client,k,2026,10).remaining,0,'amortização não gera novo rateio');
assert.equal(k.chargeAdjustments['2026-11'].amount,33,'histórico anterior preservado');
assert.equal(k.payments[0].proportionalInterest,undefined);assert.equal(k.payments[0].monthlyInterest,true);
k=fresh('2026-08-15');
client.contracts=[k];
k.movements.push(
 {type:'increase',amount:500,date:'2026-11-15',interestFromNextDue:true},
 {type:'increase',amount:250,date:'2026-12-14',interestFromNextDue:true}
);
k.payments.push({reference:'2026-10',amount:100,paidAt:'2026-10-15'});
assert.equal(context.contractBalance(k),1750,'todo o capital liberado consta no saldo');
assert.equal(context.chargeFor(client,k,2026,9).remaining,0,'parcela anterior quitada não reabre');
assert.equal(context.chargeFor(client,k,2026,10).amount,100,'acréscimo no dia do vencimento só entra no seguinte');
assert.equal(context.chargeFor(client,k,2026,11).amount,175,'somam-se os acréscimos anteriores ao vencimento');
assert.equal(context.chargeFor(client,k,2027,0).amount,175,'o novo saldo vale nos meses seguintes');
assert.equal(quote('2026-11-15').currentInterest,10000,'encerramento no vencimento usa juros da própria referência');
k=fresh('2026-01-30',30);
k.movements.push({type:'increase',amount:500,date:'2026-02-28',interestFromNextDue:true});
assert.equal(context.chargeFor(client,k,2026,1).amount,100,'mês curto respeita o vencimento ajustado');
assert.equal(context.chargeFor(client,k,2026,2).amount,150);
k.movements.push({type:'increase',amount:100,date:'2026-04-01'});
assert.equal(context.chargeFor(client,k,2026,1).amount,110,'acréscimos legados conservam o cálculo anterior');
k=fresh('2026-08-15');
client.contracts=[k];
k.movements.push({type:'amortization',amount:400,date:'2026-11-14',interestFromNextDue:true});
k.payments.push({reference:'2026-10',amount:25,paidAt:'2026-10-15'});
assert.equal(context.contractBalance(k),600,'amortização reduz o capital imediatamente');
assert.equal(context.chargeFor(client,k,2026,9).remaining,75,'amortização preserva o saldo da parcela vencida');
assert.equal(context.chargeFor(client,k,2026,10).amount,60,'novo capital vale no vencimento do dia seguinte');
k.movements.push({type:'amortization',amount:100,date:'2026-11-15',interestFromNextDue:true});
assert.equal(context.chargeFor(client,k,2026,10).amount,60,'amortização no dia do vencimento vale no seguinte');
assert.equal(context.chargeFor(client,k,2026,11).amount,50);
vm.runInContext(fs.readFileSync('firebase-hosting/features-v29.js','utf8'),context);
for(const [type,newAmount] of [['increase',140],['amortization',60]]){
 k=fresh('2026-07-15');
 client.contracts=[k];
 k.payments.push(
  {reference:'2026-09',amount:100,paidAt:'2026-09-15'},
  {reference:'2026-10',amount:25,paidAt:'2026-10-16'}
 );
 k.manualLateInterest=[{reference:'2026-10',amount:10,date:'2026-11-01'}];
 k.movements.push({id:'adjustment',type,amount:400,date:'2026-11-14',interestFromNextDue:true,cancelsOverdue:true});
 const asOf=(month,date)=>context.window.CrediGestorOverdueV29.asOf(client,k,2026,month-1,date);
 assert.equal(asOf(8,'2026-11-14').status,'canceled','parcela vencida sem pagamento é anulada');
 assert.equal(asOf(9,'2026-11-14').status,'paid','parcela quitada mantém o status');
 assert.equal(asOf(10,'2026-11-13').remaining,85,'consulta anterior ao reajuste mostra a dívida da época');
 const cleared=asOf(10,'2026-11-14');
 assert.equal(cleared.status,'canceled');
 assert.equal(cleared.paid,25,'o pagamento parcial continua registrado');
 assert.equal(cleared.remaining,0,'anula principal da cobrança e encargos pendentes');
 assert.equal(cleared.canceledByMovementId,'adjustment');
 assert.equal(asOf(11,'2026-11-14').amount,newAmount,'reajuste vale já no dia seguinte');
 assert.equal(asOf(11,'2026-11-14').status,'open');
 assert.equal(k.payments.length,2,'nenhum recebimento é criado para a anulação');
}
console.log('PASS: mês integral, AV, baixa, amortização, datas-base, fevereiro, virada do ano e histórico.');
