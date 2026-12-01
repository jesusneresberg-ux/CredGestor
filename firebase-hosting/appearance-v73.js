/* CrediGestor v73 — Aparência: novos temas, cores das fontes e galeria visual de temas. */
(function(){
'use strict';
if(typeof THEMES!=='object'||typeof applySettings!=='function'||typeof renderSettings!=='function')return;

// ── Novos temas ────────────────────────────────────────────────────────────
// surface: fundo dos cartões/barras; text/muted: cores de fonte padrão do tema (opcionais).
Object.assign(THEMES,{
  ceu:{name:'Céu',accent:'#0369a1',accent2:'#4f46e5',surface:'#fbfdff',wallpaper:'linear-gradient(160deg,#f0f9ff,#e0e7ff)'},
  menta:{name:'Menta',accent:'#0f766e',accent2:'#059669',surface:'#f8fdfb',wallpaper:'linear-gradient(160deg,#f0fdf9,#dcfce7)'},
  coral:{name:'Coral',accent:'#c2410c',accent2:'#e11d48',surface:'#fffaf8',wallpaper:'linear-gradient(160deg,#fff7f3,#ffe4e6)'},
  ambar:{name:'Âmbar',accent:'#a16207',accent2:'#c2410c',surface:'#fffdf6',wallpaper:'linear-gradient(160deg,#fffbeb,#fef3c7)'},
  cereja:{name:'Cereja',accent:'#be123c',accent2:'#9f1239',surface:'#fffbfc',wallpaper:'linear-gradient(160deg,#fff1f2,#ffe4e6)'},
  turquesa:{name:'Turquesa',accent:'#0e7490',accent2:'#0d9488',surface:'#f9feff',wallpaper:'linear-gradient(160deg,#ecfeff,#ccfbf1)'},
  framboesa:{name:'Framboesa',accent:'#a21caf',accent2:'#db2777',surface:'#fffbfe',wallpaper:'linear-gradient(160deg,#fdf4ff,#fce7f3)'},
  papel:{name:'Papel (sépia)',accent:'#8b5e34',accent2:'#a16207',surface:'#fbf6ec',text:'#3b2f24',muted:'#6f5f4b',wallpaper:'linear-gradient(160deg,#f7efe0,#efe3cc)'},
  contraste:{name:'Alto contraste',accent:'#0033a0',accent2:'#111111',surface:'#ffffff',text:'#000000',muted:'#2b2b2b',wallpaper:'#ffffff'},
  meianoite:{name:'Meia-noite (preto)',accent:'#60a5fa',accent2:'#22d3ee',dark:true,surface:'#0a0a0c',text:'#f5f5f5',muted:'#b4b4b4',wallpaper:'#000000'},
  galaxia:{name:'Galáxia',accent:'#c084fc',accent2:'#f472b6',dark:true,surface:'#1b1530',wallpaper:'linear-gradient(160deg,#241a42,#0e0a1d)'},
  abismo:{name:'Oceano profundo',accent:'#38bdf8',accent2:'#2dd4bf',dark:true,surface:'#0c2233',wallpaper:'linear-gradient(160deg,#0f2f45,#06131d)'},
  noturna:{name:'Floresta noturna',accent:'#4ade80',accent2:'#a3e635',dark:true,surface:'#11241b',wallpaper:'linear-gradient(160deg,#173224,#08130d)'},
  rubi:{name:'Rubi',accent:'#fb7185',accent2:'#f472b6',dark:true,surface:'#2a1318',wallpaper:'linear-gradient(160deg,#3a1820,#14080b)'},
  ouro:{name:'Ouro negro',accent:'#facc15',accent2:'#fb923c',dark:true,surface:'#18160f',text:'#faf7ef',wallpaper:'linear-gradient(160deg,#24200f,#0c0b07)'},
  ardosia:{name:'Ardósia',accent:'#93c5fd',accent2:'#a5b4fc',dark:true,surface:'#1f2937',wallpaper:'linear-gradient(160deg,#283548,#111827)'},
  contrasteescuro:{name:'Alto contraste escuro',accent:'#ffd400',accent2:'#00e5ff',dark:true,surface:'#000000',text:'#ffffff',muted:'#e6e6e6',wallpaper:'#000000'}
});

// ── Cores de fonte ─────────────────────────────────────────────────────────
const ROLES=[
  {key:'text',label:'Texto principal',min:4.5},
  {key:'heading',label:'Títulos e valores',min:4.5},
  {key:'muted',label:'Textos secundários',min:3}
];
const PRESETS={
  light:{
    text:[['#000000','Preto'],['#1f2937','Grafite'],['#1e3a8a','Azul-marinho'],['#14532d','Verde-escuro'],['#4a2c17','Café'],['#581c87','Roxo'],['#7f1d1d','Vinho']],
    heading:[['accent','Cor do tema'],['#000000','Preto'],['#1e3a8a','Azul-marinho'],['#14532d','Verde-escuro'],['#4a2c17','Café'],['#581c87','Roxo'],['#7f1d1d','Vinho']],
    muted:[['#374151','Cinza forte'],['#475569','Ardósia'],['#57534e','Pedra'],['#1e40af','Azul'],['#166534','Verde'],['#6b21a8','Roxo']]
  },
  dark:{
    text:[['#ffffff','Branco'],['#e2e8f0','Gelo'],['#fef3c7','Creme'],['#e0f2fe','Azul-claro'],['#dcfce7','Verde-claro'],['#fce7f3','Rosa-claro'],['#ede9fe','Lilás']],
    heading:[['accent','Cor do tema'],['#ffffff','Branco'],['#fde68a','Dourado'],['#bae6fd','Azul-claro'],['#bbf7d0','Verde-claro'],['#fbcfe8','Rosa-claro'],['#ddd6fe','Lilás']],
    muted:[['#e2e8f0','Claro'],['#94a3b8','Cinza'],['#d6d3d1','Pedra'],['#bfdbfe','Azulado'],['#bbf7d0','Esverdeado'],['#fde68a','Amarelado']]
  }
};
const HEX=/^#[0-9a-f]{6}$/i;
const rootEl=document.documentElement;

function themeKey(){const k=(typeof appearanceTheme==='function'&&appearanceTheme())||state.settings.theme;return THEMES[k]?k:'aurora';}
function currentTheme(){return THEMES[themeKey()]||THEMES.aurora;}
function mode(){return currentTheme().dark?'dark':'light';}
function fontColors(){
  let fc=state.settings.fontColors;
  if(!fc||typeof fc!=='object'){fc={};state.settings.fontColors=fc;}
  ['light','dark'].forEach(m=>{if(!fc[m]||typeof fc[m]!=='object')fc[m]={};});
  return fc;
}
function chosen(role){const v=fontColors()[mode()][role];return v==='accent'||HEX.test(v||'')?v:'';}
function setVar(name,value){if(value)rootEl.style.setProperty(name,value);else rootEl.style.removeProperty(name);}

function hexToRgb(hex){const n=parseInt(hex.slice(1),16);return [n>>16&255,n>>8&255,n&255];}
function toHex(color){
  color=(color||'').trim();
  if(HEX.test(color))return color.toLowerCase();
  const m=color.match(/rgba?\(\s*(\d+)[ ,]+(\d+)[ ,]+(\d+)/i);
  if(m)return '#'+[m[1],m[2],m[3]].map(x=>Number(x).toString(16).padStart(2,'0')).join('');
  return '';
}
function luminance(hex){return hexToRgb(hex).map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4);}).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);}
function contrast(a,b){if(!HEX.test(a)||!HEX.test(b))return 21;const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
function cssVar(name){return toHex(getComputedStyle(rootEl).getPropertyValue(name));}
function surfaceHex(){return cssVar('--surface-solid')||(mode()==='dark'?'#1e293b':'#ffffff');}
function resolved(role){
  const v=chosen(role);
  if(v==='accent')return cssVar('--accent');
  if(v)return v;
  if(role==='heading')return cssVar('--text');
  return cssVar('--'+role);
}

function applyAppearance(){
  const th=currentTheme();
  setVar('--surface-solid',th.surface||'');
  setVar('--surface',th.surface||'');
  const text=chosen('text')||th.text||'',muted=chosen('muted')||th.muted||'',heading=chosen('heading');
  setVar('--text',text);setVar('--muted',muted);
  setVar('--ap-heading',heading==='accent'?'var(--accent)':heading);
  rootEl.dataset.apText=text?'custom':'';
  rootEl.dataset.apMuted=muted?'custom':'';
  rootEl.dataset.apHeading=heading?'custom':'';
  rootEl.dataset.apSurface=th.surface?'custom':'';
  const meta=document.querySelector('meta[name="theme-color"]');
  if(meta)meta.setAttribute('content',th.surface||(th.dark?'#0f172a':'#ffffff'));
}
const previousApply=applySettings;
applySettings=function(){const result=previousApply.apply(this,arguments);applyAppearance();return result;};
applyAppearance();

// ── Galeria de temas ───────────────────────────────────────────────────────
function cleanName(name){return String(name||'').replace(/\s*·\s*escuro$/i,'');}
function themeButton(key,th,active){
  const bg=th.surface||(th.dark?'#1e293b':'#ffffff');
  const fg=th.text||(th.dark?'#f1f5f9':'#102033');
  return `<button type="button" class="ap-theme${active?' active':''}" role="radio" aria-checked="${active}" data-ap-theme="${esc(key)}" title="${esc(cleanName(th.name))}">
    <span class="ap-swatch" style="background:${esc(th.wallpaper||bg)}">
      <span class="ap-swatch-card" style="background:${esc(bg)};color:${esc(fg)}">Aa<i style="background:${esc(th.accent)}"></i><i style="background:${esc(th.accent2)}"></i></span>
    </span>
    <span class="ap-name">${esc(cleanName(th.name))}</span>
  </button>`;
}
function galleryHtml(){
  const current=themeKey(),entries=Object.entries(THEMES);
  const group=(dark)=>entries.filter(([,t])=>!!t.dark===dark).map(([k,t])=>themeButton(k,t,k===current)).join('');
  return `<div class="ap-gallery" role="radiogroup" aria-label="Temas">
    <div class="ap-group-title">☀️ Temas claros</div><div class="ap-grid">${group(false)}</div>
    <div class="ap-group-title">🌙 Temas escuros</div><div class="ap-grid">${group(true)}</div>
  </div>`;
}
function pickTheme(key){
  if(!THEMES[key])return;
  if(state.settings.themeMixActive){state.settings.themeMixActive=false;try{saveState();}catch(_){}}
  chooseTheme(key);
}
function bindGallery(root,after){
  root.querySelectorAll('[data-ap-theme]').forEach(btn=>btn.addEventListener('click',()=>{
    pickTheme(btn.dataset.apTheme);
    root.querySelectorAll('[data-ap-theme]').forEach(b=>{const on=b===btn;b.classList.toggle('active',on);b.setAttribute('aria-checked',String(on));});
    if(after)after(btn.dataset.apTheme);
  }));
}

// ── Painel de cores das fontes ─────────────────────────────────────────────
function chipsHtml(role){
  const m=mode(),current=chosen(role.key);
  const presets=PRESETS[m][role.key];
  const customValue=HEX.test(current)?current:(resolved(role.key)||'#000000');
  const isCustom=HEX.test(current)&&!presets.some(([v])=>v===current);
  const chip=(value,label,swatch)=>`<button type="button" class="ap-chip${current===value?' active':''}" aria-pressed="${current===value}" data-ap-role="${role.key}" data-ap-color="${value}" title="${esc(label)}"><span class="ap-dot" style="background:${swatch}"></span>${esc(label)}</button>`;
  return `<div class="ap-color-row" data-ap-row="${role.key}">
    <div class="ap-color-head"><b>${role.label}</b><span class="ap-contrast" data-ap-contrast="${role.key}"></span></div>
    <div class="ap-chips">
      ${chip('','Do tema','conic-gradient(var(--accent),var(--accent-2),var(--accent))')}
      ${presets.map(([v,l])=>chip(v,l,v==='accent'?'var(--accent)':v)).join('')}
      <label class="ap-chip ap-custom${isCustom?' active':''}" title="Escolher outra cor"><input type="color" data-ap-custom="${role.key}" value="${esc(customValue)}" aria-label="${esc(role.label)}: outra cor"><span>Outra…</span></label>
    </div>
  </div>`;
}
function fontColorsHtml(){
  const m=mode();
  return `<div class="field ap-fontcolors" id="apFontColors">
    <label>Cor das fontes</label>
    <small class="muted">Ajuste para os temas ${m==='dark'?'escuros':'claros'} (o tema atual é ${m==='dark'?'escuro':'claro'}). Cada modo guarda as suas cores.</small>
    ${ROLES.map(chipsHtml).join('')}
    <div class="ap-preview" aria-hidden="true">
      <div class="ap-preview-title">Maria Silva</div>
      <div class="ap-preview-money">R$ 1.250,00</div>
      <div class="ap-preview-text">Parcela 3 de 10 • vence em 05/12</div>
      <div class="ap-preview-muted">Último pagamento há 28 dias</div>
    </div>
    <div class="ap-actions"><small id="apFontStatus" class="muted" role="status"></small><button type="button" class="ghost-btn" id="apFontReset">Restaurar cores do tema</button></div>
  </div>`;
}
function refreshFontPanel(panel){
  if(!panel)return;
  const surface=surfaceHex();let low=[];
  ROLES.forEach(role=>{
    const value=resolved(role.key),ratio=contrast(value,surface),el=panel.querySelector(`[data-ap-contrast="${role.key}"]`);
    if(!el)return;
    const ok=ratio>=role.min;
    el.textContent=ok?'✓ boa leitura':'⚠ pouco contraste';el.className='ap-contrast '+(ok?'ok':'bad');
    if(!ok)low.push(role.label.toLowerCase());
  });
  const status=panel.querySelector('#apFontStatus');
  if(status)status.textContent=low.length?`Atenção: ${low.join(' e ')} com pouco contraste no fundo deste tema.`:'Cores salvas para sua conta.';
}
function saveColor(role,value,panel){
  const fc=fontColors(),m=mode(),previous=fc[m][role];
  if(value)fc[m][role]=value;else delete fc[m][role];
  try{saveState();}catch(_){if(previous)fc[m][role]=previous;else delete fc[m][role];}
  applyAppearance();
  if(panel){
    panel.querySelectorAll(`[data-ap-role="${role}"]`).forEach(b=>{const on=b.dataset.apColor===(fc[m][role]||'');b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on));});
    const custom=panel.querySelector(`[data-ap-custom="${role}"]`);
    const presetHit=[...panel.querySelectorAll(`[data-ap-role="${role}"]`)].some(b=>b.dataset.apColor===(fc[m][role]||''));
    custom?.closest('.ap-custom')?.classList.toggle('active',!presetHit);
    refreshFontPanel(panel);
  }
}
function bindFontPanel(panel){
  panel.querySelectorAll('[data-ap-role]').forEach(b=>b.addEventListener('click',()=>saveColor(b.dataset.apRole,b.dataset.apColor,panel)));
  panel.querySelectorAll('[data-ap-custom]').forEach(input=>{
    const role=input.dataset.apCustom;
    input.addEventListener('input',()=>{
      const name=role==='heading'?'--ap-heading':'--'+role;
      rootEl.style.setProperty(name,input.value);rootEl.dataset['ap'+role[0].toUpperCase()+role.slice(1)]='custom';refreshFontPanel(panel);
    });
    input.addEventListener('change',()=>saveColor(role,input.value.toLowerCase(),panel));
  });
  panel.querySelector('#apFontReset').addEventListener('click',()=>{
    const fc=fontColors();fc[mode()]={};
    try{saveState();}catch(_){}
    applyAppearance();renderSettings();
    document.getElementById('apFontColors')?.scrollIntoView({block:'center'});
  });
  refreshFontPanel(panel);
}

