(function(){
  'use strict';

  function upcomingCharges(now){
    const today=ymd(now), currentMonth=now.getFullYear()*12+now.getMonth();
    const rows=[];
    const isUpcoming=charge=>charge.status==='open'&&charge.remaining>0&&ymd(charge.due)>=today;
    const byDate=(a,b)=>ymd(a.due).localeCompare(ymd(b.due))||a.ref.localeCompare(b.ref);

    for(const {cl,c} of activeContracts()){
      const candidates=(window.renegotiatedCharges?.(cl,c)||[]).filter(isUpcoming);
      const first=firstPaymentDate(c);
      const start=first?Math.max(currentMonth,first.getFullYear()*12+first.getMonth()):currentMonth;
      const end=start+(c.payments||[]).length+Object.keys(c.dueDateOverrides||{}).length+1;
      for(let month=start;month<=end;month++){
        const charge=chargeFor(cl,c,Math.floor(month/12),month%12);
        if(charge.renegotiated||!isUpcoming(charge))continue;
        candidates.push(charge);
        break;
      }
      if(candidates.length)rows.push(candidates.sort(byDate)[0]);
    }

    return rows.sort((a,b)=>ymd(a.due).localeCompare(ymd(b.due))
      ||a.cl.name.localeCompare(b.cl.name,'pt-BR')||a.ref.localeCompare(b.ref));
  }

  let expanded=false;

  function refreshNextDue(){
    if(currentView!=='dashboard')return;
    const view=document.getElementById('view');
    const portfolio=view?.querySelector(':scope > .hero, :scope > .desktop-dashboard-hero');
    if(!portfolio)return;
    let card=document.getElementById('nextDueHighlight');
    if(!card){
      card=document.createElement('section');
      card.id='nextDueHighlight';
      card.className='card next-due-highlight';
      card.setAttribute('aria-labelledby','nextDueToggle');
      card.innerHTML='<h2><button type="button" class="next-due-toggle" id="nextDueToggle" aria-controls="nextDuePanel">Próximos vencimentos<span aria-hidden="true"></span></button></h2>'
        +'<div id="nextDuePanel"></div>';
      const toggle=card.querySelector('#nextDueToggle'),panel=card.querySelector('#nextDuePanel');
      const updateVisibility=()=>{
        toggle.setAttribute('aria-expanded',String(expanded));
        panel.hidden=!expanded;
      };
      toggle.onclick=()=>{expanded=!expanded;updateVisibility();};
      updateVisibility();
      portfolio.after(card);
    }

    const now=new Date(), groups=new Map();
    for(const charge of upcomingCharges(now)){
      const day=ymd(charge.due);
      if(!groups.has(day))groups.set(day,[]);
      groups.get(day).push(charge);
    }

    const days=[...groups.entries()].slice(0,5);
    const html='<button type="button" class="small-btn" data-next-due-all>Ver cobranças</button>'
      +(days.length?days.map(([day,charges],index)=>
        '<div class="next-due-day'+(index===0?' next-due-first':'')+'"><h3><time datetime="'+day+'">'
        +charges[0].due.toLocaleDateString('pt-BR')+'</time>'
        +(day===ymd(now)?' · Vence hoje':index===0?' · Próximo vencimento':'')+'</h3>'
        +'<ul>'+charges.map(({cl,c,ref,remaining})=>'<li><div><strong>'+esc(cl.name)+'</strong>'
          +'<small>'+esc(c.loanCode||c.title||'Contrato')+' · ref. '+esc(ref)+'</small></div>'
          +'<div class="next-due-actions"><strong class="money">'+brl(remaining)+'</strong>'
          +'<button type="button" class="small-btn" data-next-due-client="'+esc(cl.id)
          +'" data-next-due-contract="'+esc(c.id)+'" data-next-due-ref="'+esc(ref)+'">Pagamentos</button></div></li>').join('')
        +'</ul></div>').join(''):'<p>Nenhuma cobrança em aberto a partir de hoje.</p>');

    const panel=card.querySelector('#nextDuePanel');
    if(panel.dataset.rendered===html)return;
    panel.innerHTML=html;
    panel.dataset.rendered=html;
    panel.querySelector('[data-next-due-all]').onclick=()=>document.querySelector('.nav-btn[data-view="charges"]').click();
    panel.querySelectorAll('[data-next-due-client]').forEach(button=>{
      button.onclick=()=>openPaymentModal(button.dataset.nextDueClient,button.dataset.nextDueContract,button.dataset.nextDueRef);
    });
  }

  const renderDashboardBeforeHighlight=renderDashboard;
  renderDashboard=function(){
    renderDashboardBeforeHighlight();
    refreshNextDue();
  };

  // Batch the multiple saves made by a single edit before the next paint.
  let pending=false, refreshing=false;
  const previousRender=render;
  render=function(){
    pending=false;
    refreshing=true;
    try{return previousRender.apply(this,arguments);}
    finally{refreshing=false;}
  };
  function refreshAfterSave(){
    if(pending||refreshing)return;
    pending=true;
    queueMicrotask(()=>{
      if(!pending)return;
      pending=false;
      const focused=document.activeElement;
      const inView=document.getElementById('view')?.contains(focused);
      const id=inView && focused.id;
      const selection=id && typeof focused.selectionStart==='number'
        ? [focused.selectionStart,focused.selectionEnd] : null;
      render();
      const replacement=id && document.getElementById(id);
      if(replacement && !focused.isConnected){
        replacement.focus({preventScroll:true});
        if(selection)replacement.setSelectionRange(...selection);
      }
    });
  }
  const saveStateBeforeHighlight=saveState;
  saveState=function(){
    const result=saveStateBeforeHighlight.apply(this,arguments);
    if(result!==false)refreshAfterSave();
    return result;
  };

  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden)refreshNextDue();
  });
  refreshNextDue();
})();
