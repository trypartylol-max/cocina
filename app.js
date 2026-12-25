/* Cocina — front-end. Los datos viven en la hoja de Google; llegan por la API de Apps Script (api.js). */
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LS='cocina_cache_v1';
const UI=(()=>{try{return JSON.parse(localStorage.getItem('cocina_ui_v1'))||{}}catch(e){return {}}})();UI.open=UI.open||{};UI.min=UI.min||{cRec:1,cDesp:1};UI.shut=UI.shut||{};
const CARDS=['cUrg','cMenu','cRec','cArm','cFlash','cComp','cDesp'];
const syncAll=()=>{const b=document.getElementById('allTog');if(b){const all=CARDS.every(id=>UI.min[id]);b.textContent=all?'⊞':'⊟';b.title=all?'Expandir todo':'Colapsar todo';b.setAttribute('aria-label',b.title)}};
const saveUI=()=>{try{localStorage.setItem('cocina_ui_v1',JSON.stringify(UI))}catch(e){}};
const ORD=['Congelador','Nevera','Despensa','Encimera'];
// Orden de recorrido del súper para Compras
const SUPER=['Verduras','Hierbas frescas','Frutas','Panes','Carnes y pescados','Lácteos y huevos','Congelados listos','Granos y pastas','Legumbres','Conservas','Salsas y especias','Semillas y frutos secos','Dulces y snacks','Bebidas','Otros'];
// Lo que no es comida va junto en "Otros", con sus subcategorías.
const NOFOOD=['Higiene','Limpieza','Productos de cocina','Otro'];
const par=k=>NOFOOD.includes(k)?'Otros':(k||'Otros');
const grpS=(k,n)=>'<div class="grp sub">'+gi(k)+esc(k==='Otro'?'Otros':k)+(n!=null?' <span class="gc">· '+n+'</span>':'')+'</div>';
const subList=(list,catf,row)=>{const g={};list.forEach(x=>{const k=catf(x);(g[k]=g[k]||[]).push(x)});return NOFOOD.filter(k=>g[k]).map(k=>grpS(k,g[k].length)+g[k].map(row).join('')).join('')};
const supIdx=k=>{const i=SUPER.indexOf(k);return i<0?99:i};
const supSort=(a,b)=>supIdx(a)-supIdx(b)||a.localeCompare(b,'es');
const invKey=i=>UI.inv==='tipo'?par(i.cat||'Otro'):(i.ubi||'Otro');
const invSort=(a,b)=>UI.inv==='tipo'?a.localeCompare(b,'es'):((ORD.indexOf(a)+99)%99)-((ORD.indexOf(b)+99)%99);
const invMeta=i=>(UI.inv==='tipo'?esc(i.ubi)+' · ':'');
const ICO={'Congelador':'❄️','Nevera':'🧊','Despensa':'🗄️','Encimera':'🧺','Carnes y pescados':'🥩','Lácteos y huevos':'🧀','Verduras':'🥬','Hierbas frescas':'🌿','Frutas':'🍎','Panes':'🍞','Granos y pastas':'🍚','Legumbres':'🫘','Conservas':'🥫','Salsas y especias':'🧂','Semillas y frutos secos':'🥜','Congelados listos':'🍕','Cocinado':'🍲','Bebidas':'🥤','Dulces y snacks':'🍫','Productos de cocina':'🧻','Limpieza':'🧽','Higiene':'🧴','Otros':'📦','Otro':'📦','Desayuno':'🌅','Almuerzo':'🍽️','Cena':'🌙','Snack':'🍿','Acompañante':'🥗','Otras':'📖','En casa':'🏠','En la lista de compras':'🛒','Recetas':'👨‍🍳'};
const gi=k=>'<span class="gi">'+(ICO[k]||'•')+'</span>';
const grpH=(k,n)=>'<div class="grp">'+gi(k)+esc(k)+(n!=null?' <span class="gc">· '+n+'</span>':'')+'</div>';
const grpO=(key,title,count,inner)=>'<details class="g" data-gs="'+esc(key)+'"'+(UI.shut[key]?'':' open')+'><summary>'+gi(title)+esc(title)+'<span class="cnt">'+(count!=null?count:'')+'</span></summary>'+inner+'</details>';
const grpBox=(key,title,count,tags,inner)=>'<details class="g" data-g="'+esc(key)+'"'+(UI.open[key]?' open':'')+'><summary>'+gi(title)+esc(title)+(tags||'')+'<span class="cnt">'+count+'</span></summary>'+inner+'</details>';
let D=null, pending=0;
// Cola de guardado: sobrevive a cerrar la app y se reintenta sin conexión.
// Copia local y cola: cifradas con la clave (lock.js); se leen al abrir con la clave.
const OUTK='cocina_out_v1';let OUT=[],flushing=false,retryT=null;
const saveOut=()=>COCINA_LOCK.put(OUTK,OUT);
const fmt=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const plus=(ymd,n)=>{const d=new Date(ymd+'T00:00:00');d.setDate(d.getDate()+Number(n));return fmt(d)};
const diff=(a,b)=>Math.round((new Date(a+'T00:00:00')-new Date(b+'T00:00:00'))/864e5);
const newId=p=>p+'-'+Date.now().toString(36).toUpperCase()+Math.random().toString(36).slice(2,4).toUpperCase();
function toast(t,u){const e=$('toast');e.innerHTML=esc(t)+(u?'<button class="ub" id="undoB" type="button">Deshacer</button>':'');e.classList.add('on');e.classList.toggle('act',!!u);clearTimeout(e._t);e._t=setTimeout(()=>e.classList.remove('on','act'),u?5000:1600)}
function busy(txt){$('dot').classList.toggle('off',pending>0||OUT.length>0||!!txt);$('status').textContent=txt||(pending?'guardando…':OUT.length?OUT.length+' por guardar · sin conexión':'al día')}
function derive(){
  const t=fmt(new Date()); D.hoy=t;
  D.inv.forEach(i=>{if(i.v0===undefined)i.v0=i.vence||'';i.vence=(i.usar&&(!i.v0||i.usar<i.v0))?i.usar:i.v0;i.dias=i.vence?diff(i.vence,t):null});
  const have=new Set(D.inv.map(i=>i.n)), urg=new Set(D.inv.filter(i=>i.dias!=null&&i.dias<=2).map(i=>i.n));
  D.rec.forEach(r=>{r.tengo=r.ing.filter(x=>have.has(x));r.faltan=r.ing.filter(x=>!have.has(x));r.rescata=r.ing.filter(x=>urg.has(x));r.score=r.rescata.length*10+r.tengo.length-r.faltan.length*3});
  D.rec.sort((a,b)=>b.score-a.score);
}
function save(){COCINA_LOCK.put(LS,D)}
let LASTMSG='', UNDO=null;
// Link directo al modo súper (?super=1 o #super), p. ej. desde un atajo de Siri: se abre una vez con los datos y se quita del link.
// Sobrevive al login de Google (sessionStorage) y, al añadirlo a la pantalla de inicio desde ese link, el ícono abre directo en el súper.
let DEEP=(()=>{const K='cocina_super';try{const u=new URL(location.href),on=u.searchParams.has('super')||u.hash==='#super';if(on){sessionStorage.setItem(K,'1');const m=document.querySelector('link[rel=manifest]'),t=document.querySelector('meta[name=apple-mobile-web-app-title]');if(m)m.href='manifest-super.webmanifest';if(t)t.content='Súper';u.searchParams.delete('super');if(u.hash==='#super')u.hash='';history.replaceState(null,'',u.pathname+u.search+u.hash)}return on||sessionStorage.getItem(K)==='1'}catch(e){return false}})();
function apply(msg){derive();save();render();sheetRender();searchRender();menuRender();armRender();tgRender();tabsRender();mesRender();peekRender();gtop();if(msg){LASTMSG=msg;toast(msg)}if(DEEP&&D){DEEP=false;try{sessionStorage.removeItem('cocina_super')}catch(e){}openSheet('super')}}
// Deshacer: el guardado espera 5 s; si tocas Deshacer, se cancela y vuelve todo como estaba.
function commit(){if(!UNDO)return;clearTimeout(UNDO.t);const u=UNDO;UNDO=null;pending--;srv(u.fn,...u.args)}
function later(snap,fn,...args){commit();pending++;busy();UNDO={snap,fn,args,t:setTimeout(commit,5000)};toast(LASTMSG,true)}
function undo(){if(!UNDO)return;clearTimeout(UNDO.t);D=JSON.parse(UNDO.snap);UNDO=null;pending--;busy();closeSheet();apply('Deshecho');save()}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')commit()});
window.addEventListener('pagehide',commit);
function srv(fn,...args){OUT.push({fn,args});saveOut();flush()}
function flush(){
  if(flushing||!OUT.length){busy();return}
  flushing=true;pending++;busy();const op=OUT[0];
  GS().withSuccessHandler(()=>{OUT.shift();saveOut();flushing=false;pending--;busy();flush()})
    .withFailureHandler(e=>{flushing=false;pending--;
      if(e.net){busy();clearTimeout(retryT);retryT=setTimeout(flush,15000);return} // sin red: queda en la cola
      OUT.shift();saveOut();busy();toast('No se guardó: '+e.message);load();flush()})[op.fn](...op.args);
}
addEventListener('online',flush);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')flush()});
let loading=false,lastLoad=0;
function load(){
  if(loading)return;loading=true;lastLoad=Date.now();
  busy(D?'actualizando…':'cargando…');
  GS().withSuccessHandler(d=>{loading=false;if(pending||OUT.length){busy();return}D=d;apply();busy()}).withFailureHandler(e=>{loading=false;busy('sin conexión');if(e.message)toast(e.message)}).getData();
}
// Al volver a la app (p. ej. después de anotar con Siri) se trae lo nuevo; y cada 45 s mientras está abierta.
const fresh=()=>{if(document.visibilityState==='visible'&&!pending&&!OUT.length&&!UNDO&&Date.now()-lastLoad>3000)load()};
document.addEventListener('visibilitychange',fresh);addEventListener('pageshow',fresh);addEventListener('focus',fresh);
setInterval(()=>{if(Date.now()-lastLoad>45000)fresh()},15000);
function badge(i){
  if(i.dias==null) return '<div class="badge">—</div>';
  const cls=i.dias<=0?'red':i.dias<=2?'amb':'ok';
  const t=i.dias<0?'vencido':i.dias===0?'hoy':i.dias===1?'mañana':'en<br>'+i.dias+' días';
  return '<div class="badge '+cls+'">'+t+'</div>';
}
function fdate(s){if(!s)return'';const d=new Date(s+'T00:00:00');return d.toLocaleDateString('es',{weekday:'short',day:'numeric',month:'short'})}
// Receta que mejor usa un ingrediente
const recFor=n=>D.rec.filter(r=>r.ing.includes(n)).sort((a,b)=>a.faltan.length-b.faltan.length||b.score-a.score)[0];
// Repaso: lo que lleva tiempo en casa sin que nadie confirme que sigue ahí (perecederos 7 días, el resto 21; el congelador no).
const stale=i=>{if(i.ubi==='Congelador')return false;const base=[i.entrada,i.rev].filter(Boolean).sort().pop();return !!base&&diff(D.hoy||fmt(new Date()),base)>=((i.tipo==='Perecedero'||i.tipo==='Sobra')?7:21)};
// Fecha en palabras: lo vencido y lo de hoy en rojo, 1–2 días en ámbar; el resto, la fecha normal.
const venceTxt=i=>{if(!i.vence)return 'sin caducidad';const d=i.dias;if(d==null||d>2)return 'vence '+fdate(i.vence);return '<b class="vt '+(d<=0?'r':'y')+'">'+(d<0?'venció '+(d===-1?'ayer':'hace '+-d+' días'):d===0?'vence hoy':d===1?'vence mañana':'vence en 2 días')+'</b>'};
const cantDots=c=>({Lleno:'●●●',Medio:'●●○',Poco:'●○○'}[c]||'●●●');
const recOkList=()=>D.rec.filter(r=>r.faltan.length<=1).sort((a,b)=>a.faltan.length-b.faltan.length||b.score-a.score);
// Componentes (base / proteína / salsa) de una receta y armar platos combinándolos.
const ROLES=[['base','Base','🍚'],['proteina','Proteína','🍗'],['salsa','Salsa','🥣']];
const compLine=r=>{const c=r.cmp||{},p=ROLES.filter(x=>c[x[0]]).map(x=>'<span>'+x[2]+' '+esc(c[x[0]])+'</span>');return (p.length?'<div class="cmpl">'+p.join('')+'</div>':'')+((c.opc||[]).length?'<div class="cmpo">+ opcional: '+c.opc.map(esc).join(' · ')+'</div>':'')};
const compsOf=rol=>(D.comps||[]).filter(c=>norm(c.rol)===norm(rol));
function armSel(){const A=UI.arm||{},o={};ROLES.forEach(x=>{const c=A[x[0]]&&compsOf(x[1]).find(y=>y.n===A[x[0]]);if(c)o[x[0]]=c});return o}
function armInfo(){const s=armSel(),ks=Object.keys(s);if(!ks.length)return null;const ing=[];ks.forEach(k=>s[k].ing.forEach(x=>{if(!ing.includes(x))ing.push(x)}));const have=new Set(D.inv.map(i=>i.n));
  const rec=D.rec.find(r=>{const c=r.cmp||{};return ROLES.every(x=>(c[x[0]]||'')===(s[x[0]]?s[x[0]].n:''))});
  const lc=t=>t.charAt(0).toLowerCase()+t.slice(1),nm=rec?rec.n:(s.base?s.base.n:'')+(s.proteina?(s.base?' con '+lc(s.proteina.n):s.proteina.n):'')+(s.salsa?(s.base||s.proteina?' y '+lc(s.salsa.n):s.salsa.n):'');
  return {s,ing,tengo:ing.filter(x=>have.has(x)),faltan:ing.filter(x=>!have.has(x)),rec,nm}}
