(function crediGestorV30(){
  'use strict';
  if(typeof state==='undefined'||typeof openModal!=='function')return;

  // v75: "Alterações" fica FORA da aba Pagamentos, em um botão próprio ao lado de "💳 Pagamentos".
  const BUTTONS_TO_REMOVE=['v28EarlyClose','capManual','v29Adjust','v29ManualLate','v30OpenAlterations'];

  function removeAlterationButtons(){
    BUTTONS_TO_REMOVE.forEach(id=>document.getElementById(id)?.remove());
  }

  function findPair(clientId,contractId){
    const cl=(state.clients||[]).find(x=>x.id===clientId);
    const k=cl?.contracts?.find(x=>x.id===contractId);
    return cl&&k?{cl,k}:null;
  }
  function isClosedContract(k){
    return k.active===false||(typeof isPaidContract==='function'&&isPaidContract(k));
  }

  function openNewAlterationsTab(clientId,contractId,ref){
    const pair=findPair(clientId,contractId);if(!pair)return;
    const {cl,k}=pair;
    if(isClosedContract(k)){alert('Este contrato está encerrado.');return;}
    const isAmortization=k.billingType==='amortization';
    const v29=window.CrediGestorOverdueV29||{};

    let buttons='';
    if(typeof window.openEarlyCloseV28==='function'){
      buttons+=`<button type="button" class="v21-choice" id="v30EarlyClose">
        <span class="ico">🔚</span>
        <span><b>Encerrar contrato</b><small>Extrato com juros mensais. Registre o valor recebido; o restante abate o capital.</small></span>
      </button>`;
    }
    if(!isAmortization&&window.CrediGestorCapitalization&&typeof window.CrediGestorCapitalization.openManual==='function'){
      buttons+=`<button type="button" class="v21-choice" id="v30CapManual">
        <span class="ico">⤴</span>
        <span><b>Incorporar juros ao capital</b><small>Somar juros atrasados ao capital, escolhendo as cobranças.</small></span>
      </button>`;
    }
    if(typeof v29.openAdjustmentFor==='function'){
      buttons+=`<button type="button" class="v21-choice" id="v30Adjust">
        <span class="ico">↕</span>
        <span><b>Aumentar / diminuir valor</b><small>Acrescentar capital ou iniciar amortização.</small></span>
      </button>`;
    }
    if(typeof v29.openManualLateFor==='function'){
      buttons+=`<button type="button" class="v21-choice" id="v30ManualLate">
        <span class="ico">✎</span>
        <span><b>Inserir juros de atraso</b><small>Informar manualmente o valor e a referência da cobrança.</small></span>
      </button>`;
    }
    if(!buttons){alert('Nenhuma alteração disponível para este contrato.');return;}

    openModal(`<h2>Alterações</h2>
      <div class="card"><div class="muted">${esc(cl.name)} • ${esc(k.loanCode||k.title||'Contrato')}</div></div>
      <div class="v21-choice-grid v30-alt-grid">${buttons}</div>
      <div class="rule-note">Escolha uma operação. Nenhuma alteração é feita antes da confirmação.</div>`,()=>{
      const on=(id,fn)=>{const b=document.getElementById(id);if(b)b.onclick=fn;};
      on('v30EarlyClose',()=>window.openEarlyCloseV28(clientId,contractId));
      on('v30CapManual',()=>window.CrediGestorCapitalization.openManual(cl,k));
      on('v30Adjust',()=>v29.openAdjustmentFor(clientId,contractId,ref));
      on('v30ManualLate',()=>v29.openManualLateFor(clientId,contractId,ref));
    });
  }

  // Aba Pagamentos: só operações de pagamento.
  if(typeof window.openPaymentsHubV21==='function'){
    const originalHub=window.openPaymentsHubV21;
    window.openPaymentsHubV21=function(clientId,contractId,ref){
      const result=originalHub(clientId,contractId,ref);
      removeAlterationButtons();
      setTimeout(removeAlterationButtons,0);
      return result;
    };
    if(typeof openPaymentModal!=='undefined')openPaymentModal=window.openPaymentsHubV21;
  }

  // Cliente aberto no detalhe (para os cartões de contrato dentro dele).
  let detailClientId=null;
  if(typeof openClientDetail==='function'){
    const previous=openClientDetail;
    openClientDetail=function(id){detailClientId=id;const out=previous.apply(this,arguments);decorate();return out;};
  }

  function idsFor(btn){
    if(btn.dataset.v21Client&&btn.dataset.v21Loan)return {c:btn.dataset.v21Client,k:btn.dataset.v21Loan,ref:btn.dataset.v21Ref};
    const loanCard=btn.closest('.loan-card');
    const edit=loanCard?.querySelector('.edit-loan2');
    if(edit?.dataset.client&&edit.dataset.loan)return {c:edit.dataset.client,k:edit.dataset.loan};
    const contractCard=btn.closest('.contract-card');
    const editC=contractCard?.querySelector('.edit-contract');
    if(editC?.dataset.id&&detailClientId)return {c:detailClientId,k:editC.dataset.id};
    return null;
  }

  // Botão "⚙ Alterações" ao lado de cada "💳 Pagamentos".
  function decorate(){
    document.querySelectorAll('.v21-pay-btn').forEach(btn=>{
      if(btn.nextElementSibling?.classList.contains('v30-alt-btn'))return;
      const ids=idsFor(btn);if(!ids)return;
      const pair=findPair(ids.c,ids.k);if(!pair||isClosedContract(pair.k))return;
      const alt=document.createElement('button');
      alt.type='button';alt.className='small-btn v30-alt-btn';alt.textContent='⚙ Alterações';
      alt.title='Encerrar, incorporar juros, ajustar valor e juros de atraso';
      alt.onclick=e=>{e.preventDefault();e.stopPropagation();openNewAlterationsTab(ids.c,ids.k,ids.ref);};
      btn.after(alt);
    });
  }
  let timer=0;
  new MutationObserver(()=>{clearTimeout(timer);timer=setTimeout(decorate,30);})
    .observe(document.body,{childList:true,subtree:true});
  decorate();

  window.CrediGestorV30={openAlterations:openNewAlterationsTab,decorate};
})();
