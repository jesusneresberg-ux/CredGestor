window.__audit=function(root){
 const parse=s=>{const out=[];const re=/rgba?\(([^)]+)\)|color\(srgb ([^)]+)\)/g;let m;while((m=re.exec(s))){if(m[1]){const p=m[1].split(/[ ,\/]+/).filter(Boolean).map(Number);out.push([p[0],p[1],p[2],p[3]===undefined?1:p[3]]);}else{const p=m[2].split(/[ \/]+/).filter(Boolean).map(Number);out.push([p[0]*255,p[1]*255,p[2]*255,p[3]===undefined?1:p[3]]);}}return out;};
 const lum=c=>c.slice(0,3).map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)}).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
 const cr=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
 const blend=(top,bot)=>{const a=top[3];return [top[0]*a+bot[0]*(1-a),top[1]*a+bot[1]*(1-a),top[2]*a+bot[2]*(1-a),1]};
 function bgs(el){const layers=[];for(let e=el;e&&e.nodeType===1;e=e.parentElement){const cs=getComputedStyle(e);if(cs.backgroundImage&&cs.backgroundImage!=='none'){const cols=parse(cs.backgroundImage).filter(c=>c[3]>0.3);if(cols.length){return {layers,base:cols};}}const c=parse(cs.backgroundColor)[0];if(c&&c[3]>0){layers.push(c);if(c[3]>=0.99)return {layers,base:null};}}return {layers,base:[[255,255,255,1]]};}
 const res=[];
 root.querySelectorAll('*').forEach(el=>{
  if(['SCRIPT','STYLE','OPTION'].includes(el.tagName))return;
  const own=[...el.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())||['INPUT','SELECT','TEXTAREA'].includes(el.tagName)&&el.value;
  if(!own)return;const r=el.getBoundingClientRect();if(!r.width||!r.height)return;const cs=getComputedStyle(el);if(cs.visibility==='hidden'||+cs.opacity<.2)return;
  let fg=parse(cs.color)[0];if(!fg)return;
  const {layers,base}=bgs(el);const bases=base||[layers.pop()];
  let worst=99,wb=null;for(const b of bases){let bg=[...b.slice(0,3),1];for(let i=layers.length-1;i>=0;i--)bg=blend(layers[i],bg);const f=fg[3]<1?blend(fg,bg):fg;const c=cr(f,bg);if(c<worst){worst=c;wb=bg}}
  const size=parseFloat(cs.fontSize),bold=+cs.fontWeight>=700;const min=(size>=24||(size>=18.66&&bold))?3:4.5;
  if(worst<min)res.push({tag:el.tagName,cls:(el.className&&el.className.baseVal===undefined?el.className:'')+'',text:(el.value||el.textContent).trim().slice(0,30),ratio:+worst.toFixed(2),fg:cs.color,bg:wb&&wb.map(Math.round).join(',')});
 });return res;};