function armRender(){if(!D)return;const A=UI.arm||{},n=(D.comps||[]).length,have=new Set(D.inv.map(i=>i.n));$('aN').textContent=n?n+' piezas':'';
  if(!n){$('arm').innerHTML='<div class="empty">Sin componentes todavía.</div>';return}
  const inf=armInfo();
  $('arm').innerHTML=ROLES.map(x=>{const l=compsOf(x[1]);return l.length?'<div class="arl">'+x[2]+' '+x[1]+'</div><div class="chips">'+l.map(c=>'<button type="button" class="chip ach'+(A[x[0]]===c.n?' sel':c.ing.every(i=>have.has(i))?' h':'')+'" data-arm="'+x[0]+'" data-v="'+esc(c.n)+'">'+esc(c.n)+'</button>').join('')+'</div>':''}).join('')+
    (inf?'<div class="arr"><div class="t"><b>'+esc(inf.nm)+'</b>'+faltaTag(inf)+'</div>'+(inf.rec?'<div class="rm">👨‍🍳 Ya está en tus recetas</div>':'')+'<div class="chips">'+inf.tengo.map(x=>'<span class="chip h">'+esc(x)+'</span>').join('')+inf.faltan.map(x=>'<span class="chip f">falta '+esc(x)+'</span>').join('')+'</div>'+
    ROLES.filter(x=>inf.s[x[0]]&&inf.s[x[0]].prep).map(x=>'<p class="rs-p">'+x[2]+' '+esc(inf.s[x[0]].prep)+'</p>').join('')+
    '<div class="rs-a"><button class="a in" data-armplan="1">📅 Al plan de hoy</button>'+(inf.faltan.length?'<button class="a" data-armfalt="1">🛒 Agregar faltantes</button>':'')+'</div><button class="rs-x" data-armclr="1">Limpiar</button></div>':'<div class="rhint">Toca una pieza de cada grupo para armar el plato. <b class="lg g">verde</b> = la tienes en casa.</div>');
  const sel=Object.values(armSel());$('pk_cArm').innerHTML=sel.length?'<div class="ptop"><span class="pt">'+esc(inf.nm)+'</span>'+faltaTag(inf)+'</div>':'<div class="pcs">'+ROLES.map(x=>'<span class="pk">'+x[2]+' '+compsOf(x[1]).length+' '+x[1].toLowerCase()+'s'+'</span>').join('')+'</div>'}
