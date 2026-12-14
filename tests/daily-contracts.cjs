const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=file=>fs.readFileSync(__dirname+'/../firebase-hosting/'+file+'.js','utf8');
const app=read('app'),ui=read('features-v21'),move=read('renegotiate');
const k={id:'a',startDate:'2026-01-14',baseDueDay:14,billingType:'fixed',fixedAmount:100};
const contracts=[k,{...k,id:'b',payments:[{reference:'2026-12',amount:100}]},
 {...k,id:'c',payments:[{reference:'2026-12',amount:25}],dueDateOverrides:{'2026-11':{dueDate:'2026-12-14'}}},
 {...k,id:'d',dueDateOverrides:{'2026-12':{dueDate:'2026-12-17'}}},
 {...k,id:'e',startDate:'2026-12-14'},{...k,id:'f',active:false},
 {...k,id:'g',baseDueDay:31,startDate:'2026-01-31'}];
contracts.push({...k,id:'h',billingType:'amortization',baseDueDay:7,startDate:'2026-09-07'});
const state={clients:[{name:'Ana',contracts}]},before=JSON.stringify(state);
const daily=vm.runInNewContext(app.slice(app.indexOf('function dueDateFor'),app.indexOf('function allChargesAround'))+
'\n'+move.slice(0,move.indexOf('  window.renegotiatedCharges'))+'})();\nconst dateKeyV21=ymd;\n'+
ui.slice(ui.indexOf('  function dailyCharges'),ui.indexOf('  function upcomingChargesV21'))+'dailyCharges',{state,todayISO:()=>'2026-12-14'});
assert.equal(daily('2026-12-14').map(x=>x.c.id+x.ref+':'+x.remaining).join(),'c2026-11:100,a2026-12:100,b2026-12:0,c2026-12:75');
assert.equal(daily('2026-12-17')[0].c.id,'d');
assert.equal(daily('2026-02-28')[0].c.id,'g');
assert.equal(JSON.stringify(state),before);
assert.equal(daily('2026-09-07').length,0);
assert.equal(daily('2026-12-07')[0].status,'amortization');
assert.equal(daily('2026-12-07')[0].remaining,0);
