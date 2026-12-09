const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync('firebase-hosting/backup-csv.js','utf8');
const core=fs.readFileSync('firebase-hosting/v26-core.js','utf8');
const functions=source.slice(source.indexOf('function downloadFile3'),source.indexOf('const CSV_HEADERS3'));
async function main(){
  const state={clients:[{id:'c1',name:'João',contracts:[{active:false,payments:[{amount:50}],movements:[{amount:100}],manualLateInterest:[{amount:10}]}],guarantees:[{id:'g1'}],interactions:[]}],settings:{theme:'noite'},goals:{},legacyControls:[{id:'l1'}],extra:{history:[1,2]}};
  const written=[],shared=[],downloads=[],alerts=[];
  const account={uid:'owner'};
  const cap={isNativePlatform:()=>true,Plugins:{Filesystem:{writeFile:async x=>{written.push(x);return {uri:'file:///cache/'+x.path}}},Share:{share:async x=>shared.push(x)}}};
  const ctx={state,File,Date,window:{Capacitor:cap,CREDIGESTOR_WALLET_SESSION:account},document:{body:{dataset:{v26Locked:'false'},appendChild(){}},createElement:()=>({click(){downloads.push(this.download)},remove(){}})},firebase:{auth:()=>({currentUser:account})},navigator:{},alert:x=>alerts.push(x),URL:{createObjectURL:()=> 'blob:test',revokeObjectURL(){}},setTimeout:()=>{},exportBackup:null};
  vm.createContext(ctx);vm.runInContext(core,ctx);vm.runInContext(functions,ctx);
  const before=JSON.stringify(state);
  await ctx.exportBackup3();
  assert.equal(written.length,1);assert.equal(written[0].directory,'CACHE');assert.equal(written[0].encoding,'utf8');
  assert.deepEqual(JSON.parse(written[0].data),state);assert.match(written[0].path,/^credigestor-backup-.*\.json$/);
  assert.deepEqual(Array.from(shared[0].files),['file:///cache/'+written[0].path]);assert.equal(JSON.stringify(state),before);
  ctx.document.body.dataset.v26Locked='true';await ctx.exportBackup3();assert.equal(written.length,1);assert.equal(alerts.length,1);
  ctx.document.body.dataset.v26Locked='false';cap.isNativePlatform=()=>false;await ctx.exportBackup3();assert.equal(downloads.length,1);
  ctx.navigator.share=async ({files})=>{assert.deepEqual(JSON.parse(await files[0].text()),state);throw Object.assign(Error('cancelled'),{name:'AbortError'})};
  await ctx.shareBackupDrive3();assert.equal(downloads.length,1);assert.equal(alerts.length,1);
  console.log('Backup: conteúdo integral, Android, navegador, cancelamento e acesso bloqueado OK');
}
main().catch(e=>{console.error(e);process.exitCode=1;});
