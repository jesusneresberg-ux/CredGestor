
const WALLET_SESSION = window.CREDIGESTOR_WALLET_SESSION;
const DB_KEY = WALLET_SESSION?.key || 'credigestor_single_owner_v25';
const THEMES = {
  oceano:{name:'Oceano',accent:'#0369a1',accent2:'#0891b2',wallpaper:'linear-gradient(145deg,#f0f9ff,#cffafe)'},
  ametista:{name:'Ametista',accent:'#7c3aed',accent2:'#a21caf',wallpaper:'linear-gradient(145deg,#faf5ff,#ede9fe)'},
  rose:{name:'Rosé',accent:'#be185d',accent2:'#e11d48',wallpaper:'linear-gradient(145deg,#fff1f2,#fce7f3)'},
  areia:{name:'Areia',accent:'#92400e',accent2:'#b45309',wallpaper:'linear-gradient(145deg,#fffbeb,#f5ebdd)'},
  esmeralda:{name:'Esmeralda',accent:'#065f46',accent2:'#059669',wallpaper:'linear-gradient(145deg,#ecfdf5,#d1fae5)'},
  noite:{name:'Noite',accent:'#60a5fa',accent2:'#a78bfa',dark:true,wallpaper:'radial-gradient(circle at top,#1e293b,#0b1120)'},
  carbono:{name:'Carbono',accent:'#c4b5fd',accent2:'#818cf8',dark:true,wallpaper:'linear-gradient(145deg,#24212e,#121018)'},
  marinho:{name:'Marinho',accent:'#22d3ee',accent2:'#38bdf8',dark:true,wallpaper:'linear-gradient(145deg,#0c3044,#071a29)'},
  aurora: {
    name:'Aurora',
    accent:'#2563eb', accent2:'#4f46e5',
    wallpaper:'radial-gradient(circle at 10% 0%, rgba(59,130,246,.16), transparent 36%),radial-gradient(circle at 100% 20%, rgba(99,102,241,.12), transparent 34%),linear-gradient(180deg,#f8fbff 0%,#eef3f9 100%)'
  },
  floresta: {
    name:'Floresta',
    accent:'#047857', accent2:'#0f766e',
    wallpaper:'radial-gradient(circle at 12% 10%, rgba(16,185,129,.18), transparent 32%),radial-gradient(circle at 90% 22%, rgba(20,184,166,.14), transparent 33%),linear-gradient(180deg,#f4fbf7,#e9f4ef)'
  },
  grafite: {
    name:'Grafite',
    accent:'#7c3aed', accent2:'#334155',
    wallpaper:'radial-gradient(circle at 10% 0%, rgba(124,58,237,.20), transparent 30%),linear-gradient(180deg,#e9eaf0,#dfe4ea)'
  },
  sunset: {
    name:'Sunset',
    accent:'#c2410c', accent2:'#be123c',
    wallpaper:'radial-gradient(circle at 10% 0%, rgba(251,146,60,.22), transparent 33%),radial-gradient(circle at 94% 20%, rgba(244,63,94,.16), transparent 30%),linear-gradient(180deg,#fff8f1,#f7ecea)'
  }
};

const CLOUD_HISTORY_OUTBOX = "__pendingCloudHistory";
const state = loadState();
let currentView = 'dashboard';
let clientSearch = '';
let chargeFilter = 'month';