const faltaTag=r=>!r.faltan.length?'<span class="st ok">Tienes todo</span>':r.faltan.length===1?'<span class="st y">Falta 1</span>':'<span class="st">Faltan '+r.faltan.length+'</span>';
function render(){
  const inv=D.inv, urg=inv.filter(i=>i.dias!=null&&i.dias<=2).sort((a,b)=>a.dias-b.dias), poco=inv.filter(i=>i.cant==='Poco');
  const recOk=recOkList(),fl0=D.compras.filter(c=>c.flash);
  $('kUrg').textContent=urg.length; $('kUrgS').textContent=urg.slice(0,3).map(i=>i.n).join(', ')||'Nada urgente';
  $('kRec').textContent=recOk.length; $('kRecS').textContent=recOk[0]?'Top: '+recOk[0].n:'—';
  $('kPoco').textContent=poco.length; $('kPocoS').textContent=poco.slice(0,3).map(i=>i.n).join(', ')||'—';
  $('kCasa').textContent=fl0.length; $('kCasaS').textContent=fl0.slice(0,3).map(c=>c.n).join(', ')||'Nada urgente';
  $('hoyFecha').textContent=fdate(D.hoy);
  CARDS.forEach(id=>$(id).classList.toggle('min',!!UI.min[id]));syncAll();
  $('catList').innerHTML=D.cat.map(c=>'<option value="'+esc(c.n)+'">').join('');
  $('urg').innerHTML=urg.length?urg.map(i=>'<div class="item" data-irow="'+esc(i.id)+'">'+badge(i)+fjB(i)+'<div class="it"><div class="n">'+esc(i.n)+(i.tipo==='Sobra'?'<span class="pill sobra">sobra</span>':'')+'</div><div class="m">'+esc(i.ubi)+(()=>{const rr=recFor(i.n);return rr?' · <span class="rto">→ '+esc(rr.n)+'</span>':' · '+venceTxt(i)})()+'</div></div><div class="acts">'+(i.usar?'<button class="a on" data-usar="'+esc(i.id)+'" title="Quitar de usar primero">⚡</button>':'')+'<button class="a ext" data-extm="'+esc(i.id)+'" title="Todavía está bueno: darle más días">⏳</button><button class="a in" data-s="Consumido" data-id="'+esc(i.id)+'" title="Consumido">✓</button><button hidden class="a out" data-s="Desperdiciado" data-id="'+esc(i.id)+'" title="Se perdió / se botó">✕</button></div></div>').join(''):'<div class="empty">Nada por vencer en los próximos 2 días.</div>';
  {const nv=urg.filter(i=>i.dias<0).length;$('urgClr').hidden=!nv;$('urgClr').textContent='✕ Botar vencidos ('+nv+')';}
  {const recHTML=(r,k)=>'<div class="rec" data-k="'+k+'"><div class="t"><b>'+esc(r.n)+'</b>'+faltaTag(r)+'</div><div class="rm">'+esc(r.tipo||'')+(r.min?' · '+esc(r.min)+' min':'')+'</div>'+compLine(r)+'<div class="chips">'+r.rescata.map(x=>'<span class="chip r">⚡ '+esc(x)+'</span>').join('')+r.tengo.filter(x=>!r.rescata.includes(x)).map(x=>'<span class="chip h">'+esc(x)+'</span>').join('')+r.faltan.map(x=>'<span class="chip f">falta '+esc(x)+'</span>').join('')+'</div><div class="more">'+esc(r.pasos||'')+(r.link?' <a href="'+esc(r.link)+'" target="_blank" style="color:var(--in)">ver ↗</a>':'')+(r.faltan.length?'<div><button class="a" data-falt="'+esc(r.id)+'">Agregar lo que falta a compras</button></div>':'')+'<div><button class="a in" data-cook="'+esc(r.id)+'">Cociné esto</button></div>'+'<div><button class="a out" data-delrec="'+esc(r.id)+'">Quitar receta</button></div>'+'</div></div>';const RO=['Desayuno','Almuerzo','Cena','Snack','Acompañante'],G={};D.rec.forEach(r=>{const k=String(r.tipo||'Otras').split('/')[0].trim()||'Otras';(G[k]=G[k]||[]).push(r)});const top=D.rec.slice().sort((a,b)=>a.faltan.length-b.faltan.length||b.score-a.score).slice(0,3);$('recs').innerHTML=!UI.recAll?top.map(recHTML).join('')+(D.rec.length>3?'<button class="a vm" data-recall="1">Ver todas ('+D.rec.length+')</button>':''):(D.rec.length>3?'<button class="a vm" data-recall="0">Ver solo las 3 mejores</button>':'')+Object.keys(G).sort((a,b)=>(RO.indexOf(a)+99)%99-(RO.indexOf(b)+99)%99).map(k=>{const l=G[k],resc=l.filter(r=>r.rescata.length).length,ok=l.filter(r=>!r.faltan.length).length;return grpBox('rec:'+k,k,l.length,(resc?' <span class="tag y">⚡ '+resc+'</span>':'')+(ok?' <span class="tag h">'+ok+' completas</span>':''),l.map(recHTML).join(''))}).join('')||'<div class="empty">Sin recetas.</div>'}
  {const ckat=c=>(catOf(c.n)||classify(c.n)).cat;const fl=D.compras.filter(c=>c.flash).sort((a,b)=>supSort(par(ckat(a)),par(ckat(b)))),rest=D.compras.filter(c=>!c.flash);
  $('fN').textContent=fl.length?fl.length+' para ya':'';
  $('flash').innerHTML=fl.length?fl.map(c=>'<div class="item"><button class="chk" data-comp="'+esc(c.id)+'" title="Comprado"></button><div class="it" data-rn="'+esc(c.n)+'"><div class="n">'+esc(c.n)+' <span class="rnp">✎</span></div>'+(c.nota?'<div class="m">'+esc(c.nota)+'</div>':'')+botTag(c.n)+'</div><div class="acts"><button class="a rt" data-ret="'+esc(c.n)+'" title="Retirar: no volver a comprarlo">✕</button><button class="a fz on" data-flash="'+esc(c.id)+'" data-on="0" title="Quitar de flash">⚡</button></div></div>').join(''):'<div class="empty">Toca ⚡ en una compra para traerla aquí.</div>';
  $('cN').textContent=rest.length?rest.length+' pendientes':'';
  {const nf=fl0.length;$('superB').hidden=!nf;$('superB').textContent='🛒 Modo súper · '+nf;$('superH').hidden=$('superF').hidden=!nf;$('superH').textContent='🛒 Modo súper · '+nf;document.body.classList.toggle('hasfab',!!nf);}
  const cg={};rest.forEach(c=>{const k=par(ckat(c));(cg[k]=cg[k]||[]).push(c)});
  const cRow=c=>'<div class="item"><button class="chk" data-comp="'+esc(c.id)+'" title="Comprado"></button><div class="it" data-rn="'+esc(c.n)+'"><div class="n">'+esc(c.n)+' <span class="rnp">✎</span></div>'+(c.nota?'<div class="m">'+esc(c.nota)+'</div>':'')+botTag(c.n)+'</div><div class="acts"><button class="a rt" data-ret="'+esc(c.n)+'" title="Retirar: no volver a comprarlo">✕</button><button class="a fz" data-flash="'+esc(c.id)+'" data-on="1" title="A compras flash">⚡</button></div></div>';
  $('compras').innerHTML=rest.length?Object.keys(cg).sort(supSort).map(k=>(k==='Otros'?(a,b,c,d)=>grpBox(a,b,c,'',d):grpO)('comp:'+k,k,cg[k].length,(cg[k].length>1?'<button class="a allf" data-allflash="'+esc(k)+'">⚡ Todo a flash</button>':'')+(k==='Otros'?subList(cg[k],ckat,cRow):cg[k].map(cRow).join('')))).join(''):'<div class="empty">Lista vacía.</div>';
  const have=new Set(D.inv.map(i=>i.n)),inList=new Set(D.compras.map(c=>c.n)),H=D.hist||{};
  const sg=Object.keys(H).filter(n=>!have.has(n)&&!inList.has(n)&&!(catOf(n)||{}).ret).sort((a,b)=>H[b]-H[a]).slice(0,8);
  $('sug').innerHTML=sg.length?'<div class="l">Sueles comprar y ya no tienes:</div><div class="chips">'+sg.map(n=>'<button class="chip" data-sug="'+esc(n)+'">+ '+esc(n)+'</button>').join('')+'</div>':'';}
  const places=ORD.filter(u=>inv.some(i=>i.ubi===u)).concat([...new Set(inv.map(i=>i.ubi))].filter(u=>!ORD.includes(u)));
  if(UI.invF&&!places.includes(UI.invF))UI.invF='';
  $('invF').innerHTML=['',...places].map(u=>'<button type="button" class="fc'+((UI.invF||'')===u?' on':'')+'" data-invf="'+esc(u)+'">'+(u?gi(u)+esc(u)+' <span>'+inv.filter(i=>i.ubi===u).length+'</span>':'Todo')+'</button>').join('');
  const invRow2=i=>'<div class="item" data-irow="'+esc(i.id)+'">'+fjB(i)+'<div class="it"><div class="n">'+esc(i.n)+(i.tipo==='Sobra'?'<span class="pill sobra">sobra</span>':'')+(i.usar?' <span class="uz">⚡</span>':'')+'</div><div class="m">'+venceTxt(i)+(i.nota?' · '+esc(i.nota):'')+'</div></div><div class="acts"><button class="a dots c'+(i.cant||'Lleno')+'" data-cant="'+esc(i.id)+'" data-v="'+({Lleno:'Medio',Medio:'Poco',Poco:'Lleno'}[i.cant]||'Poco')+'" title="Cantidad en casa: '+esc((i.cant||'Lleno').toLowerCase())+'">'+cantDots(i.cant)+'</button><button class="a in" data-s="Consumido" data-id="'+esc(i.id)+'" title="Consumido">✓</button><button hidden class="a out" data-s="Desperdiciado" data-id="'+esc(i.id)+'" title="Se perdió / se botó">✕</button></div></div>';
  const g={};
  inv.filter(i=>!UI.invF||i.ubi===UI.invF).forEach(i=>{const k=UI.invF?par(i.cat||'Otro'):(i.ubi||'Otro');(g[k]=g[k]||[]).push(i)});
  document.querySelectorAll('#invMode button').forEach(b=>b.classList.toggle('on',b.dataset.mode===(UI.inv||'lugar')));
  $('dN').textContent=inv.length+' cosas';
  {const n=inv.filter(stale).length,dp=dups();$('rep').innerHTML=(n?'<button class="a rep" data-rep="1">🧹 Repasar casa · '+n+' sin revisar</button>':'')+(dp.length?'<button class="a rep" data-dupk="1">🔁 Juntar repetidos · '+dp.map(l=>esc(l[0].n)).slice(0,3).join(', ')+'</button>':'')}
  $('desp').innerHTML=UI.invF?Object.keys(g).sort(supSort).map(k=>(k==='Otros'?'':grpH(k,g[k].length))+(k==='Otros'?grpBox('invO:'+UI.invF,'Otros',g[k].length,'',subList(g[k].sort((a,b)=>a.n.localeCompare(b.n)),i=>i.cat||'Otro',invRow2)):g[k].sort((a,b)=>a.n.localeCompare(b.n)).map(invRow2).join(''))).join(''):Object.keys(g).sort(UI.invF?((a,b)=>a.localeCompare(b,'es')):((a,b)=>((ORD.indexOf(a)+99)%99)-((ORD.indexOf(b)+99)%99))).map(u=>grpBox('desp:'+(UI.inv||'lugar')+':'+u,u,g[u].length,(g[u].some(i=>i.dias!=null&&i.dias<=2)?' <span class="tag r">'+(x=>x+(x===1?' urgente':' urgentes'))(g[u].filter(i=>i.dias!=null&&i.dias<=2).length)+'</span>':'')+(g[u].some(i=>i.cant==='Poco')?' <span class="tag y">'+g[u].filter(i=>i.cant==='Poco').length+' poco</span>':''),g[u].sort((a,b)=>a.n.localeCompare(b.n)).map(invRow2).join(''))).join('');
}
let KPI=null, COOK=null, ITEM=null, RN='', REC=null;
function invRow(i,acts){return '<div class="item">'+badge(i)+fjB(i)+'<div class="it"><div class="n">'+esc(i.n)+(i.tipo==='Sobra'?'<span class="pill sobra">sobra</span>':'')+(i.cant==='Poco'?'<span class="pill poco">poco</span>':i.cant==='Medio'?'<span class="pill medio">medio</span>':'')+'</div><div class="m">'+esc(i.ubi)+' · '+venceTxt(i)+(i.nota?' · '+esc(i.nota):'')+'</div></div><div class="acts">'+acts(i)+'</div></div>'}
const A={ok:i=>'<button class="a in" data-s="Consumido" data-id="'+esc(i.id)+'" title="Consumido">✓</button>',bad:i=>'<button class="a out" data-s="Desperdiciado" data-id="'+esc(i.id)+'" title="Se perdió / se botó">✕</button>',acabo:i=>'<button class="a" data-acabo="'+esc(i.id)+'">se acabó</button>',cant:i=>'<button class="a" data-cant="'+esc(i.id)+'" data-v="'+({Lleno:'Medio',Medio:'Poco',Poco:'Lleno'}[i.cant]||'Poco')+'" title="Cambiar cantidad">'+(i.cant||'lleno').toLowerCase()+'</button>',usar:i=>'<button class="a'+(i.usar?' on':'')+'" data-usar="'+esc(i.id)+'" title="Usar primero">⚡</button>'};
// Receta dentro de la ficha del producto: compacta, sin título repetido (va en el summary).
// Vencimiento en la ficha: estado actual + atajos (Hoy, Mañana, +3, +1 semana) + calendario. Antes de la fecha actual = "usar antes"; después = extender (cuenta).
function vzBox(i){const t=fmt(new Date()),d=i.vence?diff(i.vence,t):null;
  const st=i.vence?(d<0?'vencido · '+fdate(i.vence):d===0?'hoy':d===1?'mañana':'en '+d+' días · '+fdate(i.vence)):'sin fecha',cl=d==null?'':d<=0?' r':d<=2?' y':' g';
  return '<div class="vz"><div class="vzh"><span>⏳ Vence</span><span class="vzs'+cl+'">'+st+'</span></div><div class="vzc">'+[['Hoy',0],['Mañana',1],['+3 días',3],['+1 sem',7]].map(x=>{const y=plus(t,x[1]);return '<button class="a'+(i.vence===y?' sel':'')+'" data-vset="'+esc(i.id)+'" data-d="'+y+'">'+x[0]+'</button>'}).join('')+'<label class="a vzd" title="Elegir fecha">📅<input type="date" data-vdate="'+esc(i.id)+'" value="'+esc(i.vence||'')+'" min="'+t+'"></label></div>'+(i.usar?'<button class="vzx" data-vclr="'+esc(i.id)+'">Quitar fecha manual</button>':'')+'</div>'}
