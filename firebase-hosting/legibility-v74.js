/* CrediGestor v74 — Proteção de leitura: corrige automaticamente textos com pouco contraste,
   em qualquer tema, mantendo o tom original da cor (clareia no fundo escuro, escurece no claro). */
(function(){
'use strict';
const MIN_TEXT=4.5,MIN_LARGE=3.2;
const SKIP='script,style,option,.ap-swatch,.ap-swatch *,[data-ap-nofix],[data-ap-nofix] *';

function enabled(){return !(typeof state!=='undefined'&&state.settings&&state.settings.autoContrast===false);}

function parseColors(s){
  const out=[],re=/rgba?\(([^)]+)\)|color\(srgb ([^)]+)\)/g;let m;
  while((m=re.exec(s||''))){
    if(m[1]){const p=m[1].split(/[ ,\/]+/).filter(Boolean).map(Number);out.push([p[0],p[1],p[2],p[3]===undefined?1:p[3]]);}
    else{const p=m[2].split(/[ \/]+/).filter(Boolean).map(Number);out.push([p[0]*255,p[1]*255,p[2]*255,p[3]===undefined?1:p[3]]);}
  }
  return out;
}
function lum(c){return c.slice(0,3).map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4);}).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);}
function ratio(a,b){const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
function blend(top,bot){const a=top[3];return [top[0]*a+bot[0]*(1-a),top[1]*a+bot[1]*(1-a),top[2]*a+bot[2]*(1-a),1];}
function mix(c,target,t){return [c[0]+(target[0]-c[0])*t,c[1]+(target[1]-c[1])*t,c[2]+(target[2]-c[2])*t,1];}
function hex(c){return '#'+c.slice(0,3).map(v=>Math.round(Math.max(0,Math.min(255,v))).toString(16).padStart(2,'0')).join('');}

// Fundo efetivo: camadas semitransparentes até achar uma cor sólida ou um degradê.
function backgrounds(el,cache){
  const layers=[];let e=el;
  for(;e&&e.nodeType===1;e=e.parentElement){
    if(cache.has(e)){const hit=cache.get(e);return compose(layers,hit);}
    const cs=getComputedStyle(e);
    if(cs.backgroundImage&&cs.backgroundImage!=='none'&&!/url\(/.test(cs.backgroundImage)){
      const cols=parseColors(cs.backgroundImage).filter(c=>c[3]>.3);
      if(cols.length){const base=cols.map(c=>blend(c,[255,255,255,1]));cache.set(e,base);return compose(layers,base);}
    }
    const c=parseColors(cs.backgroundColor)[0];
    if(c&&c[3]>0){
      if(c[3]>=.99){const base=[[c[0],c[1],c[2],1]];cache.set(e,base);return compose(layers,base);}
      layers.push(c);
    }
  }
  const page=parseColors(getComputedStyle(document.documentElement).getPropertyValue('--surface-solid'))[0]||[255,255,255,1];
  return compose(layers,[[page[0],page[1],page[2],1]]);
}
function compose(layers,bases){
  return bases.map(b=>{let bg=b;for(let i=layers.length-1;i>=0;i--)bg=blend(layers[i],bg);return bg;});
}

function hasOwnText(el){
  if(el.tagName==='INPUT'||el.tagName==='TEXTAREA')return !!el.value&&!/^(color|range|checkbox|radio|file|hidden)$/i.test(el.type);
  if(el.tagName==='SELECT')return true;
  for(const n of el.childNodes)if(n.nodeType===3&&n.textContent.trim())return true;
  return false;
}

function fixElement(el,cache){
  const cs=getComputedStyle(el);
  if(cs.visibility==='hidden'||cs.display==='none'||Number(cs.opacity)<.2)return false;
  const isSvg=el instanceof SVGElement;
  const fg=parseColors(isSvg?cs.fill:cs.color)[0];if(!fg||fg[3]<.1)return false;
  const size=parseFloat(cs.fontSize)||14,bold=Number(cs.fontWeight)>=700;
  const min=(size>=24||(size>=18.6&&bold))?MIN_LARGE:MIN_TEXT;
  const bgs=backgrounds(el,cache);
  const worst=list=>Math.min(...bgs.map(bg=>ratio(list[3]<1?blend(list,bg):list,bg)));
  if(worst(fg)>=min)return false;
  // Fundo escuro → clarear a cor; fundo claro → escurecer. Mantém o tom sempre que possível.
  const avgLum=bgs.reduce((s,b)=>s+lum(b),0)/bgs.length;
  const target=avgLum<.18?[255,255,255,1]:[8,12,24,1];
  const solid=fg[3]<1?blend(fg,bgs[0]):fg;let best=target;
  for(let t=.1;t<=1.001;t+=.1){const c=mix(solid,target,t);if(worst(c)>=min+.15){best=c;break;}}
  if(worst(best)<min){const other=avgLum<.18?[8,12,24,1]:[255,255,255,1];if(worst(other)>worst(best))best=other;}
  el.style.setProperty(isSvg?'fill':'color',hex(best),'important');
  el.dataset.apFix=isSvg?'fill':'color';
  // Fundo de tom médio, em que nem claro nem escuro alcançam o mínimo: contorno suave no texto.
  if(!isSvg&&worst(best)<min){el.style.setProperty('text-shadow',lum(best)>.5?'0 1px 2px rgba(0,0,0,.75)':'0 1px 2px rgba(255,255,255,.8)','important');el.dataset.apShadow='1';}
  return true;
}

function clearFixes(){
  document.querySelectorAll('[data-ap-fix]').forEach(el=>{el.style.removeProperty(el.dataset.apFix);if(el.dataset.apShadow){el.style.removeProperty('text-shadow');delete el.dataset.apShadow;}delete el.dataset.apFix;});
}

// v75: no tema escuro, caixa clara com texto claro passa a seguir o tema (fundo escuro com tom da cor de destaque).
function fixLightBoxes(){
  if(document.documentElement.dataset.colorMode!=='dark')return;
  for(const el of document.body.querySelectorAll('#app *,dialog[open] *')){
    if(el.dataset.v75Box||el.matches(SKIP)||el.closest('.ap-swatch,[data-ap-nofix],.v26-auth-card,#v26Account,.dominus-dialog'))continue;
    const cs=getComputedStyle(el);
    if(cs.backgroundImage&&cs.backgroundImage!=='none')continue;
    const bg=parseColors(cs.backgroundColor)[0];if(!bg||bg[3]<.85||lum(bg)<.6)continue;
    const fg=parseColors(cs.color)[0];if(!fg||lum(fg)<.45)continue;
    const r=el.getBoundingClientRect();if(r.width<24||r.height<16)continue;
    el.style.setProperty('background','var(--v75-box,color-mix(in srgb,var(--accent) 14%,#1e293b))','important');
    el.style.setProperty('border-color','var(--v75-box-line,rgba(255,255,255,.25))','important');
    el.dataset.v75Box='1';
  }
}
function clearLightBoxes(){
  document.querySelectorAll('[data-v75-box]').forEach(el=>{el.style.removeProperty('background');el.style.removeProperty('border-color');delete el.dataset.v75Box;});
}

let running=false;
function pass(full){
  if(running)return 0;running=true;
  try{
    if(full){clearFixes();clearLightBoxes();}
    if(!enabled())return 0;
    fixLightBoxes();
    const cache=new Map();let fixed=0;
    const all=document.body.querySelectorAll('*');
    for(const el of all){
      if(el.dataset&&el.dataset.apFix)continue;
      if(el.matches(SKIP))continue;
      if(el instanceof SVGElement?el.tagName.toLowerCase()!=='text':!hasOwnText(el))continue;
      const r=el.getBoundingClientRect();if(!r.width||!r.height)continue;
      if(fixElement(el,cache))fixed++;
    }
    return fixed;
  }finally{running=false;}
}

let timer=0,wantFull=false;
function schedule(full){
  wantFull=wantFull||full;
  clearTimeout(timer);
  timer=setTimeout(()=>requestAnimationFrame(()=>{const f=wantFull;wantFull=false;pass(f);}),full?40:90);
}

// Mudanças de tema/cores no <html> → revisão completa; telas novas → revisão incremental.
new MutationObserver(()=>schedule(true)).observe(document.documentElement,{attributes:true,attributeFilter:['style','data-color-mode','data-ap-text','data-ap-muted','data-ap-heading','data-font-scale']});
new MutationObserver(records=>{
  for(const r of records){
    if(r.type==='childList'&&(r.addedNodes.length||r.removedNodes.length)){schedule(false);return;}
    if(r.type==='attributes'){schedule(r.attributeName==='open'?false:true);return;}
  }
}).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class','open','hidden']});
document.addEventListener('input',e=>{if(e.target.matches('input,textarea,select'))schedule(false);},true);
window.addEventListener('resize',()=>schedule(true));
schedule(true);

// ── Opção em Configurações (ligada por padrão) ────────────────────────────
if(typeof renderSettings==='function'){
  const previous=renderSettings;
  renderSettings=function(){
    const out=previous.apply(this,arguments);
    const panel=document.getElementById('apFontColors');
    if(panel&&!document.getElementById('apAutoContrast')){
      const row=document.createElement('div');row.className='switch-row ap-auto-row';
      row.innerHTML=`<div><div class="title">Proteção de leitura</div><div class="muted">Ajusta sozinho qualquer texto com pouco contraste, em todos os temas, para ficar sempre bem visível.</div></div><button type="button" id="apAutoContrast" class="switch ${enabled()?'on':''}" aria-label="Proteção de leitura" aria-pressed="${enabled()}"></button>`;
      panel.querySelector('.ap-preview')?.before(row);
      row.querySelector('button').onclick=()=>{
        state.settings.autoContrast=!enabled();
        try{saveState();}catch(_){}
        const b=document.getElementById('apAutoContrast');b.classList.toggle('on',enabled());b.setAttribute('aria-pressed',String(enabled()));
        schedule(true);
      };
    }
    return out;
  };
}

window.CrediLegibility={pass,clearFixes};
})();
