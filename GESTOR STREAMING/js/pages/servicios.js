'use strict';
function accountHistory(a){
 const payments=db.expenses.filter(x=>x.account===a.id).map(x=>({
  date:x.date,
  text:'Pago al proveedor de '+displayMoney(x.amount,x.currency)+' · Vigencia hasta '+displayDate(x.expires)
 }));
 const hideActivity=['note','profile','name','email','pin','password','contact','amount','time'].some(hideField);
 const activity=(a.activity||[]).map(event=>hideActivity?{...event,text:maskPrivateText(event.text,0)}:event);
 const events=[...activity,...payments].sort((x,y)=>y.date-x.date);
 const list=events.length?'<ol>'+events.map(event=>'<li><time'+(hideField('time')?'':' datetime="'+dateLocal(event.date)+'"')+'>'+displayDate(event.date)+'</time><span>'+e(event.text)+'</span></li>').join('')+'</ol>':'<p>Aún no hay movimientos registrados para esta cuenta.</p>';
 const lastPayment=payments.reduce((latest,payment)=>Math.max(latest,payment.date),0);
 const paymentSummary=lastPayment?'<p class="account-history-last-payment">Último pago · '+displayDate(lastPayment)+'</p>':'';
 return '<div class="account-history">'+paymentSummary+list+'</div>';
}
const accountHistoryCount=a=>(a.activity||[]).length+db.expenses.filter(x=>x.account===a.id).length;
function servicesMatches(a,query){return !query||normText([a.service,a.email,a.obs,provider(a.provider)?.name].filter(Boolean).join(' ')).includes(query)}
function servicesResults(text){
 const query=normText(text.trim());
 if(serviceView==='Lista de clientes')return grid(active().filter(v=>(!platform||account(v.account).service===platform)&&clientMatches(v,query)).map(clientCard));
 const list=db.accounts.filter(a=>!!a.archived===(serviceView==='Archivadas')&&(!platform||a.service===platform)&&servicesMatches(a,query));
 return grid(list.map(a=>{
 const sorted=[...a.slots].sort((x,y)=>Number(!!x.sale)-Number(!!y.sale)||(sale(x.sale)?.expires||0)-(sale(y.sale)?.expires||0));
 const libres=a.down?0:sorted.filter(s=>!s.sale&&!s.stockPaused).length;
 const stockLabel=a.archived?'Archivada':a.down?'Caída':a.stockPaused?'Fuera de stock':'';
 const mode=accountModeLabel(a.mode,a.kindCustom||a.kind);
 const providerName=privateValue('name',provider(a.provider)?.name||'Sin proveedor');
 const menu=cardActionMenu(a.service,btn('Historial ('+accountHistoryCount(a)+')','accountHistory',a.id)+btn('Editar','editAccount',a.id)+
  (a.archived?'':(a.down?'':btn(a.stockPaused?'Volver al stock':'Quitar stock','toggleAccountStock',a.id))+
   btn(a.down?'Marcar como recuperada':'Marcar como caída','toggleAccountDown',a.id,'',a.down?'':'danger')));
 const summary='<div class="account-heading">'+platformIcon(a.service)+
 '<div class="account-heading-name"><h3 style="color:'+platformColor(a.service)+'">'+e(a.service)+
 ' <span class="account-heading-mode">| '+e(mode)+'</span></h3><span class="account-heading-provider">'+e(providerName)+'</span></div>'+
 '<div class="account-heading-count"><small><strong>'+libres+' de '+a.slots.length+'</strong> '+(libres===1?'cupo libre':'cupos libres')+'</small>'+
 (stockLabel?'<span class="badge '+(a.down&&!a.archived?'bad':'warn')+'">'+stockLabel+'</span>':'')+'</div>'+menu+'</div>'+
 '<div class="account-state">'+timer(a.expires,preferences.providerWarning)+'<small>Vence '+displayDate(a.expires)+'</small></div>'+
 '<div class="account-access">'+credentials(a)+'</div>';
 return '<article class="card service-account" style="--c:'+platformColor(a.service)+'">'+summary+
 '<details class="account-slots"><summary>Cupos ('+sorted.length+') · '+libres+' libres</summary>'+
 sorted.map(s=>{
  const v=sale(s.sale),c=v&&client(v.client);
  const pin=s.pin?' · PIN '+e(privateValue('pin',s.pin)):'';
  const slotName=privateValue('profile',s.name);
  if(v)return '<div class="nested slot"><div class="slot-info"><div class="slot-head"><strong>'+e(privateValue('profile',s.name))+'</strong>'+timer(v.expires)+'</div><small>'+e(privateValue('name',c.name))+(c.channel==='WhatsApp'&&whatsappPhone(c.contact)?' '+contactButton(c):' · '+e(privateValue('contact',c.contact)))+' · '+displayMoney(v.price,v.currency)+' · '+displayDate(v.expires)+pin+'</small></div>'+cardActionMenu(slotName,btn('Editar','editSale',v.id))+'</div>';
  const status=s.stockPaused?'Fuera de stock':stockLabel;
  const actions=(slotInStock(a,s)?btn('Vender','sell',a.id,s.id,'primary'):'')+
   (!a.archived?btn(s.stockPaused?'Volver al stock':'Quitar stock','toggleSlotStock',a.id,s.id):'');
  return '<div class="nested slot"><div class="slot-info"><div class="slot-head"><strong>'+e(privateValue('profile',s.name))+'</strong><span class="badge '+(status?'warn':'ok')+'">'+(status||'Libre')+'</span></div><small>'+(pin?pin.slice(3):'Sin PIN')+'</small></div>'+(actions?cardActionMenu(slotName,actions):'')+'</div>';
 }).join('')+'</details></article>';
 }));
}
function refreshServicesResults(){$('#servicesResults').innerHTML=servicesResults(term);tick()}
function servicesCounts(){const c={};for(const a of db.accounts)if(!!a.archived===(serviceView==='Archivadas'))c[a.service]=(c[a.service]||0)+1;return c}
function servicesPage(){
 const placeholder=serviceView==='Lista de clientes'?'Nombre, correo, WhatsApp o servicio':'Buscar por plataforma, correo, obs o proveedor';
 const search=input('search',term,'search','id="servicesSearch" placeholder="'+placeholder+'" aria-label="Buscar en servicios"');
 return '<section class="services-page">'+heading('Servicios','Cuentas completas, perfiles sueltos e invitaciones.',btn('Agregar','newAccount','','','primary'))+filters(servicesCounts())+'<div class="service-tabs">'+['Cuentas','Lista de clientes','Archivadas'].map(x=>btn(x,'serviceView',x,'',x===serviceView?'primary':'')).join('')+'</div>'+'<div class="toolbar" style="margin-top:12px">'+search+'</div>'+'<div id="servicesResults">'+servicesResults(term)+'</div></section>';
}
window.pageRenderers.Servicios = servicesPage;
