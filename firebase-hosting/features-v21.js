// CrediGestor v21 — central de pagamentos, dashboard avançado, histórico completo e central de cobranças.
(function(){
  'use strict';

  const style=document.createElement('style');
  style.textContent=`
    .v21-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
    .v21-metric{padding:13px;border:1px solid var(--line);border-radius:17px;background:var(--surface,#fff)}
    .v21-metric span{display:block;font-size:10px;font-weight:850;color:var(--muted);letter-spacing:.04em;text-transform:uppercase}
    .v21-metric strong{display:block;margin-top:6px;font-size:18px;line-height:1.2}
    .v21-pay-btn{background:rgba(37,99,235,.11)!important;color:#1d4ed8!important;font-weight:850!important}
    .v21-choice-grid{display:grid;gap:9px;margin-top:12px}
    .v21-choice{width:100%;display:flex;align-items:center;gap:12px;text-align:left;border:1px solid var(--line);background:var(--surface,#fff);padding:13px;border-radius:16px;color:var(--text)}
    .v21-choice:hover{border-color:color-mix(in srgb,var(--accent) 55%,var(--line))}
    .v21-choice .ico{width:38px;height:38px;display:grid;place-items:center;border-radius:12px;background:rgba(37,99,235,.09);font-size:20px;flex:0 0 auto}
    .v21-choice b{display:block;font-size:13px}.v21-choice small{display:block;margin-top:2px;color:var(--muted);font-size:10px;line-height:1.35}
    .v21-summary{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}
    .v21-summary>div{padding:10px;border-radius:13px;background:rgba(148,163,184,.08)}
    .v21-summary small{display:block;color:var(--muted);font-size:9px}.v21-summary strong{display:block;margin-top:4px;font-size:14px}
    .v21-total{grid-column:1/-1;background:rgba(37,99,235,.08)!important}.v21-total strong{font-size:20px!important;color:var(--accent)}
    .v21-history{margin-top:14px}.v21-history-row{padding:10px 0;border-bottom:1px solid var(--line)}.v21-history-row:last-child{border-bottom:0}
    .v21-history-row .top{display:flex;align-items:center;justify-content:space-between;gap:8px}.v21-history-row .top b{font-size:12px}.v21-history-row .top span{font-size:10px;color:var(--muted)}
    .v21-history-row p{margin:4px 0 0;font-size:10px;color:var(--muted);line-height:1.4}
    .v21-section-card{margin-bottom:12px}.v21-section-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:12px 0 8px}
    .v21-section-head h3{font-size:14px;margin:0}.v21-count{font-size:10px;font-weight:850;padding:5px 8px;border-radius:999px;background:rgba(148,163,184,.12);color:var(--muted)}
    .v21-overdue details>summary{cursor:pointer;list-style:none;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px;border-radius:15px;background:rgba(220,38,38,.07);font-weight:850;color:var(--danger,#b42318)}
    .v21-overdue details>summary::-webkit-details-marker{display:none}.v21-overdue details[open]>summary{margin-bottom:8px}
    .v21-zero{font-weight:900;color:#15803d}
    @media(min-width:720px){.v21-grid{grid-template-columns:repeat(4,minmax(0,1fr))}.v21-choice-grid{grid-template-columns:repeat(3,1fr)}}
  `;
  document.head.appendChild(style);

  function nowDayV21(){const d=new Date();d.setHours(0,0,0,0);return d}
  function dateKeyV21(d){return ymd(d)}
  function fmtDateV21(v){
    if(v instanceof Date)return v.toLocaleDateString('pt-BR');
    const m=String(v||'').match(/^(\d{4})-(\d{2})-(\d{2})$/);return m?`${m[3]}/${m[2]}/${m[1]}`:(v||'—');
  }
  function normalizePhoneV21(phone=''){
    let d=String(phone||'').replace(/\D/g,'');if(d.startsWith('00'))d=d.slice(2);if(d&&!d.startsWith('55'))d='55'+d;return d;
  }
  function sendWhatsAppV21(cl,text,success='Registro realizado.'){
    if(!text.includes('Comprovante de Adiantamento')&&typeof window.prepareReceiptV25==='function')return window.prepareReceiptV25(cl,text,success);
    const phone=normalizePhoneV21(cl?.phone||'');
    if(phone.length<12){alert(`${success} Cadastre um telefone com DDD para ${cl?.name||'o cliente'} para enviar o comprovante.`);return false}
    const url=`https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
    if(navigator.userActivation&&!navigator.userActivation.isActive){
      openModal(`<h2>Comprovante pronto</h2><p>${esc(success)}</p><div class="actions"><a class="primary-btn" href="${esc(url)}" target="_blank" rel="noopener">Enviar pelo WhatsApp</a></div><p class="muted">O registro foi confirmado. Toque no botão para abrir o WhatsApp.</p>`);return true;
    }
    window.open(url,'_blank','noopener');return true;
  }
  function loanCodeV21(k){return k?.loanCode||k?.title||'EMPRÉSTIMO'}
  function firstDueV21(k){const d=typeof firstPaymentDate==='function'?firstPaymentDate(k):null;return d?ymd(d):''}
  function currentBalanceV21(k){try{return Math.max(0,Number(contractBalance(k))||0)}catch(_){return Math.max(0,Number(k?.currentPrincipal)||Number(k?.initialPrincipal)||0)}}
  function currentInterestV21(k){
    const bal=currentBalanceV21(k);if(bal<=0||k?.billingType==='amortization')return 0;
    if(k?.billingType==='interest')return Math.max(0,bal*(Number(k?.interestRate)||0)/100);
    const initial=Math.max(0,Number(k?.initialPrincipal)||0),summary=Math.max(0,Number(k?.summaryTotal)||0);
    if(initial>0&&summary>initial)return Math.max(0,(summary-initial)*(bal/initial));
    return Math.max(0,Number(k?.fixedAmount)||0);
  }
  function payoffQuoteV21(k){const principal=currentBalanceV21(k),interest=Math.max(0,Math.round((currentInterestV21(k)-paymentTotalForMonth(k,monthRef()))*100))/100;return {principal,interest,total:principal+interest}}
  function nextDueV21(k){
    const client=(state.clients||[]).find(cl=>(cl.contracts||[]).includes(k));
    const pending=client?pendingChargesV21(client,k):[];
    if(pending.length)return new Date(pending[0].due);
    const today=nowDayV21(),first=typeof firstPaymentDate==='function'?firstPaymentDate(k):null;
    const start=first?first.getFullYear()*12+first.getMonth():today.getFullYear()*12+today.getMonth();
    const end=Math.max(start,today.getFullYear()*12+today.getMonth())+(k.payments||[]).length+1;
    for(let month=start;month<=end;month++){
      const y=Math.floor(month/12),m=month%12,ref=`${y}-${String(m+1).padStart(2,'0')}`;
      const due=month===start&&first?new Date(first):dueDateFor(y,m,k.baseDueDay);
      if(client&&chargeFor(client,k,y,m).status==='canceled')continue;
      if(paymentTotalForMonth(k,ref)<monthlyDue(k,due))return due;
    }
    return first||dueDateFor(today.getFullYear(),today.getMonth(),k.baseDueDay);
  }
  function paymentReceiptV21(cl,k,p){
    if(typeof window.paymentReceiptV24==='function')return window.paymentReceiptV24(cl,k,p);
    return `✅ *Pagamento recebido*\n\n👤 Cliente: ${cl?.name||'Cliente'}\n💰 Valor pago: ${brl(p?.amount||0)}\n📅 Data: ${fmtDateV21(p?.paidAt)}\n📄 Contrato: ${loanCodeV21(k)}\n✅ Situação: Pago`;
  }
  function amortizationReceiptV21(cl,k,m){
    if(typeof window.amortizationReceiptV24==='function')return window.amortizationReceiptV24(cl,k,m);
    return `📉 *Amortização de Capital*\n\n👤 Cliente: ${cl?.name||'Cliente'}\n💰 Capital amortizado: ${brl(m?.amount||0)}\n📅 Data: ${fmtDateV21(m?.date)}\n📄 Contrato: ${loanCodeV21(k)}`;
  }
  function payoffReceiptV21(cl,k,p){
    if(typeof window.payoffReceiptV24==='function')return window.payoffReceiptV24(cl,k,p);
    return `🏦 *Quitação Total - ${loanCodeV21(k)}*\n\n👤 Cliente: ${cl?.name||'Cliente'}\n💵 Total pago: ${brl(p?.amount||0)}\n📅 Data: ${fmtDateV21(p?.paidAt)}\n✅ Status: *QUITADO*`;
  }

  function saveFinancialEventV21(cl,k,collection,eventId,previous){
    try{
      const owner=state.clients.find(x=>x.id===cl.id),canonical=owner?.contracts?.find(x=>x.id===k.id);
      if(canonical!==k)throw Error('O contrato foi atualizado. Abra o pagamento novamente para registrar a baixa.');
      saveState();
      if(!window.CREDIGESTOR_MULTITENANT){
        const saved=JSON.parse((typeof readWallet==='function'?readWallet():localStorage.getItem(DB_KEY))||'null'),stored=saved?.clients?.find(x=>x.id===cl.id)?.contracts?.find(x=>x.id===k.id);
        if(!stored||JSON.stringify(stored)!==JSON.stringify(k)||!stored[collection]?.some(x=>x.id===eventId))throw Error('A baixa não foi confirmada no armazenamento. Nenhum comprovante de pagamento será emitido.');
      }
      return true;
    }catch(error){Object.keys(k).forEach(key=>delete k[key]);Object.assign(k,previous);throw error;}
  }
  // Desconto é baixa de dívida, separado do dinheiro efetivamente recebido.
  const PaymentDiscount={
    read(prefix='v21'){return Number(document.getElementById(prefix+'Discount')?.value||0)},
    validate(value,limit){
      const n=Number(value),c=Math.round(n*100);
      if(!Number.isFinite(n)||n<0||Math.abs(n*100-c)>1e-7)throw Error('Informe um desconto válido, com até duas casas decimais.');
      if(c>=Math.round(limit*100)&&c>0)throw Error('O desconto deve ser menor que o saldo a pagar.');
      return c/100;
    },
    fields(prefix='v21'){return `<div class="field"><label for="${prefix}Discount">Desconto manual (R$)</label><input id="${prefix}Discount" type="number" min="0" step="0.01" inputmode="decimal" value="0"><small>Opcional. O desconto só será aplicado ao confirmar o pagamento.</small></div><div class="rule-note" id="${prefix}DiscountPreview" role="status"></div>`},
    receipt(p){return Number(p?.discountAmount)>0?`🏷️ Desconto concedido: ${brl(p.discountAmount)}\n`:''},
    bind(cl,k,partial=false){
      const discount=document.getElementById('v21Discount'),amount=document.getElementById(partial?'v21PartialAmount':'v21Amount'),ref=document.getElementById(partial?'v21PartialRef':'v21Ref'),date=document.getElementById('v21Date');
      let lastNet=null;
      const refresh=(reset=false)=>{
        const [y,m]=ref.value.split('-').map(Number),charge=y&&m?chargeFor(cl,k,y,m-1,date.value):null;
        const d=Number(discount.value),net=Math.max(0,Math.round(((charge?.remaining||0)-d)*100)/100);
        if(!partial&&(reset||lastNet!==null&&Math.round(Number(amount.value)*100)===Math.round(lastNet*100)))amount.value=net.toFixed(2);
        amount.max=net.toFixed(2);lastNet=net;
        document.getElementById('v21DiscountPreview').textContent=`Saldo antes do desconto: ${brl(charge?.remaining||0)} • Após desconto: ${brl(net)} • Restante após pagamento: ${brl(Math.max(0,net-(Number(amount.value)||0)))}`;
        if(partial)document.getElementById('v21PartialRemaining').textContent=brl(Math.max(0,Math.round((net-(Number(amount.value)||0))*100)/100));
      };
      discount.addEventListener('input',()=>refresh(!partial));amount.addEventListener('input',()=>refresh());
      ref.addEventListener('change',()=>refresh());date.addEventListener('change',()=>refresh());refresh();
    }
  };
  window.PaymentDiscount=PaymentDiscount;
  // Mês atrasado mais antigo (vencido e com saldo) do contrato, ou null.
  function oldestLateV21(cl,k){
    if(k.active===false||isPaidContract(k)||k.billingType==='amortization')return null;
    const first=typeof firstPaymentDate==='function'?firstPaymentDate(k):null;if(!first)return null;
    const today=new Date(),end=today.getFullYear()*12+today.getMonth();
    for(let i=first.getFullYear()*12+first.getMonth();i<=end;i++){const row=chargeFor(cl,k,Math.floor(i/12),i%12);if(row.status==='late'&&row.remaining>0)return row;}
    return null;
  }
  window.oldestLateCharge=oldestLateV21;
  function registerParcelV21(cl,k,ref,amount,paidAt,method,note,referenceDate,partial=false,attachment=null,paymentDetails={}){
    const paymentMeta=PaymentMethods.details(method,paymentDetails.paymentDetails);
    if(k.active===false){alert('Este empréstimo está encerrado.');return null}
    if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(ref)){alert('Informe um mês de referência válido.');return null}
    // Com parcela atrasada, a baixa vai para o mês atrasado mais antigo.
    const oldestLate=oldestLateV21(cl,k);if(oldestLate&&oldestLate.ref<ref){ref=oldestLate.ref;referenceDate='';}
    const [y,m]=ref.split('-').map(Number),charge=chargeFor(cl,k,y,m-1,paidAt);
    const cents=Math.round(Number(amount)*100),remainingCents=Math.round(charge.remaining*100);
    if(charge.status==='not_due'||charge.amount<=0){alert('Escolha um mês a partir do primeiro vencimento do empréstimo.');return null}
    if(!Number.isFinite(cents)||cents<=0){alert('Informe um valor maior que zero.');return null}
    if(cents>remainingCents||remainingCents===0){alert(`O saldo restante deste mês é ${brl(charge.remaining)}. Informe um valor até esse saldo.`);return null}
    const discountAmount=PaymentDiscount.validate(paymentDetails.discountAmount??0,charge.remaining),discountCents=Math.round(discountAmount*100);
    if(cents+discountCents>remainingCents){alert('Valor recebido mais desconto ultrapassam o saldo deste mês.');return null}
    const remainingForMonth=(remainingCents-cents-discountCents)/100;
    const previous=JSON.parse(JSON.stringify(k));
    const payment={...paymentMeta,lateInterestAccrued:charge.lateInterest||0,lateInterestDays:charge.lateDays||0,referenceDate:referenceDate||ymd(charge.originalDue||charge.due),id:uid('py'),reference:ref,amount:cents/100,discountAmount,settledAmount:(cents+discountCents)/100,paidAt,method,note,status:remainingForMonth>0?'partial':'paid',type:partial||remainingForMonth>0?'partial':'installment',monthTotal:charge.amount,paidForMonthAfter:(Math.round(charge.paid*100)+cents+discountCents)/100,remainingForMonth,createdAt:new Date().toISOString()};
    payment.dueDateAtPayment=ymd(charge.due);
    if(attachment)payment.receivedReceipt=attachment;
    k.payments=k.payments||[];k.payments.push(payment);k.updatedAt=new Date().toISOString();saveFinancialEventV21(cl,k,'payments',payment.id,previous);return payment;
  }

  function advanceReceiptV21(cl,k,p){
    return `🧾 *Comprovante de Adiantamento*\n\n👤 Cliente: ${cl.name}\n📄 Empréstimo: ${loanCodeV21(k)}\n🗓️ Mês de referência: ${p.reference}\n📅 Data: ${fmtDateV21(p.paidAt)}\n${PaymentMethods.receipt(p)}${PaymentDiscount.receipt(p)}💰 Adiantamento recebido: ${brl(p.amount)}\n${(k.payments||[]).some(x=>x.reference===p.reference&&x.discountAmount>0)?'✅ Total baixado no mês (pagamentos + descontos)':'✅ Total pago no mês'}: ${brl(p.paidForMonthAfter)}\n\n📌 *RESTANTE PARA QUITAR O MÊS: ${brl(p.remainingForMonth)}*\n${p.remainingForMonth>0?'⏳ Mês ainda não quitado.':'✅ Mês quitado.'}`;
  }

  function showAdvanceReceiptV21(cl,k,p){
    const text=advanceReceiptV21(cl,k,p),phone=normalizePhoneV21(cl.phone);
    openModal(`<h2>Comprovante de adiantamento</h2><div class="card"><div class="muted">Restante para quitar o mês ${esc(p.reference)}</div><strong style="font-size:26px;color:var(--accent)">${brl(p.remainingForMonth)}</strong></div><div class="field"><label>Comprovante resumido</label><textarea id="v21AdvanceReceipt" readonly style="min-height:260px">${esc(text)}</textarea></div><div class="actions"><button type="button" class="primary-btn" id="v21SendAdvance" ${phone.length<12?'disabled':''}>Enviar pelo WhatsApp</button><button type="button" class="soft-btn" id="v21CopyAdvance">Copiar comprovante</button></div>${phone.length<12?'<div class="rule-note">Cadastre o telefone do cliente com DDD para enviar pelo WhatsApp. O pagamento já está salvo e o comprovante pode ser copiado.</div>':''}`,()=>{
      document.getElementById('v21SendAdvance').onclick=()=>sendWhatsAppV21(cl,text);
      document.getElementById('v21CopyAdvance').onclick=async()=>{try{await navigator.clipboard.writeText(text)}catch(_){const el=document.getElementById('v21AdvanceReceipt');el.select();document.execCommand('copy')}};
    });
    if(phone.length>=12)sendWhatsAppV21(cl,text);
  }

  function openPartialV21(clientId,contractId,ref){
    const cl=state.clients.find(x=>x.id===clientId),k=cl?.contracts?.find(x=>x.id===contractId);if(!k)return;
    openModal(`<h2>Pagamento parcial</h2><div class="muted">${esc(cl.name)} • ${esc(loanCodeV21(k))}</div><div class="field"><label>Mês de referência</label><input id="v21PartialRef" type="month" value="${esc(ref)}"></div><div class="card"><div class="muted" id="v21PartialDue"></div><div class="v21-summary"><div><small>Valor do mês</small><strong id="v21PartialTotal"></strong></div><div><small>Já pago neste mês</small><strong id="v21PartialPaid"></strong></div><div class="v21-total"><small>Restante após este adiantamento</small><strong id="v21PartialRemaining"></strong></div></div></div><div class="field"><label>Valor deste adiantamento</label><input id="v21PartialAmount" type="number" step="0.01" min="0.01" inputmode="decimal"></div>${PaymentDiscount.fields()}${basePaymentFieldsV21({paidAt:ymd(new Date())},true)}<div class="actions"><button type="button" class="primary-btn" id="v21ConfirmPartial">Registrar e enviar adiantamento</button><button type="button" class="soft-btn" id="v21Back">Voltar</button></div><div class="rule-note">O adiantamento é somado aos pagamentos do mês escolhido. Disponível antes ou depois do vencimento.</div>`,()=>{
      PaymentMethods.bind('v21',()=>switchToAmortizationV21(clientId,contractId,month.value||ref,'v21PartialAmount'));
      const month=document.getElementById('v21PartialRef'),amount=document.getElementById('v21PartialAmount');
      function refresh(){
        const valid=/^\d{4}-(0[1-9]|1[0-2])$/.test(month.value),[y,m]=month.value.split('-').map(Number),charge=valid?chargeFor(cl,k,y,m-1,document.getElementById('v21Date')?.value):null;
        document.getElementById('v21PartialDue').textContent=charge?`Vencimento ${charge.due.toLocaleDateString('pt-BR')}`:'Selecione o mês da cobrança.';
        document.getElementById('v21PartialTotal').textContent=brl(charge?.amount);
        document.getElementById('v21PartialPaid').textContent=brl(charge?.paid);
        document.getElementById('v21PartialRemaining').textContent=brl(Math.max(0,Math.round(((charge?.remaining||0)-(Number(amount.value)||0))*100)/100));
        amount.max=String(charge?.remaining||0);
      }
      month.oninput=refresh;month.onchange=refresh;amount.oninput=refresh;document.getElementById('v21Date').onchange=refresh;refresh();PaymentDiscount.bind(cl,k,true);
      document.getElementById('v21Back').onclick=()=>openPaymentsHubV21(clientId,contractId,month.value||ref);
      document.getElementById('v21ConfirmPartial').onclick=async e=>{
        const button=e.currentTarget;if(button.disabled)return;button.disabled=true;try{
        const p=registerParcelV21(cl,k,month.value,Number(amount.value),document.getElementById('v21Date').value||ymd(new Date()),document.getElementById('v21Method').value,document.getElementById('v21Note').value.trim(),undefined,true,null,{...PaymentMethods.read('v21'),discountAmount:PaymentDiscount.read()});
        if(!p)return;if(window.CREDIGESTOR_MULTITENANT)await window.CrediGestorCloud.flush();else if(window.CREDIGESTOR_WALLET_SESSION?.wallet?.durable()===false)await window.CREDIGESTOR_WALLET_SESSION.wallet.settled();closeModal();render();showAdvanceReceiptV21(cl,k,p);
        }catch(error){alert(error.message);}finally{button.disabled=false;}
      };
    });
  }
  function registerAmortizationV21(cl,k,amount,date,note,method,paymentDetails={}){
    const paymentMeta=PaymentMethods.details(method,paymentDetails.paymentDetails);
    const before=currentBalanceV21(k);if(!Number.isFinite(amount)||amount<=0||amount>=before)return null;const after=Math.max(0,Math.round((before-amount)*100)/100),previous=JSON.parse(JSON.stringify(k));
    const movement={...paymentMeta,method,id:uid('mv'),type:'amortization',interestFromNextDue:true,cancelsOverdue:true,amount,date,note:note||'Amortização de capital',balanceBefore:before,balanceAfter:after,createdAt:new Date().toISOString()};
    k.movements=k.movements||[];k.movements.push(movement);k.currentPrincipal=after;k.lastBalanceUpdate=date;k.updatedAt=new Date().toISOString();saveFinancialEventV21(cl,k,'movements',movement.id,previous);return movement;
  }
  function settleTotalV21(cl,k,paidAt,method,note,paymentDetails={}){
    const paymentMeta=PaymentMethods.details(method,paymentDetails.paymentDetails);
    if(k.active===false||isPaidContract(k))return null;
    const q=payoffQuoteV21(k),ref=String(monthRef());if(q.total<=0)return null;const previous=JSON.parse(JSON.stringify(k));
    const payment={...paymentMeta,id:uid('py'),reference:ref,amount:q.total,principalAmount:q.principal,interestAmount:q.interest,paidAt,method,note,status:'paid',type:'payoff',payoff:true,createdAt:new Date().toISOString()};
    k.payments=k.payments||[];k.payments.push(payment);
    if(q.principal>0){k.movements=k.movements||[];k.movements.push({...paymentMeta,method,id:uid('mv'),type:'amortization',amount:q.principal,date:paidAt,note:'Quitação total do capital',balanceBefore:q.principal,balanceAfter:0,payoff:true,createdAt:new Date().toISOString()})}
    const firstDue=firstDueV21(k);
    k.currentPrincipal=0;k.active=false;k.status='paid';k.loanStatus='paid';k.closed=true;k.closedAt=paidAt;k.paidOffAt=paidAt;k.paidOffEarly=!!firstDue&&paidAt<firstDue;k.closedReason=k.paidOffEarly?'Quitação antecipada — capital + juros':'Quitação total — capital + juros';k.lastBalanceUpdate=paidAt;k.nextDueDate='';k.notificationsDisabled=true;k.updatedAt=new Date().toISOString();
    saveFinancialEventV21(cl,k,'payments',payment.id,previous);return payment;
  }
  window.settleTotalV21=settleTotalV21;

  function basePaymentFieldsV21(existing={},allowAmortization=false){
    return `<div class="field"><label>Data</label><input id="v21Date" type="date" value="${esc(existing.paidAt||todayISO())}"></div>${PaymentMethods.fields('v21',existing,allowAmortization)}<div class="field"><label>Observação</label><textarea id="v21Note">${esc(existing.note||'')}</textarea></div>`;
  }
  function pendingChargesV21(cl,k){
    const first=firstPaymentDate(k)||new Date(),today=nowDayV21(),start=first.getFullYear()*12+first.getMonth(),end=Math.max(start,today.getFullYear()*12+today.getMonth())+1;
    const refs=new Set(Object.keys(k.dueDateOverrides||{}));
    for(let index=start;index<=end;index++)refs.add(`${Math.floor(index/12)}-${String(index%12+1).padStart(2,'0')}`);
    return [...refs].map(ref=>{const [y,m]=ref.split('-').map(Number);return chargeFor(cl,k,y,m-1)}).filter(x=>x.remaining>0&&x.status!=='not_due').sort((a,b)=>a.due-b.due||a.ref.localeCompare(b.ref));
  }
  window.collectionPayoffQuote=payoffQuoteV21;
  window.pendingCollectionCharges=pendingChargesV21;
  function openPaymentsHubV21(clientId,contractId,ref){
    const cl=(state.clients||[]).find(x=>x.id===clientId),k=(cl?.contracts||[]).find(x=>x.id===contractId);if(!cl||!k)return;
    const pending=pendingChargesV21(cl,k),late=pending.find(x=>x.status==='late'),useRef=late&&(!ref||String(ref)>late.ref)?late.ref:String(ref||pending[0]?.ref||monthRef()),[y,m]=useRef.split('-').map(Number),charge=chargeFor(cl,k,y,m-1),existing=getPayment(k,useRef),q=payoffQuoteV21(k);
    openModal(`<h2>Pagamentos</h2><div class="card"><div class="muted">${esc(cl.name)} • ${esc(loanCodeV21(k))}</div><div class="v21-summary"><div><small>Capital atual</small><strong>${brl(q.principal)}</strong></div><div><small>Juros atuais</small><strong>${brl(q.interest)}</strong></div><div class="v21-total"><small>Quitação capital + juros</small><strong>${brl(q.total)}</strong></div></div></div><div class="v21-choice-grid"><button type="button" class="v21-choice" id="v21Parcel"><span class="ico">💵</span><span><b>Pagar Parcela</b><small>Registrar a cobrança do mês e gerar comprovante.</small></span></button><button type="button" class="v21-choice" id="v21Amortize"><span class="ico">📉</span><span><b>Apenas amortização</b><small>Reduzir o principal e recalcular os juros futuros.</small></span></button><button type="button" class="v21-choice" id="v21Payoff"><span class="ico">✅</span><span><b>Quitar Capital + Juros</b><small>Receber tudo, zerar o saldo e encerrar o contrato.</small></span></button></div><div class="rule-note">Escolha uma opção. Nenhuma baixa é feita antes da confirmação final.</div>`,()=>{
      const select=document.createElement('div');select.className='field';select.innerHTML=`<label>Cobrança a pagar (mesma referência da aba Cobranças)</label><select id="v21ChargeRef">${(late?pending.filter(x=>x.ref<=late.ref):pending.some(x=>x.ref===useRef)?pending:[charge,...pending]).map(x=>`<option value="${esc(x.ref)}" ${x.ref===useRef?'selected':''}>${esc(x.ref)} · vencimento ${x.due.toLocaleDateString('pt-BR')} · restante ${brl(x.remaining)}</option>`).join('')}</select><small>${late?`Há parcela atrasada: o pagamento baixa primeiro ${esc(late.ref)}, mesmo pago depois do vencimento.`:'O pagamento baixa somente esta referência. Outros meses em aberto continuam em Cobranças.'}</small>`;
      document.querySelector('.v21-choice-grid').before(select);
      document.getElementById('v21ChargeRef').onchange=e=>openPaymentsHubV21(clientId,contractId,e.target.value);
      document.getElementById('v21Parcel').onclick=()=>openParcelV21(clientId,contractId,useRef,existing,charge);
      document.getElementById('v21Parcel').insertAdjacentHTML('afterend','<button type="button" class="v21-choice" id="v21Partial"><span class="ico">🧾</span><span><b>Pagamento parcial</b><small>Registrar adiantamento e enviar o saldo restante para quitar o mês.</small></span></button>');
      document.getElementById('v21Partial').onclick=()=>openPartialV21(clientId,contractId,useRef);
      document.getElementById('v21Amortize').onclick=()=>openAmortizeV21(clientId,contractId,useRef);
      if(k.billingType==='amortization'){select.hidden=true;document.getElementById('v21Parcel').style.display='none';document.getElementById('v21Partial').style.display='none';}
      document.getElementById('v21Payoff').onclick=()=>openPayoffV21(clientId,contractId,useRef);
    });
  }
  window.registerReceivedPayment=registerParcelV21;
  window.openPaymentsHubV21=openPaymentsHubV21;
  openPaymentModal=openPaymentsHubV21;

  function openParcelV21(clientId,contractId,ref,existing,charge){
    const cl=state.clients.find(x=>x.id===clientId),k=(cl?.contracts||[]).find(x=>x.id===contractId);if(!cl||!k)return;
    openModal(`<h2>Pagar Parcela</h2><div class="card"><div class="muted">Referência ${esc(ref)} • vencimento ${charge.due.toLocaleDateString('pt-BR')}</div><strong style="font-size:26px">${brl(charge.remaining)}</strong><div class="muted">Restante para quitar o mês • já pago: ${brl(charge.paid)}</div></div><div class="field"><label>Mês de referência</label><input id="v21Ref" value="${esc(ref)}" pattern="\\d{4}-\\d{2}"></div><div class="field" id="v27ReferenceField" hidden><label>Data de referência da cobrança em atraso (vencimento original)</label><input id="v27ReferenceDate" type="date" required value="${esc(existing?.referenceDate||[(charge.originalDue||charge.due).getFullYear(),String((charge.originalDue||charge.due).getMonth()+1).padStart(2,'0'),String((charge.originalDue||charge.due).getDate()).padStart(2,'0')].join('-'))}" ${existing?.referenceDate?'readonly':''}><small>Preservada no pagamento mesmo após atraso ou renegociação.</small></div><div class="field"><label>Valor pago</label><input id="v21Amount" type="number" step="0.01" min="0.01" value="${Number(charge.remaining).toFixed(2)}"></div>${PaymentDiscount.fields()}${basePaymentFieldsV21({},true)}<div class="actions"><button type="button" class="primary-btn" id="v21ConfirmParcel">Confirmar e enviar comprovante</button><button type="button" class="soft-btn" id="v21Back">Voltar</button></div>`,()=>{
      PaymentMethods.bind('v21',()=>switchToAmortizationV21(clientId,contractId,ref,'v21Amount'));
      document.getElementById('v21Back').onclick=()=>openPaymentsHubV21(clientId,contractId,ref);
      PaymentDiscount.bind(cl,k);
      const referenceField=document.getElementById('v27ReferenceField'),paidDateField=document.getElementById('v21Date'),referenceDateField=document.getElementById('v27ReferenceDate');function showLateReference(){const refValue=document.getElementById('v21Ref').value;const parts=refValue.split('-').map(Number);const actual=parts[0]&&parts[1]?chargeFor(cl,k,parts[0],parts[1]-1):null;referenceField.hidden=!(actual&&paidDateField.value>ymd(actual.due));}paidDateField.addEventListener('change',showLateReference);referenceDateField.addEventListener('change',showLateReference);showLateReference();
      document.getElementById('v21ConfirmParcel').onclick=async e=>{const button=e.currentTarget;if(button.disabled)return;button.disabled=true;button.textContent='Salvando pagamento…';try{const amount=Number(document.getElementById('v21Amount').value)||0;if(amount<=0){alert('Informe um valor maior que zero.');return}const input={reference:document.getElementById('v21Ref').value.trim()||ref,amount,paidAt:document.getElementById('v21Date').value||todayISO(),method:document.getElementById('v21Method').value||'PIX',note:document.getElementById('v21Note').value.trim()};input.referenceDate=document.getElementById('v27ReferenceDate').value;if(!input.referenceDate){alert('Informe a data de referência da cobrança.');return}const p=registerParcelV21(cl,k,input.reference,input.amount,input.paidAt,input.method,input.note,input.referenceDate,false,null,{...PaymentMethods.read('v21'),discountAmount:PaymentDiscount.read()});if(!p)return;if(window.CREDIGESTOR_MULTITENANT)await window.CrediGestorCloud.flush();else if(window.CREDIGESTOR_WALLET_SESSION?.wallet?.durable()===false)await window.CREDIGESTOR_WALLET_SESSION.wallet.settled();closeModal();render();if(p.remainingForMonth>0)showAdvanceReceiptV21(cl,k,p);else sendWhatsAppV21(cl,paymentReceiptV21(cl,k,p),'Pagamento registrado.');}catch(e){alert(e.message);}finally{button.disabled=false;button.textContent='Confirmar e enviar comprovante';}};
    });
  }
  function switchToAmortizationV21(clientId,contractId,ref,amountId,prefix='v21'){
    const amount=document.getElementById(amountId)?.value||'',date=document.getElementById(prefix+'Date')?.value,note=document.getElementById(prefix+'Note')?.value||'';
    openAmortizeV21(clientId,contractId,ref);
    const input=document.getElementById('v21Amount');if(!input)return;
    input.value=amount;input.dispatchEvent(new Event('input'));
    if(date)document.getElementById('v21Date').value=date;
    document.getElementById('v21Note').value=note;
  }
  window.switchToAmortizationV21=switchToAmortizationV21;
  function openAmortizeV21(clientId,contractId,ref){
    const cl=state.clients.find(x=>x.id===clientId),k=(cl?.contracts||[]).find(x=>x.id===contractId);if(!cl||!k)return;const before=currentBalanceV21(k);
    openModal(`<h2>Apenas amortização</h2><div class="card"><div class="muted">Capital antes da amortização</div><strong style="font-size:26px">${brl(before)}</strong><div class="muted" style="margin-top:4px">Juros atuais: ${brl(currentInterestV21(k))}</div></div><div class="field"><label>Valor a amortizar</label><input id="v21Amount" type="number" step="0.01" min="0.01" max="${Math.max(0,before-0.01).toFixed(2)}"></div><div class="card"><div class="muted">Novo capital</div><strong id="v21NewBalance" style="font-size:24px">${brl(before)}</strong><div class="muted" id="v21NewInterest">Novos juros: ${brl(currentInterestV21(k))}</div></div>${basePaymentFieldsV21()}<div class="actions"><button type="button" class="primary-btn" id="v21ConfirmAmort">Confirmar amortização</button><button type="button" class="soft-btn" id="v21Back">Voltar</button></div><div class="rule-note">Todo o valor recebido será destinado apenas à amortização do capital, sem registrar pagamento de juros. Os juros sobre o novo saldo valem a partir do primeiro vencimento após a data da amortização. Ao confirmar, o saldo das parcelas vencidas deste contrato será anulado. Para baixar a parcela, use Pagar Parcela.</div>`,()=>{
      PaymentMethods.bind('v21');
      const amount=document.getElementById('v21Amount'),newBal=document.getElementById('v21NewBalance'),newInt=document.getElementById('v21NewInterest');
      amount.oninput=()=>{const a=Math.max(0,Number(amount.value)||0),b=Math.max(0,before-a),i=k.billingType==='interest'?b*(Number(k.interestRate)||0)/100:currentInterestV21({...k,currentPrincipal:b,initialPrincipal:b,movements:[]});newBal.textContent=brl(b);newInt.textContent=`Novos juros: ${brl(i)}`};
      document.getElementById('v21Back').onclick=()=>openPaymentsHubV21(clientId,contractId,ref);
      document.getElementById('v21ConfirmAmort').onclick=async e=>{const button=e.currentTarget;if(button.disabled)return;button.disabled=true;try{const a=Number(amount.value)||0;if(a<=0||a>=before){alert(`Para amortização, informe um valor menor que ${brl(before)}. Para zerar o contrato, use “Quitar Capital + Juros”.`);return}if(!confirm('Confirmar a amortização e anular o saldo das parcelas vencidas deste contrato?'))return;const mov=registerAmortizationV21(cl,k,a,document.getElementById('v21Date').value||todayISO(),document.getElementById('v21Note').value.trim(),document.getElementById('v21Method').value,PaymentMethods.read('v21'));if(window.CREDIGESTOR_MULTITENANT)await window.CrediGestorCloud.flush();else if(window.CREDIGESTOR_WALLET_SESSION?.wallet?.durable()===false)await window.CREDIGESTOR_WALLET_SESSION.wallet.settled();closeModal();render();sendWhatsAppV21(cl,amortizationReceiptV21(cl,k,mov),'Amortização salva. Capital reduzido; confira as parcelas ainda devidas em Cobranças.');}catch(e){alert(e.message);}finally{button.disabled=false;}};
    });
  }
  function openPayoffV21(clientId,contractId,ref){
    const cl=state.clients.find(x=>x.id===clientId),k=(cl?.contracts||[]).find(x=>x.id===contractId);if(!cl||!k)return;const q=payoffQuoteV21(k);
    openModal(`<h2>Quitar Capital + Juros</h2><div class="card"><div class="muted">Confira os valores antes de confirmar.</div><div class="v21-summary"><div><small>Capital restante</small><strong>${brl(q.principal)}</strong></div><div><small>Juros</small><strong>${brl(q.interest)}</strong></div><div class="v21-total"><small>Total a pagar</small><strong>${brl(q.total)}</strong></div><div class="v21-total"><small>Saldo após a quitação</small><strong class="v21-zero">${brl(0)}</strong></div></div></div>${basePaymentFieldsV21()}<div class="actions"><button type="button" class="primary-btn" id="v21ConfirmPayoff">Quitar e dar baixa</button><button type="button" class="soft-btn" id="v21Back">Voltar</button></div><div class="rule-note">A confirmação encerra o contrato, zera o capital e impede novas cobranças e notificações deste empréstimo.</div>`,()=>{
      document.getElementById('v21Back').onclick=()=>openPaymentsHubV21(clientId,contractId,ref);
      PaymentMethods.bind('v21');
      const button=document.getElementById('v21ConfirmPayoff');
      button.onclick=async()=>{
        if(button.disabled)return;
        button.disabled=true;
        try{
          const client=state.clients.find(x=>x.id===clientId);
          const contract=client?.contracts?.find(x=>x.id===contractId);
          if(!contract||contract.active===false||isPaidContract(contract))throw Error('Este contrato já foi encerrado ou removido.');
          const fresh=payoffQuoteV21(contract);
          if(fresh.principal!==q.principal||fresh.interest!==q.interest)throw Error('O saldo mudou. Abra a quitação novamente para conferir os valores.');
          if(q.total<=0){alert('Este contrato já está sem saldo.');return;}
          if(!confirm(`Confirmar pagamento total de ${brl(q.total)}?`))return;
          const p=settleTotalV21(client,contract,document.getElementById('v21Date').value||todayISO(),document.getElementById('v21Method').value||'PIX',document.getElementById('v21Note').value.trim(),PaymentMethods.read('v21'));
          if(!p)return;
          if(window.CREDIGESTOR_MULTITENANT)await window.CrediGestorCloud.flush();else if(window.CREDIGESTOR_WALLET_SESSION?.wallet?.durable()===false)await window.CREDIGESTOR_WALLET_SESSION.wallet.settled();
          closeModal();render();
          sendWhatsAppV21(client,payoffReceiptV21(client,contract,p),'Empréstimo quitado e baixado.');
        }catch(error){alert(error.message);}finally{button.disabled=false;}
      };
    });
  }

  function decorateLoanPaymentsV21(root=document){
    root.querySelectorAll('.loan-card').forEach(card=>{const edit=card.querySelector('.edit-loan2'),row=card.querySelector('.inline-actions');if(!edit||!row)return;const legacy=row.querySelector('.v13-pay');if(legacy){legacy.classList.add('v21-pay-btn');legacy.textContent='💳 Pagamentos';legacy.onclick=()=>openPaymentsHubV21(edit.dataset.client,edit.dataset.loan);return}if(row.querySelector('.v21-pay-btn'))return;const b=document.createElement('button');b.type='button';b.className='small-btn v21-pay-btn';b.textContent='💳 Pagamentos';b.onclick=()=>openPaymentsHubV21(edit.dataset.client,edit.dataset.loan);row.insertBefore(b,row.firstChild)});
  }
  if(typeof renderLoans2==='function'){const before=renderLoans2;renderLoans2=function(){const out=before();decorateLoanPaymentsV21(document.getElementById('view'));return out}}

  if(typeof openClientDetail==='function'){
    const before=openClientDetail;openClientDetail=function(id){const out=before(id);const cl=state.clients.find(x=>x.id===id);if(!cl)return out;document.querySelectorAll('#modalContent .contract-card').forEach(card=>{const edit=card.querySelector('.edit-contract'),row=card.querySelector('.inline-actions');if(!edit||!row||row.querySelector('.v21-pay-btn'))return;const k=(cl.contracts||[]).find(x=>x.id===edit.dataset.id);if(!k||k.active===false)return;const b=document.createElement('button');b.type='button';b.className='small-btn v21-pay-btn';b.textContent='💳 Pagamentos';b.onclick=()=>openPaymentsHubV21(cl.id,k.id);row.insertBefore(b,row.firstChild)});injectClientHistoryV21(cl);return out};
  }

  function timelineV21(cl){
    const rows=[];(cl.contracts||[]).forEach(k=>{
      (k.payments||[]).forEach(p=>rows.push({date:p.paidAt||p.createdAt?.slice(0,10)||'',kind:p.payoff?'Quitação total':p.type==='partial'?'Adiantamento':'Pagamento',amount:Number(p.amount)||0,text:`${loanCodeV21(k)}${p.reference?` • ref. ${p.reference}`:''}${p.method?` • ${p.method}`:''}${p.discountAmount>0?` • desconto ${brl(p.discountAmount)}`:''}${p.paymentDetails?` • ${p.paymentDetails}`:''}${p.payoff?` • capital ${brl(p.principalAmount||0)} + juros ${brl(p.interestAmount||0)}`:''}`}));
      (k.movements||[]).forEach(m=>rows.push({date:m.date||m.createdAt?.slice(0,10)||'',kind:m.kind==='interest_capitalization'?'Juros incorporados ao capital':m.type==='increase'?'Acréscimo':'Amortização',amount:Number(m.amount)||0,text:`${loanCodeV21(k)}${m.method?` • ${m.method}`:''}${m.paymentDetails?` • ${m.paymentDetails}`:''}${Number.isFinite(Number(m.balanceAfter))?` • saldo após ${brl(m.balanceAfter)}`:''}`}));
      if(k.closedAt)rows.push({date:k.closedAt,kind:'Contrato encerrado',amount:0,text:`${loanCodeV21(k)} • ${k.closedReason||'Encerrado'}`});
    });
    return rows.sort((a,b)=>String(b.date).localeCompare(String(a.date))||String(a.kind).localeCompare(String(b.kind)));
  }
  function injectClientHistoryV21(cl){
    const root=document.getElementById('modalContent');if(!root||root.querySelector('#clientHistoryV21'))return;const rows=timelineV21(cl);const box=document.createElement('div');box.id='clientHistoryV21';box.className='v21-history';box.innerHTML=`<div class="section-title"><h2>Histórico completo</h2><small>${rows.length} evento(s)</small></div><div class="card">${rows.length?rows.slice(0,80).map(r=>`<div class="v21-history-row"><div class="top"><b>${esc(r.kind)}</b><span>${fmtDateV21(r.date)}</span></div><p>${esc(r.text)}${r.amount?` • ${brl(r.amount)}`:''}</p></div>`).join(''):'<div class="empty">Nenhum evento financeiro registrado.</div>'}</div>`;root.appendChild(box);
  }

  function monthStatsV21(){
    const ref=monthRef(),active=activeContracts(),portfolio=active.reduce((t,x)=>t+currentBalanceV21(x.c),0),interestExpected=active.reduce((t,x)=>t+currentInterestV21(x.c),0);let received=0,interestReceived=0,principalReceived=0,payoffs=0;
    (state.clients||[]).forEach(cl=>(cl.contracts||[]).forEach(k=>(k.payments||[]).forEach(p=>{if(String(p.reference||'')!==ref)return;const a=Number(p.amount)||0;received+=a;if(p.payoff){payoffs++;interestReceived+=Number(p.interestAmount)||0;principalReceived+=Number(p.principalAmount)||0}else if(k.billingType==='interest')interestReceived+=a})));
    const now=new Date(),monthCharges=active.map(({cl,c})=>chargeFor(cl,c,now.getFullYear(),now.getMonth())),late=monthCharges.filter(x=>x.status==='late').reduce((t,x)=>t+Number(x.remaining||0),0);return {ref,portfolio,interestExpected,received,interestReceived,principalReceived,payoffs,late,activeCount:active.length};
  }
  if(typeof renderDashboard==='function'){
    const before=renderDashboard;renderDashboard=function(){const out=before();const view=document.getElementById('view');if(!view||view.querySelector('#dashboardAdvancedV21'))return out;const s=monthStatsV21(),hero=view.querySelector('.hero');const section=document.createElement('div');section.id='dashboardAdvancedV21';section.innerHTML=`<div class="section-title"><h2>Dashboard financeiro avançado</h2><small>${esc(refLabel(s.ref))}</small></div><div class="v21-grid"><div class="v21-metric"><span>Capital ativo</span><strong>${brl(s.portfolio)}</strong></div><div class="v21-metric"><span>Juros previstos</span><strong>${brl(s.interestExpected)}</strong></div><div class="v21-metric"><span>Recebido no mês</span><strong>${brl(s.received)}</strong></div><div class="v21-metric"><span>Juros recebidos</span><strong>${brl(s.interestReceived)}</strong></div><div class="v21-metric"><span>Capital recebido em quitações</span><strong>${brl(s.principalReceived)}</strong></div><div class="v21-metric"><span>Em atraso no mês</span><strong>${brl(s.late)}</strong></div><div class="v21-metric"><span>Contratos ativos</span><strong>${s.activeCount}</strong></div><div class="v21-metric"><span>Quitações no mês</span><strong>${s.payoffs}</strong></div></div>`;if(hero)hero.insertAdjacentElement('afterend',section);else view.prepend(section);decorateChargeButtonsV21(view);return out};
  }

  function historicalLateV21(){
    const out=[],today=nowDayV21();activeContracts().forEach(({cl,c})=>{const s=String(c.startDate||todayISO()).match(/^(\d{4})-(\d{2})-(\d{2})$/);let y=s?Number(s[1]):today.getFullYear(),m=s?Number(s[2])-1:today.getMonth(),guard=0;while(guard++<120&&(y<today.getFullYear()||(y===today.getFullYear()&&m<=today.getMonth()))){const x=chargeFor(cl,c,y,m);const due=new Date(x.due);due.setHours(0,0,0,0);if(due<today&&x.status==='late')out.push(x);m++;if(m>11){m=0;y++}}});const seen=new Set();return out.filter(x=>{const k=`${x.cl.id}|${x.c.id}|${x.ref}`;if(seen.has(k))return false;seen.add(k);return true}).sort((a,b)=>a.due-b.due);
  }
  let selectedDay='';
  function dailyCharges(day){
    const ref=day.slice(0,7);
    const rows=[];
    for(const cl of state.clients){
      for(const c of cl.contracts||[]){
        const closed=c.active===false||isPaidContract(c);
        const refs=new Set([ref]);
        for(const [key,change] of Object.entries(c.dueDateOverrides||{})){
          if(change?.dueDate===day && /^\d{4}-(0[1-9]|1[0-2])$/.test(key))refs.add(key);
        }
        for(const key of refs){
          const [y,m]=key.split('-').map(Number);
          const x=chargeFor(cl,c,y,m-1);
          if(x.status==='not_due'){
            if(closed||c.billingType!=='amortization'||(x.firstDue&&key<ymd(x.firstDue).slice(0,7)))continue;
            const due=c.dueDateOverrides?.[key]?.dueDate||dateKeyV21(x.due);
            if(due===day)rows.push({...x,due:new Date(day+'T12:00:00'),status:'amortization'});
            continue;
          }
          if(dateKeyV21(x.due)!==day)continue;
          if(closed&&!x.payment&&!x.paid&&!x.capitalizedAmount)continue;
          rows.push({...x,closed});
        }
      }
    }
    return rows.sort((a,b)=>a.cl.name.localeCompare(b.cl.name,'pt-BR')||a.ref.localeCompare(b.ref));
  }
  function upcomingChargesV21(){const today=nowDayV21();return (window.uniqueCharges||((rows)=>rows))(activeContracts().flatMap(({cl,c})=>{const next=pendingChargesV21(cl,c).find(x=>x.status==='open'&&dateKeyV21(x.due)>dateKeyV21(today));const due=next?.due||nextDueV21(c),ref=`${due.getFullYear()}-${String(due.getMonth()+1).padStart(2,'0')}`;return [...(next?[next]:[]),...(window.renegotiatedCharges?.(cl,c)||[])]})).filter(x=>x.status==='open'&&dateKeyV21(x.due)>dateKeyV21(today)).sort((a,b)=>a.due-b.due||a.cl.name.localeCompare(b.cl.name,'pt-BR'))}
  function chargeRowV21(x){
    const status=x.closed?'ENCERRADO':({amortization:'APENAS AMORTIZAÇÃO',paid:'PAGO',capitalized:'INCORPORADO',canceled:'CANCELADO'})[x.status];
    if(status)return `<div class="list-item"><div class="row space"><div><div class="title">${esc(x.cl.name)}</div><div class="muted">${x.due.toLocaleDateString('pt-BR')} • ref. ${esc(x.ref)} • ${esc(loanCodeV21(x.c))}</div></div><span class="status ${x.status==='paid'?'paid':''}">${status}</span></div></div>`;
    return `<div class="list-item"><div class="row space"><div class="row"><div class="avatar">${esc((x.cl.name||'?').slice(0,2).toUpperCase())}</div><div><div class="title">${esc(x.cl.name)}</div><div class="muted">${x.due.toLocaleDateString('pt-BR')} • ref. ${esc(x.ref)} • ${esc(loanCodeV21(x.c))}</div></div></div><span class="status ${x.status}">${x.paid>0?'PARCIAL':x.status==='late'?'ATRASADO':'ABERTO'}</span></div><div class="row space charge-value-row" style="margin-top:10px;display:flex;flex-direction:column;align-items:stretch"><strong class="money" style="white-space:nowrap;overflow-wrap:normal;word-break:normal;flex-shrink:0">${brl(x.remaining)}</strong><div class="inline-actions" style="margin:0"><button type="button" class="small-btn v21-pay-btn" data-v21-client="${x.cl.id}" data-v21-loan="${x.c.id}" data-v21-ref="${x.ref}">💳 Pagamentos</button>${state.settings.googleCalendar?`<button class="small-btn cal-btn" data-c="${x.cl.id}" data-k="${x.c.id}" data-r="${x.ref}">Agenda</button>`:''}</div></div></div>`}
  function bindChargesV21(root=document){root.querySelectorAll('[data-v21-client]').forEach(b=>b.onclick=()=>openPaymentsHubV21(b.dataset.v21Client,b.dataset.v21Loan,b.dataset.v21Ref));root.querySelectorAll('.cal-btn').forEach(b=>b.onclick=()=>openCalendar(b.dataset.c,b.dataset.k,b.dataset.r));if(typeof decorateChargeButtonsV17==='function')decorateChargeButtonsV17(root)}
  function decorateChargeButtonsV21(root=document){root.querySelectorAll('.pay-btn').forEach(b=>{b.textContent='💳 Pagamentos';b.classList.add('v21-pay-btn')})}

  let chargeSectionV27='today';
  window.selectDailyCharges=()=>{chargeSectionV27="today";selectedDay=""};
  renderCharges=function(){
    const day=selectedDay||todayISO();
    const sections={today:{label:selectedDay?'Cobranças do dia':'Cobranças de hoje',get rows(){return dailyCharges(day)},empty:'Nenhuma cobrança neste dia.'},late:{label:'Atrasados',get rows(){return historicalLateV21()},empty:'Nenhuma cobrança atrasada.'},next:{label:'Próximas cobranças',get rows(){return upcomingChargesV21()},empty:'Nenhuma próxima cobrança.'}};
    const selected={...sections[chargeSectionV27]},view=document.getElementById('view');
    view.innerHTML='<div class="section-title"><h2>'+selected.label+'</h2><small>'+selected.rows.length+' cobrança(s)</small></div><div class="list" id="chargeListV27"></div><button type="button" class="soft-btn" id="moreChargesV27" hidden>Mostrar mais</button>';
    if(chargeSectionV27==='today'){
      view.querySelector('.section-title').insertAdjacentHTML('afterend',`<div class="row"><label>Vencimento <input type="date" id="collectionDay" value="${day}"></label><button class="soft-btn" id="collectionToday" style="background:#17458a!important;color:#fff!important">Hoje</button></div>`);
      view.querySelector('#collectionDay').onchange=e=>{selectedDay=e.target.value;renderCharges()};
      view.querySelector('#collectionToday').onclick=()=>{selectedDay='';renderCharges()};
    }
    const list=document.getElementById('chargeListV27'),more=document.getElementById('moreChargesV27');let shown=0;
    function load(){const batch=selected.rows.slice(shown);shown+=batch.length;list.insertAdjacentHTML('beforeend',batch.length?batch.map(chargeRowV21).join(''):'<div class="empty card">'+selected.empty+'</div>');more.hidden=shown>=selected.rows.length;bindChargesV21(list);}
    more.onclick=load;load();bindChargesV21(view);
  };
  const chargeNav=document.querySelector('[data-view="charges"]');
  const choice=document.createElement('dialog');choice.className='charge-choice-v27';choice.setAttribute('aria-label','Escolher cobranças');
  choice.innerHTML='<h2>Cobranças</h2><button type="button" data-charge-section="today">Cobranças de hoje</button><button type="button" data-charge-section="late">Atrasados</button><button type="button" data-charge-section="next">Próximas cobranças</button><button type="button" data-charge-close>Fechar</button>';document.body.append(choice);
  chargeNav.addEventListener('click',e=>{e.preventDefault();e.stopImmediatePropagation();choice.showModal();},true);
  choice.querySelectorAll('[data-charge-section]').forEach(b=>b.onclick=()=>{selectedDay='';chargeSectionV27=b.dataset.chargeSection;chargeFilter='daily';choice.close();currentView='charges';syncNav();render();});
  choice.querySelector('[data-charge-close]').onclick=()=>choice.close();
  // Reaplica a tela atual já com os recursos da v21.
  try{if(currentView==='dashboard')renderDashboard();else if(currentView==='loans')renderLoans2();else if(currentView==='charges')renderCharges()}catch(err){console.warn('CrediGestor v21: renderização inicial parcial.',err)}
})();