function defaultState(){
  return {
    clients:[],
    settings:{
      appName:'CrediGestor',
      theme:'aurora',
      logoColor:'',
      font:'"Segoe UI", Arial, sans-serif',
      customWallpaper:'',
      googleCalendar:false,
      notifications:false,
      notifyDays:[7,3,1,0]
    },
    goals:{ monthlyReceipt:0, maxDelinquency:10 }
  };
}
function readWallet(){
  return WALLET_SESSION?.wallet ? WALLET_SESSION.wallet.read() : localStorage.getItem(DB_KEY);
}
function writeWallet(raw){
  if(WALLET_SESSION?.wallet)WALLET_SESSION.wallet.write(raw);
  else localStorage.setItem(DB_KEY,raw);
}
function loadState(){
  if(window.CREDIGESTOR_MULTITENANT)return defaultState();
  try{
    const raw=readWallet();
    if(!raw)return defaultState();
    const data=JSON.parse(raw);
    delete data[CLOUD_HISTORY_OUTBOX];
    return {...defaultState(),...data};
  }catch(e){ return defaultState(); }
}
function saveState(){
  if(WALLET_SESSION&&(firebase.auth().currentUser?.uid!==WALLET_SESSION.uid))throw Error('Entre novamente na sua conta antes de salvar.');
  if(window.CREDIGESTOR_MULTITENANT){
    try{
      if(!window.CrediGestorCloud)throw Error('Aguarde a conexão com sua conta.');
      window.CrediGestorCloud.save(state);applySettings();return true;
    }catch(error){window.CrediGestorCloud?.rollback();alert(error.message);throw error;}
  }
  try{
    const data={...state};
    delete data[CLOUD_HISTORY_OUTBOX];
    window.CrediGestorRealtimeSync?.prepareLocalSave(data);
    writeWallet(JSON.stringify(data));
  }catch(error){alert('Não foi possível salvar neste aparelho. Exporte um backup antes de fechar.');throw error;}
  applySettings();
  return true;
}
function uid(prefix='id'){ return prefix+'_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,8); }
function brl(v){ return (Number(v)||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}); }
function todayISO(){ return ymd(new Date()); }
function monthRef(d=new Date()){ return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`; }
function refLabel(ref){ const [y,m]=ref.split('-'); return new Date(Number(y),Number(m)-1,1).toLocaleDateString('pt-BR',{month:'long',year:'numeric'}); }
function esc(s=''){ return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c])); }
function dueDateFor(year, monthIndex, baseDay){
  const last = new Date(year, monthIndex+1, 0).getDate();
  return new Date(year, monthIndex, Math.min(Number(baseDay)||1,last),12,0,0);
}
function ymd(d){ return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; }
function compactDate(d){ return `${d.getFullYear()}${String(d.getMonth()+1).padStart(2,'0')}${String(d.getDate()).padStart(2,'0')}`; }
function addDays(d,n){ const x=new Date(d); x.setDate(x.getDate()+n); return x; }
function isPaidContract(c){
  return !!c&&([c.status,c.loanStatus].some(status=>['paid','quitado','settled','paid_off'].includes(String(status||'').toLowerCase()))||!!c.paidOffAt);
}
function contractBalance(c, billingDue){
  if(isPaidContract(c))return 0;
  const dueISO=billingDue?ymd(billingDue):null;
  let initial=Number(c.initialPrincipal)||0;
  if(dueISO){
    for(let i=(c.initialPrincipalCorrections||[]).length-1;i>=0;i--){
      const correction=c.initialPrincipalCorrections[i];
      if(dueISO<=correction.date||correction.settledReferences?.includes(dueISO.slice(0,7))){
        initial=correction.previousPrincipal;
      }
    }
  }
  const balance=(c.movements||[]).reduce((total,movement)=>{
    const amount=Number(movement.amount)||0;
    // Movimentos marcados afetam os juros a partir do primeiro vencimento posterior.
    if(dueISO&&movement.interestFromNextDue&&movement.date&&movement.date>=dueISO)return total;
    return total+(movement.type==='increase'?amount:-amount);
  },initial);
  return Math.max(0,balance);
}
function monthlyDue(c, due){
  if(isPaidContract(c)||c.billingType==='amortization')return 0;
  if(c.billingType==='fixed')return Number(c.fixedAmount)||0;
  return contractBalance(c,due)*(Number(c.interestRate)||0)/100;
}
function clientBalance(cl){ return (cl.contracts||[]).filter(c=>c.active!==false&&!isPaidContract(c)).reduce((t,c)=>t+contractBalance(c),0); }
function clientMonthlyDue(cl){ return (cl.contracts||[]).filter(c=>c.active!==false&&!isPaidContract(c)).reduce((t,c)=>t+monthlyDue(c),0); }
function getPayment(c,ref){ return (c.payments||[]).find(p=>p.reference===ref); }
function paymentTotalForMonth(c,ref){
  return (c.payments||[]).reduce((cents,p)=>{
    const pr=String(p.reference||p.ref||''),date=String(p.paidAt||p.date||'');
    const same=pr===ref||pr===String(ref).slice(5)||(!pr&&date.slice(0,7)===ref);
    return cents+(same?Math.max(0,Math.round(((Number(p.amount)||0)+(Number(p.discountAmount)||0))*100)):0);
  },0)/100;
}
function activeContracts(){
  return state.clients.flatMap(cl=>(cl.contracts||[]).filter(c=>c.active!==false&&!isPaidContract(c)).map(c=>({cl,c})));
}
function contractStartDate(c){
  const m=String(c?.startDate||'').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if(!m)return null;
  const d=new Date(Number(m[1]),Number(m[2])-1,Number(m[3]),12,0,0);
  return Number.isNaN(d.getTime())?null:d;
}
function firstPaymentDate(c){
  const start=contractStartDate(c);
  // Primeira cobrança: dia-base do mês seguinte ao início (último dia do mês se não existir).
  return start?dueDateFor(start.getFullYear(),start.getMonth()+1,c.baseDueDay):null;
}
function recordedReferences(k){
  const refs=new Set();
  for(const p of k.payments||[]){
    const value=String(p.reference||p.ref||''),date=String(p.paidAt||p.date||'');
    const ref=/^\d{4}-\d{2}$/.test(value)?value:
      /^\d{2}$/.test(value)?date.slice(0,5)+value:date.slice(0,7);
    if(/^\d{4}-(0[1-9]|1[0-2])$/.test(ref))refs.add(ref);
  }
  return [...refs];
}
function reviseContract(k,changes){
  const fields=['baseDueDay','billingType','interestRate','fixedAmount','startDate'];
  if(fields.some(key=>key in changes&&changes[key]!==k[key])){
    const terms=Object.fromEntries(fields.map(key=>[key,k[key]??null]));
    k.billingHistory=[...(k.billingHistory||[]),{date:todayISO(),terms,refs:recordedReferences(k)}];
  }
  Object.assign(k,changes);
}
function chargeFor(cl,contract,year,monthIndex){
  const ref=`${year}-${String(monthIndex+1).padStart(2,'0')}`;
  let c=contract;
  // Rebuild the terms in reverse order, keeping live payments and contract identity.
  for(let i=(contract.billingHistory||[]).length-1;i>=0;i--){
    const {date,terms,refs}=contract.billingHistory[i];
    const override=contract.dueDateOverrides?.[ref]?.dueDate;
    const dueFor=day=>override||ymd(dueDateFor(year,monthIndex,day));
    if(refs.includes(ref)||dueFor(terms.baseDueDay)<=date||dueFor(c.baseDueDay)<=date)
      c={...c,...terms};
  }
  const payment=getPayment(c,ref);
  const firstDue=firstPaymentDate(c);
  let due=dueDateFor(year,monthIndex,c.baseDueDay);
  let beforeFirst=false;
  if(firstDue){
    const targetMonth=year*12+monthIndex,firstMonth=firstDue.getFullYear()*12+firstDue.getMonth();
    if(targetMonth<firstMonth){beforeFirst=true;due=new Date(firstDue);}
    else if(targetMonth===firstMonth){due=new Date(firstDue);}
  }
  const amount=beforeFirst&&!payment?0:monthlyDue(c,due);
  const now=new Date(); now.setHours(0,0,0,0);
  const d0=new Date(due); d0.setHours(0,0,0,0);
  const paid=paymentTotalForMonth(c,ref),remaining=Math.max(0,Math.round((amount-paid)*100))/100;
  const status=beforeFirst||c.billingType==='amortization'?'not_due':remaining===0?'paid':d0<now?'late':'open';
  return {cl,c:contract,ref,due,payment,amount,status,firstDue,paid,remaining};
}
function allChargesAround(){
  const now=new Date(), arr=[];
  for(let off=-2;off<=2;off++){
    const d=new Date(now.getFullYear(),now.getMonth()+off,1);
    activeContracts().forEach(({cl,c})=>arr.push(chargeFor(cl,c,d.getFullYear(),d.getMonth())));
  }
  return arr.filter(x=>x.status!=='not_due').sort((a,b)=>a.due-b.due);
}
function delinquencyRate(){
  const arr=allChargesAround().filter(x=>x.due<=new Date());
  if(!arr.length) return 0;
  return 100*arr.filter(x=>x.status==='late').length/arr.length;
}
const appearanceCache=new Map();
function appearanceKey(){if(window.CREDIGESTOR_SINGLE_USER){const id=WALLET_SESSION?.uid;if(!id)return "credigestor_appearance:r7XvaVZzBhglpaMAuMlBXuipBBt1:org_r7XvaVZzBhglpaMAuMlBXuipBBt1";return `credigestor_appearance:${id}:org_${id}`;}const s=window.CrediGestorCloud?.session();return s?.user?`credigestor_appearance:${s.user.uid}:${s.organizationId}`:window.CREDIGESTOR_MULTITENANT?null:'credigestor_appearance:local';}
function appearanceTheme(){const key=appearanceKey();if(!key)return '';if(!appearanceCache.has(key)){try{appearanceCache.set(key,localStorage.getItem(key)||'');}catch(_){appearanceCache.set(key,'');}}return appearanceCache.get(key);}
function chooseTheme(theme){
  if(!THEMES[theme])return;
  const key=appearanceKey();if(!key)return;
  appearanceCache.set(key,theme);try{localStorage.setItem(key,theme);}catch(_){}
  applySettings();
  const select=document.getElementById('themeSelect');if(select)select.value=theme;
}
function applySettings(){
  const root=document.documentElement;
  const personalTheme=appearanceTheme();
  const th=THEMES[personalTheme||state.settings.theme]||THEMES.aurora;
  const logoColor=state.settings.logoColor;
  if(/^#[0-9a-f]{6}$/i.test(logoColor||''))root.style.setProperty('--logo-color',logoColor);
  else root.style.removeProperty('--logo-color');
  root.dataset.colorMode=th.dark?'dark':'light';
  root.style.setProperty('--accent',th.accent);
  root.style.setProperty('--accent-2',th.accent2);
  root.style.setProperty('--font',state.settings.font||'"Segoe UI", Arial, sans-serif');
  root.style.setProperty('--wallpaper', !personalTheme&&state.settings.customWallpaper ? `url("${state.settings.customWallpaper}") center/cover fixed` : th.wallpaper);
  document.getElementById('appTitle').textContent=state.settings.appName||'CrediGestor';
  document.title=(state.settings.appName||'CrediGestor')+' Mobile';
}
applySettings();

document.querySelectorAll('.nav-btn').forEach(btn=>btn.addEventListener('click',()=>{
  currentView=btn.dataset.view;
  document.querySelectorAll('.nav-btn').forEach(b=>b.classList.toggle('active',b===btn));
  render();
}));
document.getElementById('themeQuickBtn').addEventListener('click',()=>{
  const keys=Object.keys(THEMES); const idx=keys.indexOf(appearanceTheme()||state.settings.theme);
  chooseTheme(keys[(idx+1)%keys.length]);
});
const modal=document.getElementById('modal');
function openModal(html, bind){
  document.getElementById('modalContent').innerHTML=html;
  modal.showModal();
  if(bind) bind();
}
function closeModal(){ modal.close(); }

function render(){
  if(currentView==='dashboard') renderDashboard();
  if(currentView==='clients') renderClients();
  if(currentView==='charges') renderCharges();
  if(currentView==='crm') renderCRM();
  if(currentView==='settings') renderSettings();
}
function renderDashboard(){
  const ref=monthRef();
  const monthCharges=activeContracts().map(({cl,c})=>{
    const n=new Date(); return chargeFor(cl,c,n.getFullYear(),n.getMonth());
  });
  const portfolio=state.clients.reduce((t,c)=>t+clientBalance(c),0);
  const toReceive=monthCharges.filter(x=>x.status!=='paid').reduce((t,x)=>t+x.remaining,0);
  const received=monthCharges.reduce((t,x)=>t+x.paid,0);
  const late=monthCharges.filter(x=>x.status==='late').reduce((t,x)=>t+x.remaining,0);
  const goal=Number(state.goals.monthlyReceipt)||0;
  const goalPct=goal?Math.min(100,(received/goal)*100):0;
  document.getElementById('view').innerHTML=`
    <section class="hero">
      <div class="label">Carteira ativa</div>
      <div class="big money">${brl(portfolio)}</div>
      <div class="sub">${state.clients.length} cliente(s) • ${activeContracts().length} contrato(s) vigente(s)</div>
      <div class="hero-row">
        <div class="hero-mini"><b>${brl(received)}</b><span>Recebido no mês</span></div>
        <div class="hero-mini"><b>${brl(toReceive)}</b><span>A receber</span></div>
      </div>
    </section>
    <div class="section-title"><h2>Resumo de ${esc(refLabel(ref))}</h2><small>Atualizado agora</small></div>
    <div class="grid">
      <div class="card metric"><div class="kicker">EM ATRASO</div><strong class="danger">${brl(late)}</strong><small>${monthCharges.filter(x=>x.status==='late').length} cobrança(s)</small></div>
      <div class="card metric"><div class="kicker">INADIMPLÊNCIA</div><strong>${delinquencyRate().toFixed(1)}%</strong><small>base recente</small></div>
      <div class="card metric"><div class="kicker">CLIENTES OURO+</div><strong>${state.clients.filter(c=>['ouro','diamante'].includes(c.level)).length}</strong><small>ouro e diamante</small></div>
      <div class="card metric"><div class="kicker">GARANTIAS</div><strong>${state.clients.reduce((t,c)=>t+(c.guarantees||[]).length,0)}</strong><small>bens cadastrados</small></div>
    </div>
    <div class="section-title"><h2>Meta mensal</h2><button class="small-btn" id="editGoalBtn">Editar</button></div>
    <div class="card">
      <div class="row space"><div><div class="title">${goal?brl(goal):'Sem meta definida'}</div><div class="muted">${goal?`${goalPct.toFixed(0)}% atingido`:'Defina uma meta de recebimento'}</div></div><div class="badge">${brl(received)}</div></div>
      <div class="progress" style="margin-top:12px"><i style="width:${goalPct}%"></i></div>
    </div>
  `;
  document.getElementById('editGoalBtn').onclick=openGoalModal;
  bindChargeButtons();
}
function syncNav(){
  document.querySelectorAll('.nav-btn').forEach(b=>b.classList.toggle('active',b.dataset.view===currentView));
}
function chargeItemHtml(x){
  return `<div class="list-item">
    <div class="row space">
      <div class="row">
        <div class="avatar">${esc(x.cl.name.slice(0,2).toUpperCase())}</div>
        <div><div class="title">${esc(x.cl.name)}</div><div class="muted">${x.due.toLocaleDateString('pt-BR')} • ref. ${esc(x.ref)}</div></div>
      </div>
      <span class="status ${x.status}">${x.status==='paid'?'PAGO':x.status==='canceled'?'ANULADO':x.status==='late'?'ATRASADO':'ABERTO'}</span>
    </div>
    <div class="row space charge-value-row" style="margin-top:11px;display:flex;flex-direction:column;align-items:stretch">
      <strong class="money" style="white-space:nowrap;overflow-wrap:normal;word-break:normal;flex-shrink:0">${brl(x.remaining)}</strong>
      <div class="inline-actions" style="margin:0">
        ${x.remaining>0?`<button class="small-btn pay-btn" data-c="${x.cl.id}" data-k="${x.c.id}" data-r="${x.ref}">Marcar pago</button>`:''}
        ${state.settings.googleCalendar?`<button class="small-btn cal-btn" data-c="${x.cl.id}" data-k="${x.c.id}" data-r="${x.ref}">Agenda</button>`:''}
      </div>
    </div>
  </div>`;
}
function bindChargeButtons(){
  document.querySelectorAll('.pay-btn').forEach(b=>b.onclick=()=>openPaymentModal(b.dataset.c,b.dataset.k,b.dataset.r));
  document.querySelectorAll('.cal-btn').forEach(b=>b.onclick=()=>openCalendar(b.dataset.c,b.dataset.k,b.dataset.r));
}
function renderClients(){
  const q=clientSearch.trim().toLowerCase();
  const filtered=state.clients.filter(c=>!q || [c.name,c.phone,c.address,c.level].join(' ').toLowerCase().includes(q));
  document.getElementById('view').innerHTML=`
    <input id="clientSearch" class="search" placeholder="Buscar cliente por nome, telefone..." value="${esc(clientSearch)}">
    <div class="section-title"><h2>Clientes</h2><small>${filtered.length} encontrado(s)</small></div>
    <div class="list">
      ${filtered.length?filtered.map(clientItemHtml).join(''):`<div class="empty card">Cadastre seu primeiro cliente.</div>`}
    </div>
    <button class="fab" id="addClientFab">+</button>`;
  document.getElementById('clientSearch').oninput=e=>{clientSearch=e.target.value;renderClients()};
  document.getElementById('addClientFab').onclick=()=>openClientModal();
  document.querySelectorAll('.client-open').forEach(b=>b.onclick=()=>openClientDetail(b.dataset.id));
}
function clientItemHtml(c){
  const bal=clientBalance(c), limit=Number(c.creditLimit)||0, avail=Math.max(0,limit-bal);
  return `<div class="list-item client-open" data-id="${c.id}">
    <div class="row space">
      <div class="row">
        <div class="avatar">${esc(c.name.slice(0,2).toUpperCase())}</div>
        <div><div class="title">${esc(c.name)}</div><div class="muted">${esc(c.phone||'Sem telefone')}</div></div>
      </div>
      <span class="level ${c.level}">${c.level}</span>
    </div>
    <div class="row space" style="margin-top:11px">
      <div><div class="muted">Saldo ativo</div><strong class="money">${brl(bal)}</strong></div>
      <div style="text-align:right"><div class="muted">Limite disponível</div><strong class="money">${brl(avail)}</strong></div>
    </div>
  </div>`;
}
function renderCharges(){
  const now=new Date();
  let charges=[];
  if(chargeFilter==='late'){
    charges=allChargesAround().filter(x=>x.status==='late');
  }else if(chargeFilter==='next'){
    const n=new Date(now.getFullYear(),now.getMonth()+1,1);
    charges=activeContracts().map(({cl,c})=>chargeFor(cl,c,n.getFullYear(),n.getMonth())).filter(x=>x.status!=='not_due');
  }else{
    charges=activeContracts().map(({cl,c})=>chargeFor(cl,c,now.getFullYear(),now.getMonth())).filter(x=>x.status!=='not_due');
  }
  document.getElementById('view').innerHTML=`
    <div class="tabs">
      <button class="tab ${chargeFilter==='month'?'active':''}" data-f="month">Este mês</button>
      <button class="tab ${chargeFilter==='late'?'active':''}" data-f="late">Atrasados</button>
      <button class="tab ${chargeFilter==='next'?'active':''}" data-f="next">Próximo mês</button>
    </div>
    <div class="section-title"><h2>Cobranças</h2><small>${charges.length} lançamento(s)</small></div>
    <div class="list">${charges.length?charges.map(chargeItemHtml).join(''):`<div class="empty card">Nenhuma cobrança nesta visão.</div>`}</div>
  `;
  document.querySelectorAll('.tab').forEach(t=>t.onclick=()=>{chargeFilter=t.dataset.f;renderCharges()});
  bindChargeButtons();
}
function renderCRM(){
  const events=state.clients.flatMap(c=>(c.interactions||[]).map(i=>({...i,client:c}))).sort((a,b)=>String(b.date).localeCompare(String(a.date)));
  const suggestions=state.clients.map(c=>{
    const contracts=c.contracts||[];
    const pays=contracts.flatMap(k=>k.payments||[]);
    const lateCount=contracts.reduce((n,k)=>n+(k.lateHistory||0),0);
    const score=Math.max(0,Math.min(100,50+pays.length*4-lateCount*8+(c.level==='prata'?8:c.level==='ouro'?16:c.level==='diamante'?20:0)));
    return {c,score};
  }).sort((a,b)=>b.score-a.score);
  document.getElementById('view').innerHTML=`
    <div class="section-title"><h2>Inteligência da carteira</h2><small>apoio à decisão</small></div>
    <div class="card note">O score abaixo usa apenas histórico operacional do próprio cadastro (pagamentos, relacionamento e nível definido por você). Ele não considera atributos pessoais sensíveis e não aprova crédito automaticamente.</div>
    <div class="section-title"><h2>Score interno</h2></div>
    <div class="list">${suggestions.length?suggestions.slice(0,8).map(x=>`
      <div class="list-item">
        <div class="row space"><div><div class="title">${esc(x.c.name)}</div><div class="muted">${x.c.level.toUpperCase()} • saldo ${brl(clientBalance(x.c))}</div></div><div class="badge">${x.score}/100</div></div>
        <div class="progress" style="margin-top:10px"><i style="width:${x.score}%"></i></div>
      </div>`).join(''):`<div class="empty card">Cadastre clientes para visualizar indicadores.</div>`}</div>
    <div class="section-title"><h2>Linha do tempo</h2></div>
    <div class="list">${events.length?events.slice(0,20).map(e=>`<div class="list-item"><div class="row space"><div><div class="title">${esc(e.client.name)}</div><div class="muted">${esc(e.type)} • ${new Date(e.date+'T12:00:00').toLocaleDateString('pt-BR')}</div></div></div><div class="note" style="margin-top:8px">${esc(e.note||'')}</div></div>`).join(''):`<div class="empty card">As interações dos clientes aparecerão aqui.</div>`}</div>
  `;
}
function renderSettings(){
  const currentTheme=appearanceTheme()||state.settings.theme;
  const th=THEMES[currentTheme]||THEMES.aurora;
  document.getElementById('view').innerHTML=`
    ${window.CREDIGESTOR_MULTITENANT?'<div class="section-title"><h2>Conta e organização</h2></div><div class="card"><button id="v26SettingsAccount" class="soft-btn" type="button">Minha conta, equipe e importar backup</button><p class="note">Gerencie seu acesso, a sincronização e o backup JSON.</p></div>':''}
    <div class="section-title"><h2>Personalização</h2><small>visual do aplicativo</small></div>
    <div class="card">
      <div class="field"><label>Nome do aplicativo</label><input id="appNameInput" value="${esc(state.settings.appName)}"></div>
      <div class="field"><label>Tema</label>
        <select id="themeSelect">${Object.entries(THEMES).map(([k,v])=>`<option value="${k}" ${k===currentTheme?'selected':''}>${v.name}</option>`).join('')}</select>
        <small class="muted">Tema salvo neste aparelho para sua conta.</small>
      </div>
      <div class="field" id="logoAppearance">
        <label for="logoColorInput">Cor da logomarca</label>
        <div class="logo-color-controls">
          <input id="logoColorInput" type="color" value="${/^#[0-9a-f]{6}$/i.test(state.settings.logoColor||'')?state.settings.logoColor:(getComputedStyle(document.documentElement).getPropertyValue('--accent').trim()||th.accent)}" aria-describedby="logoColorStatus">
          <output id="logoColorCode" class="logo-color-code" for="logoColorInput"></output>
          <button id="resetLogoColor" type="button" class="ghost-btn">Usar cor do tema</button>
        </div>
        <small id="logoColorStatus" class="muted" role="status"></small>
      </div>
      <div class="field"><label>Fonte</label>
        <select id="fontSelect">
          ${['"Segoe UI", Arial, sans-serif','Arial, sans-serif','Georgia, serif','Tahoma, sans-serif','Verdana, sans-serif','"Trebuchet MS", sans-serif','system-ui, sans-serif','Roboto, Arial, sans-serif','"Helvetica Neue", Arial, sans-serif','Cambria, Georgia, serif','Palatino, Georgia, serif','"Times New Roman", serif','"Courier New", monospace','Consolas, monospace'].map(f=>`<option value="${esc(f)}" ${f===state.settings.font?'selected':''}>${f.split(',')[0].replaceAll('"','')}</option>`).join('')}
        </select>
      </div>
      <div class="wallpaper-preview"></div>
      <div class="field"><label>Imagem de fundo personalizada</label><input id="wallpaperInput" type="file" accept="image/*"></div>
      ${state.settings.customWallpaper?`<button id="clearWallpaperBtn" class="ghost-btn" type="button">Remover imagem personalizada</button>`:''}
    </div>
    <div class="section-title"><h2>Integrações e alertas</h2></div>
    <div class="card">
      <div class="switch-row"><div><div class="title">Google Agenda</div><div class="muted">Exibe botão para adicionar vencimentos</div></div><button class="switch ${state.settings.googleCalendar?'on':''}" id="calendarSwitch" aria-label="Google Agenda"></button></div>
      <div class="switch-row"><div><div class="title">Notificações</div><div class="muted">Lembretes ao abrir o app</div></div><button class="switch ${state.settings.notifications?'on':''}" id="notificationSwitch" aria-label="Notificações"></button></div>
      <div class="rule-note">Regra de vencimento: o primeiro pagamento vence no dia-base do mês seguinte ao início do empréstimo e as demais cobranças seguem o mesmo dia-base; se o mês não possuir esse dia, usa o último dia do mês.</div>
    </div>
    <div class="section-title"><h2>Dados e backup</h2></div>
    <div class="card">
      <div class="actions" style="margin:0"><button id="exportBtn" class="soft-btn" type="button">Exportar backup</button><button id="importBtn" class="ghost-btn" type="button">Importar</button></div>
      <div class="note" style="margin-top:10px">Nesta primeira versão os dados ficam no aparelho/navegador. O próximo passo é migrar para banco em nuvem com login, sincronização e backup automático.</div>
    </div>
  `;
  document.getElementById('appNameInput').onchange=e=>{state.settings.appName=e.target.value.trim()||'CrediGestor';saveState()};
  const logoInput=document.getElementById('logoColorInput');
  const logoStatus=document.getElementById('logoColorStatus');
  function updateLogoControls(){
    document.getElementById('logoColorCode').textContent=logoInput.value.toUpperCase();
    logoStatus.textContent=state.settings.logoColor?'Cor personalizada.':'A logomarca acompanha a cor do tema.';
  }
  logoInput.oninput=()=>{document.documentElement.style.setProperty('--logo-color',logoInput.value);document.getElementById('logoColorCode').textContent=logoInput.value.toUpperCase();logoStatus.textContent='Prévia da cor personalizada.';};
  logoInput.onchange=()=>{const previous=state.settings.logoColor;state.settings.logoColor=logoInput.value;try{saveState();updateLogoControls();}catch(_){state.settings.logoColor=previous;applySettings();logoStatus.textContent='Não foi possível salvar a cor. Tente novamente.';}};
  document.getElementById('resetLogoColor').onclick=()=>{const previous=state.settings.logoColor;state.settings.logoColor='';try{saveState();renderSettings();}catch(_){state.settings.logoColor=previous;applySettings();logoStatus.textContent='Não foi possível salvar a cor. Tente novamente.';}};
  updateLogoControls();
  document.getElementById('themeSelect').onchange=e=>{chooseTheme(e.target.value);renderSettings();};
  document.getElementById('fontSelect').onchange=e=>{state.settings.font=e.target.value;saveState()};
  document.getElementById('calendarSwitch').onclick=()=>{state.settings.googleCalendar=!state.settings.googleCalendar;saveState();renderSettings()};
  document.getElementById('notificationSwitch').onclick=toggleNotifications;
  document.getElementById('exportBtn').onclick=exportBackup;
  document.getElementById('importBtn').onclick=()=>document.getElementById('importInput').click();
  const w=document.getElementById('wallpaperInput');
  w.onchange=()=>{
    const f=w.files[0]; if(!f)return;
    if(f.size>2_000_000){alert('Use uma imagem de até 2 MB nesta versão.');return}
    const r=new FileReader(); r.onload=()=>{const key=appearanceKey();if(key){appearanceCache.set(key,'');try{localStorage.removeItem(key);}catch(_){}}state.settings.customWallpaper=r.result;saveState();renderSettings()}; r.readAsDataURL(f);
  };
  const clear=document.getElementById('clearWallpaperBtn');
  if(clear) clear.onclick=()=>{state.settings.customWallpaper='';saveState();renderSettings()};
}
function openClientModal(existingId){
  const c=existingId?state.clients.find(x=>x.id===existingId):null;
  openModal(`
    <h2>${c?'Editar cliente':'Novo cliente'}</h2>
    <div class="field"><label>Nome</label><input id="fName" value="${esc(c?.name||'')}" required></div>
    <div class="two">
      <div class="field"><label>Nível</label><select id="fLevel">${['bronze','prata','ouro','diamante'].map(x=>`<option ${c?.level===x?'selected':''}>${x}</option>`).join('')}</select></div>
      <div class="field"><label>Limite de crédito</label><input id="fLimit" type="number" step="0.01" value="${c?.creditLimit||''}"></div>
    </div>
    <div class="field"><label>Telefone</label><input id="fPhone" value="${esc(c?.phone||'')}"></div>
    <div class="field"><label>Endereço</label><input id="fAddress" value="${esc(c?.address||'')}"></div>
    <div class="field"><label>Observações</label><textarea id="fNotes">${esc(c?.notes||'')}</textarea></div>
    <div class="actions"><button type="button" class="primary-btn" id="saveClientBtn">Salvar</button>${c?`<button type="button" class="danger-btn" id="deleteClientBtn">Excluir</button>`:''}</div>
  `,()=>{
    document.getElementById('saveClientBtn').onclick=()=>{
      const name=document.getElementById('fName').value.trim(); if(!name){alert('Informe o nome.');return}
      const obj=c||{id:uid('cl'),contracts:[],guarantees:[],interactions:[],createdAt:new Date().toISOString()};
      Object.assign(obj,{
        name,level:document.getElementById('fLevel').value,
        creditLimit:Number(document.getElementById('fLimit').value)||0,
        phone:document.getElementById('fPhone').value.trim(),
        address:document.getElementById('fAddress').value.trim(),
        notes:document.getElementById('fNotes').value.trim()
      });
      if(!c)state.clients.push(obj); saveState();closeModal();render();
    };
    if(c)document.getElementById('deleteClientBtn').onclick=()=>{
      if(confirm(`Excluir ${c.name} e todos os dados vinculados?`)){state.clients=state.clients.filter(x=>x.id!==c.id);saveState();closeModal();render()}
    };
  });
}
function openClientDetail(id){
  const c=state.clients.find(x=>x.id===id); if(!c)return;
  const bal=clientBalance(c), lim=Number(c.creditLimit)||0;
  openModal(`
    <div class="client-head">
      <div><span class="level ${c.level}">${c.level}</span><h2 style="margin-top:10px">${esc(c.name)}</h2><div class="muted">${esc(c.phone||'Sem telefone')} • ${esc(c.address||'Sem endereço')}</div></div>
      <button type="button" class="small-btn" id="editClientBtn">Editar</button>
    </div>
    <div class="grid" style="margin-top:16px">
      <div class="card metric"><div class="kicker">SALDO ATIVO</div><strong>${brl(bal)}</strong></div>
      <div class="card metric"><div class="kicker">LIMITE LIVRE</div><strong>${brl(Math.max(0,lim-bal))}</strong></div>
    </div>
    <div class="section-title"><h2>Contratos</h2><button type="button" class="small-btn" id="addContractBtn">+ Contrato</button></div>
    ${(c.contracts||[]).length?(c.contracts||[]).map(k=>contractHtml(c,k)).join(''):`<div class="empty card">Nenhum contrato cadastrado.</div>`}
    <div class="section-title"><h2>Garantias</h2><button type="button" class="small-btn" id="addGuaranteeBtn">+ Garantia</button></div>
    ${(c.guarantees||[]).length?(c.guarantees||[]).map(g=>`<div class="contract-card"><div class="row space"><div><div class="title">${esc(g.type)}</div><div class="muted">${esc(g.description||'')} • ${brl(g.estimatedValue)}</div></div><button type="button" class="small-btn edit-guarantee" data-id="${g.id}">Editar</button></div></div>`).join(''):`<div class="empty card">Nenhuma garantia cadastrada.</div>`}
    <div class="section-title"><h2>CRM / Interações</h2><button type="button" class="small-btn" id="addInteractionBtn">+ Registro</button></div>
    ${(c.interactions||[]).length?(c.interactions||[]).slice().sort((a,b)=>b.date.localeCompare(a.date)).slice(0,8).map(i=>`<div class="contract-card"><div class="row space"><div class="title">${esc(i.type)}</div><div class="muted">${new Date(i.date+'T12:00').toLocaleDateString('pt-BR')}</div></div><div class="note" style="margin-top:6px">${esc(i.note||'')}</div></div>`).join(''):`<div class="empty card">Sem interações registradas.</div>`}
  `,()=>{
    document.getElementById('editClientBtn').onclick=()=>{closeModal();openClientModal(c.id)};
    document.getElementById('addContractBtn').onclick=()=>{closeModal();openContractModal(c.id)};
    document.getElementById('addGuaranteeBtn').onclick=()=>{closeModal();openGuaranteeModal(c.id)};
    document.getElementById('addInteractionBtn').onclick=()=>{closeModal();openInteractionModal(c.id)};
    document.querySelectorAll('.edit-contract').forEach(b=>b.onclick=()=>{closeModal();openContractModal(c.id,b.dataset.id)});
    document.querySelectorAll('.move-contract').forEach(b=>b.onclick=()=>{closeModal();openMovementModal(c.id,b.dataset.id)});
    document.querySelectorAll('.edit-guarantee').forEach(b=>b.onclick=()=>{closeModal();openGuaranteeModal(c.id,b.dataset.id)});
  });
}
function contractHtml(c,k){
  return `<div class="contract-card">
    <div class="row space">
      <div><div class="title">${esc(k.title||'Contrato')}</div><div class="muted">Dia-base ${k.baseDueDay} • ${k.billingType==='amortization'?'Apenas amortização':k.billingType==='fixed'?'parcela fixa':`${k.interestRate}% a.m. sobre saldo`}</div></div>
      <span class="status ${k.active===false?'late':'paid'}">${k.active===false?'ENCERRADO':'ATIVO'}</span>
    </div>
    <div class="row space" style="margin-top:10px">
      <div><div class="muted">Saldo atual</div><strong>${brl(contractBalance(k))}</strong></div>
      <div style="text-align:right"><div class="muted">Cobrança atual</div><strong>${brl(monthlyDue(k))}</strong></div>
    </div>
    <div class="inline-actions"><button type="button" class="small-btn edit-contract" data-id="${k.id}">Editar</button><button type="button" class="small-btn move-contract" data-id="${k.id}">Acréscimo / amortização</button></div>
  </div>`;
}
function openContractModal(clientId, contractId){
  const c=state.clients.find(x=>x.id===clientId); const k=contractId?(c.contracts||[]).find(x=>x.id===contractId):null;
  openModal(`
    <h2>${k?'Editar contrato':'Novo contrato'}</h2>
    <div class="field"><label>Identificação</label><input id="kTitle" value="${esc(k?.title||'Contrato principal')}"></div>
    <div class="two">
      <div class="field"><label>Capital inicial</label><input id="kPrincipal" type="number" step="0.01" value="${k?.initialPrincipal||''}" ${k?'disabled':''}></div>
      <div class="field"><label>Dia-base do vencimento</label><input id="kDay" type="number" min="1" max="31" value="${k?.baseDueDay||1}"></div>
    </div>
    <div class="field"><label>Forma de cobrança</label><select id="kType"><option value="interest" ${!k||!['fixed','amortization'].includes(k.billingType)?'selected':''}>Juros mensais sobre o saldo</option><option value="fixed" ${k?.billingType==='fixed'?'selected':''}>Parcela fixa</option><option value="amortization" ${k?.billingType==='amortization'?'selected':''}>Apenas amortização</option></select></div>
    <div class="two">
      <div class="field"><label>Juros (% ao mês)</label><input id="kRate" type="number" step="0.01" value="${k?.interestRate||''}"></div>
      <div class="field"><label>Parcela fixa</label><input id="kFixed" type="number" step="0.01" value="${k?.fixedAmount||''}"></div>
    </div>
    <div class="two">
      <div class="field"><label>Início</label><input id="kStart" type="date" value="${k?.startDate||todayISO()}"></div>
      <div class="field"><label>Status</label><select id="kActive"><option value="1" ${k?.active!==false?'selected':''}>Ativo</option><option value="0" ${k?.active===false?'selected':''}>Encerrado</option></select></div>
    </div>
    <div class="rule-note">O dia-base nunca é perdido. Se o contrato for dia 31, fevereiro vence em 28/29 e setembro em 30, mas volta ao dia 31 nos meses que o possuem.</div>
    <div class="actions"><button type="button" class="primary-btn" id="saveContractBtn">Salvar contrato</button></div>
  `,()=>{
    const type=document.getElementById('kType'),rate=document.getElementById('kRate'),fixed=document.getElementById('kFixed');
    const refreshBilling=()=>{
      const only=type.value==='amortization';
      for(const input of [rate,fixed]){input.disabled=only;input.closest('.field').hidden=only;if(only)input.value='0';}
    };
    type.addEventListener('change',refreshBilling);refreshBilling();
    document.getElementById('saveContractBtn').onclick=()=>{
      const day=Math.max(1,Math.min(31,Number(document.getElementById('kDay').value)||1));
      const onlyAmortization=document.getElementById('kType').value==='amortization';
      if(k){
        reviseContract(k,{title:document.getElementById('kTitle').value.trim(),baseDueDay:day,billingType:document.getElementById('kType').value,interestRate:onlyAmortization?0:Number(document.getElementById('kRate').value)||0,fixedAmount:onlyAmortization?0:Number(document.getElementById('kFixed').value)||0,startDate:document.getElementById('kStart').value,active:document.getElementById('kActive').value==='1'});
      }else{
        const principal=Number(document.getElementById('kPrincipal').value)||0;
        c.contracts.push({id:uid('ct'),title:document.getElementById('kTitle').value.trim()||'Contrato',initialPrincipal:principal,baseDueDay:day,billingType:document.getElementById('kType').value,interestRate:onlyAmortization?0:Number(document.getElementById('kRate').value)||0,fixedAmount:onlyAmortization?0:Number(document.getElementById('kFixed').value)||0,startDate:document.getElementById('kStart').value,active:true,movements:[],payments:[],lateHistory:0,createdAt:new Date().toISOString()});
      }
      saveState();closeModal();openClientDetail(clientId);
    };
  });
}
function openMovementModal(clientId, contractId){
  const c=state.clients.find(x=>x.id===clientId); const k=c.contracts.find(x=>x.id===contractId);
  openModal(`
    <h2>Alterar saldo do contrato</h2>
    <div class="card"><div class="muted">Saldo atual</div><strong style="font-size:26px">${brl(contractBalance(k))}</strong></div>
    <div class="field"><label>Tipo</label><select id="mType"><option value="increase">Acréscimo / novo valor liberado</option><option value="amortization">Amortização do principal</option></select></div>
    <div class="field"><label>Valor</label><input id="mAmount" type="number" step="0.01"></div>
    <div class="field"><label>Data</label><input id="mDate" type="date" value="${todayISO()}"></div>
    <div class="field"><label>Observação</label><textarea id="mNote" placeholder="Ex.: cliente pediu mais R$ 500"></textarea></div>
    <div class="actions"><button type="button" class="primary-btn" id="saveMovementBtn">Registrar alteração</button></div>
    <div class="section-title"><h2>Histórico</h2></div>
    ${(k.movements||[]).length?k.movements.slice().reverse().map(m=>`<div class="contract-card"><div class="row space"><div class="title">${m.kind==='interest_capitalization'?'Juros incorporados ao capital':m.type==='increase'?'Acréscimo':'Amortização'}</div><strong>${m.type==='increase'?'+':'-'} ${brl(m.amount)}</strong></div><div class="muted">${new Date(m.date+'T12:00').toLocaleDateString('pt-BR')} • ${esc(m.note||'')}</div></div>`).join(''):`<div class="empty">Nenhuma alteração de principal.</div>`}
  `,()=>{
    document.getElementById('saveMovementBtn').onclick=()=>{
      const amount=Number(document.getElementById('mAmount').value)||0;if(amount<=0){alert('Informe um valor maior que zero.');return}
      const type=document.getElementById('mType').value;
      if(state.clients.find(x=>x.id===clientId)?.contracts?.find(x=>x.id===contractId)!==k){
        alert('O contrato foi atualizado em outro aparelho. Abra o contrato novamente.');
        return;
      }
      if(!confirm('Confirmar o reajuste de capital e anular o saldo das parcelas vencidas deste contrato?'))return;
      const previous=JSON.stringify(k);
      (k.movements??=[]).push({id:uid('mv'),type,interestFromNextDue:true,cancelsOverdue:true,amount,date:document.getElementById('mDate').value||todayISO(),note:document.getElementById('mNote').value.trim(),createdAt:new Date().toISOString()});
      try{saveState();}catch(error){
        Object.keys(k).forEach(key=>delete k[key]);
        Object.assign(k,JSON.parse(previous));
        return;
      }
      closeModal();openClientDetail(clientId);
    };
  });
}
function openGuaranteeModal(clientId, guaranteeId){
  const c=state.clients.find(x=>x.id===clientId); const g=guaranteeId?(c.guarantees||[]).find(x=>x.id===guaranteeId):null;
  openModal(`
    <h2>${g?'Editar garantia':'Nova garantia'}</h2>
    <div class="field"><label>Tipo do bem</label><select id="gType">${['Veículo','Terreno','Chácara','Joia','Eletrodoméstico','Eletroportátil','Outro'].map(x=>`<option ${g?.type===x?'selected':''}>${x}</option>`).join('')}</select></div>
    <div class="field"><label>Descrição / identificação</label><input id="gDesc" value="${esc(g?.description||'')}" placeholder="Ex.: Toyota Corolla 2016, placa..."></div>
    <div class="two"><div class="field"><label>Valor estimado</label><input id="gValue" type="number" step="0.01" value="${g?.estimatedValue||''}"></div><div class="field"><label>Status</label><select id="gStatus">${['Em garantia','Liberado','Substituído'].map(x=>`<option ${g?.status===x?'selected':''}>${x}</option>`).join('')}</select></div></div>
    <div class="field"><label>Observações / documentos</label><textarea id="gNotes">${esc(g?.notes||'')}</textarea></div>
    <div class="actions"><button type="button" class="primary-btn" id="saveGuaranteeBtn">Salvar</button></div>
  `,()=>{
    document.getElementById('saveGuaranteeBtn').onclick=()=>{
      const obj=g||{id:uid('ga'),createdAt:new Date().toISOString()};
      Object.assign(obj,{type:document.getElementById('gType').value,description:document.getElementById('gDesc').value.trim(),estimatedValue:Number(document.getElementById('gValue').value)||0,status:document.getElementById('gStatus').value,notes:document.getElementById('gNotes').value.trim()});
      if(!g)c.guarantees.push(obj);saveState();closeModal();openClientDetail(clientId);
    };
  });
}
function openInteractionModal(clientId){
  const c=state.clients.find(x=>x.id===clientId);
  openModal(`
    <h2>Novo registro de CRM</h2>
    <div class="field"><label>Tipo</label><select id="iType">${['Ligação','WhatsApp','Visita','Acordo','Renovação','Observação'].map(x=>`<option>${x}</option>`).join('')}</select></div>
    <div class="field"><label>Data</label><input id="iDate" type="date" value="${todayISO()}"></div>
    <div class="field"><label>Registro</label><textarea id="iNote"></textarea></div>
    <div class="actions"><button type="button" class="primary-btn" id="saveInteractionBtn">Salvar</button></div>
  `,()=>{
    document.getElementById('saveInteractionBtn').onclick=()=>{
      c.interactions.push({id:uid('in'),type:document.getElementById('iType').value,date:document.getElementById('iDate').value,note:document.getElementById('iNote').value.trim()});
      saveState();closeModal();openClientDetail(clientId);
    };
  });
}
function openPaymentModal(clientId, contractId, ref){
  const cl=state.clients.find(x=>x.id===clientId), c=cl.contracts.find(x=>x.id===contractId);
  const [y,m]=ref.split('-').map(Number), x=chargeFor(cl,c,y,m-1);
  openModal(`
    <h2>Registrar pagamento</h2>
    <div class="card"><div class="muted">${esc(cl.name)} • referência ${esc(ref)}</div><strong style="font-size:26px">${brl(x.remaining)}</strong><div class="muted">Vencimento ${x.due.toLocaleDateString('pt-BR')}</div></div>
    <div class="field"><label>Mês de referência</label><input id="pRef" value="${esc(ref)}" pattern="\\d{4}-\\d{2}"></div>
    <div class="field"><label>Valor pago</label><input id="pAmount" type="number" step="0.01" value="${x.amount.toFixed(2)}"></div>
    <div class="field"><label>Data do pagamento</label><input id="pDate" type="date" value="${todayISO()}"></div>
    <div class="field"><label>Observação</label><textarea id="pNote"></textarea></div>
    <div class="actions"><button type="button" class="primary-btn" id="savePaymentBtn">Confirmar pago</button></div>
  `,()=>{
    document.getElementById('savePaymentBtn').onclick=()=>{
      const pRef=document.getElementById('pRef').value.trim();
      const existing=getPayment(c,pRef);
      const obj={id:existing?.id||uid('py'),reference:pRef,amount:Number(document.getElementById('pAmount').value)||0,paidAt:document.getElementById('pDate').value,note:document.getElementById('pNote').value.trim()};
      if(existing)Object.assign(existing,obj);else c.payments.push(obj);
      saveState();closeModal();render();
    };
  });
}
function openGoalModal(){
  openModal(`
    <h2>Metas financeiras</h2>
    <div class="field"><label>Meta de recebimento mensal</label><input id="goalReceipt" type="number" step="0.01" value="${state.goals.monthlyReceipt||''}"></div>
    <div class="field"><label>Meta máxima de inadimplência (%)</label><input id="goalLate" type="number" step="0.1" value="${state.goals.maxDelinquency||10}"></div>
    <div class="actions"><button type="button" class="primary-btn" id="saveGoalBtn">Salvar metas</button></div>
  `,()=>{
    document.getElementById('saveGoalBtn').onclick=()=>{state.goals.monthlyReceipt=Number(document.getElementById('goalReceipt').value)||0;state.goals.maxDelinquency=Number(document.getElementById('goalLate').value)||0;saveState();closeModal();render()};
  });
}
function openCalendar(clientId, contractId, ref){
  const cl=state.clients.find(x=>x.id===clientId), c=cl.contracts.find(x=>x.id===contractId);
  const [y,m]=ref.split('-').map(Number), x=chargeFor(cl,c,y,m-1);
  const start=compactDate(x.due), end=compactDate(addDays(x.due,1));
  const title=encodeURIComponent(`Cobrança - ${cl.name}`);
  const details=encodeURIComponent(`Referência ${ref}. Valor: ${brl(x.amount)}. Contrato: ${c.title||'Contrato'}.`);
  const url=`https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${start}/${end}&details=${details}`;
  window.open(url,'_blank');
}
async function toggleNotifications(){
  if(!('Notification' in window)){alert('Este navegador não oferece notificações web.');return}
  if(!state.settings.notifications){
    const perm=await Notification.requestPermission();
    if(perm!=='granted'){alert('Permissão de notificação não concedida.');return}
    state.settings.notifications=true;
  }else state.settings.notifications=false;
  saveState();renderSettings();
}
function runDueNotifications(){
  if(!state.settings.notifications || !('Notification'in window) || Notification.permission!=='granted')return;
  const now=new Date(); now.setHours(12,0,0,0);
  const upcoming=allChargesAround().filter(x=>x.status!=='paid'&&x.status!=='canceled').filter(x=>{
    const diff=Math.round((x.due-now)/86400000); return state.settings.notifyDays.includes(diff);
  }).slice(0,5);
  upcoming.forEach(x=>new Notification(`${state.settings.appName}: cobrança ${x.cl.name}`,{body:`${brl(x.amount)} vence em ${x.due.toLocaleDateString('pt-BR')}.`}));
}
function exportBackup(){
  const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`credigestor-backup-${todayISO()}.json`;a.click();URL.revokeObjectURL(a.href);
}
document.getElementById('importInput').addEventListener('change',e=>{
  const f=e.target.files[0];if(!f)return;const r=new FileReader();
  r.onload=()=>{try{const data=JSON.parse(r.result);Object.keys(state).forEach(k=>delete state[k]);Object.assign(state,defaultState(),data);saveState();render();alert('Backup importado com sucesso.')}catch(err){alert('Arquivo de backup inválido.')}};r.readAsText(f);
});
if('serviceWorker' in navigator){window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));}
render();
setTimeout(runDueNotifications,800);