function recSug(r){return '<div class="rs-m">'+esc(r.tipo||'')+(r.min?' · '+esc(r.min)+' min':'')+'</div>'+compLine(r)+'<div class="chips">'+r.rescata.map(x=>'<span class="chip r">⚡ '+esc(x)+'</span>').join('')+r.tengo.filter(x=>!r.rescata.includes(x)).map(x=>'<span class="chip h">'+esc(x)+'</span>').join('')+r.faltan.map(x=>'<span class="chip f">falta '+esc(x)+'</span>').join('')+'</div>'+(r.pasos?'<p class="rs-p">'+esc(r.pasos)+'</p>':'')+'<div class="rs-a"><button class="a in" data-cook="'+esc(r.id)+'">✓ Cociné esto</button>'+(r.faltan.length?'<button class="a" data-falt="'+esc(r.id)+'">🛒 Agregar faltantes</button>':'')+'</div><button class="rs-x" data-delrec="'+esc(r.id)+'">Quitar receta</button>'}
function recRow(r){return '<div class="rec open"><div class="t"><b>'+esc(r.n)+'</b><span>'+esc(r.tipo||'')+(r.min?' · '+esc(r.min)+' min':'')+'</span></div>'+compLine(r)+'<div class="chips">'+r.rescata.map(x=>'<span class="chip r">⚡ '+esc(x)+'</span>').join('')+r.tengo.filter(x=>!r.rescata.includes(x)).map(x=>'<span class="chip h">'+esc(x)+'</span>').join('')+r.faltan.map(x=>'<span class="chip f">falta '+esc(x)+'</span>').join('')+'</div><div class="more">'+esc(r.pasos||'')+(r.faltan.length?'<div><button class="a" data-falt="'+esc(r.id)+'">Agregar lo que falta a compras</button></div>':'')+'<div><button class="a in" data-cook="'+esc(r.id)+'">Cociné esto</button></div>'+'<div><button class="a out" data-delrec="'+esc(r.id)+'">Quitar receta</button></div>'+'</div></div>'}
function sheetRender(){
  if(!KPI||!D)return; const inv=D.inv;
  const grouped=(list,acts)=>{const g={};list.forEach(i=>{const k=invKey(i);(g[k]=g[k]||[]).push(i)});return Object.keys(g).sort(invSort).map(u=>grpO('sh:'+u,u,g[u].length,g[u].sort((a,b)=>a.n.localeCompare(b.n)).map(i=>invRow(i,acts)).join(''))).join('')};
  let t,c,b;
  if(KPI==='recibo'){if($('shB').dataset.cook==='recibo')return;$('shT').innerHTML='<i style="--c:var(--in)"></i>Recibo · '+RCPT.length+' productos';$('shB').innerHTML='<div style="color:var(--faint);font-size:13px;margin-bottom:8px">Revisa los nombres, desmarca lo que no es comida y toca agregar. Lo que esté en tu lista de compras se marca como comprado.</div>'+RCPT.map((n,k)=>'<div class="rr"><input type="checkbox" data-rk="'+k+'" checked><input type="text" data-rn="'+k+'" value="'+esc(n)+'"><small>'+esc((catOf(n)||classify(n)).cat)+'</small></div>').join('')+'<button class="go2" data-rcok="1">Agregar a la casa</button>';$('shB').dataset.cook='recibo';return}
  if(KPI==='cook'){const r=D.rec.find(x=>x.id===COOK)||{n:'',ing:[]};if($('shB').dataset.cook===COOK)return;const items=D.inv.filter(i=>r.ing.includes(i.n));t='Cociné: '+r.n;c='var(--in)';b=(items.length?'<div class="m" style="color:var(--faint);font-size:13px;margin-bottom:6px">Marca lo que usaste (sale de la casa):</div>'+items.map(i=>'<label class="ck"><input type="checkbox" data-ckid="'+esc(i.id)+'"'+((i.tipo==='Perecedero'||i.tipo==='Sobra')&&i.ubi!=='Congelador'?' checked':'')+'><span>'+esc(i.n)+'</span><small>'+esc(i.ubi)+'</small></label>').join(''):'<div class="empty">No hay ingredientes de esta receta en casa.</div>')+'<div class="cookf"><select id="ckS"><option value="">No sobró</option><option value="2" selected>Sobró · 2 días</option><option value="1">Sobró · 1 día</option></select><input id="ckN" value="'+esc(r.n)+'" placeholder="Nombre de la sobra"></div><button class="go2" data-cookok="'+esc(r.id)+'">Listo</button>';$('shT').innerHTML='<i style="--c:'+c+'"></i>'+esc(t);$('shB').innerHTML=b;$('shB').dataset.cook=COOK;return}
  if(KPI==='rn'){if($('shB').dataset.cook==='rn:'+RN)return;$('shT').innerHTML='<i style="--c:var(--dim)"></i>Cambiar nombre';$('shB').innerHTML='<div style="color:var(--faint);font-size:13px;margin-bottom:8px">Cambia en casa y en compras. El nombre viejo deja de volver a compras.</div><input id="rnI" class="mvc" value="'+esc(RN)+'" maxlength="60"><button class="go2" data-rnok="1">Guardar</button>';$('shB').dataset.cook='rn:'+RN;setTimeout(()=>{const x=$('rnI');if(x){x.focus();x.select()}},50);return}
  delete $('shB').dataset.cook;
  if(KPI==='item'){const i=inv.find(x=>x.id===ITEM);if(!i){closeSheet();return}t=i.n;c='var(--dim)';b='<div class="m" style="color:var(--faint);font-size:13px;margin-bottom:10px">'+esc(i.ubi)+' · '+venceTxt(i)+(i.nota?' · '+esc(i.nota):'')+'</div>'+(()=>{const rr=recFor(i.n);return rr?'<details class="rsug"><summary><span>👨‍🍳 <b>'+esc(rr.n)+'</b></span></summary>'+recSug(rr)+'</details>':''})()+'<div class="isel">'+['Lleno','Medio','Poco'].map(v=>'<button class="a'+((i.cant||'Lleno')===v?' on':'')+'" data-cant="'+esc(i.id)+'" data-v="'+v+'">'+cantDots(v)+' '+v.toLowerCase()+'</button>').join('')+'</div>'+((i.ext||0)>=3?'<div class="warn">Ya lo extendiste '+i.ext+' veces. ¿De verdad sigue ahí y bueno?</div>':'')+vzBox(i)+'<button class="a rnb" data-rnm="'+esc(i.n)+'">✎ Cambiar nombre</button><div class="il">Lugar</div><div class="isel">'+ORD.map(u=>'<button class="a'+(i.ubi===u?' on':'')+'" data-mvu="'+esc(i.id)+'" data-v="'+u+'">'+ICO[u]+' '+u+'</button>').join('')+'</div><div class="il">Categoría</div><select class="mvc" data-mvc="'+esc(i.id)+'">'+SUPER.filter(k=>k!=='Otros').concat(['Cocinado']).map(k=>'<option'+(i.cat===k?' selected':'')+'>'+k+'</option>').join('')+'<optgroup label="Otros">'+NOFOOD.map(k=>'<option value="'+k+'"'+(i.cat===k?' selected':'')+'>'+(k==='Otro'?'Otros':k)+'</option>').join('')+'</optgroup>'+'</select><div class="iacts"><button class="a" data-acabo="'+esc(i.id)+'">Se acabó → compras</button><button class="a in" data-s="Consumido" data-id="'+esc(i.id)+'">✓ Consumido</button><button class="a out" data-s="Desperdiciado" data-id="'+esc(i.id)+'">✕ Se perdió</button></div>';}
  if(KPI==='super'){const ck=c=>(catOf(c.n)||classify(c.n)).cat,fl=D.compras.filter(c=>c.flash),g={};
    // Modo súper: solo lo de compras flash, separado por categorías del súper (como el resto de la lista).
    fl.forEach(c=>{const k=par(ck(c));(g[k]=g[k]||[]).push(c)});
    const row=c=>'<button type="button" class="sp" data-spc="'+esc(c.id)+'"><span class="spk"></span><span class="spn">'+esc(c.n)+(c.nota?'<small>'+esc(c.nota)+'</small>':'')+((D.bot||{})[c.n]>=2?'<small class="bt">⚠ se botó ×'+D.bot[c.n]+' · compra menos</small>':'')+'</span></button>';
    t='Súper · '+(fl.length?fl.length+' quedan':'listo');c='var(--in)';
    b=fl.length?Object.keys(g).sort(supSort).map(k=>'<div class="sph">'+gi(k)+esc(k)+'</div>'+g[k].sort((a,b)=>supSort(ck(a),ck(b))||a.n.localeCompare(b.n,'es')).map(row).join('')).join('')+'<div class="rhint" style="margin-top:14px">Toca lo que metes al carro: pasa a casa con su fecha.</div>':'<div class="empty">'+(D.compras.length?'Nada en flash. Toca ⚡ en una compra para llevarla al súper.':'Todo comprado. 🎉')+'</div>'}
  if(KPI==='dup'){const l=dups();t='Repetidos · '+l.length;c='var(--gold)';b=l.length?'<div class="rhint">Mismo producto en varias filas. <b>Juntar</b> deja una sola (la de fecha más lejana).</div>'+l.map(g=>'<div class="dg"><div class="dgh"><b>'+esc(g[0].n)+'</b> ×'+g.length+'<button class="a in" data-dup="'+esc(norm(g[0].n))+'">Juntar</button></div>'+g.map(i=>'<div class="m">'+esc(i.ubi)+' · '+venceTxt(i)+' · '+esc((i.cant||'Lleno').toLowerCase())+'</div>').join('')+'</div>').join(''):'<div class="empty">Sin repetidos. 👌</div>'}
  if(KPI==='receta'){const r=D.rec.find(x=>x.id===REC);if(!r){closeSheet();return}t=r.n;c='var(--in)';b=recSug(r)}
  if(KPI==='rep'){const l=inv.filter(stale).sort((a,b)=>(a.rev||a.entrada||'').localeCompare(b.rev||b.entrada||''));t='Repasar casa · '+l.length;c='var(--gold)';b=l.length?'<div class="rhint">¿Sigue ahí? Toca <b>Sigue</b>, o sácalo si ya no está.</div>'+l.map(i=>invRow(i,i=>'<button class="a" data-rev="'+esc(i.id)+'">Sigue</button>'+A.acabo(i)+A.bad(i))).join('')+(l.length>1?'<button class="a go3" data-revall="1">✓ Todo lo demás sigue</button>':''):'<div class="empty">Todo revisado. 👌</div>'}
  if(KPI==='urg'){const l=inv.filter(i=>i.dias!=null&&i.dias<=2).sort((a,b)=>a.dias-b.dias);t='Por vencer';c='var(--out)';b=l.map(i=>invRow(i,i=>(i.usar?A.usar(i):'')+A.ok(i)+A.bad(i))).join('')||'<div class="empty">Nada por vencer en los próximos 2 días.</div>'}
  if(KPI==='rec'){const l=recOkList();t='Puedes cocinar ya';c='var(--in)';b=l.map(recRow).join('')||'<div class="empty">Ninguna receta con lo que hay.</div>'}
  if(KPI==='poco'){const l=inv.filter(i=>i.cant==='Poco');t='Queda poco';c='var(--gold)';b=l.length?grouped(l,i=>A.cant(i)+A.usar(i)+A.acabo(i)):'<div class="empty">Nada en poco.</div>'}
  if(KPI==='casa'){t='En casa · '+inv.length;c='var(--dim)';b=grouped(inv,i=>A.cant(i)+A.usar(i)+A.acabo(i)+A.ok(i)+A.bad(i))}
  $('shT').innerHTML='<i style="--c:'+c+'"></i>'+esc(t); $('shB').innerHTML=b;
}
function openSheet(k){KPI=k;$('sheet').classList.toggle('super',k==='super');sheetRender();$('sheet').classList.add('on');document.body.style.overflow='hidden';if(k==='super')wake(true)}
function closeSheet(){if(KPI==='super')wake(false);KPI=null;COOK=null;delete $('shB').dataset.cook;$('sheet').classList.remove('on','super');document.body.style.overflow=''}
// Pantalla encendida en el súper (si el navegador lo permite).
let WL=null;function wake(on){try{if(on){if(navigator.wakeLock&&!WL)navigator.wakeLock.request('screen').then(w=>{WL=w;w.addEventListener('release',()=>{WL=null})}).catch(()=>{})}else if(WL){WL.release();WL=null}}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&KPI==='super')wake(true)});
document.querySelectorAll('[data-kpi]').forEach(e=>e.addEventListener('click',()=>{if(e.dataset.kpi==='flash'){setTab('compras');$('cFlash').scrollIntoView({behavior:'smooth',block:'start'});return}openSheet(e.dataset.kpi)}));
$('shX').onclick=closeSheet;
$('sheet').addEventListener('click',e=>{if(e.target.id==='sheet')closeSheet()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeSheet()});