// ── Índice rápido da página de configurações ──────────────────────────────
const SECTION_ICONS={'Personalização':'🎨','Mix de 4 cores':'🖌️','Formato e gráficos':'📊','Cores dos gráficos':'🌈','Integrações e alertas':'🔔','PIX e WhatsApp':'💬','Assistente de Cobrança':'🤖','Dados e backup':'💾','Conta e organização':'👤'};
function buildSettingsIndex(view){
  if(view.querySelector('.ap-settings-index'))return;
  const titles=[...view.querySelectorAll('.section-title > h2')].filter(h=>!h.closest('.card'));
  if(titles.length<3)return;
  const nav=document.createElement('nav');nav.className='ap-settings-index';nav.setAttribute('aria-label','Ir para a seção');
  titles.forEach((h,i)=>{
    const id='apSec'+i;h.closest('.section-title').id=id;
    const name=h.textContent.trim(),b=document.createElement('button');
    b.type='button';b.className='ap-index-chip';b.textContent=`${SECTION_ICONS[name]||'•'} ${name==='Personalização'?'Aparência':name}`;
    b.onclick=()=>document.getElementById(id)?.scrollIntoView({behavior:'smooth',block:'start'});
    nav.appendChild(b);
  });
  view.prepend(nav);
}

const previousRender=renderSettings;
renderSettings=function(){
  const result=previousRender.apply(this,arguments);
  const view=document.getElementById('view'),select=document.getElementById('themeSelect');
  if(select&&!document.getElementById('apGallery')){
    // Atualiza nomes no seletor e insere a galeria visual acima dele.
    [...select.options].forEach(o=>{if(THEMES[o.value])o.textContent=cleanName(THEMES[o.value].name)+(THEMES[o.value].dark?' (escuro)':'');});
    const field=select.closest('.field');
    const wrap=document.createElement('div');wrap.id='apGallery';
    wrap.innerHTML=`<small class="muted ap-help">Toque em um tema para aplicar na hora. Você também pode escolher pela lista abaixo.</small>${galleryHtml()}`;
    field.querySelector('label')?.after(wrap);
    bindGallery(wrap,()=>renderSettings());
  }
  if(!document.getElementById('apFontColors')){
    const anchor=(document.getElementById('fontSizeSelect')||document.getElementById('fontSelect'))?.closest('.field');
    if(anchor){anchor.insertAdjacentHTML('afterend',fontColorsHtml());bindFontPanel(document.getElementById('apFontColors'));}
  }
  if(view)buildSettingsIndex(view);
  return result;
};

