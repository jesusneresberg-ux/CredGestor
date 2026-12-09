// CrediGestor v3 — backup para Drive, importação/exportação CSV e controle legado.

let legacySearch3='';
let legacyFilter3='all';

function ensureStateV3(){
  if(!Array.isArray(state.legacyControls)) state.legacyControls=[];
}
ensureStateV3();

function csvEscape3(value=''){
  const s=String(value??'');
  return /[;"\n\r]/.test(s)?`"${s.replaceAll('"','""')}"`:s;
}
function normHeader3(value=''){
  return String(value).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim().replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,'');
}
function parseCSV3(text){
  const src=String(text||'').replace(/^\uFEFF/,'');
  const sample=(src.split(/\r?\n/).find(x=>x.trim())||'');
  const count=(ch)=>{let q=false,n=0;for(let i=0;i<sample.length;i++){if(sample[i]==='"'){if(q&&sample[i+1]==='"')i++;else q=!q}else if(!q&&sample[i]===ch)n++;}return n};
  const delimiter=[';',',','\t'].sort((a,b)=>count(b)-count(a))[0];
  const rows=[];let row=[],cell='',quoted=false;
  for(let i=0;i<src.length;i++){
    const ch=src[i];
    if(ch==='"'){
      if(quoted&&src[i+1]==='"'){cell+='"';i++;}
      else quoted=!quoted;
    }else if(ch===delimiter&&!quoted){row.push(cell);cell='';}
    else if((ch==='\n'||ch==='\r')&&!quoted){
      if(ch==='\r'&&src[i+1]==='\n')i++;
      row.push(cell);cell='';
      if(row.some(v=>String(v).trim()!==''))rows.push(row);
      row=[];
    }else cell+=ch;
  }
  row.push(cell);if(row.some(v=>String(v).trim()!==''))rows.push(row);
  return rows;
}
function brNumber3(value){
  if(typeof value==='number')return value;
  let s=String(value??'').trim().replace(/R\$/gi,'').replace(/\s/g,'');
  if(!s)return 0;
  if(s.includes(',')&&s.includes('.'))s=s.replaceAll('.','').replace(',','.');
  else if(s.includes(','))s=s.replace(',','.');
  else if((s.match(/\./g)||[]).length>1||/^\d{1,3}(?:\.\d{3})+$/.test(s))s=s.replaceAll('.','');
  return Number(s.replace(/[^0-9.\-]/g,''))||0;
}
function dateBRtoISO3(value=''){
  const m=String(value).match(/(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);if(!m)return '';
  let y=Number(m[3]);if(y<100)y=y>=70?1900+y:2000+y;
  return `${y}-${String(Number(m[2])).padStart(2,'0')}-${String(Number(m[1])).padStart(2,'0')}`;
}
function downloadFile3(file){
  const a=document.createElement('a');
  const url=URL.createObjectURL(file);a.href=url;a.download=file.name;document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function backupFile3(){
  // Keep the original JSON schema: every client, contract and nested history.
  const snapshot=window.CrediGestorCore.validate(state);
  const stamp=new Date().toISOString().replace(/[:.]/g,'-');
  return new File([JSON.stringify(snapshot,null,2)],`credigestor-backup-${stamp}.json`,{type:'application/json'});
}
let backupBusy3=false;
function checkBackupAccess3(){
  const session=window.CREDIGESTOR_WALLET_SESSION;
  if(session&&(document.body.dataset.v26Locked==='true'||firebase.auth().currentUser?.uid!==session.uid))throw Error('Entre novamente na sua conta para exportar.');
}
async function exportWallet3(share=false){
  if(backupBusy3)return;
  backupBusy3=true;
  try{
    checkBackupAccess3();
    const file=backupFile3();
    const cap=window.Capacitor;
    const native=cap?.isNativePlatform?.()===true;
    if(native&&cap.Plugins?.Filesystem&&cap.Plugins?.Share){
      // Android WebView cannot reliably download blob URLs. Export via the
      // existing Capacitor filesystem and system file-sharing plugins.
      const fs=cap.Plugins.Filesystem;
      const result=await fs.writeFile({path:file.name,data:await file.text(),directory:'CACHE',encoding:'utf8'});
      checkBackupAccess3();
      await cap.Plugins.Share.share({title:'Exportar backup da carteira',dialogTitle:'Salvar ou compartilhar backup',files:[result.uri]});
      return;
    }
    if((share||native)&&navigator.share&&(!navigator.canShare||navigator.canShare({files:[file]}))){
      await navigator.share({title:'Backup CrediGestor',files:[file]});
      return;
    }
    if(native)throw Error('O compartilhamento de arquivos não está disponível nesta versão do APK. Abra o CrediGestor no navegador ou atualize o aplicativo.');
    downloadFile3(file);
    if(share)alert('O download foi iniciado. Envie o arquivo da pasta Downloads para o Google Drive.');
  }catch(err){
    if(err?.name!=='AbortError'&&!/cancel/i.test(err?.message||''))alert('Não foi possível exportar o backup. '+(err?.message||'Tente novamente.'));
  }finally{backupBusy3=false;}
}
function exportBackup3(){return exportWallet3(false);}
exportBackup=exportBackup3;
function shareBackupDrive3(){return exportWallet3(true);}

const CSV_HEADERS3=[
  'tipo_registro','id','cliente_id','cliente_nome','cpf','telefone','email','rua','numero','complemento','bairro','cidade','uf','cep','nivel','limite_credito','observacoes',
  'emprestimo_id','titulo','valor_inicial','saldo_atual','tipo_cobranca','taxa_juros','parcela_fixa','dia_vencimento','data_inicio','ativo','parcelas_anteriores','status_anterior','mes_referencia_anterior','anotacao_anterior',
  'movimento_id','tipo_movimento','valor_movimento','data_movimento','observacao_movimento','juros_acrescimo_proximo_vencimento','anula_parcelas_vencidas','capitalizacoes_json','movimento_capitalizacao_json','juros_atraso_manuais_json',
  'pagamento_id','mes_referencia','valor_pago','data_pagamento','observacao_pagamento',
  'garantia_id','tipo_garantia','descricao_garantia','valor_estimado','status_garantia','observacao_garantia',
  'crm_id','tipo_crm','data_crm','observacao_crm',
  'dia_controle','status_controle','mes_controle','texto_controle','vinculo_emprestimo_id'
];
function csvRows3(){
  ensureStateV3();const rows=[];
  const baseClient=(c)=>({cliente_id:c.id,cliente_nome:c.name||'',cpf:c.cpf||'',telefone:c.phone||'',email:c.email||'',rua:c.street||c.address||'',numero:c.number||'',complemento:c.complement||'',bairro:c.neighborhood||'',cidade:c.city||'',uf:c.uf||'',cep:c.cep||'',nivel:c.level||'bronze',limite_credito:Number(c.creditLimit)||0,observacoes:c.notes||''});
  state.clients.forEach(c=>{
    rows.push({tipo_registro:'CLIENTE',id:c.id,...baseClient(c)});
    (c.contracts||[]).forEach(k=>{
      rows.push({tipo_registro:'EMPRESTIMO',id:k.id,...baseClient(c),emprestimo_id:k.id,titulo:k.title||'',valor_inicial:Number(k.initialPrincipal)||0,saldo_atual:contractBalance(k),tipo_cobranca:k.billingType||'percent',taxa_juros:Number(k.interestRate)||0,parcela_fixa:Number(k.fixedAmount)||0,dia_vencimento:Number(k.baseDueDay)||1,data_inicio:k.startDate||'',ativo:k.active===false?0:1,parcelas_anteriores:k.legacyInstallmentCount??'',status_anterior:k.legacyStatus||'',mes_referencia_anterior:k.legacyReferenceMonth||'',anotacao_anterior:k.legacyRaw||'',capitalizacoes_json:JSON.stringify(k.capitalizedCharges||{}),juros_atraso_manuais_json:JSON.stringify(k.manualLateInterest||[])});
      (k.movements||[]).forEach(m=>rows.push({tipo_registro:'MOVIMENTO',id:m.id,...baseClient(c),emprestimo_id:k.id,movimento_id:m.id,tipo_movimento:m.type||'',valor_movimento:Number(m.amount)||0,data_movimento:m.date||'',observacao_movimento:m.note||'',juros_acrescimo_proximo_vencimento:m.interestFromNextDue?'1':'',anula_parcelas_vencidas:m.cancelsOverdue?'1':'',movimento_capitalizacao_json:m.kind==='interest_capitalization'?JSON.stringify({kind:m.kind,nonCash:true,batchId:m.batchId,balanceBefore:m.balanceBefore,balanceAfter:m.balanceAfter}):''}));
      (k.payments||[]).forEach(p=>rows.push({tipo_registro:'PAGAMENTO',id:p.id,...baseClient(c),emprestimo_id:k.id,pagamento_id:p.id,mes_referencia:p.reference||'',valor_pago:Number(p.amount)||0,data_pagamento:p.paidAt||'',observacao_pagamento:p.note||''}));
    });
    (c.guarantees||[]).forEach(g=>rows.push({tipo_registro:'GARANTIA',id:g.id,...baseClient(c),garantia_id:g.id,tipo_garantia:g.type||'',descricao_garantia:g.description||'',valor_estimado:Number(g.estimatedValue)||0,status_garantia:g.status||'',observacao_garantia:g.notes||''}));
    (c.interactions||[]).forEach(i=>rows.push({tipo_registro:'CRM',id:i.id,...baseClient(c),crm_id:i.id,tipo_crm:i.type||'',data_crm:i.date||'',observacao_crm:i.note||''}));
  });
  state.legacyControls.forEach(x=>rows.push({tipo_registro:'CONTROLE_ANTERIOR',id:x.id,cliente_id:x.clientId||'',cliente_nome:x.clientName||'',emprestimo_id:x.contractId||'',dia_controle:x.day||'',status_controle:x.status||'',mes_controle:x.referenceMonth||'',texto_controle:x.note||'',vinculo_emprestimo_id:x.contractId||''}));
  return rows;
}
function exportCSV3(){
  const lines=[CSV_HEADERS3.join(';'),...csvRows3().map(r=>CSV_HEADERS3.map(h=>csvEscape3(r[h]??'')).join(';'))];
  downloadFile3(new File(['\uFEFF'+lines.join('\r\n')],`credigestor-completo-${todayISO()}.csv`,{type:'text/csv;charset=utf-8'}));
}

function getOrCreateClient3(id,name){
  let c=(id&&state.clients.find(x=>x.id===id))||state.clients.find(x=>norm2(x.name||'')===norm2(name||''));
  if(!c){c={id:id||uid('cl'),name:name||'Cliente importado',cpf:'',phone:'',email:'',level:'bronze',creditLimit:0,address:'',street:'',number:'',complement:'',neighborhood:'',city:'',uf:'',cep:'',notes:'',contracts:[],guarantees:[],interactions:[],createdAt:new Date().toISOString()};state.clients.push(c);}
  c.contracts=c.contracts||[];c.guarantees=c.guarantees||[];c.interactions=c.interactions||[];return c;
}
function getLoan3(c,id){return (c.contracts||[]).find(k=>k.id===id)}
function setClientFields3(c,get){
  const cpf=get('cpf');if(cpf)c.cpf=cpf;
  c.name=get('cliente_nome')||c.name;c.phone=get('telefone')||c.phone||'';c.email=get('email')||c.email||'';
  c.street=get('rua')||c.street||'';c.address=c.street||c.address||'';c.number=get('numero')||c.number||'';c.complement=get('complemento')||c.complement||'';
  c.neighborhood=get('bairro')||c.neighborhood||'';c.city=get('cidade')||c.city||'';c.uf=(get('uf')||c.uf||'').toUpperCase();c.cep=get('cep')||c.cep||'';
  c.level=get('nivel')||c.level||'bronze';if(get('limite_credito')!=='')c.creditLimit=brNumber3(get('limite_credito'));c.notes=get('observacoes')||c.notes||'';
}
function importStructuredCSV3(rows){
  const headers=rows[0].map(normHeader3);const idx=Object.fromEntries(headers.map((h,i)=>[h,i]));
  const get=(row,key)=>String(row[idx[key]]??'').trim();let created=0,updated=0;
  for(const row of rows.slice(1)){
    const type=get(row,'tipo_registro').toUpperCase();if(!type)continue;
    if(type==='CONTROLE_ANTERIOR'){
      ensureStateV3();const id=get(row,'id')||uid('lg');let x=state.legacyControls.find(v=>v.id===id);
      const obj={id,day:Number(get(row,'dia_controle'))||1,clientName:get(row,'cliente_nome')||'Sem nome',status:get(row,'status_controle')||'',referenceMonth:get(row,'mes_controle')||'',note:get(row,'texto_controle')||'',clientId:get(row,'cliente_id')||'',contractId:get(row,'vinculo_emprestimo_id')||get(row,'emprestimo_id')||'',legacyKey:get(row,'texto_controle')?`${norm2(get(row,'cliente_nome'))}|${get(row,'dia_controle')}|${norm2(get(row,'texto_controle'))}`:''};
      if(x){Object.assign(x,obj);updated++;}else{state.legacyControls.push(obj);created++;}continue;
    }
    const c=getOrCreateClient3(get(row,'cliente_id'),get(row,'cliente_nome'));setClientFields3(c,k=>get(row,k));
    if(type==='CLIENTE'){updated++;continue;}
    const loanId=get(row,'emprestimo_id');
    if(type==='EMPRESTIMO'){
      let k=getLoan3(c,loanId);const obj={id:loanId||uid('ct'),title:get(row,'titulo')||'Empréstimo',initialPrincipal:brNumber3(get(row,'valor_inicial')),baseDueDay:Math.max(1,Math.min(31,Number(get(row,'dia_vencimento'))||1)),billingType:get(row,'tipo_cobranca')||'percent',interestRate:brNumber3(get(row,'taxa_juros')),fixedAmount:brNumber3(get(row,'parcela_fixa')),startDate:get(row,'data_inicio')||'',active:get(row,'ativo')!=='0',legacyInstallmentCount:get(row,'parcelas_anteriores')===''?'':Number(get(row,'parcelas_anteriores')),legacyStatus:get(row,'status_anterior')||'',legacyReferenceMonth:get(row,'mes_referencia_anterior')||'',legacyRaw:get(row,'anotacao_anterior')||'',movements:k?.movements||[],payments:k?.payments||[],lateHistory:k?.lateHistory||0,createdAt:k?.createdAt||new Date().toISOString()};
      if(get(row,'juros_atraso_manuais_json'))obj.manualLateInterest=JSON.parse(get(row,'juros_atraso_manuais_json'));
      if(get(row,'capitalizacoes_json'))obj.capitalizedCharges=JSON.parse(get(row,'capitalizacoes_json'));
      if(k){Object.assign(k,obj);updated++;}else{c.contracts.push(obj);created++;}continue;
    }
    if(type==='GARANTIA'){
      const id=get(row,'garantia_id')||get(row,'id')||uid('ga');let g=(c.guarantees||[]).find(x=>x.id===id);const obj={id,type:get(row,'tipo_garantia')||'Outro',description:get(row,'descricao_garantia')||'',estimatedValue:brNumber3(get(row,'valor_estimado')),status:get(row,'status_garantia')||'Em garantia',notes:get(row,'observacao_garantia')||'',createdAt:g?.createdAt||new Date().toISOString()};
      if(g){Object.assign(g,obj);updated++;}else{c.guarantees.push(obj);created++;}continue;
    }
    if(type==='CRM'){
      const id=get(row,'crm_id')||get(row,'id')||uid('in');let interaction=(c.interactions||[]).find(x=>x.id===id);const obj={id,type:get(row,'tipo_crm')||'Observação',date:get(row,'data_crm')||todayISO(),note:get(row,'observacao_crm')||''};
      if(interaction){Object.assign(interaction,obj);updated++;}else{c.interactions.push(obj);created++;}continue;
    }
    let k=getLoan3(c,loanId);if(!k)continue;
    if(type==='MOVIMENTO'){
      const id=get(row,'movimento_id')||get(row,'id')||uid('mv');let m=(k.movements||[]).find(x=>x.id===id);const obj={id,type:get(row,'tipo_movimento')||'increase',amount:brNumber3(get(row,'valor_movimento')),date:get(row,'data_movimento')||'',note:get(row,'observacao_movimento')||'',createdAt:m?.createdAt||new Date().toISOString()};
      if(get(row,'movimento_capitalizacao_json')){const meta=JSON.parse(get(row,'movimento_capitalizacao_json'));if(meta.kind==='interest_capitalization')Object.assign(obj,{kind:meta.kind,nonCash:true,batchId:meta.batchId,balanceBefore:Number(meta.balanceBefore),balanceAfter:Number(meta.balanceAfter)});}
      if(get(row,'juros_acrescimo_proximo_vencimento')==='1')obj.interestFromNextDue=true;
      if(get(row,'anula_parcelas_vencidas')==='1')obj.cancelsOverdue=true;
      if(m){Object.assign(m,obj);updated++;}else{k.movements.push(obj);created++;}
    }else if(type==='PAGAMENTO'){
      const id=get(row,'pagamento_id')||get(row,'id')||uid('py');let p=(k.payments||[]).find(x=>x.id===id);const obj={id,reference:get(row,'mes_referencia')||'',amount:brNumber3(get(row,'valor_pago')),paidAt:get(row,'data_pagamento')||'',note:get(row,'observacao_pagamento')||''};
      if(p){Object.assign(p,obj);updated++;}else{k.payments.push(obj);created++;}
    }
  }
  saveState();render();
  try{if(window.CrediGestorRealtimeSync)window.CrediGestorRealtimeSync.pushNow();}catch(_){}
  return {created,updated};
}

function parseLegacyLoan3(note,day){
  const text=String(note||'').trim();if(!/^\s*[\d.]+(?:,\d+)?\b/.test(text))return null;
  const amountMatch=text.match(/^\s*([\d.]+(?:,\d+)?)/);const amount=brNumber3(amountMatch?.[1]||'');if(!amount)return null;
  const rateMatch=text.match(/\ba\s+([\d.,]+)\s*%/i);const rate=rateMatch?brNumber3(rateMatch[1]):0;
  const dateMatch=text.match(/\b\d{1,2}\/\d{1,2}\/\d{2,4}\b/);const countMatch=text.match(/\b(\d+)\s*x\b/i);const monthMatch=text.match(/m[eê]s\s*(\d{1,2})/i);
  return {amount,rate,startDate:dateMatch?dateBRtoISO3(dateMatch[0]):'',installments:countMatch?Number(countMatch[1]):'',referenceMonth:monthMatch?String(Number(monthMatch[1])).padStart(2,'0'):'',day:Number(day)||1,raw:text};
}
function importLegacyCSV3(rows){
  ensureStateV3();let blocks=0,loans=0,reminders=0;
  const dayRe=/^\s*DIA\s+(\d{1,2})\s*[•\-]\s*(.+?)\s*$/i;
  for(let i=0;i<rows.length;i++){
    const cells=rows[i].map(x=>String(x||'').trim());let header=null;
    for(const cell of cells){const m=cell.match(dayRe);if(m){header={day:Number(m[1]),name:m[2].trim()||'Sem nome'};break;}}
    if(!header)continue;
    let j=i+1,note='',status='',ref='';
    while(j<rows.length&&!rows[j].some(c=>dayRe.test(String(c||'').trim()))){
      const vals=rows[j].map(x=>String(x||'').trim());
      const statusIndex=vals.findIndex(v=>/^(pendente|pago|paga|negociado|negociada|cancelado|cancelada|aberto|atrasado)$/i.test(v));
      if(statusIndex>=0){status=vals[statusIndex];const after=vals.slice(statusIndex+1).find(v=>/^\d{1,2}$/.test(v));if(after!==undefined)ref=String(Number(after)).padStart(2,'0');}
      if(!note){
        const candidate=vals.find(v=>v&&!/^\d+$/.test(v)&&!/^status$/i.test(v)&&!/^m[eê]s de refer[eê]ncia$/i.test(v)&&!/^(pendente|pago|paga|negociado|negociada|cancelado|cancelada|aberto|atrasado)$/i.test(v));
        if(candidate)note=candidate;
      }
      j++;
    }
    const key=`${norm2(header.name)}|${header.day}|${norm2(note)}`;
    let ctrl=state.legacyControls.find(x=>x.legacyKey===key);
    if(!ctrl){ctrl={id:uid('lg'),day:header.day,clientName:header.name,status:status||'Pendente',referenceMonth:ref||'',note:note||'',legacyKey:key,clientId:'',contractId:'',createdAt:new Date().toISOString()};state.legacyControls.push(ctrl);blocks++;}
    else{if(status)ctrl.status=status;if(ref)ctrl.referenceMonth=ref;if(note)ctrl.note=note;}
    const loan=parseLegacyLoan3(note,header.day);
    if(loan&&norm2(header.name)!=='sem nome'){
      const c=getOrCreateClient3('',header.name);ctrl.clientId=c.id;
      let k=(c.contracts||[]).find(x=>x.legacyKey===key);
      if(!k){
        k={id:uid('ct'),title:'Empréstimo importado',initialPrincipal:loan.amount,baseDueDay:loan.day,billingType:'percent',interestRate:loan.rate,fixedAmount:0,startDate:loan.startDate,active:true,movements:[],payments:[],lateHistory:0,legacyInstallmentCount:loan.installments,legacyStatus:status||'Pendente',legacyReferenceMonth:ref||loan.referenceMonth||'',legacyRaw:note,legacyKey:key,createdAt:new Date().toISOString()};
        c.contracts.push(k);loans++;
      }
      ctrl.contractId=k.id;
    }else if(/^LEMBRETE\s*:/i.test(note)){reminders++;}
    i=j-1;
  }
  saveState();render();
 try{if(window.CrediGestorRealtimeSync)window.CrediGestorRealtimeSync.pushNow();}catch(_){}
 return {blocks,loans,reminders};
}
function importCSVFile3(text){
  const rows=parseCSV3(text);if(!rows.length)throw new Error('CSV vazio');
  const headers=rows[0].map(normHeader3);
  if(headers.includes('tipo_registro'))return {kind:'structured',...importStructuredCSV3(rows)};
  return {kind:'legacy',...importLegacyCSV3(rows)};
}
function restoreJSON3(text){
  const parsed=JSON.parse(text);const data=parsed?.data&&parsed?.format?parsed.data:parsed;
  if(!data||typeof data!=='object'||!Array.isArray(data.clients))throw new Error('Backup inválido');
  if(!confirm('Restaurar este backup substituirá os dados atuais deste aparelho. Continuar?'))return false;
  Object.keys(state).forEach(k=>delete state[k]);Object.assign(state,defaultState(),data);ensureStateV3();saveState();render();
  // Força envio imediato dos dados restaurados para a nuvem (sincronização em tempo real).
  try{if(window.CrediGestorRealtimeSync)window.CrediGestorRealtimeSync.pushNow();}catch(_){}
  return true;
}

const oldImportInput3=document.getElementById('importInput');
if(oldImportInput3){
  const newImportInput3=oldImportInput3.cloneNode(true);newImportInput3.accept='.json,.csv,application/json,text/csv';oldImportInput3.replaceWith(newImportInput3);
  newImportInput3.addEventListener('change',e=>{
    const f=e.target.files?.[0];if(!f)return;const r=new FileReader();
    r.onload=()=>{
      try{
        if(f.name.toLowerCase().endsWith('.csv')||String(f.type).includes('csv')){
          const result=importCSVFile3(r.result);
          if(result.kind==='legacy')alert(`CSV do controle anterior importado. ${result.blocks} registro(s) de controle preservado(s), ${result.loans} empréstimo(s) criado(s) e ${result.reminders} lembrete(s) identificado(s).`);
          else alert(`CSV completo importado. ${result.created} registro(s) criado(s) e ${result.updated} atualizado(s).`);
        }else if(restoreJSON3(r.result))alert('Backup restaurado com sucesso.');
      }catch(err){alert('Não foi possível importar o arquivo. Verifique se ele é um backup JSON ou um CSV válido do CrediGestor/controle anterior.');}
      e.target.value='';
    };r.readAsText(f);
  });
}

const originalRenderSettings3=renderSettings;
renderSettings=function(){
  originalRenderSettings3();
  const exportBtn=document.getElementById('exportBtn'),importBtn=document.getElementById('importBtn');
  if(exportBtn){exportBtn.textContent='Exportar backup da carteira';exportBtn.onclick=exportBackup3;}
  if(importBtn){importBtn.textContent='Importar JSON / CSV';importBtn.onclick=()=>document.getElementById('importInput')?.click();}
  const title=[...document.querySelectorAll('.section-title h2')].find(x=>x.textContent.trim()==='Dados e backup');
  const card=title?.closest('.section-title')?.nextElementSibling;
  if(card&&!document.getElementById('driveBackupBtn3')){
    const note=card.querySelector('.note');if(note)note.textContent='O backup JSON guarda a carteira completa disponível nesta conta, incluindo os históricos. No Android, escolha onde salvar ou compartilhar o arquivo. Guarde-o em local privado; ele contém dados financeiros e pessoais.';
    card.insertAdjacentHTML('beforeend',`<div class="actions" style="margin-top:10px"><button id="driveBackupBtn3" class="primary-btn" type="button">Salvar no Google Drive</button><button id="exportCsvBtn3" class="soft-btn" type="button">Exportar CSV completo</button></div><div class="rule-note" style="margin-top:10px">Escolha <b>Drive</b> no compartilhamento para guardar o arquivo na sua conta. No navegador, se o compartilhamento não estiver disponível, o arquivo será baixado.</div>`);
    document.getElementById('driveBackupBtn3').onclick=shareBackupDrive3;document.getElementById('exportCsvBtn3').onclick=exportCSV3;
  }
};

function legacyControlItem3(x){
  const status=norm2(x.status||'');const cls=status.includes('pago')?'paid':status.includes('pend')?'open':'late';
  return `<div class="list-item"><div class="row space"><div><div class="title">DIA ${String(x.day||1).padStart(2,'0')} • ${esc(x.clientName||'Sem nome')}</div><div class="muted">${esc(x.note||'')}</div></div><span class="status ${cls}">${esc((x.status||'Pendente').toUpperCase())}</span></div><div class="row space" style="margin-top:10px"><div class="muted">Mês de referência: <b>${esc(x.referenceMonth||'00')}</b></div><button type="button" class="small-btn legacy-edit3" data-id="${x.id}">Editar</button></div></div>`;
}
function renderLegacyControl3(){
  ensureStateV3();let list=state.legacyControls.slice().sort((a,b)=>(Number(a.day)||0)-(Number(b.day)||0)||String(a.clientName).localeCompare(String(b.clientName)));
  const q=norm2(legacySearch3);if(q)list=list.filter(x=>norm2([x.clientName,x.note,x.status,x.referenceMonth,x.day].join(' ')).includes(q));
  if(legacyFilter3==='pending')list=list.filter(x=>norm2(x.status).includes('pend'));if(legacyFilter3==='paid')list=list.filter(x=>norm2(x.status).includes('pago'));
  document.getElementById('view').innerHTML=`<section class="hero"><div class="label">Controle anterior</div><div class="big money">${state.legacyControls.length}</div><div class="sub">registros preservados do CSV antigo, com status e mês de referência</div></section><input id="legacySearch3" class="search" placeholder="Buscar nome, dia, status ou mês" value="${esc(legacySearch3)}"><div class="tabs"><button class="tab ${legacyFilter3==='all'?'active':''}" data-legacy-filter3="all">Todos</button><button class="tab ${legacyFilter3==='pending'?'active':''}" data-legacy-filter3="pending">Pendentes</button><button class="tab ${legacyFilter3==='paid'?'active':''}" data-legacy-filter3="paid">Pagos</button></div><div class="section-title"><h2>Registros importados</h2><small>${list.length}</small></div><div class="list">${list.length?list.map(legacyControlItem3).join(''):'<div class="empty card">Importe o CSV do aplicativo anterior em Mais → Ajustes → Dados e backup.</div>'}</div>`;
  document.getElementById('legacySearch3').oninput=e=>{legacySearch3=e.target.value;renderLegacyControl3()};
  document.querySelectorAll('[data-legacy-filter3]').forEach(b=>b.onclick=()=>{legacyFilter3=b.dataset.legacyFilter3;renderLegacyControl3()});
  document.querySelectorAll('.legacy-edit3').forEach(b=>b.onclick=()=>openLegacyEdit3(b.dataset.id));
}
function openLegacyEdit3(id){
  const x=state.legacyControls.find(v=>v.id===id);if(!x)return;
  openModal(`<h2>Editar controle anterior</h2><div class="field"><label>Cliente</label><input id="lgName3" value="${esc(x.clientName||'')}"></div><div class="two"><div class="field"><label>Dia</label><input id="lgDay3" type="number" min="1" max="31" value="${Number(x.day)||1}"></div><div class="field"><label>Mês de referência</label><input id="lgMonth3" inputmode="numeric" maxlength="2" value="${esc(x.referenceMonth||'')}"></div></div><div class="field"><label>Status</label><select id="lgStatus3">${['Pendente','Pago','Negociado','Cancelado'].map(s=>`<option ${norm2(x.status)===norm2(s)?'selected':''}>${s}</option>`).join('')}</select></div><div class="field"><label>Anotação</label><textarea id="lgNote3">${esc(x.note||'')}</textarea></div><div class="actions"><button type="button" class="primary-btn" id="lgSave3">Salvar</button><button type="button" class="danger-btn" id="lgDelete3">Excluir registro</button></div>`,()=>{
    document.getElementById('lgSave3').onclick=()=>{x.clientName=document.getElementById('lgName3').value.trim()||'Sem nome';x.day=Math.max(1,Math.min(31,Number(document.getElementById('lgDay3').value)||1));const m=Number(document.getElementById('lgMonth3').value);x.referenceMonth=m>=1&&m<=12?String(m).padStart(2,'0'):'';x.status=document.getElementById('lgStatus3').value;x.note=document.getElementById('lgNote3').value.trim();saveState();closeModal();renderLegacyControl3()};
    document.getElementById('lgDelete3').onclick=()=>{if(confirm('Excluir este registro do controle anterior?')){state.legacyControls=state.legacyControls.filter(v=>v.id!==id);saveState();closeModal();renderLegacyControl3()}};
  });
}

const previousRender3=render;
render=function(){if(currentView==='legacy')return renderLegacyControl3();return previousRender3()};

const moreBtn3=document.getElementById('moreBtn');
if(moreBtn3){moreBtn3.addEventListener('click',()=>setTimeout(()=>{
  const menu=document.querySelector('.quick-menu2');if(!menu||menu.querySelector('[data-more-view="legacy"]'))return;
  menu.insertAdjacentHTML('afterbegin',`<button type="button" class="quick-card2" data-more-view="legacy"><span>↕</span><div><b>Controle anterior</b><small>Status, mês de referência e registros importados do CSV</small></div></button>`);
  menu.querySelector('[data-more-view="legacy"]').onclick=()=>{currentView='legacy';closeModal();syncNav();render()};
},0));}
