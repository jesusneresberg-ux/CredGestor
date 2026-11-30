(function crediGestorV30(){
  'use strict';
  if(typeof state==='undefined'||typeof openModal!=='function')return;

  // IDs dos botões que devem ser removidos da aba Pagamentos
  const BUTTONS_TO_REMOVE=['v28EarlyClose','capManual','v29Adjust','v29ManualLate'];

  function removeAlterationButtons(){
    BUTTONS_TO_REMOVE.forEach(id=>{
      const btn=document.getElementById(id);
      if(btn)btn.remove();
    });
  }

  function openNewAlterationsTab(clientId,contractId){
    const cl=(state.clients||[]).find(x=>x.id===clientId);
    const k=cl?.contracts?.find(x=>x.id===contractId);
    if(!cl||!k)return;

    const isClosed=k.active===false||(typeof isPaidContract==='function'&&isPaidContract(k));
    const isAmortization=k.billingType==='amortization';

    let buttons='';

    // Botão Encerrar contrato (early-close)
    if(!isClosed&&typeof window.openEarlyCloseV28==='function'){
      buttons+=`<button type="button" class="v21-choice" id="v30EarlyClose">
        <span class="ico">🔚</span>
        <span><b>Encerrar contrato</b><small>Extrato com juros mensais. Registre o valor recebido; o restante abate o capital.</small></span>
      </button>`;
    }

    // Botão Incorporar juros ao capital (capitalization)
    if(!isClosed&&!isAmortization&&window.CrediGestorCapitalization&&typeof window.CrediGestorCapitalization.openManual==='function'){
      buttons+=`<button type="button" class="v21-choice" id="v30CapManual">
        <span class="ico">⤴</span>
        <span><b>Incorporar juros ao capital</b><small>Somar juros atrasados ao capital, escolhendo as cobranças.</small></span>
      </button>`;
    }

    // Botão Aumentar / diminuir valor (v29)
    if(!isClosed){
      buttons+=`<button type="button" class="v21-choice" id="v30Adjust">
        <span class="ico">↕</span>
        <span><b>Aumentar / diminuir valor</b><small>Acrescentar capital ou iniciar amortização.</small></span>
      </button>`;
    }

    // Botão Inserir juros de atraso (v29)
    if(!isClosed){
      buttons+=`<button type="button" class="v21-choice" id="v30ManualLate">
        <span class="ico">✎</span>
        <span><b>Inserir juros de atraso</b><small>Informar manualmente o valor e a referência da cobrança.</small></span>
      </button>`;
    }

    if(!buttons){
      alert('Nenhuma alteração disponível para este contrato.');
      return;
    }

    openModal(`<h2>Novas Alterações</h2>
      <div class="card"><div class="muted">${esc(cl.name)} • ${esc(k.loanCode||k.title||'Contrato')}</div></div>
      <div class="v21-choice-grid">${buttons}</div>
      <div class="rule-note">Escolha uma operação. Nenhuma alteração é feita antes da confirmação.</div>`,()=>{
      // Bind dos botões
      const earlyCloseBtn=document.getElementById('v30EarlyClose');
      if(earlyCloseBtn)earlyCloseBtn.onclick=()=>window.openEarlyCloseV28(clientId,contractId);

      const capManualBtn=document.getElementById('v30CapManual');
      if(capManualBtn)capManualBtn.onclick=()=>window.CrediGestorCapitalization.openManual(cl,k);

      const adjustBtn=document.getElementById('v30Adjust');
      if(adjustBtn)adjustBtn.onclick=()=>{
        // Define contexto para v29 abrindo o hub temporariamente
        if(window.CrediGestorOverdueV29&&typeof window.CrediGestorOverdueV29.hubContext==='function'){
          // Abre hub primeiro para criar contexto, depois dispara o botão original
          window.openPaymentsHubV21(clientId,contractId);
          setTimeout(()=>{
            const origBtn=document.getElementById('v29Adjust');
            if(origBtn)origBtn.click();
          },150);
        }
      };

      const manualLateBtn=document.getElementById('v30ManualLate');
      if(manualLateBtn)manualLateBtn.onclick=()=>{
        if(window.CrediGestorOverdueV29&&typeof window.CrediGestorOverdueV29.hubContext==='function'){
          window.openPaymentsHubV21(clientId,contractId);
          setTimeout(()=>{
            const origBtn=document.getElementById('v29ManualLate');
            if(origBtn)origBtn.click();
          },150);
        }
      };
    });
  }

  // Intercepta openPaymentsHubV21 para remover botões e adicionar botão da nova aba
  if(typeof window.openPaymentsHubV21==='function'){
    const originalHub=window.openPaymentsHubV21;
    window.openPaymentsHubV21=function(clientId,contractId,ref){
      const result=originalHub(clientId,contractId,ref);
      // Remove apenas botões de alterações (preserva v21Partial e outros botões legítimos)
      // Usa delay maior para garantir que o callback do openModal já inseriu todos os botões
      setTimeout(()=>{
        removeAlterationButtons();
        const grid=document.querySelector('#modalContent .v21-choice-grid');
        if(grid&&!document.getElementById('v30OpenAlterations')){
          const btn=document.createElement('button');
          btn.type='button';
          btn.className='v21-choice';
          btn.id='v30OpenAlterations';
          btn.innerHTML='<span class="ico">⚙</span><span><b>Novas Alterações</b><small>Encerrar, incorporar juros, ajustar valor e juros de atraso.</small></span>';
          btn.onclick=()=>openNewAlterationsTab(clientId,contractId);
          // Insere antes do último botão para manter ordem visual consistente
          const payoff=document.getElementById('v21Payoff');
          if(payoff&&payoff.nextSibling){
            grid.insertBefore(btn,payoff.nextSibling);
          }else{
            grid.append(btn);
          }
        }
      },120);
      return result;
    };
    if(typeof openPaymentModal!=='undefined')openPaymentModal=window.openPaymentsHubV21;
  }

  // Expõe função globalmente
  window.CrediGestorV30={openAlterations:openNewAlterationsTab};

})();