// Reglas iguales a las del servidor. [regex, categoria, tipo, dias, lugar]  — el primero que coincide gana. Pensado para una cocina en Israel.
const CLS_RULES = [
  ['regal', 'Otro', 'Despensa', '', 'Despensa'],
  ['pasta de dientes|cepillo de dientes|hilo dental|listerine|enjuague bucal|champ[uú]|shampoo|acondicionador|desodorante|toallitas|toalla femenina|crema corporal|afeitar|jab[oó]n de (manos|ba[nñ]o)|משחת שיניים|מברשת שיניים|מי פה|שמפו|מרכך שיער|דאודורנט|מגבונים|סבון ידיים', 'Higiene', 'Despensa', '', 'Despensa'],
  ['desengras|esponja|detergente|lavavajillas|lavaplatos|jab[oó]n|limpia|lej[ií]a|cloro|ambientador|suavizante|trapo|guantes|מסיר שומנים|ספוג|נוזל כלים|אקונומיקה|מטהר אוויר|סבון|מרכך כביסה|אבקת כביסה|מטליות', 'Limpieza', 'Despensa', '', 'Despensa'],
  ['papel|aluminio|bolsa|servillet|film|toalla|נייר|אלומיניום|שקיות|מגבות נייר|ניילון נצמד', 'Productos de cocina', 'Despensa', '', 'Despensa'],
  ['helado|גלידה', 'Dulces y snacks', 'Congelado', '', 'Congelador'],
  ['en lata|enlatad|conserva|crema de coco|leche de coco|שימורים|קופסת', 'Conservas', 'Despensa', '', 'Despensa'],
  ['tahini|tehina|טחינה', 'Salsas y especias', 'Despensa', '', 'Despensa'],
  ['hummus|humus|חומוס מוכן|מטבוחה|matbuja|baba|chatzil|guacamole', 'Salsas y especias', 'Perecedero', 5, 'Nevera'],
  ['salsa|ketchup|mayonesa|mostaza|soya|soja|vinagre|aceite|\\bsal\\b|pimienta|comino|p[aá]prika|zaatar|za.atar|sumac|especia|caldo|miel|sil[aá]n|\\bamba\\b|schug|zhug|s.hug|harissa|ajo triturado|aj[ií] amarillo|רוטב|קטשופ|מיונז|חרדל|סויה|חומץ|שמן|מלח|כמון|פפריקה|זעתר|סומק|דבש|סילאן|עמבה|סחוג', 'Salsas y especias', 'Despensa', '', 'Despensa'],
  ['ch[ií]a|nuez|nueces|almendra|anacardo|caj[uú]|pistach|semilla|s[eé]samo|linaza|man[ií]\\b|cacahuate|girasol|pecan|פיצוח|שקדים|אגוז|צ.יה|פשתן|שומשום|בוטנים|גרעינים', 'Semillas y frutos secos', 'Despensa', '', 'Despensa'],
  ['chocolate|galleta|dulce|caramelo|chips|snack|\\bbamba\\b|bisli|halv|במבה|ביסלי|שוקולד|עוגיות|חלבה|ופל', 'Dulces y snacks', 'Despensa', '', 'Despensa'],
  ['\\bagua\\b|jugo|zumo|soda|cerveza|vino|caf[eé]|\\bt[eé]\\b|kombucha|refresco|\\bcola\\b|coca|מים|מיץ|בירה|יין|קפה|\\bתה\\b|סודה', 'Bebidas', 'Despensa', '', 'Despensa'],
  ['sobra|cocinad|cocido|guiso|\\bsopa\\b', 'Cocinado', 'Sobra', 2, 'Nevera'],
  ['edamame|\\bful\\b|(^|\\s)פול($|\\s)|habas? verdes?', 'Verduras', 'Congelado', '', 'Congelador'],
  ['pizza|nuggets|schnitzel congel|papas prefrit|bolitas|burekas|bureka|schnitzel|shnitzel|malawach|jachnun|ziva|בורקס|מלאווח|ג.חנון|שניצל', 'Congelados listos', 'Congelado', '', 'Congelador'],
  ['pollo|\\bres\\b|carne|molida|steak|bife|salm[oó]n|at[uú]n|pescado|brisket|tu[eé]tano|kebab|shawarma|hamburguesa|pavo|cordero|merguez|ternera|camar[oó]n|עוף|בשר|דג|סלמון|טונה|הודו|כבש|שווארמה|קבב|המבורגר', 'Carnes y pescados', 'Perecedero', 2, 'Nevera'],
  ['queso|manchego|amsterdam|parmesan|mozzarella|gouda|brie|feta|ricotta|halloumi|emmental|leche|yog|labneh|leben|lebe|cottage|crema|mantequilla|ghee|huevo|gvina|tzfat|bulgar|גבינה|חלב|יוגורט|לבנה|לבן|קוטג|שמנת|חמאה|ביצ|מעדן|אשל|גיל', 'Lácteos y huevos', 'Perecedero', 7, 'Nevera'],
  ['cilantro|perejil|\\bnana\\b|menta|eneldo|albahaca|ceboll[ií]n|romero|tomillo|כוסברה|פטרוזיליה|נענע|שמיר|בזיליקום|בצל ירוק|רוזמרין|טימין', 'Hierbas frescas', 'Perecedero', 5, 'Nevera'],
  ['\\bpapas?\\b|cebolla|\\bajo\\b|batata|camote|calabaza|\\byuca\\b|mandioca|תפוח אדמה|תפו.א|בצל|שום|בטטה|דלעת', 'Verduras', 'Despensa', '', 'Despensa'],
  ['\\bpan\\b|pita|lafa|laffa|jal[aá]|challah|bagel|tortilla|wrap|baguette|croissant|לחם|פית|לאפה|חלה|בייגל|באגט|קרואסון', 'Panes', 'Perecedero', 3, 'Despensa'],
  ['pepino|zucchini|calabac|chile|topinambur|artichoke|מלפפון|קישוא|ארטישוק ירושלמי', 'Verduras', 'Perecedero', 6, 'Despensa'],
  ['manzana|תפוח(?! אדמה)', 'Frutas', 'Perecedero', 6, 'Despensa'],
  ['banana|pl[aá]tano|aguacate|palta|בננה|אבוקדו', 'Frutas', 'Perecedero', 5, 'Despensa'],
  ['manzana|naranja|mandarina|lim[oó]n|lima|uva|fresa|frutilla|mango|pi[nñ]a|ar[aá]ndano|pera|durazno|melocot|nectarin|ciruela|sand[ií]a|mel[oó]n|granada|kiwi|d[aá]til|higo|caqui|persimon|frambuesa|cereza|תפוח|תפוז|קלמנטינה|לימון|ענב|תות|מנגו|אננס|אוכמנ|אגס|אפרסק|נקטרינה|שזיף|אבטיח|מלון|רימון|קיווי|תמר|תאנה|אפרסמון|דובדבן|פטל', 'Frutas', 'Perecedero', 6, 'Nevera'],
  ['tomate|pepino|zucchini|calabac|berenjena|pimiento|piment|zanahoria|lechuga|espinaca|\\bcol\\b|repollo|kale|apio|champi|hongo|seta|chile|jalape|r[uú]cula|shuit|br[oó]coli|coliflor|remolacha|ma[ií]z|edamame|ejote|jud[ií]a|arveja|guisante|alcachofa|topinambur|artichoke|esp[aá]rrago|puerro|hinojo|עגבני|מלפפון|קישוא|חציל|פלפל|גזר|חסה|תרד|כרוב|קייל|סלרי|פטריות|סלק|תירס|שעועית ירוקה|אפונה|ארטישוק|אספרגוס|כרשה|שומר', 'Verduras', 'Perecedero', 6, 'Nevera'],
  ['lenteja|garbanzo|frijol|poroto|alubia|\\bhabas?\\b|עדשים|חומוס יבש|גרגרי חומוס|שעועית', 'Legumbres', 'Despensa', '', 'Despensa'],
  ['arroz|quinoa|avena|pasta|fideo|espagueti|macarr|mac and cheese|cusc|cous|bulgur|harina|panko|ptitim|cereal|granola|polenta|אורז|קינואה|שיבולת|פסטה|ספגטי|קוסקוס|בורגול|קמח|פתיתים|דגני|גרנולה', 'Granos y pastas', 'Despensa', '', 'Despensa']
];
function classify(name) {
  const n = String(name || '').toLowerCase();
  let r = null;
  for (const x of CLS_RULES) if (new RegExp(x[0], 'i').test(n)) { r = x; break; }
  const out = r ? { cat: r[1], tipo: r[2], dias: r[3], ubi: r[4] } : { cat: 'Otro', tipo: 'Despensa', dias: '', ubi: 'Despensa' };
  if (/congel|frozen|קפוא/i.test(n)) { out.tipo = 'Congelado'; out.dias = ''; out.ubi = 'Congelador'; }
  return out;
}

const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
// Resultado de búsqueda en casa: fila compacta como el inventario (nombre legible); tocarla abre la ficha con todas las acciones.
const invRowQ=i=>'<div class="item" data-irow="'+esc(i.id)+'"><div class="it"><div class="n">'+esc(i.n)+(i.tipo==='Sobra'?'<span class="pill sobra">sobra</span>':'')+(i.usar?' <span class="uz">⚡</span>':'')+'</div><div class="m">'+esc(i.ubi)+' · '+venceTxt(i)+(i.nota?' · '+esc(i.nota):'')+'</div></div><div class="acts"><button class="a dots c'+(i.cant||'Lleno')+'" data-cant="'+esc(i.id)+'" data-v="'+({Lleno:'Medio',Medio:'Poco',Poco:'Lleno'}[i.cant]||'Poco')+'" title="Cantidad en casa: '+esc((i.cant||'Lleno').toLowerCase())+'">'+cantDots(i.cant)+'</button><button class="a in" data-s="Consumido" data-id="'+esc(i.id)+'" title="Consumido">✓</button><button hidden class="a out" data-s="Desperdiciado" data-id="'+esc(i.id)+'" title="Se perdió / se botó">✕</button></div></div>';
function searchRender(){
  const raw=($('q').value||'').trim(),nq=norm(raw),box=$('qRes');
  if(!nq||!D){box.hidden=true;box.innerHTML='';return}
  const inv=D.inv.filter(i=>norm(i.n).includes(nq)||norm(i.cat).includes(nq)),rec=D.rec.filter(r=>norm(r.n).includes(nq)||r.ing.some(x=>norm(x).includes(nq))),com=D.compras.filter(c=>norm(c.n).includes(nq));
  let h='';
  if(inv.length)h+=grpO('q:casa','En casa',inv.length,inv.map(invRowQ).join(''));
  if(com.length)h+=grpO('q:comp','En la lista de compras',com.length,com.map(c=>'<div class="item"><button class="chk" data-comp="'+esc(c.id)+'" title="Comprado"></button><div class="it"><div class="n">'+esc(c.n)+'</div></div></div>').join(''));
  if(!inv.length&&!com.length)h+='<div class="item"><div class="it"><div class="n">No tienes “'+esc(raw)+'”</div></div><div class="acts"><button class="a" data-addq="'+esc(raw)+'">+ a compras</button></div></div>';
  if(rec.length)h+=grpO('q:rec','Recetas',rec.length,rec.map(recRow).join(''));
  box.innerHTML=h;box.hidden=false;
}
function tgRender(){
  if(!D)return;const on=!!D.aviso,h=D.avisoHora||'12:00',b=$('bell');b.classList.toggle('on',on);b.innerHTML=on?'🔔<small>'+esc(h)+'</small>':'🔕';b.title=on?'Aviso diario a las '+h:'Aviso diario apagado';
  if(document.activeElement!==$('bellT'))$('bellT').value=h;const t=$('bellB');t.dataset.tg=on?'off':'on';t.textContent=on?'Apagar':'Activar';
}
function tgCall(fn,msg,...args){busy('conectando…');GS().withSuccessHandler(v=>{busy();D.aviso=!!v;if(fn==='avisoOn'&&args[0])D.avisoHora=args[0];save();tgRender();toast(msg)}).withFailureHandler(e=>{busy();toast(/autoriz|authoriz|permis/i.test(e.message)?'Falta dar permiso al calendario (te explico en el chat)':e.message)})[fn](...args)}
// Plan de comidas: por día, texto libre con autocompletado de recetas; si coincide con una receta queda ligado a ella.
function matchRec(txt){const t=norm(txt).trim();if(!t)return null;let best=null,bw=0;
  D.rec.forEach(r=>{const n=norm(r.n);if(n===t||t.includes(n)||(n.includes(t)&&t.length>=4)){if(!best||bw<99||n.length>norm(best.n).length){best=r;bw=99}return}
    const a=n.split(' '),b=t.split(' ');let k=0;while(k<a.length&&k<b.length&&a[k]===b[k])k++;if(k>=2&&k>bw&&bw<99){best=r;bw=k}});return best}
