'use strict';
function clientCard(v){
 const a=account(v.account),s=slot(a,v.slot),c=client(v.client);
 const detail=text=>'<span class="client-detail" title="'+e(text)+'">'+e(text)+'</span>';
 const accessLine=(text,action='',down=false)=>'<div class="client-access'+(down?' client-access-down':'')+'">'+detail(text)+(down?'<span class="account-down-dot" role="img" aria-label="Cuenta caída" title="Cuenta caída"></span>':'')+action+'</div>';
 const archived=!!a.archived;
 const invitation=a.mode==='Por invitación';
 const access=archived?accessLine('Acceso pendiente de reasignar'):invitation
  ? accessLine(privateValue('email',v.inviteEmail||'Sin correo'),'',a.down)+(v.invited?accessLine('Invitación enviada'):accessLine('Invitación pendiente',btn('Confirmar','invite',v.id,'','invite-action')))
  : accessLine(privateValue('email',a.email||'Sin usuario'),copyIcon('Copiar usuario',a.email),a.down)+accessLine((hideField('password')&&a.pass?'********':a.pass?'••••••••':'Sin clave'),copyIcon('Copiar clave',a.pass));
 const profile=archived?'Pendiente de reasignar':[privateValue('profile',s.name),s.pin?'PIN '+privateValue('pin',s.pin):'Sin PIN'].filter(Boolean).join(' · ');
 const name=privateValue('name',c.name);
 const balance=due(v);
 const siblings=comboSiblings(v);
 const combo=siblings.length?'<p class="combo-note">🔗 Combo con '+siblings.map(x=>e(account(x.account).service)).join(', ')+'</p>':'';
 return '<article class="card client-card'+(c.flagged?' client-flagged':'')+(archived?' pending-reassignment':'')+'" data-membership-id="'+e(v.id)+'" tabindex="-1" style="--platform-color:'+platformColor(a.service)+'"><div class="client-platform-logo" aria-hidden="true">'+platformIcon(a.service)+'</div><div class="client-status">'+platformBadge(a.service)+timer(v.expires)+
 '<h3 title="'+e(name)+(c.flagged?' · Cliente moroso':'')+'">'+btn('⚑','toggleBlacklist',c.id,'','flag-chip'+(c.flagged?' flagged':''))+e(name)+'</h3></div>'+combo+'<div class="client-contact">'+detail(profile)+contactButton(c)+'</div>'+access+
 '<p class="client-balance">Vence '+displayDate(v.expires)+' · '+displayMoney(v.price,v.currency)+(balance?'':' · Pagado')+'</p>'+
 '<div class="client-actions">'+(archived?btn('Cobrar','message',v.id,'charge')+btn('Asignar perfil','editSale',v.id):btn('Cobrar','message',v.id,'charge')+btn('Datos','message',v.id,'access')+btn('Renovar','renew',v.id)+btn('Editar','editSale',v.id))+'</div></article>';
}
const clientFilterOptions=()=>[['all','Todas'],...catalogPlatforms().map(n=>[n,n])];
let clientFilter='all';
let onlyFlagged=false;
function clientsPage(){
 if(clientView==='Calendario')return heading('Clientes','Membresías ordenadas por vencimiento.',row(['Membresías','Historial','Calendario'].map(x=>btn(x,'clientView',x,'',x===clientView?'primary':'')).join('')))+calendarGrid();
 const search=input('search',term,'search','id="search" placeholder="Nombre, correo, WhatsApp o servicio" aria-label="Buscar clientes por nombre, correo, WhatsApp o servicio"');
 return heading('Clientes','Membresías ordenadas por vencimiento.',row(['Membresías','Historial','Calendario'].map(x=>btn(x,'clientView',x,'',x===clientView?'primary':'')).join('')))+
 '<div class="toolbar" style="margin-top:12px">'+search+btn('⚑ Solo morosos','toggleOnlyFlagged','','',onlyFlagged?'primary':'')+'</div>'+
 '<div id="clientResults">'+clientResults(term)+'</div>';
}
let calendarMonth=dateLocal(Date.now()).slice(0,7);
let calendarDay=dateLocal(Date.now());
window.resetClientCalendar=()=>{calendarDay=dateLocal(Date.now());calendarMonth=calendarDay.slice(0,7)};
function calendarEvents(){
 const map={};
 for(const v of active()){
  const d=dateLocal(v.expires);
  (map[d]??=[]).push(v);
 }
 return map;
}
function shiftCalendarMonth(delta){
 const [y,m]=calendarMonth.split('-').map(Number);
 const d=new Date(Date.UTC(y,m-1+delta,1));
 calendarMonth=d.getUTCFullYear()+'-'+String(d.getUTCMonth()+1).padStart(2,'0');
}
function calendarGrid(){
 const masked=hideField('time');
 const events=masked?{}:calendarEvents();
 const [y,m]=calendarMonth.split('-').map(Number);
 const first=new Date(Date.UTC(y,m-1,1));
 const startWeekday=first.getUTCDay();
 const daysInMonth=new Date(Date.UTC(y,m,0)).getUTCDate();
 const todayStr=dateLocal(Date.now());
 const monthLabel=first.toLocaleDateString('es-PE',{month:'long',year:'numeric',timeZone:'UTC'});
 const weekdays=['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'];
 let cells='';
 for(let i=0;i<startWeekday;i++)cells+='<div class="cal-cell cal-empty" aria-hidden="true"></div>';
 for(let day=1;day<=daysInMonth;day++){
  const dateStr=y+'-'+String(m).padStart(2,'0')+'-'+String(day).padStart(2,'0');
  const list=events[dateStr]||[];
  const overdue=list.some(v=>v.expires<=Date.now());
  cells+='<button type="button" class="cal-cell'+(dateStr===todayStr?' cal-today':'')+(dateStr===calendarDay?' cal-selected':'')+(list.length?' cal-has-events':'')+'" data-action="calendarDay" data-id="'+dateStr+'"><span class="cal-day-num">'+day+'</span>'+(list.length?'<span class="cal-count'+(overdue?' cal-count-bad':'')+'">'+list.length+'</span>':'')+'</button>';
 }
 const header='<div class="cal-nav"><button type="button" data-action="calendarMonth" data-id="-1" aria-label="Mes anterior">‹</button><strong>'+e(monthLabel)+'</strong><button type="button" data-action="calendarMonth" data-id="1" aria-label="Mes siguiente">›</button></div>';
 const weekHead=weekdays.map(w=>'<div class="cal-weekday">'+w+'</div>').join('');
 const selectedList=masked?active():(events[calendarDay]||[]);
 const listHtml=selectedList.length?grid(selectedList.map(clientCard)):'<p class="empty">Sin vencimientos este día.</p>';
 return '<div class="calendar">'+header+'<div class="cal-grid">'+weekHead+cells+'</div></div><h2 class="calendar-day-title">'+ (masked?'Membresías · fechas ocultas':displayDate(end(calendarDay)))+'</h2>'+listHtml;
}
function clientGroups(query){
 const groups=Object.fromEntries(clientFilterOptions().map(([id])=>[id,[]]));
 for(const v of active()){
  if(!clientMatches(v,query))continue;
  if(onlyFlagged&&!client(v.client)?.flagged)continue;
  groups.all.push(v);
  const service=account(v.account)?.service;
  if(groups[service])groups[service].push(v);
 }
 return groups;
}
function clientResults(text){
 const query=normText(text.trim());
 if(clientView==='Historial')return grid([...db.sales].reverse().filter(v=>clientMatches(v,query)&&(!onlyFlagged||client(v.client)?.flagged)).map(v=>'<article class="card history-card"><div class="history-main"><h3>'+e(privateValue('name',client(v.client).name))+'</h3><small>'+e(account(v.account).service)+' · '+displayDate(v.created)+' → '+displayDate(v.expires)+'</small></div><div class="history-money"><strong>'+displayMoney(v.price,v.currency)+'</strong>'+(due(v)?'<small class="history-due">Saldo '+displayMoney(due(v),v.currency)+'</small>':'<small class="history-paid">Pagado</small>')+'</div>'+(due(v)?btn('Registrar cobro','collect',v.id):'')+'</article>'));
 const groups=clientGroups(query);
 if(!groups[clientFilter])clientFilter='all';
  const orderedOptions=clientFilterOptions().sort(([a],[b])=>a===b?0:a==='all'?-1:b==='all'?1:groups[b].length-groups[a].length||a.localeCompare(b,'es'));
  const [all,...controls]=orderedOptions.map(([id,label])=>
  '<button type="button" id="clientFilter-'+clientFilterOptions().findIndex(o=>o[0]===id)+'" class="client-filter'+(clientFilter===id?' primary':'')+
  '" data-action="clientFilter" data-id="'+e(id)+'" aria-pressed="'+(clientFilter===id)+'">'+(id==='all'?'':platformIcon(id))+e(label)+' <span>'+groups[id].length+'</span></button>'
 );
 return '<div class="client-filters" role="group" aria-label="Filtrar membresías">'+all+
  '<div class="platform-filter-scroll">'+controls.join('')+'</div></div>'+grid(groups[clientFilter].map(clientCard));
}
function refreshClientResults(){
 $('#clientResults').innerHTML=clientResults(term);
 tick();
}
window.pageRenderers.Clientes = clientsPage;
