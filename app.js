'use strict';
/* Campus Conecta · interfaz (JavaScript ES6 + Fetch API).
   Todos los datos viven en MySQL; esta capa solo pide y muestra lo que api.php permite a cada rol. */
{
const D=['L','M','X','J','V'],DN=['Lun','Mar','Mié','Jue','Vie'],H=[7,8,9,10,11,12,13,14];
const HORAS=['08:00','10:00','12:00','14:00','16:00'];
const TIT=['Sin iniciar','Servicio social en curso','Servicio social liberado','Trámite de titulación','Titulado'];
const pad=n=>String(n).padStart(2,'0');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>'$'+Number(n||0).toFixed(2);
const td0=new Date(),today=`${td0.getFullYear()}-${pad(td0.getMonth()+1)}-${pad(td0.getDate())}`;
const fd=s=>s?new Date(s+'T12:00').toLocaleDateString('es-MX',{day:'numeric',month:'short',year:'numeric'}):'—';
const slotL=s=>{const [d,h]=s.split('-');return DN[D.indexOf(d)]+' '+h+':00'};
const slotSort=(a,b)=>{const [d1,h1]=a.split('-'),[d2,h2]=b.split('-');return D.indexOf(d1)-D.indexOf(d2)||h1-h2};
const ini=n=>String(n||'?').replace(/^(Dra?\.|Mtr[oa]\.|Ing\.|Lic\.|C\.P\.)\s*/,'').split(/\s+/).filter(Boolean).slice(0,2).map(w=>w[0]).join('').toUpperCase()||'?';
const obj=fd=>Object.fromEntries(fd);
let calY=td0.getFullYear(),calM=td0.getMonth();

const EMPTY=()=>({user:null,setup:false,users:[],doc:[],al:[],pares:[],cat:[],hor:[],pub:{},tiendas:[],ped:[],act:[],notas:[],proy:[],tut:[],ocup:[],conv:[],ev:[],avisos:[],fondos:[],log:[],mails:[],me:{disp:[],tema:'',gr:''},grupos:[]});
const S={view:null,auth:'login',offline:'',cart:[],hora:'10:00',hsel:null,pick:null,herr:'',ced:null,csel:null,tsel:null,ent:null,mailOpen:false,dirty:false,mydisp:new Set(),...EMPTY()};
const cats=t=>S.cat.filter(c=>c.tipo===t).map(c=>c.n);

const R={
 coord:{t:'Coordinador',home:'dash',m:[['dash','Dashboard global'],['admins','Gestión de administradores'],['audit','Auditoría y reportes'],['super','Vista supervisora']]},
 vinc:{t:'Vinculación',home:'usuarios',m:[['usuarios','Gestión de usuarios'],['conv','Convocatorias y becas'],['cal','Calendario escolar'],['ss','Servicio social y titulación'],['ctut','Control de tutorías']]},
 admin:{t:'Administración',home:'horarios',m:[['horarios','Generador de horarios'],['tiendas','Aprobación de tiendas'],['fondos','Control de fondos'],['internas','Actividades internas']]},
 doc:{t:'Docente',home:'disp',m:[['disp','Mi disponibilidad'],['mihor','Mi horario'],['act','Gestión de actividades'],['calif','Calificaciones'],['mistut','Mis tutorías']]},
 alum:{t:'Alumno',home:'inicio',m:[['inicio','Inicio / avisos'],['mihc','Mi horario y calendario'],['tareas','Tareas y proyectos'],['tutal','Tutorías'],['tienda','Tienda escolar'],['mitienda','Mi tienda'],['perfil','Mi perfil']]}
};
const I={grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',users:'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8',file:'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h8',eye:'M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6',cal:'M3 5h18v16H3zM16 3v4M8 3v4M3 10h18',mega:'M3 11v2a1 1 0 0 0 1 1h3l5 4V6L7 10H4a1 1 0 0 0-1 1zM16 8a5 5 0 0 1 0 8',clock:'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 6v6l4 2',store:'M3 9l1.5-5h15L21 9M3 9v11h18V9M3 9h18M9 20v-6h6v6',wallet:'M3 6h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H3zM3 6l13-3v3M17 13h.01',book:'M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5zM4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5',star:'M12 2l3 7h7l-5.5 4.5L18.5 21 12 16.5 5.5 21l2-7.5L2 9h7z',user:'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8',check:'M22 11.1V12a10 10 0 1 1-5.9-9.1M22 4L12 14l-3-3',shield:'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z',grad:'M22 10L12 5 2 10l10 5 10-5zM6 12v5c3 2 9 2 12 0v-5',bag:'M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4zM3 6h18M16 10a4 4 0 0 1-8 0',menu:'M3 6h18M3 12h18M3 18h18',mail:'M3 5h18v14H3zM3 6l9 7 9-7',out:'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9'};
const VI={dash:'grid',admins:'shield',audit:'file',super:'eye',usuarios:'users',conv:'mega',cal:'cal',ss:'grad',ctut:'check',horarios:'clock',tiendas:'store',fondos:'wallet',internas:'mega',disp:'clock',mihor:'cal',act:'book',calif:'star',mistut:'check',inicio:'grid',mihc:'cal',tareas:'book',tutal:'users',tienda:'bag',mitienda:'store',perfil:'user'};
const ic=(k,s=18)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${I[k]}"/></svg>`;
const logo=()=>`<svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true"><rect width="34" height="34" rx="9" fill="#d8a420"/><path d="M8 9h8v8H8zM18 9h8v4h-8zM18 15h8v10h-8zM8 19h8v6H8z" fill="#6b1734"/></svg>`;

// ---------- ayudantes de interfaz ----------
const N=v=>({num:v});
const bdg=(t,k='')=>`<span class="badge ${k}">${esc(t)}</span>`;
const EST={Activa:'b-ok',Pendiente:'b-warn',Rechazada:'b-bad',Abierta:'b-ok',Cerrada:'b-mut',Solicitada:'b-warn',Validada:'b-ok',Entregado:'b-ok','Por recoger':'b-warn','En desarrollo':'b-warn',Terminado:'b-ok'};
const estB=e=>bdg(e,EST[e]||'');
const opt=(arr,sel)=>arr.map(o=>{const [v,t]=Array.isArray(o)?o:[o,o];return `<option value="${esc(v)}"${v===sel?' selected':''}>${esc(t)}</option>`}).join('');
const head=(t,s,x='')=>`<div class="ph"><div><h1>${t}</h1>${s?`<p>${s}</p>`:''}</div>${x}</div>`;
const stat=(l,v,s='')=>`<div class="stat card"><span>${l}</span><b>${v}</b>${s?`<small>${s}</small>`:''}</div>`;
const pct=(a,b)=>b>0?Math.min(100,Math.round(a/b*100)):(a>0?100:0);
const mrow=(l,v,p)=>`<div class="mrow"><div class="ml"><span>${esc(l)}</span><b>${v}</b></div><div class="bar"><i class="${p>=100?'full':''}" style="width:${p}%"></i></div></div>`;
const empty=m=>`<div class="empty">${m}</div>`;
const tbl=(h,rows,cls='stack')=>rows.length?`<div class="scroll"><table class="t ${cls}"><thead><tr>${h.map(x=>`<th${x[0]==='#'?' class="num"':''}>${x.replace('#','')}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>c&&c.num!==undefined?`<td class="num">${c.num}</td>`:`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:empty('Sin registros todavía.');
const wk=f=>`<div class="scroll"><table class="wk"><thead><tr><th></th>${DN.map(d=>`<th>${d}</th>`).join('')}</tr></thead><tbody>${H.map(h=>`<tr><th>${h}:00</th>${D.map(d=>`<td>${f(d+'-'+h)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const alN=id=>S.al.find(a=>a.id===id)?.n||'—';
const docN=id=>S.doc.find(d=>d.id===id)?.n||'—';
const tN=id=>S.tiendas.find(t=>t.id===id)?.n||'—';
const tutorN=t=>{const d=S.doc.find(x=>x.id===t.tutor);return d?d.n:alN(t.tutor)+' (compañero)'};
const myAl=()=>S.al.find(a=>a.id===S.user.id)||{n:S.user.n,mat:'',mail:S.user.mail,gr:'',saldo:0,ss:0,meta:480,pend:0,tit:'Sin iniciar'};
const myDoc=()=>S.doc.find(d=>d.id===S.user.id)||{id:S.user.id,n:S.user.n,cuota:0,hechas:0,disp:new Set()};
const actName=r=>r==='P1'?'Primer parcial':r==='P2'?'Segundo parcial':(S.act.find(k=>'A'+k.id===r)?.t||'Actividad');
const sumF=t=>S.fondos.filter(f=>f.tipo===t).reduce((s,f)=>s+f.m,0);
const evCls={Examen:'ex',Entrega:'en','Inhábil':'in'};
function toast(m,bad){const t=document.createElement('div');t.className='toast'+(bad?' bad':'');t.innerHTML=(bad?'':ic('check',16))+`<span>${esc(m)}</span>`;document.getElementById('toasts').append(t);setTimeout(()=>t.remove(),4500)}

// ---------- comunicación con el servidor ----------
async function api(a,body,form){
 let r;
 try{r=await fetch('api.php?a='+encodeURIComponent(a),{method:'POST',credentials:'same-origin',headers:form?{'X-Requested-With':'fetch'}:{'Content-Type':'application/json','X-Requested-With':'fetch'},body:form?body:JSON.stringify(body||{})})}
 catch(e){throw new Error('No hay conexión con el servidor.')}
 let j=null;try{j=await r.json()}catch(e){}
 if(!j)throw new Error('El servidor no respondió correctamente (código '+r.status+'). Verifica que la página se abra desde un servidor con PHP.');
 if(r.status===401&&S.user){Object.assign(S,EMPTY());S.view=null}
 if(!r.ok||j.error)throw new Error(j.error||'Error '+r.status);
 return j;
}
async function load(){
 const j=await api('estado');
 Object.assign(S,EMPTY(),j);
 S.doc.forEach(d=>d.disp=new Set(d.disp));
 S.mydisp=new Set(S.me.disp);S.dirty=false;
 if(S.user){if(!S.view)S.view=R[S.user.rol].home}else S.view=null;
 if(S.hsel&&!S.doc.some(d=>d.id===S.hsel))S.hsel=null;
}
async function run(a,body,msg,form){
 document.body.classList.add('busy');
 try{await api(a,body,form);await load();render();if(msg)toast(msg);return true}
 catch(e){toast(e.message,1);if(!S.user)render();return false}
 finally{document.body.classList.remove('busy')}
}

// ---------- calendario ----------
const upcoming=()=>[...S.ev,...S.act.map(k=>({f:k.lim,t:'Entrega: '+k.t,tipo:'Entrega'})),...S.conv.filter(c=>c.estado==='Abierta').map(c=>({f:c.cierre,t:'Cierre: '+c.t,tipo:'Convocatoria'}))].filter(e=>e.f>=today).sort((a,b)=>a.f.localeCompare(b.f));
const whenRow=e=>{const d=new Date(e.f+'T12:00');return `<div class="when"><span class="dt"><b>${d.getDate()}</b>${d.toLocaleDateString('es-MX',{month:'short'}).replace('.','')}</span><div>${esc(e.t)}<div class="note">${esc(e.tipo)}</div></div></div>`};
const listOr=(arr,fn,m)=>arr.length?`<div class="list">${arr.map(fn).join('')}</div>`:empty(m);
function calCard(ex=[]){
 const evs=[...S.ev,...ex],first=(new Date(calY,calM,1).getDay()+6)%7,dim=new Date(calY,calM+1,0).getDate();
 let c='';for(let i=0;i<first;i++)c+='<div></div>';
 for(let d=1;d<=dim;d++){const k=`${calY}-${pad(calM+1)}-${pad(d)}`;c+=`<div class="day${k===today?' today':''}"><b>${d}</b>${evs.filter(e=>e.f===k).map(e=>`<span class="ev ${evCls[e.tipo]||''}" title="${esc(e.t)}">${esc(e.t)}</span>`).join('')}</div>`}
 const name=new Date(calY,calM,1).toLocaleDateString('es-MX',{month:'long',year:'numeric'});
 return `<div class="card"><div class="calh"><h3>${name}</h3><div class="row"><button class="btn sm" data-a="cm" data-d="-1" aria-label="Mes anterior">‹</button><button class="btn sm" data-a="cm" data-d="1" aria-label="Mes siguiente">›</button></div></div><div class="month">${['Lun','Mar','Mié','Jue','Vie','Sáb','Dom'].map(x=>`<div class="dn">${x}</div>`).join('')}${c}</div><div class="legend"><span><i style="background:var(--badb)"></i>Examen</span><span><i style="background:var(--warnb)"></i>Entrega</span><span><i style="background:color-mix(in srgb,var(--mut) 16%,transparent)"></i>Inhábil</span><span><i style="background:var(--soft)"></i>Institucional</span></div></div>`}

// ---------- vistas ----------
const V={};
V.e403=()=>`<div class="card"><h2>403 · Acceso denegado</h2><p>Esta sección no pertenece a tu perfil.</p></div>`;

V.dash=()=>{const act=S.tiendas.filter(t=>t.estado==='Activa').length,pend=S.tiendas.filter(t=>t.estado==='Pendiente').length,ventas=S.ped.reduce((s,p)=>s+p.total,0),ss=S.al.length?Math.round(S.al.reduce((s,a)=>s+Math.min(a.ss/a.meta,1),0)/S.al.length*100):0;
 const staff=S.users.filter(u=>u.rol!=='coord').length;
 const pasos=(!staff||!S.al.length||!S.doc.length)?`<div class="card" style="margin-bottom:18px"><h3>Primeros pasos</h3><div class="steps"><div class="step ${staff?'done':'now'}"><i>${staff?'✓':'1'}</i><div><b>Crea las cuentas de Vinculación y Administración</b><div class="note">En «Gestión de administradores».</div></div></div><div class="step ${S.doc.length&&S.al.length?'done':''}"><i>${S.doc.length&&S.al.length?'✓':'2'}</i><div><b>Vinculación registra docentes y alumnos</b><div class="note">Los alumnos también pueden crear su cuenta desde la pantalla de acceso.</div></div></div><div class="step"><i>3</i><div><b>Administración captura materias, aulas y grupos</b><div class="note">En el Generador de horarios, sección Catálogos.</div></div></div></div></div>`:'';
 return head('Dashboard global','Panorama general de la plataforma')+pasos+`<div class="stats">${stat('Alumnos',S.al.length)}${stat('Docentes',S.doc.length)}${stat('Tiendas activas',act,pend+' en revisión')}${stat('Avance de servicio social',ss+'%','promedio del alumnado')}${stat('Ventas de la tienda',money(ventas),S.ped.length+' pedidos')}</div>
 <div class="two"><div class="card"><h3>Servicio social por alumno</h3>${S.al.length?S.al.map(a=>mrow(a.n,a.ss+' / '+a.meta+' h',pct(a.ss,a.meta))).join(''):empty('Aún no hay alumnos registrados.')}</div><div class="card"><h3>Cumplimiento de tutorías</h3>${S.doc.length?S.doc.map(d=>mrow(d.n,d.hechas+' / '+d.cuota+' h',pct(d.hechas,d.cuota))).join(''):empty('Aún no hay docentes registrados.')}</div>
 <div class="card"><h3>Próximas fechas</h3>${listOr(upcoming().slice(0,4),whenRow,'Sin fechas próximas.')}</div><div class="card"><h3>Actividad reciente</h3>${listOr(S.log.slice(0,5),l=>`<div>${esc(l.a)}<div class="note">${esc(l.u)} · ${l.t}</div></div>`,'Sin actividad.')}</div></div>`};

V.admins=()=>head('Gestión de administradores','Alta, baja y asignación de permisos para las cuentas de Vinculación y Administración')+`<div class="card"><h3>Nueva cuenta administrativa</h3><form data-f="adm" class="fgrid"><label>Nombre completo<input name="n" required maxlength="120"></label><label>Correo institucional<input name="m" type="email" required></label><label>Contraseña inicial<input name="p" type="password" minlength="8" required autocomplete="new-password"></label><label>Perfil y permisos<select name="r">${opt([['vinc','Vinculación'],['admin','Administración']])}</select></label><button class="btn pri">Dar de alta</button></form><p class="note" style="margin-bottom:0">Comparte la contraseña inicial con la persona; podrá cambiarla en «Mi cuenta».</p></div>
 <div class="card mt"><h3>Cuentas del personal</h3>${tbl(['Nombre','Correo','Perfil','Estado','Acción'],S.users.map(u=>u.rol==='coord'?[esc(u.n),esc(u.mail),'Coordinador',bdg('Activa','b-ok'),'']:[esc(u.n),esc(u.mail),`<select data-c="rol" data-id="${u.id}" aria-label="Perfil">${opt([['vinc','Vinculación'],['admin','Administración']],u.rol)}</select>`,u.activo?bdg('Activa','b-ok'):bdg('Dada de baja','b-mut'),`<button class="btn sm" data-a="tgl" data-id="${u.id}">${u.activo?'Dar de baja':'Reactivar'}</button>`]))}</div>`;

V.audit=()=>{const ing=sumF('Ingreso'),eg=sumF('Egreso'),pubC=S.doc.filter(d=>S.pub[d.id]).length;
 return head('Auditoría y reportes','Historial de cambios, horarios publicados, fondos y estado de proyectos')+`<div class="stats">${stat('Cambios registrados',S.log.length)}${stat('Horarios publicados',pubC+' de '+S.doc.length)}${stat('Balance de fondos',money(ing-eg),money(ing)+' ingresos · '+money(eg)+' egresos')}${stat('Tiendas',S.tiendas.length,S.tiendas.filter(t=>t.estado==='Activa').length+' activas')}</div>
 <div class="card"><h3>Historial de cambios</h3>${tbl(['Fecha','Usuario','Perfil','Acción'],S.log.map(l=>[`<span style="white-space:nowrap">${l.t}</span>`,esc(l.u),R[l.rol]?.t||'—',esc(l.a)]))}</div>
 <div class="two mt"><div class="card"><h3>Horarios por docente</h3>${tbl(['Docente','#Bloques','Estado'],S.doc.map(d=>[esc(d.n),N(S.hor.filter(h=>h.doc===d.id).length),S.pub[d.id]?bdg('Publicado','b-ok'):bdg('Borrador','b-warn')]))}</div><div class="card"><h3>Proyectos y tiendas</h3>${tbl(['Nombre','Tipo','Estado'],[...S.tiendas.map(t=>[esc(t.n),'Tienda',estB(t.estado)]),...S.proy.map(p=>[esc(p.t),'Proyecto escolar',estB(p.estado)])])}</div></div>`};

V.super=()=>head('Vista supervisora','Consulta de todos los módulos operativos para resolver conflictos. No permite modificar datos.',bdg('Solo lectura','b-mut'))+`<div class="two">
 <div class="card"><h3>Horarios asignados</h3>${tbl(['Docente','Bloque','Materia','Aula','Grupo'],S.hor.map(h=>[esc(docN(h.doc)),slotL(h.slot),esc(h.mat),esc(h.aula),esc(h.gr)]))}</div>
 <div class="card"><h3>Tutorías</h3>${tbl(['Tutor','Alumno','Bloque','Estado'],S.tut.map(t=>[esc(tutorN(t)),esc(alN(t.al)),slotL(t.slot),estB(t.estado)]))}</div>
 <div class="card"><h3>Convocatorias</h3>${tbl(['Título','Cierre','Estado'],S.conv.map(c=>[esc(c.t),fd(c.cierre),estB(c.estado)]))}</div>
 <div class="card"><h3>Pedidos de la tienda</h3>${tbl(['Folio','Tienda','Hora','#Total','Estado'],S.ped.map(p=>[p.id,esc(tN(p.tienda)),p.hora,N(money(p.total)),estB(p.estado)]))}</div>
 <div class="card"><h3>Servicio social</h3>${S.al.length?S.al.map(a=>mrow(a.n,a.ss+' / '+a.meta+' h',pct(a.ss,a.meta))).join(''):empty('Sin alumnos.')}</div>
 <div class="card"><h3>Fondos</h3>${tbl(['Fecha','Concepto','#Monto'],S.fondos.map(f=>[fd(f.f),esc(f.c)+' '+bdg(f.tipo,f.tipo==='Ingreso'?'b-ok':'b-bad'),N(money(f.m))]))}</div></div>`;

V.usuarios=()=>{const gr=cats('grupo');
 return head('Gestión de usuarios','Alta y edición de alumnos y docentes')+`<div class="card"><h3>Registrar usuario</h3><form data-f="usr" class="fgrid"><label>Tipo<select name="tipo" data-c="utipo">${opt(['Alumno','Docente'])}</select></label><label>Nombre completo<input name="n" required maxlength="120"></label><label>Correo<input name="m" type="email" required></label><label>Contraseña inicial<input name="p" type="password" minlength="8" required autocomplete="new-password"></label><label class="f-al">Matrícula<input name="mat" maxlength="30" required></label><label class="f-al">Grupo<select name="gr"><option value="">Sin grupo</option>${opt(gr)}</select></label><label class="f-doc" hidden>Horas de tutoría por semana<input name="q" type="number" min="0" max="40" value="3"></label><button class="btn pri">Guardar</button></form></div>
 <div class="card mt"><h3>Alumnos (${S.al.length})</h3>${tbl(['Matrícula','Nombre','Correo','Grupo','Situación'],S.al.map(a=>[esc(a.mat),esc(a.n),`<input type="email" value="${esc(a.mail)}" data-c="umail" data-id="${a.id}" aria-label="Correo de ${esc(a.n)}">`,esc(a.gr||'—'),bdg(a.tit,'b-mut')]))}</div>
 <div class="card mt"><h3>Docentes (${S.doc.length})</h3>${tbl(['Nombre','Correo','Cuota semanal (h)'],S.doc.map(d=>[esc(d.n),`<input type="email" value="${esc(d.mail)}" data-c="umail" data-id="${d.id}" aria-label="Correo de ${esc(d.n)}">`,`<input type="number" min="0" max="40" value="${d.cuota}" data-c="cuota" data-id="${d.id}" style="max-width:100px" aria-label="Cuota">`]))}</div>`};

V.conv=()=>{const e=S.conv.find(c=>c.id===S.ced);
 return head('Convocatorias y becas','Publicación, edición y cierre de becas, programas externos y eventos institucionales')+`<div class="card"><h3>${e?'Editar convocatoria':'Publicar convocatoria'}</h3><form data-f="conv" class="fgrid"><label>Título<input name="t" required maxlength="150" value="${esc(e?.t||'')}"></label><label>Tipo<select name="tipo">${opt(['Beca','Programa externo','Evento institucional'],e?.tipo)}</select></label><label>Fecha de cierre<input name="c" type="date" required value="${e?.cierre||''}"></label><div class="row">${e?'<button type="button" class="btn" data-a="cced">Cancelar</button>':''}<button class="btn pri">${e?'Guardar cambios':'Publicar y notificar'}</button></div></form></div>
 <div class="card mt"><h3>Avisos publicados</h3>${tbl(['Título','Tipo','Cierre','Estado','Acciones'],S.conv.map(c=>[esc(c.t),esc(c.tipo),fd(c.cierre),estB(c.estado),`<div class="row"><button class="btn sm" data-a="ced" data-id="${c.id}">Editar</button><button class="btn sm" data-a="ctgl" data-id="${c.id}">${c.estado==='Abierta'?'Cerrar':'Reabrir'}</button></div>`]))}</div>`};

V.cal=()=>head('Calendario escolar','Agenda oficial del ciclo: exámenes, entregas y días inhábiles')+`<div class="two">${calCard()}<div><div class="card"><h3>Agregar fecha</h3><form data-f="ev" class="fgrid"><label>Fecha<input name="f" type="date" required></label><label>Tipo<select name="tipo">${opt(['Examen','Entrega','Inhábil','Institucional'])}</select></label><label style="grid-column:1/-1">Descripción<input name="t" required maxlength="150"></label><button class="btn pri">Agregar al calendario</button></form></div>
 <div class="card mt"><h3>Fechas registradas</h3>${tbl(['Fecha','Evento','Tipo',''],S.ev.map(e=>[fd(e.f),esc(e.t),esc(e.tipo),`<button class="btn sm" data-a="delev" data-id="${e.id}">Quitar</button>`]))}</div></div></div>`;

V.ss=()=>head('Servicio social y titulación','Metas de horas, validación de reportes mensuales y estatus de titulación')+`<div class="card">${tbl(['Alumno','Avance','Meta (h)','Reporte mensual','Titulación'],S.al.map(a=>{const p=pct(a.ss,a.meta);return [`<b>${esc(a.n)}</b><br><small class="note">${esc(a.mat)}</small>`,`<div style="min-width:150px"><div class="ml"><span>${a.ss} h</span><b>${p}%</b></div><div class="bar"><i class="${p>=100?'full':''}" style="width:${p}%"></i></div></div>`,`<input type="number" min="1" max="2000" value="${a.meta}" data-c="meta" data-id="${a.id}" style="max-width:100px" aria-label="Meta de horas">`,a.pend?`<button class="btn sm pri" data-a="valrep" data-id="${a.id}">Validar reporte (+${a.pend} h)</button>`:'<span class="note">Sin reporte pendiente</span>',`<select data-c="tit" data-id="${a.id}" aria-label="Estatus de titulación">${opt(TIT,a.tit)}</select>`]}))}</div>`;

V.ctut=()=>{const tot=S.doc.reduce((s,d)=>s+d.cuota,0),h=S.doc.reduce((s,d)=>s+d.hechas,0);
 return head('Control de tutorías','Cumplimiento de la cuota semanal obligatoria de cada docente')+`<div class="stats">${stat('Horas impartidas',h+' h','de '+tot+' h obligatorias')}${stat('Docentes al corriente',S.doc.filter(d=>d.hechas>=d.cuota).length+' de '+S.doc.length)}${stat('Solicitudes por validar',S.tut.filter(t=>t.estado==='Solicitada').length)}</div>
 <div class="card">${tbl(['Docente','Avance','#Impartidas','#Cuota','Estado'],S.doc.map(d=>{const p=pct(d.hechas,d.cuota);return [esc(d.n),`<div class="bar" style="min-width:120px"><i class="${p>=100?'full':''}" style="width:${p}%"></i></div>`,N(d.hechas+' h'),N(d.cuota+' h'),p>=100?bdg('Cumple','b-ok'):p>=50?bdg('En curso','b-warn'):bdg('En riesgo','b-bad')]}))}</div>`};

const catCard=()=>`<div class="card"><h3>Catálogos</h3><form data-f="cat" class="fgrid"><label>Tipo<select name="tipo">${opt([['materia','Materia'],['aula','Aula'],['grupo','Grupo']])}</select></label><label>Nombre<input name="nombre" required maxlength="80"></label><button class="btn">Agregar</button></form><div class="cats mt">${[['materia','Materias'],['aula','Aulas'],['grupo','Grupos']].map(([t,l])=>`<div><b>${l}</b><div class="chips" style="margin-top:8px">${S.cat.filter(c=>c.tipo===t).map(c=>`<span class="chip tag">${esc(c.n)}<button data-a="catdel" data-id="${c.id}" aria-label="Quitar ${esc(c.n)}">×</button></span>`).join('')||'<span class="note">Sin registros</span>'}</div></div>`).join('')}</div></div>`;
V.horarios=()=>{
 if(!S.doc.length)return head('Generador de horarios','Cruza la disponibilidad del docente con materias y aulas')+catCard()+`<div class="mt">${empty('Aún no hay docentes registrados. Vinculación debe darlos de alta.')}</div>`;
 const d=S.doc.find(x=>x.id===S.hsel)||S.doc[0];S.hsel=d.id;const mine=S.hor.filter(h=>h.doc===d.id),listo=cats('materia').length&&cats('aula').length&&cats('grupo').length;
 const cell=s=>{const a=mine.find(h=>h.slot===s);if(a)return `<button class="cell as" data-a="unas" data-s="${s}" title="Quitar asignación">${esc(a.mat)}<small>${esc(a.aula)} · ${esc(a.gr)}</small></button>`;if(d.disp.has(s))return `<button class="cell on${S.pick===s?' sel':''}" data-a="pick" data-s="${s}">Disponible</button>`;return `<span class="cell off" aria-label="No disponible"></span>`};
 const form=S.pick?(listo?`<form data-f="asig" class="assign"><b>${slotL(S.pick)}</b><label>Materia<select name="mat">${opt(cats('materia'))}</select></label><label>Aula<select name="aula">${opt(cats('aula'))}</select></label><label>Grupo<select name="gr">${opt(cats('grupo'))}</select></label><div class="row"><button type="button" class="btn" data-a="unpick">Cancelar</button><button class="btn pri">Asignar</button></div>${S.herr?`<div class="alert" style="grid-column:1/-1">${esc(S.herr)}</div>`:''}</form>`:`<div class="alert" style="margin:10px 0">Primero agrega al menos una materia, un aula y un grupo en Catálogos.</div>`):'';
 return head('Generador de horarios','Selecciona un docente: solo verás las horas que marcó como disponibles. Haz clic en un bloque verde para asignar materia y aula.',`<button class="btn pri" data-a="pub">Publicar horario</button>`)+`<div class="card"><div class="fgrid"><label>Docente<select data-c="hsel">${opt(S.doc.map(x=>[x.id,x.n]),d.id)}</select></label><div class="row">${S.pub[d.id]?bdg('Publicado','b-ok'):bdg('Borrador','b-warn')}<span class="note">${d.disp.size} bloques disponibles · ${mine.length} asignados</span></div></div>
 <div class="legend"><span><i style="background:var(--okb)"></i>Disponible</span><span><i style="background:var(--g)"></i>Asignado (clic para quitar)</span><span><i class="hat"></i>No disponible</span></div>${d.disp.size?'':`<div class="alert" style="margin:10px 0">Este docente aún no marca su disponibilidad.</div>`}${form}${wk(cell)}</div><div class="mt">${catCard()}</div>`};

V.tiendas=()=>{const p=S.tiendas.filter(t=>t.estado==='Pendiente');
 return head('Aprobación de tiendas','Las tiendas de alumnos nacen como Pendiente y solo son visibles cuando Administración las aprueba')+`<div class="card"><h3>Solicitudes pendientes (${p.length})</h3>${p.length?`<div class="reqs">${p.map(t=>`<article class="req"><div class="rh"><div class="pi">${ini(t.n)}</div><div><b>${esc(t.n)}</b><div class="note">Solicitada por ${esc(alN(t.due))}</div></div></div><p>${esc(t.desc)}</p><ul class="mini">${t.prods.map(x=>`<li>${esc(x.n)} · <b>${money(x.p)}</b> · ${x.st} pzas.</li>`).join('')}</ul><div class="row"><button class="btn sm" data-a="rech" data-id="${t.id}">Rechazar</button><button class="btn sm pri" data-a="aprob" data-id="${t.id}">Aprobar</button></div></article>`).join('')}</div>`:empty('No hay solicitudes por revisar.')}</div>
 <div class="card mt"><h3>Historial</h3>${tbl(['Tienda','Responsable','#Productos','Estado'],S.tiendas.filter(t=>t.estado!=='Pendiente').map(t=>[esc(t.n),esc(alN(t.due)),N(t.prods.length),estB(t.estado)]))}</div>`};

V.fondos=()=>{const ing=sumF('Ingreso'),eg=sumF('Egreso');
 return head('Control de fondos','Ingresos, egresos, presupuestos y saldo virtual de prueba')+`<div class="stats">${stat('Ingresos',money(ing))}${stat('Egresos',money(eg))}${stat('Balance',money(ing-eg))}${stat('Saldo virtual en circulación',money(S.al.reduce((s,a)=>s+(a.saldo||0),0)))}</div>
 <div class="two"><div class="card"><h3>Registrar movimiento</h3><form data-f="mov" class="fgrid"><label>Concepto<input name="c" required maxlength="150"></label><label>Tipo<select name="tipo">${opt(['Ingreso','Egreso'])}</select></label><label>Monto<input name="m" type="number" min="0.01" step="0.01" required></label><button class="btn pri">Registrar</button></form>
 <div class="mt">${tbl(['Fecha','Concepto','Tipo','#Monto'],S.fondos.slice().reverse().map(f=>[fd(f.f),esc(f.c),bdg(f.tipo,f.tipo==='Ingreso'?'b-ok':'b-bad'),N(money(f.m))]))}</div></div>
 <div class="card"><h3>Saldo virtual de alumnos</h3>${tbl(['Alumno','#Saldo','Recarga'],S.al.map(a=>[esc(a.n),N(money(a.saldo)),`<form data-f="rec" data-id="${a.id}" class="row" style="flex-wrap:nowrap"><input name="m" type="number" min="1" max="10000" step="1" placeholder="$" required style="max-width:96px" aria-label="Monto"><button class="btn sm">Recargar</button></form>`]))}</div></div>`};

V.internas=()=>head('Actividades internas','Avisos operativos, mantenimiento, torneos y eventos del campus')+`<div class="card"><h3>Publicar aviso</h3><form data-f="aviso" class="fgrid"><label>Título<input name="t" required maxlength="150"></label><label>Tipo<select name="tipo">${opt(['Aviso operativo','Mantenimiento','Torneo','Evento interno'])}</select></label><label>Fecha<input name="f" type="date" required></label><label style="grid-column:1/-1">Descripción<textarea name="d" required maxlength="1000"></textarea></label><button class="btn pri">Publicar y notificar</button></form></div>
 <div class="card mt"><h3>Avisos publicados</h3>${listOr(S.avisos,a=>{const d=new Date(a.f+'T12:00');return `<div class="when"><span class="dt"><b>${d.getDate()}</b>${d.toLocaleDateString('es-MX',{month:'short'}).replace('.','')}</span><div style="flex:1"><b>${esc(a.t)}</b> ${bdg(a.tipo)}<div class="note">${esc(a.d)}</div></div><button class="btn sm" data-a="delav" data-id="${a.id}">Retirar</button></div>`},'No hay avisos publicados.')}</div>`;

V.disp=()=>{const d=myDoc(),as=new Set(S.hor.filter(h=>h.doc===d.id).map(h=>h.slot));
 const cell=s=>as.has(s)?`<span class="cell as">Asignado</span>`:`<button class="cell${d.disp.has(s)?' on':''}" data-a="tdisp" data-s="${s}" aria-pressed="${d.disp.has(s)}">${d.disp.has(s)?'Libre':''}</button>`;
 return head('Mi disponibilidad','Marca los bloques en los que puedes dar clase o tutoría. Administración solo verá estos bloques al armar tu horario.',`<button class="btn pri" data-a="sdisp">Guardar disponibilidad</button>`)+`<div class="card"><div class="row"><b>${d.disp.size} bloques marcados</b>${S.dirty?bdg('Cambios sin guardar','b-warn'):'<span class="note">Clic para marcar o desmarcar</span>'}</div><div class="legend"><span><i style="background:var(--okb)"></i>Libre</span><span><i style="background:var(--g)"></i>Ya asignado por Administración</span></div>${wk(cell)}</div>`};

V.mihor=()=>{const d=myDoc(),mine=S.hor.filter(h=>h.doc===d.id),tu=S.tut.filter(t=>t.tutor===d.id&&t.estado==='Solicitada');
 const cell=s=>{const a=mine.find(h=>h.slot===s);if(a)return `<span class="cell as">${esc(a.mat)}<small>${esc(a.aula)} · ${esc(a.gr)}</small></span>`;const t=tu.find(x=>x.slot===s);if(t)return `<span class="cell tu">Tutoría<small>${esc(alN(t.al))}</small></span>`;return '<span class="cell"></span>'};
 return head('Mi horario','Materias, grupos, aulas y bloques de tutoría asignados',S.pub[d.id]?bdg('Horario oficial publicado','b-ok'):bdg('Pendiente de publicación','b-warn'))+`<div class="card"><div class="legend"><span><i style="background:var(--g)"></i>Clase</span><span><i style="background:var(--warnb)"></i>Tutoría</span></div>${wk(cell)}</div>
 <div class="card mt"><h3>Mis materias</h3>${tbl(['Materia','Grupo','Aula','Bloque'],mine.slice().sort((a,b)=>slotSort(a.slot,b.slot)).map(h=>[esc(h.mat),esc(h.gr),esc(h.aula),slotL(h.slot)]))}</div>`};

V.act=()=>{const mine=S.act.filter(k=>k.doc===S.user.id),mats=[...new Set([...S.hor.filter(h=>h.doc===S.user.id).map(h=>h.mat),...cats('materia')])],k=mine.find(x=>x.id===S.ent);
 return head('Gestión de actividades','Crea tareas y proyectos con fecha límite y rúbrica; descarga las entregas')+`<div class="card"><h3>Nueva actividad</h3><form data-f="act" class="fgrid"><label>Título<input name="t" required maxlength="150"></label><label>Materia${mats.length?`<select name="mat">${opt(mats)}</select>`:'<input name="mat" required maxlength="80">'}</label><label>Fecha límite<input name="lim" type="date" required></label><label style="grid-column:1/-1">Rúbrica<input name="rub" required maxlength="255" placeholder="Ej. Código 50%, reporte 30%, exposición 20%"></label><button class="btn pri">Crear y notificar</button></form></div>
 <div class="card mt"><h3>Mis actividades</h3>${tbl(['Actividad','Materia','Límite','Rúbrica','#Entregas',''],mine.map(k=>[`<b>${esc(k.t)}</b>`,esc(k.mat),fd(k.lim),`<small>${esc(k.rub)}</small>`,N(k.ent.length+' / '+S.al.length),`<button class="btn sm" data-a="vent" data-id="${k.id}" ${k.ent.length?'':'disabled'}>${S.ent===k.id?'Ocultar':'Ver entregas'}</button>`]))}</div>
 ${k?`<div class="card mt"><h3>Entregas: ${esc(k.t)}</h3>${tbl(['Alumno','Archivo','Fecha',''],k.files.map(f=>[esc(alN(f.al)),esc(f.n),f.f,`<a class="btn sm" href="api.php?a=descargar&id=${encodeURIComponent(f.id)}">Descargar</a>`]))}</div>`:''}`};

V.calif=()=>{const mine=S.act.filter(k=>k.doc===S.user.id),ops=[...mine.map(k=>['A'+k.id,k.t]),['P1','Primer parcial'],['P2','Segundo parcial']];if(!ops.some(o=>o[0]===S.csel))S.csel=ops[0][0];const k=S.act.find(x=>'A'+x.id===S.csel);
 return head('Calificaciones','Captura o actualiza notas por actividad o parcial. Cada nota envía un correo al alumno.')+`<div class="card"><div class="fgrid" style="margin-bottom:16px"><label>Actividad o parcial<select data-c="csel">${opt(ops,S.csel)}</select></label></div>
 ${S.al.length?tbl(['Alumno','Matrícula','Entrega','Nota (0 a 10)',''],S.al.map(a=>{const v=S.notas.find(n=>n.ref===S.csel&&n.al===a.id&&n.doc===S.user.id)?.nota;return [esc(a.n),esc(a.mat),k?(k.ent.includes(a.id)?bdg('Entregada','b-ok'):bdg('Sin entrega','b-mut')):'<span class="note">No aplica</span>',`<input id="n-${a.id}" type="number" min="0" max="10" step="0.1" value="${v??''}" style="max-width:100px" aria-label="Nota de ${esc(a.n)}">`,`<button class="btn sm pri" data-a="nota" data-id="${a.id}">${v===undefined?'Guardar':'Actualizar'}</button>`]})):empty('Aún no hay alumnos registrados.')}</div>`};

V.mistut=()=>{const d=myDoc(),mine=S.tut.filter(t=>t.tutor===d.id),p=pct(d.hechas,d.cuota);
 return head('Mis tutorías','Asesorías solicitadas por alumnos. Valida la asistencia para sumar horas a tu cuota.')+`<div class="stats">${stat('Cuota semanal',d.cuota+' h')}${stat('Horas validadas',d.hechas+' h',p+'% de la meta')}${stat('Por validar',mine.filter(t=>t.estado==='Solicitada').length)}</div>
 <div class="card"><div class="bar" style="margin-bottom:18px"><i class="${p>=100?'full':''}" style="width:${p}%"></i></div>${tbl(['Alumno','Bloque','Tema','Estado',''],mine.map(t=>[esc(alN(t.al)),slotL(t.slot),esc(t.tema),estB(t.estado),t.estado==='Solicitada'?`<button class="btn sm pri" data-a="valtut" data-id="${t.id}">Validar asistencia (+1 h)</button>`:'']))}</div>`};

V.inicio=()=>{const a=myAl(),pend=S.act.filter(k=>!k.ent.includes(a.id)&&k.lim>=today).length;
 return head('Hola, '+esc(a.n.split(' ')[0]),'Lo más importante de tu semana en un vistazo')+`<div class="stats">${stat('Saldo virtual',money(a.saldo))}${stat('Tareas pendientes',pend)}${stat('Servicio social',pct(a.ss,a.meta)+'%',a.ss+' de '+a.meta+' h')}${stat('Tutorías agendadas',S.tut.filter(t=>t.al===a.id&&t.estado==='Solicitada').length)}</div>
 <div class="two"><div class="card"><h3>Convocatorias y becas</h3>${listOr(S.conv.filter(c=>c.estado==='Abierta'),c=>`<div><b>${esc(c.t)}</b><div class="note">${esc(c.tipo)} · cierra el ${fd(c.cierre)}</div></div>`,'No hay convocatorias abiertas.')}</div>
 <div class="card"><h3>Recordatorios próximos</h3>${listOr(upcoming().slice(0,5),whenRow,'Sin fechas próximas.')}</div>
 <div class="card"><h3>Actividades internas</h3>${listOr(S.avisos.filter(v=>v.f>=today),v=>`<div><b>${esc(v.t)}</b> ${bdg(v.tipo)}<div class="note">${fd(v.f)} · ${esc(v.d)}</div></div>`,'Sin avisos.')}</div>
 <div class="card"><h3>Servicio social</h3>${mrow('Horas acreditadas',a.ss+' / '+a.meta+' h',pct(a.ss,a.meta))}<p class="note">Estatus: ${esc(a.tit)}</p>${a.pend?bdg('Reporte de '+a.pend+' h en revisión','b-warn'):`<form data-f="ssrep" class="fgrid"><label>Horas del reporte mensual<input name="h" type="number" min="1" max="200" required></label><button class="btn">Enviar reporte</button></form>`}</div></div>`};

V.mihc=()=>{const a=myAl(),cls=S.hor.filter(h=>a.gr&&h.gr===a.gr);
 const cell=s=>{const h=cls.find(x=>x.slot===s);return h?`<span class="cell as">${esc(h.mat)}<small>${esc(h.aula)} · ${esc(docN(h.doc))}</small></span>`:'<span class="cell"></span>'};
 return head('Mi horario y calendario',a.gr?'Grupo '+esc(a.gr)+' · clases asignadas y fechas límite':'Clases asignadas y fechas límite')+`<div class="card">${a.gr?wk(cell):empty('Elige tu grupo en «Mi perfil» para ver tus clases.')}</div><div class="two mt">${calCard(S.act.map(k=>({f:k.lim,t:'Entrega: '+k.t,tipo:'Entrega'})))}<div class="card"><h3>Próximas fechas límite</h3>${listOr(upcoming().slice(0,7),whenRow,'Sin fechas próximas.')}</div></div>`};

V.tareas=()=>{const a=myAl();
 return head('Tareas y proyectos','Sube tus entregas, consulta calificaciones y organiza proyectos escolares')+`<div class="card"><h3>Tareas</h3>${tbl(['Actividad','Materia','Límite','Estado',''],S.act.map(k=>{const f=k.files.find(x=>x.al===a.id);return [`<b>${esc(k.t)}</b><br><small class="note">${esc(k.rub)} · ${esc(docN(k.doc))}</small>`,esc(k.mat),fd(k.lim),f?bdg('Entregada','b-ok')+`<br><a class="note" href="api.php?a=descargar&id=${encodeURIComponent(f.id)}">${esc(f.n)}</a>`:(k.lim<today?bdg('Vencida','b-bad'):bdg('Pendiente','b-warn')),`<label class="btn sm ${f?'':'pri'}">${f?'Reemplazar':'Subir archivo'}<input type="file" data-c="up" data-id="${k.id}" hidden></label>`]}))}<p class="note" style="margin-bottom:0">Archivos de hasta 10 MB: PDF, Office, imágenes, ZIP o código fuente.</p></div>
 <div class="two mt"><div class="card"><h3>Mis calificaciones</h3>${tbl(['Actividad o parcial','Docente','#Nota'],S.notas.map(n=>[esc(actName(n.ref)),esc(docN(n.doc)),N(`<b>${n.nota}</b>`)]))}</div>
 <div class="card"><h3>Proyectos escolares</h3>${tbl(['Proyecto','Integrantes','Estado'],S.proy.map(p=>[esc(p.t),esc(p.m),`<select data-c="pest" data-id="${p.id}" aria-label="Estado">${opt(['En desarrollo','Terminado'],p.estado)}</select>`]))}<form data-f="proy" class="fgrid mt"><label>Nuevo proyecto<input name="t" required maxlength="150"></label><label>Integrantes<input name="m" required maxlength="200"></label><button class="btn">Crear proyecto</button></form></div></div>`};

V.tutal=()=>{const a=myAl(),busy=(k,s)=>S.ocup.some(o=>o.tutor===k&&o.slot===s);
 const tutors=[...S.doc.map(d=>({k:d.id,n:d.n,tipo:'Docente',slots:[...d.disp].filter(s=>!S.hor.some(h=>h.doc===d.id&&h.slot===s)&&!busy(d.id,s))})),...S.pares.filter(p=>p.id!==a.id).map(p=>({k:p.id,n:p.n,tipo:'Compañero tutor · '+p.tema,slots:p.slots.filter(s=>!busy(p.id,s))}))];
 return head('Tutorías','Busca un docente o compañero con horario libre y agenda tu asesoría')+(tutors.length?`<div class="card"><label>Buscar tutor<input data-i="tq" placeholder="Nombre o tema" type="search"></label></div>
 <div class="reqs mt">${tutors.map(t=>`<article class="req card tutor" data-n="${esc((t.n+' '+t.tipo).toLowerCase())}"><div class="rh"><div class="pi">${ini(t.n)}</div><div><b>${esc(t.n)}</b><div class="note">${esc(t.tipo)}</div></div></div><div><span class="note">Horarios libres</span><div class="chips">${t.slots.sort(slotSort).map(s=>`<button class="chip${S.tsel&&S.tsel.k===t.k&&S.tsel.s===s?' on':''}" data-a="tpick" data-k="${t.k}" data-s="${s}">${slotL(s)}</button>`).join('')||'<span class="note">Sin horarios libres esta semana</span>'}</div></div>${S.tsel&&S.tsel.k===t.k?`<form data-f="tut" class="fgrid"><label>Tema a revisar · ${slotL(S.tsel.s)}<input name="tema" required maxlength="200"></label><button class="btn pri">Agendar</button></form>`:''}</article>`).join('')}</div>`:empty('Todavía no hay docentes ni compañeros tutores registrados.'))+`
 <div class="card mt"><h3>Mis asesorías</h3>${tbl(['Tutor','Bloque','Tema','Estado'],S.tut.filter(t=>t.al===a.id).map(t=>[esc(tutorN(t)),slotL(t.slot),esc(t.tema),estB(t.estado)]))}</div>`};

V.tienda=()=>{const a=myAl(),act=S.tiendas.filter(t=>t.estado==='Activa'),tot=S.cart.reduce((s,c)=>s+c.pr*c.q,0);
 return head('Tienda escolar','Pide por anticipado y recoge a la hora que elijas',`<div class="wallet">${ic('wallet')} Saldo virtual <b>${money(a.saldo)}</b></div>`)+`<div class="shop"><div>${act.map((t,i)=>{const mia=t.due===a.id;return `<section class="card${i?' mt':''}"><div class="rh"><div class="pi">${ini(t.n)}</div><div><h3 style="margin:0">${esc(t.n)}${mia?' '+bdg('Tu tienda'):''}</h3><div class="note">${esc(t.desc)}</div></div></div><div class="prods">${t.prods.map(p=>`<div class="prod"><b>${esc(p.n)}</b><span class="price">${money(p.p)}</span><small class="note">${p.st>0?p.st+' disponibles':'Agotado'}</small><button class="btn sm" data-a="add" data-t="${t.id}" data-p="${p.id}" ${p.st>0&&!mia?'':'disabled'}>Agregar</button></div>`).join('')||'<span class="note">Sin productos.</span>'}</div></section>`}).join('')||empty('Aún no hay tiendas aprobadas.')}</div>
 <aside class="card cart"><h3>Tu pedido</h3>${S.cart.length?S.cart.map((c,i)=>`<div class="ci"><div><b>${esc(c.n)}</b><small class="note">${esc(tN(c.tid))}</small></div><div class="qty"><button class="btn sm" data-a="qty" data-i="${i}" data-d="-1" aria-label="Quitar uno">−</button><span>${c.q}</span><button class="btn sm" data-a="qty" data-i="${i}" data-d="1" aria-label="Agregar uno">+</button></div><b class="num">${money(c.pr*c.q)}</b></div>`).join(''):empty('Tu carrito está vacío.')}<div class="ml tot"><span>Total</span><b>${money(tot)}</b></div><label>Hora de recolección<select data-c="hora">${opt(HORAS,S.hora)}</select></label><button class="btn pri" data-a="pay" ${S.cart.length?'':'disabled'}>Pagar con saldo virtual</button><p class="note" style="margin:0">Pago simulado con saldo virtual; no se usa dinero real.</p></aside></div>
 <div class="card mt"><h3>Mis pedidos</h3>${tbl(['Folio','Tienda','Productos','Recolección','#Total','Estado'],S.ped.filter(p=>p.al===a.id).map(p=>[p.id,esc(tN(p.tienda)),esc(p.items.map(x=>x.q+'× '+x.n).join(', ')),p.hora,N(money(p.total)),estB(p.estado)]))}</div>`};

V.mitienda=()=>{const a=myAl(),t=S.tiendas.filter(x=>x.due===a.id).at(-1);
 const sol=`<div class="card"><h3>Solicitar apertura de tienda</h3><form data-f="tsol" class="fgrid"><label>Nombre de la tienda<input name="n" required maxlength="100"></label><label style="grid-column:1/-1">Descripción<textarea name="d" required maxlength="1000"></textarea></label><label>Primer producto<input name="p" required maxlength="100"></label><label>Precio<input name="pr" type="number" min="0.5" step="0.5" required></label><label>Existencias<input name="st" type="number" min="0" required></label><button class="btn pri">Enviar solicitud</button></form></div>`;
 if(!t)return head('Mi tienda','Vende dentro del campus. Tu tienda será visible cuando Administración la apruebe.')+sol;
 if(t.estado==='Rechazada')return head('Mi tienda','')+`<div class="alert">Tu solicitud de «${esc(t.n)}» fue rechazada. Puedes ajustar los datos y enviar una nueva.</div><div class="mt">${sol}</div>`;
 if(t.estado==='Pendiente')return head(esc(t.n),'Tu solicitud está en revisión',estB('Pendiente'))+`<div class="card"><div class="steps"><div class="step done"><i>✓</i><div><b>Solicitud enviada</b><div class="note">Administración recibió los datos de tu tienda.</div></div></div><div class="step now"><i>2</i><div><b>Revisión de Administración</b><div class="note">Recibirás un correo con la resolución.</div></div></div><div class="step"><i>3</i><div><b>Tienda visible en el catálogo</b><div class="note">Podrás recibir pedidos de tus compañeros.</div></div></div></div></div>`;
 const ped=S.ped.filter(p=>p.tienda===t.id),v=ped.reduce((s,p)=>s+p.total,0);
 return head(esc(t.n),esc(t.desc),estB('Activa'))+`<div class="stats">${stat('Ventas',money(v))}${stat('Pedidos por entregar',ped.filter(p=>p.estado==='Por recoger').length)}${stat('Productos',t.prods.length)}</div>
 <div class="two"><div class="card"><h3>Inventario</h3>${tbl(['Producto','Precio','Existencias'],t.prods.map(p=>[esc(p.n),`<input type="number" min="0.5" step="0.5" value="${p.p}" data-c="precio" data-id="${p.id}" style="max-width:100px" aria-label="Precio">`,`<input type="number" min="0" value="${p.st}" data-c="stock" data-id="${p.id}" style="max-width:90px" aria-label="Existencias">`]))}<form data-f="prod" class="fgrid mt"><label>Nuevo producto<input name="n" required maxlength="100"></label><label>Precio<input name="p" type="number" min="0.5" step="0.5" required></label><label>Existencias<input name="st" type="number" min="0" required></label><button class="btn">Agregar</button></form></div>
 <div class="card"><h3>Pedidos recibidos</h3>${tbl(['Folio','Cliente','Productos','Hora','#Total',''],ped.map(p=>[p.id,esc(alN(p.al)),esc(p.items.map(x=>x.q+'× '+x.n).join(', ')),p.hora,N(money(p.total)),p.estado==='Por recoger'?`<button class="btn sm pri" data-a="entg" data-id="${p.pid}">Marcar entregado</button>`:estB(p.estado)]))}</div></div>`};

const passFields=`<label>Contraseña actual<input name="pa" type="password" autocomplete="current-password"></label><label>Nueva contraseña<input name="pn" type="password" minlength="8" autocomplete="new-password" placeholder="Déjala vacía para no cambiarla"></label>`;
V.perfil=()=>{const a=myAl(),gr=cats('grupo');
 const cell=s=>`<button class="cell${S.mydisp.has(s)?' on':''}" data-a="tmy" data-s="${s}" aria-pressed="${S.mydisp.has(s)}">${S.mydisp.has(s)?'Libre':''}</button>`;
 return head('Mi perfil','Datos básicos y correo activo para recibir notificaciones')+`<div class="card" style="max-width:760px"><form data-f="perfil" class="fgrid"><label>Nombre completo<input name="n" required maxlength="120" value="${esc(a.n)}"></label><label>Matrícula<input value="${esc(a.mat)}" readonly></label><label style="grid-column:1/-1">Correo para notificaciones<input name="m" type="email" required value="${esc(a.mail)}"></label><label>Grupo<select name="gr"><option value="">Sin grupo</option>${opt(gr,a.gr)}</select></label><label>Ofrezco tutoría entre compañeros en<input name="tema" maxlength="120" value="${esc(S.me.tema)}" placeholder="Ej. Redes, Cálculo (opcional)"></label>${passFields}<button class="btn pri">Guardar cambios</button></form><p class="note mt" style="margin-bottom:0">Recibirás correos de nuevas tareas, calificaciones, convocatorias, estado de tu tienda y pedidos.</p></div>
 ${S.me.tema?`<div class="card mt"><div class="ph" style="margin-bottom:8px"><div><h3 style="margin:0">Mis horarios como tutor</h3><p>Tus compañeros podrán apartar estos bloques.</p></div><button class="btn pri" data-a="smy">Guardar horarios</button></div>${S.dirty?bdg('Cambios sin guardar','b-warn'):''}${wk(cell)}</div>
 <div class="card mt"><h3>Asesorías que imparto</h3>${tbl(['Alumno','Bloque','Tema','Estado',''],S.tut.filter(t=>t.tutor===a.id).map(t=>[esc(alN(t.al)),slotL(t.slot),esc(t.tema),estB(t.estado),t.estado==='Solicitada'?`<button class="btn sm pri" data-a="valtut" data-id="${t.id}">Marcar realizada</button>`:'']))}</div>`:''}`};
V.cuenta=()=>head('Mi cuenta','Tus datos de acceso')+`<div class="card" style="max-width:640px"><form data-f="perfil" class="fgrid"><label style="grid-column:1/-1">Nombre completo<input name="n" required maxlength="120" value="${esc(S.user.n)}"></label><label style="grid-column:1/-1">Correo<input name="m" type="email" required value="${esc(S.user.mail)}"></label>${passFields}<button class="btn pri">Guardar cambios</button></form></div>`;

// ---------- pantallas de acceso ----------
const hero=()=>{let s='';DN.forEach((d,i)=>s+=`<text x="${93+i*62}" y="58" fill="rgba(255,255,255,.75)" font-size="12" text-anchor="middle" font-family="Inter,sans-serif">${d}</text>`);
 for(let c=0;c<5;c++)for(let r=0;r<5;r++)s+=`<rect x="${66+c*62}" y="${70+r*38}" width="54" height="30" rx="7" fill="rgba(255,255,255,.08)"/>`;
 [[0,0,'#d8a420'],[0,1,'#d8a420'],[1,2,'#fff'],[2,0,'#f2c2d2'],[3,3,'#d8a420'],[4,1,'#fff'],[1,4,'#f2c2d2'],[2,3,'#fff'],[4,4,'#f2c2d2'],[3,0,'#fff']].forEach(([c,r,f])=>s+=`<rect x="${66+c*62}" y="${70+r*38}" width="54" height="30" rx="7" fill="${f}"/><rect x="${73+c*62}" y="${79+r*38}" width="30" height="4" rx="2" fill="#6b1734" opacity=".6"/><rect x="${73+c*62}" y="${87+r*38}" width="18" height="4" rx="2" fill="#6b1734" opacity=".3"/>`);
 return `<svg class="hsvg" viewBox="0 0 430 300" role="img" aria-label="Cuadrícula semanal de horarios con bloques asignados"><rect x="48" y="40" width="350" height="250" rx="20" fill="rgba(0,0,0,.22)"/><rect x="40" y="30" width="350" height="250" rx="20" fill="#7d1f40" stroke="rgba(255,255,255,.2)"/>${s}<g transform="translate(262 226)"><rect x="4" y="6" width="164" height="54" rx="14" fill="rgba(0,0,0,.25)"/><rect width="164" height="54" rx="14" fill="#fff"/><circle cx="26" cy="27" r="13" fill="#d8a420"/><path d="M20 27l4 4 8-8" stroke="#6b1734" stroke-width="2.4" fill="none" stroke-linecap="round"/><text x="48" y="23" font-size="11.5" font-weight="600" fill="#1d1519" font-family="Inter,sans-serif">Nueva calificación</text><text x="48" y="40" font-size="11" fill="#6e6269" font-family="Inter,sans-serif">Aviso por correo</text></g></svg>`};
const login=()=>{
 const pw=`<label>Contraseña (mínimo 8 caracteres)<input name="p" type="password" minlength="8" required autocomplete="new-password"></label><label>Confirmar contraseña<input name="p2" type="password" minlength="8" required autocomplete="new-password"></label>`;
 let f;
 if(S.setup)f=`<form data-f="reg" class="lcard"><h2>Configuración inicial</h2><p class="note" style="margin:-6px 0 0">La plataforma está vacía. Crea la cuenta de Coordinación, que administrará todo el sistema.</p><label>Nombre completo<input name="n" required maxlength="120" autocomplete="name"></label><label>Correo<input name="m" type="email" required autocomplete="email"></label>${pw}<div id="lerr"></div><button class="btn pri">Crear cuenta de Coordinación</button></form>`;
 else if(S.auth==='registro')f=`<form data-f="reg" class="lcard"><h2>Crear cuenta de alumno</h2><p class="note" style="margin:-6px 0 0">Docentes y personal reciben su cuenta de Vinculación o Coordinación.</p><label>Nombre completo<input name="n" required maxlength="120" autocomplete="name"></label><label>Matrícula<input name="mat" required maxlength="30"></label>${S.grupos.length?`<label>Grupo<select name="gr"><option value="">Lo elegiré después</option>${opt(S.grupos)}</select></label>`:''}<label>Correo<input name="m" type="email" required autocomplete="email"></label>${pw}<div id="lerr"></div><button class="btn pri">Crear cuenta</button><p class="note" style="margin:0">¿Ya tienes cuenta? <button type="button" class="link" data-a="auth" data-v="login">Inicia sesión</button></p></form>`;
 else f=`<form data-f="login" class="lcard"><h2>Iniciar sesión</h2><p class="note" style="margin:-6px 0 0">Usa tu correo institucional.</p><label>Correo<input name="m" type="email" autocomplete="username" required></label><label>Contraseña<input name="p" type="password" autocomplete="current-password" required></label><div id="lerr"></div><button class="btn pri">Entrar</button><p class="note" style="margin:0">¿Eres alumno nuevo? <button type="button" class="link" data-a="auth" data-v="registro">Crea tu cuenta</button></p></form>`;
 return `<div class="login"><section class="lhero"><div class="brand">${logo()}<span>Campus Conecta</span></div><div><h1>Horarios, tareas, tutorías y tienda escolar en un solo acceso</h1><p>Cada persona entra a su propio espacio según su perfil: coordinación, vinculación, administración, docentes y alumnos.</p></div>${hero()}</section><section class="lform">${f}</section></div>`};
const offline=()=>`<div class="lform" style="min-height:100vh"><div class="lcard card"><div class="brand">${logo()}<span>Campus Conecta</span></div><h2>No hay conexión con el servidor</h2><p>${esc(S.offline)}</p><p class="note">Esta página necesita que PHP esté corriendo. En VS Code presiona <b>Ctrl + Shift + B</b> (tarea «Iniciar Campus Conecta») y abre <b>http://localhost:8000</b>. No abras index.html con doble clic.</p><button class="btn pri" data-a="retry">Reintentar</button></div></div>`;

const shell=()=>{const r=R[S.user.rol],cur=r.m.find(x=>x[0]===S.view);
 return `<div class="shell"><aside class="side" aria-label="Menú principal"><div class="brand">${logo()}<span>Campus Conecta</span></div><span class="rtag">${r.t}</span><nav>${r.m.map(([k,t])=>`<button data-a="go" data-v="${k}" class="${S.view===k?'on':''}"${S.view===k?' aria-current="page"':''}>${ic(VI[k])}<span>${t}</span></button>`).join('')}</nav><div class="sfoot"><div class="av">${ini(S.user.n)}</div><div><b>${esc(S.user.n)}</b><small>${esc(S.user.mail)}</small></div></div></aside><div class="scrim" data-a="nav"></div>
 <div class="main"><header class="top"><button class="btn sm menu" data-a="nav" aria-label="Abrir menú">${ic('menu')}</button><span class="note">${r.t}${cur?' / '+cur[1]:S.view==='cuenta'?' / Mi cuenta':''}</span><span class="sp"></span>${S.user.rol!=='alum'?`<button class="btn sm" data-a="go" data-v="cuenta">${ic('user')}<span class="hide-s">Mi cuenta</span></button>`:''}<button class="btn sm" data-a="mails">${ic('mail')}<span class="hide-s">Correos</span><span class="cnt">${S.mails.length}</span></button><button class="btn sm" data-a="out">${ic('out')}<span class="hide-s">Salir</span></button></header><main class="content">${(V[S.view]||V.e403)()}</main></div></div>
 ${S.mailOpen?`<div class="drawer" role="dialog" aria-label="Correos"><div class="ph"><div><h3>${S.user.rol==='coord'?'Correos enviados por el sistema':'Correos que has recibido'}</h3><p class="note">Registro de notificaciones automáticas</p></div><button class="btn sm" data-a="mails">Cerrar</button></div>${listOr(S.mails,m=>`<div><b>${esc(m.s)}</b><div class="note">Para: ${esc(m.to)} · ${m.t} · ${m.ok?'enviado por SMTP':'registrado (SMTP desactivado)'}</div></div>`,'Aún no hay correos.')}</div>`:''}`};
function render(){document.getElementById('app').innerHTML=S.offline?offline():S.user?shell():login()}
function go(v){S.view=(v==='cuenta'||R[S.user.rol].m.some(x=>x[0]===v))?v:'e403';S.pick=null;S.herr='';S.tsel=null;S.ced=null;S.ent=null;render();window.scrollTo(0,0)}

// ---------- acciones ----------
const A={},F={},C={};
A.retry=async()=>{S.offline='';try{await load()}catch(e){S.offline=e.message}render()};
A.auth=d=>{S.auth=d.v;render()};
A.go=d=>{document.body.classList.remove('nav');go(d.v)};
A.nav=()=>document.body.classList.toggle('nav');
A.out=async()=>{try{await api('salir')}catch(e){}Object.assign(S,EMPTY());S.view=null;S.cart=[];S.mailOpen=false;S.auth='login';try{await load()}catch(e){}render()};
A.mails=()=>{S.mailOpen=!S.mailOpen;render()};
A.cm=d=>{calM+=+d.d;if(calM<0){calM=11;calY--}if(calM>11){calM=0;calY++}render()};
A.tgl=d=>run('adm_toggle',{id:d.id},'Cuenta actualizada');
A.ced=d=>{S.ced=d.id;render();window.scrollTo(0,0)};A.cced=()=>{S.ced=null;render()};
A.ctgl=d=>run('conv_toggle',{id:d.id},'Convocatoria actualizada');
A.delev=d=>run('ev_baja',{id:d.id},'Fecha quitada del calendario');
A.valrep=d=>run('ss_validar',{id:d.id},'Reporte validado y notificado');
A.catdel=d=>run('cat_baja',{id:d.id},'Registro quitado del catálogo');
A.pick=d=>{S.pick=d.s;S.herr='';render()};A.unpick=()=>{S.pick=null;S.herr='';render()};
A.unas=d=>run('hor_quitar',{doc:S.hsel,slot:d.s},'Clase quitada; el horario vuelve a borrador');
A.pub=()=>run('hor_publicar',{id:S.hsel,doc:S.hsel},'Horario publicado y notificado al docente');
A.aprob=d=>run('tienda_resolver',{id:d.id,ok:1},'Tienda aprobada y visible en el catálogo');
A.rech=d=>run('tienda_resolver',{id:d.id,ok:0},'Solicitud rechazada');
A.delav=d=>run('aviso_baja',{id:d.id},'Aviso retirado');
A.tdisp=d=>{const x=myDoc().disp;x.has(d.s)?x.delete(d.s):x.add(d.s);S.dirty=true;render()};
A.sdisp=()=>run('disp_guardar',{slots:[...myDoc().disp]},'Disponibilidad guardada y enviada a Administración');
A.tmy=d=>{S.mydisp.has(d.s)?S.mydisp.delete(d.s):S.mydisp.add(d.s);S.dirty=true;render()};
A.smy=()=>run('disp_guardar',{slots:[...S.mydisp]},'Horarios de tutoría guardados');
A.vent=d=>{S.ent=S.ent===d.id?null:d.id;render()};
A.nota=d=>{const v=document.getElementById('n-'+d.id).value;if(v===''||isNaN(+v)||+v<0||+v>10){toast('Escribe una nota entre 0 y 10',1);return}run('nota',{ref:S.csel,al:d.id,nota:+v},'Calificación guardada y notificada al alumno')};
A.valtut=d=>run('tut_validar',{id:d.id},'Asistencia validada');
A.tpick=d=>{S.tsel={k:d.k,s:d.s};render()};
A.add=d=>{const t=S.tiendas.find(x=>x.id===d.t),p=t.prods.find(x=>x.id===d.p),c=S.cart.find(x=>x.pid===p.id);if(c){if(c.q<p.st)c.q++;else{toast('No hay más existencias',1);return}}else S.cart.push({tid:t.id,pid:p.id,n:p.n,pr:p.p,q:1});render()};
A.qty=d=>{const c=S.cart[+d.i],p=S.tiendas.find(t=>t.id===c.tid)?.prods.find(x=>x.id===c.pid);c.q+=+d.d;if(p&&c.q>p.st){c.q=p.st;toast('No hay más existencias',1)}if(c.q<=0)S.cart.splice(+d.i,1);render()};
A.pay=async()=>{try{await api('pagar',{items:S.cart.map(c=>({pid:c.pid,q:c.q})),hora:S.hora});S.cart=[];await load();render();toast('Pedido pagado. Recógelo a las '+S.hora)}catch(e){toast(e.message,1)}};
A.entg=d=>run('pedido_entregar',{id:d.id},'Pedido marcado como entregado');

const lerr=m=>{const e=document.getElementById('lerr');if(e)e.innerHTML=`<div class="alert">${esc(m)}</div>`};
F.login=async fd=>{try{await api('login',obj(fd));S.view=null;await load();render()}catch(e){lerr(e.message)}};
F.reg=async fd=>{const o=obj(fd);if(o.p!==o.p2){lerr('Las contraseñas no coinciden.');return}delete o.p2;try{await api('registro',o);S.view=null;await load();render();toast('Cuenta creada. ¡Bienvenido!')}catch(e){lerr(e.message)}};
F.adm=fd=>run('adm_alta',obj(fd),'Cuenta administrativa creada');
F.usr=fd=>run('usr_alta',obj(fd),fd.get('tipo')+' registrado');
F.conv=fd=>{const o=obj(fd);if(S.ced)o.id=S.ced;const ed=!!S.ced;S.ced=null;return run('conv_guardar',o,ed?'Convocatoria actualizada':'Convocatoria publicada y notificada')};
F.ev=fd=>{const [y,m]=fd.get('f').split('-');calY=+y;calM=m-1;return run('ev_alta',obj(fd),'Fecha agregada al calendario')};
F.cat=fd=>run('cat_alta',obj(fd),'Agregado al catálogo');
F.asig=async fd=>{try{await api('hor_asignar',{doc:S.hsel,slot:S.pick,...obj(fd)});S.pick=null;S.herr='';await load();render();toast('Bloque asignado sin empalmes')}catch(e){S.herr=e.message;render()}};
F.mov=fd=>run('fondo_alta',obj(fd),'Movimiento registrado');
F.rec=(fd,f)=>run('saldo_recarga',{id:f.dataset.id,m:fd.get('m')},'Saldo recargado');
F.aviso=fd=>run('aviso_alta',obj(fd),'Aviso publicado y notificado');
F.act=fd=>run('act_alta',obj(fd),'Actividad creada y notificada');
F.ssrep=fd=>run('ss_reporte',obj(fd),'Reporte enviado a Vinculación');
F.proy=fd=>run('proy_alta',obj(fd),'Proyecto creado');
F.tut=async fd=>{const t=S.tsel;S.tsel=null;if(!await run('tut_agendar',{tutor:t.k,slot:t.s,tema:fd.get('tema')},'Asesoría agendada')){S.tsel=t;render()}};
F.tsol=fd=>run('tienda_solicitar',obj(fd),'Solicitud enviada a Administración');
F.prod=fd=>run('prod_alta',obj(fd),'Producto agregado');
F.perfil=fd=>run('perfil',obj(fd),'Datos actualizados');

C.utipo=el=>{const f=el.form,al=el.value==='Alumno';f.querySelectorAll('.f-al').forEach(x=>x.hidden=!al);f.querySelectorAll('.f-doc').forEach(x=>x.hidden=al);f.querySelector('[name=mat]').required=al};
C.rol=el=>run('adm_rol',{id:el.dataset.id,r:el.value},'Permisos actualizados');
C.umail=el=>run('usr_correo',{id:el.dataset.id,m:el.value},'Correo actualizado');
C.cuota=el=>run('doc_cuota',{id:el.dataset.id,q:el.value},'Cuota actualizada');
C.meta=el=>run('ss_meta',{id:el.dataset.id,meta:el.value},'Meta actualizada');
C.tit=el=>run('ss_tit',{id:el.dataset.id,tit:el.value},'Estatus actualizado y notificado');
C.hsel=el=>{S.hsel=el.value;S.pick=null;S.herr='';render()};
C.csel=el=>{S.csel=el.value;render()};
C.hora=el=>{S.hora=el.value};
C.pest=el=>run('proy_estado',{id:el.dataset.id,estado:el.value},'Proyecto actualizado');
C.precio=el=>run('prod_editar',{id:el.dataset.id,campo:'precio',valor:el.value},'Precio actualizado');
C.stock=el=>run('prod_editar',{id:el.dataset.id,campo:'stock',valor:el.value},'Existencias actualizadas');
C.up=el=>{if(!el.files.length)return;const f=el.files[0];if(f.size>10*1048576){toast('El archivo supera 10 MB',1);el.value='';return}const fd=new FormData();fd.append('act',el.dataset.id);fd.append('f',f);run('entregar',fd,'Entrega enviada al docente',true)};
C.tq=el=>{const q=el.value.trim().toLowerCase();document.querySelectorAll('.tutor').forEach(c=>c.hidden=!!q&&!c.dataset.n.includes(q))};

document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b||b.disabled||document.body.classList.contains('busy'))return;const f=A[b.dataset.a];if(f)f(b.dataset,b)});
document.addEventListener('submit',e=>{const f=e.target.closest('form[data-f]');if(!f)return;e.preventDefault();if(document.body.classList.contains('busy'))return;if(!f.checkValidity()){f.reportValidity();return}F[f.dataset.f](new FormData(f),f)});
document.addEventListener('change',e=>{const el=e.target.closest('[data-c]');if(el&&C[el.dataset.c]){if(el.tagName==='INPUT'&&el.type!=='file'&&!el.checkValidity()){el.reportValidity();return}C[el.dataset.c](el)}});
document.addEventListener('input',e=>{const el=e.target.closest('[data-i]');if(el&&C[el.dataset.i])C[el.dataset.i](el)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){document.body.classList.remove('nav');if(S.mailOpen){S.mailOpen=false;render()}}});

(async()=>{try{await load()}catch(e){S.offline=e.message}render()})();
}