// ── Botão rápido de tema: abre a galeria em vez de trocar às cegas ─────────
function openThemeSheet(){
  openModal(`<h2>Temas e cores</h2><p class="muted">Toque em um tema para aplicar. A escolha fica salva neste aparelho.</p>${galleryHtml()}
    <div class="ap-actions" style="margin-top:16px"><button type="button" class="primary-btn" id="apSheetDone">Pronto</button><button type="button" class="soft-btn" id="apSheetMore">Cores das fontes e mais opções</button></div>`,()=>{
    const content=document.getElementById('modalContent');
    bindGallery(content);
    document.getElementById('apSheetDone').onclick=()=>closeModal();
    document.getElementById('apSheetMore').onclick=()=>{
      closeModal();
      const nav=document.querySelector('.nav-btn[data-view="settings"]');
      if(nav)nav.click();else{currentView='settings';render();}
      setTimeout(()=>document.getElementById('apFontColors')?.scrollIntoView({behavior:'smooth',block:'start'}),60);
    };
  });
}
const quick=document.getElementById('themeQuickBtn');
if(quick){
  const fresh=quick.cloneNode(false);
  fresh.textContent='🎨';fresh.title='Temas e cores';fresh.setAttribute('aria-label','Temas e cores');
  fresh.addEventListener('click',openThemeSheet);
  quick.replaceWith(fresh);
}

// Ao trocar de aba, a nova página começa do topo (antes herdava a rolagem da anterior).
document.querySelectorAll('.nav-btn[data-view]').forEach(btn=>btn.addEventListener('click',()=>{const v=document.getElementById('view');if(v)v.scrollTop=0;}));

window.CrediAppearance={contrast,applyAppearance,openThemeSheet};
})();
