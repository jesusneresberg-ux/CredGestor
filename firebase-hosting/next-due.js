(function(){
  'use strict';

  function nextDueCharges(now){
    const today=ymd(now), currentMonth=now.getFullYear()*12+now.getMonth();
    let nextDate='';
    let next=[];
    function consider(charge){
      if(charge.status!=='open'||!(charge.remaining>0))return;
      const date=ymd(charge.due);
      if(date<today)return;
      if(!nextDate||date<nextDate){
        nextDate=date;
        next=[];
      }
      if(date===nextDate)next.push(charge);
    }

    for(const {cl,c} of activeContracts()){
      for(const charge of window.renegotiatedCharges(cl,c))consider(charge);
      const first=firstPaymentDate(c);
      const start=first?Math.max(currentMonth,first.getFullYear()*12+first.getMonth()):currentMonth;
      // Pagamentos antecipados e datas renegociadas podem deslocar a próxima cobrança.
      const end=start+(c.payments||[]).length+Object.keys(c.dueDateOverrides||{}).length+1;
      for(let month=start;month<=end;month++){
        const charge=chargeFor(cl,c,Math.floor(month/12),month%12);
        // As referências renegociadas já foram avaliadas pela data efetiva.
        if(charge.renegotiated||charge.status!=='open'||ymd(charge.due)<today)continue;
        consider(charge);
        break;
      }
    }
    return next.sort((a,b)=>a.cl.name.localeCompare(b.cl.name,'pt-BR'));
  }

  function refreshNextDue(){
    if(currentView!=='dashboard')return;
    const view=document.getElementById('view');
    let card=document.getElementById('nextDueHighlight');
    if(!card){
      card=document.createElement('section');
      card.id='nextDueHighlight';
      card.className='card next-due-highlight';
      card.setAttribute('aria-labelledby','nextDueTitle');
      card.setAttribute('aria-live','polite');
      view.prepend(card);
    }

    const now=new Date(), charges=nextDueCharges(now);
    const due=charges[0]?.due;
    const title='<h2 id="nextDueTitle">Próximo vencimento</h2>';
    const content=due
      ? '<p><strong>'+due.toLocaleDateString('pt-BR')+'</strong>'+(ymd(due)===ymd(now)?' · Vence hoje':'')+'</p>'
        +'<ul>'+charges.map(({cl,c,remaining})=>'<li>'+esc(cl.name)
          +(c.loanCode||c.title?' · '+esc(c.loanCode||c.title):'')
          +' <strong class="money">'+brl(remaining)+'</strong></li>').join('')+'</ul>'
      : '<p>Nenhuma cobrança futura em aberto.</p>';
    const html=title+content;
    if(card.innerHTML!==html)card.innerHTML=html;
  }

  const renderDashboardBeforeHighlight=renderDashboard;
  renderDashboard=function(){
    renderDashboardBeforeHighlight();
    refreshNextDue();
  };

  const saveStateBeforeHighlight=saveState;
  saveState=function(){
    const result=saveStateBeforeHighlight.apply(this,arguments);
    if(result!==false)queueMicrotask(refreshNextDue);
    return result;
  };

  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden)refreshNextDue();
  });
  refreshNextDue();
})();