const dayLbl=d=>{const t=fmt(new Date());return d===t?'Hoy':d===plus(t,1)?'Mañana':capi(fdate(d))};
function menuRender(){
  if(!D)return;const t=fmt(new Date()),P=D.plan||[],days=[...Array(7)].map((_,k)=>plus(t,k));
  $('recList').innerHTML=D.rec.map(r=>'<option value="'+esc(r.n)+'">').join('');
  const n=days.filter(d=>P.some(x=>x.fecha===d)).length;$('mN').textContent=n?n+' de 7 días':'';
  $('menu').innerHTML=days.map(d=>{const it=P.filter(x=>x.fecha===d);
    return '<div class="pday'+(d===t?' hoy':'')+'"><div class="dl">'+dayLbl(d)+'</div><div class="pitems">'+it.map(x=>{const r=x.rec&&D.rec.find(y=>y.id===x.rec);
      return '<span class="pchip'+(r?' r':'')+'"'+(r?' data-prec="'+esc(r.id)+'"':'')+'>'+(r?'👨‍🍳 ':'')+esc(x.plato)+(r&&r.faltan.length?' <small>falta '+r.faltan.length+'</small>':'')+'<button type="button" class="px" data-pdel="'+esc(x.id)+'" title="Quitar">✕</button></span>'}).join('')+
      '<form class="padd" data-fecha="'+d+'"><input list="recList" placeholder="'+(it.length?'+ otro plato':'¿Qué vas a comer?')+'" maxlength="120" enterkeyhint="done"></form></div></div>'}).join('')+
    (()=>{const f=planFalta();return f.length?'<button class="a pfalt" data-pfalt="1">🛒 Falta para el plan: '+esc(f.slice(0,4).join(', '))+(f.length>4?' y '+(f.length-4)+' más':'')+' → a compras</button>':''})();
}
// Recibo
const HE2ES=[[/מלפפון/,'Pepino'],[/קישוא/,'Zucchini'],[/בצל סגול/,'Cebolla morada'],[/בצל/,'Cebolla blanca'],[/שום/,'Ajo'],[/ביצ/,'Huevos'],[/בולגרית/,'Queso búlgaro 5%'],[/גבינת שמנת|גבינה לבנה/,'Queso crema'],[/לבנה/,'Labneh'],[/יוגורט/,'Yogur griego'],[/שמנת מתוקה|שמנת לבישול|שמנת/,'Crema de leche'],[/פטרוזיליה/,'Perejil'],[/כוסברה/,'Cilantro'],[/נענע/,'Nana'],[/בננ/,'Banana'],[/תפוח אדמה|תפו"?א/,'Papas'],[/תפוח/,'Manzana'],[/אורז/,'Arroz blanco'],[/קינואה/,'Quinoa'],[/עדשים/,'Lentejas rojas'],[/טונה/,'Atún en lata'],[/פיתה|פיתות/,'Pan pita'],[/חזה עוף/,'Pechuga de pollo'],[/בשר טחון/,'Carne molida'],[/סלמון/,'Salmón'],[/אבוקדו/,'Aguacate'],[/עגבני/,'Tomate'],[/גזר/,'Zanahoria'],[/חציל/,'Berenjena'],[/פלפל/,'Pimiento'],[/חסה/,'Lechuga'],[/לימון/,'Limón'],[/טחינה/,'Tahini'],[/חומוס/,'Hummus'],[/במבה/,'Bamba'],[/שיבולת/,'Avena'],[/צ.יה/,'Chía'],[/חמאה/,'Mantequilla'],[/סודה|מוגז/,'Agua con gas'],[/בירה/,'Cerveza'],[/שוקולד/,'Chocolate amargo'],[/לחם/,'Pan integral'],[/חלב/,'Leche']];
const RSTOP=/סה.?כ|מע.?מ|הנחה|עודף|אשראי|קופה|קופאי|תאריך|שעה|שופרסל|רמי לוי|ויקטורי|יוחננוף|אושר עד|טיב טעם|ח\.?פ|טלפון|סניף|קבלה|חשבונית|מזומן|כרטיס|תודה|לתשלום|פריטים|ברקוד|עוסק|מבצע|חבר מועדון|total|visa|cash|change|receipt/i;
function parseRecibo(txt){const seen=new Set();return String(txt||'').split(/\n/).map(l=>l.replace(/ק"?ג|יח'?|גרם|ליטר|\bkg\b|\bgr\b/gi,' ').replace(/[0-9]+([.,][0-9]+)?/g,' ').replace(/[₪%*x×=:\-\/\\|()"'#@+.,]/g,' ').replace(/\s+/g,' ').trim()).filter(l=>l.length>=2&&l.length<=32&&/[\u0590-\u05FFa-zA-Zá-úñ]{2}/.test(l)&&!RSTOP.test(l)).map(l=>{for(const [re,es] of HE2ES)if(re.test(l))return es;return l}).filter(l=>{const k=norm(l);if(seen.has(k))return false;seen.add(k);return true}).slice(0,40)}
let RCPT=[];
function shrink(file){return new Promise((res,rej)=>{const img=new Image(),u=URL.createObjectURL(file);img.onload=()=>{const k=Math.min(1,1800/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(u);res(c.toDataURL('image/jpeg',0.85).split(',')[1])};img.onerror=rej;img.src=u})}
async function onRecibo(file){
  if(!file)return;busy('leyendo recibo…');toast('Leyendo el recibo…');
  let b64;try{b64=await shrink(file)}catch(e){busy();toast('No pude abrir la foto');return}
  GS().withSuccessHandler(txt=>{busy();RCPT=parseRecibo(txt);if(!RCPT.length){toast('No encontré productos en la foto');return}KPI='recibo';delete $('shB').dataset.cook;sheetRender();$('sheet').classList.add('on');document.body.style.overflow='hidden'}).withFailureHandler(e=>{busy();toast('No pude leer el recibo: '+e.message)}).leerRecibo(b64,'image/jpeg');
}
const catOf=n=>D.cat.find(c=>c.n===n);
// Se botó 2+ veces en 90 días → aviso en compras.
const botTag=n=>{const k=(D.bot||{})[n]||0;return k>=2?'<div class="m bt">⚠ se botó ×'+k+' en 3 meses · compra menos</div>':''};
// Duplicados: mismo nombre en casa, sin contar sobras.
const dups=()=>{const g={};D.inv.filter(i=>i.tipo!=='Sobra').forEach(i=>{const k=norm(i.n);(g[k]=g[k]||[]).push(i)});return Object.values(g).filter(l=>l.length>1)};
// Lo que falta para los platos del plan de los próximos 7 días.
const planFalta=()=>{const t=fmt(new Date()),have=new Set(D.inv.map(i=>norm(i.n))),inL=new Set(D.compras.map(c=>norm(c.n))),out=[];
  (D.plan||[]).filter(x=>x.fecha>=t&&x.fecha<=plus(t,6)&&x.rec).forEach(x=>{const r=D.rec.find(y=>y.id===x.rec);if(r)r.ing.forEach(n=>{const k=norm(n);if(!have.has(k)&&!inL.has(k)&&!out.some(o=>norm(o)===k))out.push(n)})});return out};
const rmInv=id=>{D.inv=D.inv.filter(i=>i.id!==id)};
// Fijos (rayito): pasan solos a compras flash al quedar poco o acabarse (también en el servidor: FlashAuto.gs).
const flashAuto=n=>{const k=D&&D.cat.find(c=>c.n===n);return !!(k&&k.fijo)};
const fjB=i=>{const on=flashAuto(i.n);return '<button type="button" class="fj'+(on?' on':'')+'" data-fijo="'+esc(i.n)+'" title="'+(on?'Fijo: pasa solo a compras flash cuando queda poco o se acaba. Toca para quitar.':'Marcar como fijo: pasará solo a compras flash cuando quede poco o se acabe.')+'" aria-pressed="'+on+'">⚡</button>'};
function compraLocal(n,origen){if(origen==='Manual'||origen==='Se acabó'){const k=D.cat.find(c=>c.n===n);if(k)k.ret=false}const ya=D.compras.find(c=>c.n===n);if(ya){if(flashAuto(n))ya.flash=true;return null}const id=newId('COM');D.compras.push({id,n,nota:'',origen,flash:flashAuto(n)});return id}
// Lo que sale de casa vuelve a compras (menos las sobras cocinadas).
const repone=(i,origen)=>i&&i.tipo!=='Sobra'&&!(catOf(i.n)||{}).ret?compraLocal(i.n,origen):null;
function invLocal(n,cant,nota,sobra){
  const sd=sobra?(Number(sobra)>0&&Number(sobra)<=2?Number(sobra):2):0;const c=sd?{cat:'Cocinado',tipo:'Sobra',dias:sd,ubi:'Nevera'}:(catOf(n)||classify(n));
  const dias=c.tipo==='Sobra'?(sd||2):(c.tipo==='Perecedero'?c.dias:''), t=fmt(new Date());
  const vence=((c.tipo==='Perecedero'||c.tipo==='Sobra')&&c.ubi!=='Congelador'&&dias!==''&&dias!=null)?plus(t,dias):'';
  const id=newId('INV');D.inv.push({id,n,cat:c.cat,tipo:c.tipo,ubi:c.ubi,cant,nota,entrada:t,v0:vence,usar:'',vence});
  if(!sobra&&!catOf(n))D.cat.push(Object.assign({n},classify(n)));
  return id;
}
const ACT={
  salida(id,tipo){const S=JSON.stringify(D);const i=D.inv.find(x=>x.id===id);const cid=repone(i,tipo==='Consumido'?'Se acabó':'Se perdió');rmInv(id);apply((i?i.n+': ':'')+(tipo==='Consumido'?'consumido':'se perdió')+(cid?' → compras':''));later(S,'salida',id,tipo,cid)},
  retirar(n){const S=JSON.stringify(D);D.compras=D.compras.filter(c=>c.n!==n);let k=catOf(n);if(!k){k=Object.assign({n},classify(n));D.cat.push(k)}k.ret=true;apply(n+' retirado: ya no vuelve a compras');later(S,'retirar',n)},
  renombrar(a,b){b=String(b||'').trim().replace(/\s+/g,' ');if(!b||b===a||b.length>60){closeSheet();return}const S=JSON.stringify(D);const old=catOf(a);let k=catOf(b);if(!k){const base=old&&old.cat!=='Cocinado'&&old.tipo!=='Sobra'?{cat:old.cat,tipo:old.tipo,dias:old.dias,ubi:old.ubi}:classify(b);k=Object.assign({n:b},base);D.cat.push(k)}k.ret=false;if(old)old.ret=true;D.inv.forEach(i=>{if(i.n!==a)return;i.n=b;if(i.tipo==='Sobra')i.tipo='Perecedero';if(i.cat==='Cocinado')i.cat=k.cat});const dup=D.compras.some(c=>c.n===b);D.compras=D.compras.filter(c=>!(c.n===a&&dup));D.compras.forEach(c=>{if(c.n===a)c.n=b});closeSheet();apply(a+' → '+b);later(S,'renombrar',a,b)},
  mover(id,ubi,cat){const S=JSON.stringify(D);const i=D.inv.find(x=>x.id===id);if(!i)return;ubi=ubi||i.ubi;cat=cat||i.cat;if(ubi===i.ubi&&cat===i.cat)return;i.ubi=ubi;i.cat=cat;let k=catOf(i.n);if(!k){k=Object.assign({n:i.n},classify(i.n));D.cat.push(k)}k.ubi=ubi;k.cat=cat;apply(i.n+' → '+ubi+' · '+cat);later(S,'mover',id,ubi,cat)},
  ext(id,n){const S=JSON.stringify(D);const i=D.inv.find(x=>x.id===id);if(!i)return;i.v0=plus(fmt(new Date()),n);i.usar='';i.ext=(i.ext||0)+1;closeSheet();apply(i.n+': vence en '+n+(n===1?' día':' días'));later(S,'extender',id,i.v0)},
  allflash(k){const S=JSON.stringify(D);const ids=D.compras.filter(c=>!c.flash&&par((catOf(c.n)||classify(c.n)).cat)===k).map(c=>{c.flash=true;return c.id});if(!ids.length)return;apply(ids.length+' a flash');later(S,'setFlashMany',ids,true)},
  clrVenc(){const S=JSON.stringify(D);const l=D.inv.filter(i=>i.dias!=null&&i.dias<0);if(!l.length)return;const list=l.map(i=>[i.id,'Desperdiciado',repone(i,'Se perdió')]);l.forEach(i=>rmInv(i.id));apply(l.length+' vencidos botados → compras');later(S,'salidaMany',list)},
  flash(cid,on){const S=JSON.stringify(D);const c=D.compras.find(x=>x.id===cid);if(!c)return;c.flash=on;apply(c.n+(on?' → flash':' → compras'));later(S,'setFlash',cid,on)},
  cant(id,v){const S=JSON.stringify(D);const i=D.inv.find(x=>x.id===id);if(i)i.cant=v;const cid=i&&v==='Poco'&&flashAuto(i.n)?compraLocal(i.n,'Queda poco'):null,fl=i&&v==='Poco'&&flashAuto(i.n);apply((i?i.n+': ':'')+v.toLowerCase()+(fl?' → flash':''));later(S,'setCantidad',id,v,cid)},
  acabo(id){const S=JSON.stringify(D);const i=D.inv.find(x=>x.id===id);if(!i)return;const cid=compraLocal(i.n,'Se acabó');rmInv(id);apply(i.n+' → compras');later(S,'seAcabo',id,cid)},
  comprado(cid){const S=JSON.stringify(D);const c=D.compras.find(x=>x.id===cid);if(!c)return;D.compras=D.compras.filter(x=>x.id!==cid);const iid=invLocal(c.n,'Lleno','',false);apply(c.n+' → en casa');later(S,'comprado',cid,iid)},
  delrec(rid,b){const S=JSON.stringify(D);if(!b.dataset.arm){b.dataset.arm=1;b.textContent='¿Quitar? toca otra vez';setTimeout(()=>{delete b.dataset.arm;b.textContent='Quitar receta'},3000);return}const r=D.rec.find(x=>x.id===rid);D.rec=D.rec.filter(x=>x.id!==rid);apply((r?r.n:'Receta')+' quitada');later(S,'descartarReceta',rid)},
  vset(id,y){const S=JSON.stringify(D),i=D.inv.find(x=>x.id===id);if(!i||!y||y===i.vence)return;const cur=i.vence;
    if(cur&&y>cur){i.v0=y;i.usar='';i.ext=(i.ext||0)+1;apply(i.n+': vence '+fdate(y));later(S,'extender',id,y)}
    else{i.usar=y;apply(i.n+': vence '+(y===fmt(new Date())?'hoy':fdate(y)));later(S,'usarPronto',id,y)}},
  vclr(id){const S=JSON.stringify(D),i=D.inv.find(x=>x.id===id);if(!i)return;i.usar='';apply(i.n+': fecha manual quitada');later(S,'usarPronto',id,'')},
  usar(id){const S=JSON.stringify(D);const i=D.inv.find(x=>x.id===id);if(!i)return;const on=!i.usar;i.usar=on?plus(fmt(new Date()),1):'';apply(i.n+(on?' → usar primero':' ya no es urgente'));later(S,'usarPronto',id,i.usar)},
  cook(rid){COOK=rid;KPI='cook';delete $('shB').dataset.cook;sheetRender();$('sheet').classList.add('on');document.body.style.overflow='hidden'},
  cookok(rid){const S=JSON.stringify(D);const r=D.rec.find(x=>x.id===rid);if(r)r.estado='Probada';const ids=[...document.querySelectorAll('[data-ckid]')].filter(x=>x.checked).map(x=>x.dataset.ckid);const days=$('ckS').value,name=($('ckN').value||'').trim();const cids=ids.map(id=>repone(D.inv.find(x=>x.id===id),'Se acabó'));ids.forEach(rmInv);let iid=null;if(days&&name)iid=invLocal(name,'Lleno','Sobra de receta',days);closeSheet();apply((r?r.n:'Receta')+': '+ids.length+' usados'+(iid?' · sobra guardada':''));later(S,'cocine',ids,days&&name?name:'',Number(days)||0,iid,cids,rid)},
  falt(rid){const S=JSON.stringify(D);const r=D.rec.find(x=>x.id===rid);if(!r)return;const l=r.faltan.map(x=>[x,compraLocal(x,'Receta')]).filter(p=>p[1]);apply(l.length?l.length+' a compras':'Ya estaban en la lista');if(l.length)later(S,'addCompras',l)},
  addq(n){const S=JSON.stringify(D);const cid=compraLocal(n,'Manual');if(!cid){toast('Ya está en la lista');return}if(!catOf(n))D.cat.push(Object.assign({n},classify(n)));$('q').value='';apply(n+' a la lista');later(S,'addCompras',[[n,cid]],'Manual')},
  sug(n){const S=JSON.stringify(D);const cid=compraLocal(n,'Habitual');if(!cid)return;apply(n+' a la lista');later(S,'addCompras',[[n,cid]],'Habitual')},
  rev(ids){if(!ids.length)return;const S=JSON.stringify(D),t=fmt(new Date());ids.forEach(id=>{const i=D.inv.find(x=>x.id===id);if(i)i.rev=t});apply(ids.length>1?ids.length+' siguen en casa':(D.inv.find(x=>x.id===ids[0])||{n:''}).n+' sigue en casa');later(S,'revisar',ids)},
  planAdd(d,txt){txt=capi(String(txt||'').trim().replace(/\s+/g,' '));if(!txt)return;const S=JSON.stringify(D),r=matchRec(txt),id=newId('PLN');(D.plan=D.plan||[]).push({id,fecha:d,plato:txt,rec:r?r.id:''});apply(dayLbl(d)+': '+txt+(r?' (receta)':''));later(S,'planAdd',id,d,txt,r?r.id:'')},
  planFalt(){const S=JSON.stringify(D),l=planFalta().map(n=>{const cid=compraLocal(n,'Plan');if(cid&&!catOf(n))D.cat.push(Object.assign({n},classify(n)));return [n,cid]}).filter(p=>p[1]);if(!l.length)return;apply(l.length+' a compras para el plan');later(S,'addCompras',l,'Plan')},
  dup(k){const S=JSON.stringify(D),g=D.inv.filter(i=>i.tipo!=='Sobra'&&norm(i.n)===k);if(g.length<2)return;
    const keep=g.slice().sort((a,b)=>(b.vence||'9999').localeCompare(a.vence||'9999')||(b.entrada||'').localeCompare(a.entrada||''))[0],rm=g.filter(i=>i!==keep);
    rm.forEach(i=>rmInv(i.id));apply(keep.n+': '+g.length+' → 1');later(S,'salidaMany',rm.map(i=>[i.id,'Eliminado','']));if(KPI==='dup'&&!dups().length)setTimeout(closeSheet,600)},
  fijo(n){const S=JSON.stringify(D);let k=catOf(n);if(!k){k=Object.assign({n},classify(n));D.cat.push(k)}k.fijo=!k.fijo;const poco=k.fijo&&D.inv.some(i=>i.n===n&&i.cant==='Poco'),cid=poco?compraLocal(n,'Queda poco'):null;apply(n+(k.fijo?': fijo'+(poco?' → flash':''):': ya no es fijo'));later(S,'setFijo',n,k.fijo,cid)},
  armPlan(){const inf=armInfo();if(!inf)return;ACT.planAdd(fmt(new Date()),inf.nm)},
  armFalt(){const inf=armInfo();if(!inf)return;const S=JSON.stringify(D),l=inf.faltan.map(n=>{const cid=compraLocal(n,'Receta');if(cid&&!catOf(n))D.cat.push(Object.assign({n},classify(n)));return [n,cid]}).filter(p=>p[1]);apply(l.length?l.length+' a compras':'Ya estaban en la lista');if(l.length)later(S,'addCompras',l)},
  planDel(id){const S=JSON.stringify(D),x=(D.plan||[]).find(y=>y.id===id);if(!x)return;D.plan=D.plan.filter(y=>y.id!==id);apply(x.plato+' quitado');later(S,'planDel',id)},
  menuPick(id,o){const S=JSON.stringify(D);const m=(D.menu||[]).find(x=>x.id===id);if(!m)return;m.elegida=m.elegida===o?'':o;apply(m.elegida?m.elegida+' elegido':'Sin elegir');later(S,'elegirMenu',id,m.elegida)},
  rcok(){const S=JSON.stringify(D);const names=[...document.querySelectorAll('[data-rk]')].filter(x=>x.checked).map(x=>($('shB').querySelector('[data-rn="'+x.dataset.rk+'"]').value||'').trim()).filter(Boolean);if(!names.length){closeSheet();return}
    const cids=[];names.forEach(n=>{const c=D.compras.find(x=>norm(x.n)===norm(n)||norm(n).includes(norm(x.n))||norm(x.n).includes(norm(n)));if(c){cids.push(c.id);D.compras=D.compras.filter(x=>x.id!==c.id)}});
    const list=names.map(n=>[n,'Lleno','Recibo',0,invLocal(n,'Lleno','Recibo',0)]);closeSheet();apply(names.length+' productos a la casa'+(cids.length?' · '+cids.length+' de la lista':''));later(S,'reciboOk',list,cids)}
};
document.addEventListener('toggle',e=>{const d=e.target;if(d&&d.dataset&&d.dataset.gs){if(d.open)delete UI.shut[d.dataset.gs];else UI.shut[d.dataset.gs]=1;saveUI();return}if(d&&d.dataset&&d.dataset.g){if(d.open)UI.open[d.dataset.g]=1;else delete UI.open[d.dataset.g];saveUI()}},true);
document.addEventListener('click',e=>{
  if(e.target.closest('#bell')){$('bellPop').hidden=!$('bellPop').hidden;return}
  if(!e.target.closest('#bellPop'))$('bellPop').hidden=true;
  const md=e.target.closest('#invMode button');if(md){UI.inv=md.dataset.mode;saveUI();render();sheetRender();return}
  const h=e.target.closest('h2.tog');if(h){const c=h.parentElement;c.classList.toggle('min');if(c.classList.contains('min'))UI.min[c.id]=1;else delete UI.min[c.id];saveUI();syncAll();return}
  if(e.target.closest('#allTog')){const all=CARDS.every(id=>UI.min[id]);CARDS.forEach(id=>{if(all)delete UI.min[id];else UI.min[id]=1;$(id).classList.toggle('min',!all)});saveUI();syncAll();return}
  if(e.target.id==='undoB'){undo();return}
  {const pc=e.target.closest('[data-prec]');if(pc&&!e.target.closest('button')){REC=pc.dataset.prec;openSheet('receta');return}}
  {const row=e.target.closest('[data-irow]');if(row&&!e.target.closest('button')){ITEM=row.dataset.irow;openSheet('item');return}}
  {const rn=e.target.closest('[data-rn]');if(rn&&!e.target.closest('button')){RN=rn.dataset.rn;delete $('shB').dataset.cook;openSheet('rn');return}}
  if(e.target.id==='urgClr'){ACT.clrVenc();return}
  const b=e.target.closest('button,.rec'); if(!b)return;
  const d=b.dataset;
  if(d.s){e.stopPropagation();ACT.salida(d.id,d.s);return}
  if(d.comp){const it=b.closest('.item');if(it&&!it.classList.contains('done')){it.classList.add('done');setTimeout(()=>ACT.comprado(d.comp),420)}return}
  if(d.ext){ACT.ext(d.ext,Number(d.n));return}
  if(d.vset){ACT.vset(d.vset,d.d);return}
  if(d.vclr){ACT.vclr(d.vclr);return}
  if(d.mvu){ACT.mover(d.mvu,d.v,'');return}
  if(d.rnm){RN=d.rnm;delete $('shB').dataset.cook;openSheet('rn');return}
  if(d.rnok){ACT.renombrar(RN,$('rnI').value);return}
  if(d.extm){e.stopPropagation();ITEM=d.extm;openSheet('item');return}
  if(d.allflash!=null){e.preventDefault();e.stopPropagation();ACT.allflash(d.allflash);return}
  if(d.recall!=null){UI.recAll=d.recall==='1';saveUI();render();return}
  if(d.invf!=null){UI.invF=d.invf;saveUI();render();return}
  if(d.ret){e.stopPropagation();ACT.retirar(d.ret);return}
  if(d.flash){e.stopPropagation();ACT.flash(d.flash,d.on==='1');return}
  if(d.acabo){ACT.acabo(d.acabo);return}
  if(d.cant){ACT.cant(d.cant,d.v);return}
  if(d.delrec){e.stopPropagation();ACT.delrec(d.delrec,b);return}
  if(d.usar){e.stopPropagation();ACT.usar(d.usar);return}
  if(d.cook){e.stopPropagation();ACT.cook(d.cook);return}
  if(d.cookok){e.stopPropagation();ACT.cookok(d.cookok);return}
  if(d.tg){const k=d.tg;if(k==='on')tgCall('avisoOn','Aviso activado · '+$('bellT').value,$('bellT').value);else if(k==='off')tgCall('avisoOff','Aviso apagado');else if(k==='ahora')tgCall('avisoAhora','Evento actualizado en tu calendario');return}
  if(d.rep){openSheet('rep');return}
  if(d.dupk){openSheet('dup');return}
  if(d.dup){ACT.dup(d.dup);return}
  if(d.pfalt){ACT.planFalt();return}
  if(d.arm){const A=UI.arm=UI.arm||{};A[d.arm]=A[d.arm]===d.v?'':d.v;saveUI();armRender();return}
  if(d.fijo!=null){e.stopPropagation();ACT.fijo(d.fijo);return}
  if(d.armclr){UI.arm={};saveUI();armRender();return}
  if(d.armplan){ACT.armPlan();return}
  if(d.armfalt){ACT.armFalt();return}
  if(d.superb){openSheet('super');return}
  if(d.spc){if(!b.classList.contains('done')){b.classList.add('done');setTimeout(()=>ACT.comprado(d.spc),300)}return}
  if(d.rev){ACT.rev([d.rev]);return}
  if(d.revall){ACT.rev(D.inv.filter(stale).map(i=>i.id));return}
  if(d.pdel){e.stopPropagation();ACT.planDel(d.pdel);return}
  if(d.addq){ACT.addq(d.addq);return}
  if(d.sug){ACT.sug(d.sug);return}
  if(d.mid){ACT.menuPick(d.mid,d.mop);return}
  if(d.rcok){ACT.rcok();return}
  if(d.falt){e.stopPropagation();ACT.falt(d.falt);return}
  if(b.classList.contains('rec')&&!b.closest('#sheet'))b.classList.toggle('open');
});
const split=v=>v.split(/[,;\n]+/).map(x=>x.trim()).filter(Boolean);
$('addForm').addEventListener('submit',e=>{e.preventDefault();const L=split($('aIng').value);if(!L.length)return;const S=JSON.stringify(D);const sobra=Number($('aTipo').value)||0,cant=$('aCant').value,nota=$('aNota').value.trim();const list=L.map(n=>[n,cant,nota,sobra,invLocal(n,cant,nota,sobra)]);apply(L.length>1?L.length+' cosas agregadas':L[0]+(sobra?' (sobra, '+sobra+(sobra>1?' días)':' día)'):'')+' agregado');later(S,'addInventarioMany',list);e.target.reset()});
$('cForm').addEventListener('submit',e=>{e.preventDefault();const L=split($('cIng').value);if(!L.length)return;const S=JSON.stringify(D);const list=[];L.forEach(n=>{const cid=compraLocal(n,'Manual');if(cid){list.push([n,cid]);if(!catOf(n))D.cat.push(Object.assign({n},classify(n)))}});if(!list.length){toast('Ya está en la lista');return}apply(list.length>1?list.length+' a la lista':list[0][0]+' a la lista');later(S,'addCompras',list,'Manual');e.target.reset()});
document.addEventListener('submit',e=>{const f=e.target.closest('.padd');if(!f)return;e.preventDefault();const i=f.querySelector('input');ACT.planAdd(f.dataset.fecha,i.value);i.value=''});
$('q').addEventListener('input',()=>{$('qX').hidden=!$('q').value;searchRender()});
$('qX').onclick=()=>{$('q').value='';$('qX').hidden=true;searchRender();$('q').focus()};
$('rcpt').addEventListener('change',e=>{onRecibo(e.target.files[0]);e.target.value=''});
$('reload').onclick=()=>{commit();load()};
// Arranca cuando la clave abre la app (lock.js). again: se volvió a poner la clave con la app ya abierta.
COCINA_LOCK.start(async()=>{OUT=(await COCINA_LOCK.get(OUTK))||[];D=await COCINA_LOCK.get(LS);if(D&&D.inv){apply();busy('actualizando…')}else D=null;$('lockB').hidden=!COCINA_LOCK.has();load();flush()},()=>{$('lockB').hidden=!COCINA_LOCK.has();if(D)save();saveOut();load();flush()});
$('lockB').onclick=()=>COCINA_LOCK.settings();

$('shB').addEventListener('change',e=>{const t=e.target;if(t.dataset&&t.dataset.mvc)ACT.mover(t.dataset.mvc,'',t.value);if(t.dataset&&t.dataset.vdate&&/^\d{4}-\d{2}-\d{2}$/.test(t.value))ACT.vset(t.dataset.vdate,t.value)});
$('bellT').addEventListener('change',e=>{const v=e.target.value;if(/^\d{2}:\d{2}$/.test(v))tgCall('avisoOn','Aviso a las '+v,v)});

/* ---------- pestañas (móvil) ---------- */
function setTab(t){UI.tab=t;saveUI();document.body.dataset.tab=t;document.querySelectorAll('#tabs [data-tabgo]').forEach(b=>b.classList.toggle('on',b.dataset.tabgo===t))}
setTab(UI.tab||'casa');
function tabsRender(){
  if(!D)return;
  const urg=D.inv.filter(i=>i.dias!=null&&i.dias<=0).length,fl=D.compras.filter(c=>c.flash).length;
  $('tbCasa').textContent=urg||'';const f=$('tbComp');f.textContent=fl||'';f.className='g';$('tbCoc').textContent='';
}
document.getElementById('tabs').addEventListener('click',e=>{const b=e.target.closest('[data-tabgo]');if(!b)return;setTab(b.dataset.tabgo);scrollTo({top:0,behavior:'smooth'})});
/* ---------- agregar: más opciones (móvil) ---------- */
$('aMore').addEventListener('click',()=>$('addForm').classList.toggle('open'));
/* ---------- resumen del mes ---------- */
function mesRender(){
  const m=D&&D.mes,el=$('mes');if(!m||!(m.comido+m.botado)){el.hidden=true;return}
  const t=m.comido+m.botado,p=Math.round(m.botado*100/t);
  el.hidden=false;el.innerHTML='<b>'+esc(capi(m.nombre))+'</b> · '+m.comido+' comidos · <span class="w">'+m.botado+' botados ('+p+'%)</span>'+(m.top&&m.top.length?' · se te pierde: '+m.top.map(x=>esc(x[0])+(x[1]>1?' ×'+x[1]:'')).join(', '):'')+
    (()=>{const q=m.prev;if(!q||!(q.comido+q.botado))return'';const pp=Math.round(q.botado*100/(q.comido+q.botado));return ' · <span class="'+(p<=pp?'g':'w')+'">'+(p<pp?'▼ mejor':p>pp?'▲ peor':'igual')+' que '+esc(q.nombre)+' ('+pp+'%)</span>'})();
}
function capi(s){return String(s||'').replace(/^./,c=>c.toUpperCase())}
/* ---------- deslizar: derecha = consumido, izquierda = se perdió ---------- */
(()=>{let it=null,x0=0,y0=0,dx=0,hor=null;
document.addEventListener('touchstart',e=>{const el=e.target.closest('.item');if(!el||!el.querySelector('[data-s]')||e.target.closest('button,input,select'))return;it=el;x0=e.touches[0].clientX;y0=e.touches[0].clientY;dx=0;hor=null},{passive:true});
document.addEventListener('touchmove',e=>{if(!it)return;const x=e.touches[0].clientX-x0,y=e.touches[0].clientY-y0;if(hor===null){if(Math.abs(x)<8&&Math.abs(y)<8)return;hor=Math.abs(x)>Math.abs(y)}if(!hor){it=null;return}dx=Math.max(-140,Math.min(140,x));it.classList.add('sw');it.style.transform='translateX('+dx+'px)';it.classList.toggle('swR',dx>70);it.classList.toggle('swL',dx<-70)},{passive:true});
document.addEventListener('touchend',()=>{if(!it)return;const el=it;it=null;el.classList.remove('sw','swR','swL');el.style.transform='';
  if(dx>70){const b=el.querySelector('[data-s="Consumido"]');if(b)b.click()}else if(dx<-70){const b=el.querySelector('[data-s="Desperdiciado"]');if(b)b.click()}dx=0});
})();

/* ---------- auto-actualización: si hay versión nueva publicada, recarga sin caché ---------- */
(()=>{const cur=(document.querySelector('meta[name="cocina-v"]')||{}).content||'';
const chk=()=>fetch('version.json?t='+Date.now(),{cache:'no-store'}).then(r=>r.json()).then(j=>{if(j&&j.v&&cur&&j.v!==cur&&!pending&&!location.search.includes('v='+j.v))location.replace(location.pathname+'?v='+j.v+(KPI==='super'||DEEP?'&super=1':''))}).catch(()=>{});
setTimeout(chk,1500);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')chk()});})();

/* ---------- vista rápida en tarjetas plegadas ---------- */
function peekRender(){
  if(!D)return;const pk=(t,c)=>'<span class="pk'+(c?' '+c:'')+'">'+t+'</span>',none='<span class="pm">Nada por ahora</span>';
  const hd=(n,l,c)=>'<div class="ph1"><span class="pn"'+(c?' style="color:'+c+'"':'')+'>'+n+'</span><span class="pl">'+l+'</span></div>';
  const urg=D.inv.filter(i=>i.dias!=null&&i.dias<=2).sort((a,b)=>a.dias-b.dias),venc=urg.filter(i=>i.dias<0).length;
  $('pk_cUrg').innerHTML=hd(urg.length,venc?venc+(venc===1?' ya vencido':' ya vencidos'):'por vencer','var(--out)')+'<div class="pcs">'+(urg.length?urg.slice(0,12).map(i=>pk(esc(i.n),i.dias<=0?'r':'y')).join('')+(urg.length>12?pk('+'+(urg.length-12)):''):none)+'</div>';
  const pl={};D.inv.forEach(i=>{pl[i.ubi]=(pl[i.ubi]||0)+1});
  {const dn=dups().length;$('pk_cDesp').innerHTML=(D.inv.some(stale)||dn?'<div class="pcs">'+(D.inv.some(stale)?'<span class="pk y">🧹 '+D.inv.filter(stale).length+' por repasar</span>':'')+(dn?'<span class="pk y">🔁 '+dn+' repetido'+(dn>1?'s':'')+'</span>':'')+'</div>':'')+'<div class="pgrid">'+Object.keys(pl).sort((a,b)=>((ORD.indexOf(a)+99)%99)-((ORD.indexOf(b)+99)%99)).map(u=>'<div class="pg">'+gi(u)+'<span class="pn">'+pl[u]+'</span><span class="pl">'+esc(u)+'</span></div>').join('')+'</div>';}
  const fl=D.compras.filter(c=>c.flash);
  $('pk_cFlash').innerHTML=hd(fl.length,'para comprar ya','var(--gold)')+'<div class="pcs">'+(fl.length?fl.slice(0,14).map(c=>pk(esc(c.n),'y')).join('')+(fl.length>14?pk('+'+(fl.length-14)):''):none)+'</div>';
  const rest=D.compras.filter(c=>!c.flash),cg={};rest.forEach(c=>{const k=par((catOf(c.n)||classify(c.n)).cat);cg[k]=(cg[k]||0)+1});
  $('pk_cComp').innerHTML=hd(rest.length,'en la lista')+'<div class="pcs">'+(Object.keys(cg).sort(supSort).map(k=>pk('<b>'+cg[k]+'</b>'+esc(k))).join('')||none)+'</div>';
  const top=D.rec.slice().sort((a,b)=>a.faltan.length-b.faltan.length||b.score-a.score).slice(0,3);
  $('pk_cRec').innerHTML=top.length?'<div class="ptop"><span class="pt">'+esc(top[0].n)+'</span>'+faltaTag(top[0])+'</div><div class="pcs">'+top.slice(1).map(r=>pk(esc(r.n)+' · '+(r.faltan.length?'falta '+r.faltan.length:'todo'),r.faltan.length?'':'g')).join('')+'</div>':none;
  {const t=fmt(new Date()),hp=(D.plan||[]).filter(x=>x.fecha===t),mp=(D.plan||[]).filter(x=>x.fecha===plus(t,1));
  $('pk_cMenu').innerHTML='<div class="ptop"><span class="pl">Hoy</span><span class="pt"'+(hp.length?'':' style="color:var(--faint)"')+'>'+(hp.length?hp.map(x=>esc(x.plato)).join(' · '):'Sin plan')+'</span></div>'+(mp.length?'<div class="pcs">'+mp.map(x=>'<span class="pk">Mañana · '+esc(x.plato)+'</span>').join('')+'</div>':'')}
}

/* ---------- columnas a pantalla completa (compu) ---------- */
function gtop(){const g=document.querySelector('.grid');if(g)document.documentElement.style.setProperty('--gtop',Math.round(g.getBoundingClientRect().top+scrollY)+'px')}
addEventListener('resize',gtop);
