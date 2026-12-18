'use strict';
window.pageRenderers = window.pageRenderers || {};
const $=s=>document.querySelector(s);
const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
document.addEventListener('error',event=>{
 const image=event.target;
 if(!(image instanceof HTMLImageElement))return;
 if(image.hasAttribute('data-hide-on-error'))image.hidden=true;
 if(image.hasAttribute('data-remove-on-error'))image.remove();
},true);
document.addEventListener('load',event=>{
 const image=event.target;
 if(image instanceof HTMLImageElement&&image.hasAttribute('data-remove-if-small')&&image.naturalWidth<=16)image.remove();
},true);
const uid=()=>crypto.randomUUID?.()||Array.from(crypto.getRandomValues(new Uint8Array(16)),byte=>byte.toString(16).padStart(2,'0')).join('');
const normText=v=>(v??'').toString().normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
const DAY=86400000;
const pad2=n=>String(n).padStart(2,'0');
const countryZones={
 PE:['Perú',['America/Lima','Lima']], AR:['Argentina',['America/Argentina/Buenos_Aires','Buenos Aires']],
 BO:['Bolivia',['America/La_Paz','La Paz']], BR:['Brasil',['America/Sao_Paulo','Brasilia / São Paulo'],['America/Manaus','Manaos'],['America/Rio_Branco','Río Branco'],['America/Noronha','Fernando de Noronha']],
 CA:['Canadá',['America/Toronto','Toronto'],['America/Winnipeg','Winnipeg'],['America/Edmonton','Edmonton'],['America/Vancouver','Vancouver'],['America/Halifax','Halifax'],['America/St_Johns','San Juan de Terranova']],
 CL:['Chile',['America/Santiago','Santiago'],['America/Punta_Arenas','Punta Arenas'],['Pacific/Easter','Isla de Pascua']],
 CO:['Colombia',['America/Bogota','Bogotá']], CR:['Costa Rica',['America/Costa_Rica','San José']],
 CU:['Cuba',['America/Havana','La Habana']], DO:['República Dominicana',['America/Santo_Domingo','Santo Domingo']],
 EC:['Ecuador',['America/Guayaquil','Quito / Guayaquil'],['Pacific/Galapagos','Galápagos']],
 ES:['España',['Europe/Madrid','Península'],['Atlantic/Canary','Canarias']],
 GT:['Guatemala',['America/Guatemala','Ciudad de Guatemala']], HN:['Honduras',['America/Tegucigalpa','Tegucigalpa']],
 MX:['México',['America/Mexico_City','Ciudad de México'],['America/Tijuana','Tijuana'],['America/Hermosillo','Sonora'],['America/Cancun','Cancún'],['America/Chihuahua','Chihuahua'],['America/Ciudad_Juarez','Ciudad Juárez']],
 NI:['Nicaragua',['America/Managua','Managua']], PA:['Panamá',['America/Panama','Ciudad de Panamá']],
 PR:['Puerto Rico',['America/Puerto_Rico','San Juan']], PY:['Paraguay',['America/Asuncion','Asunción']],
 SV:['El Salvador',['America/El_Salvador','San Salvador']], UY:['Uruguay',['America/Montevideo','Montevideo']],
 US:['Estados Unidos',['America/New_York','Este / Nueva York'],['America/Chicago','Centro / Chicago'],['America/Denver','Montaña / Denver'],['America/Phoenix','Arizona / Phoenix'],['America/Los_Angeles','Pacífico / Los Ángeles'],['America/Anchorage','Alaska'],['Pacific/Honolulu','Hawái']],
 VE:['Venezuela',['America/Caracas','Caracas']]
};
const regionalFormatters=new Map();
function regionalFormatter(kind){
 const timeZone=preferences.timeZone||undefined;
 const key=kind+'|'+(timeZone||'');
 if(!regionalFormatters.has(key)){
  const options=kind==='time'?{hour:'2-digit',minute:'2-digit',second:'2-digit'}:
   {year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit'};
  regionalFormatters.set(key,new Intl.DateTimeFormat('en-CA',{...options,timeZone,hourCycle:'h23'}));
 }
 return regionalFormatters.get(key);
}
function regionalDateParts(t){
 return Object.fromEntries(regionalFormatter('date').formatToParts(+t).map(({type,value})=>[type,Number(value)]));
}
function dateLocal(t){
 if(!Number.isFinite(new Date(+t).getTime()))return '';
 const d=regionalDateParts(t);
 return d.year+'-'+pad2(d.month)+'-'+pad2(d.day);
}
const dateUTC=d=>Date.parse(d+'T00:00:00Z');
function dateAfter(t,n){
 const day=new Date(dateUTC(dateLocal(t))+n*DAY);
 return day.toISOString().slice(0,10);
}
function end(d){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(d))return NaN;
 const wall=dateUTC(d)+DAY-1000;
 if(!Number.isFinite(wall))return NaN;
 let instant=wall;
 for(let i=0;i<4;i++){
  const p=regionalDateParts(instant);
  const observed=Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute,p.second);
  if(observed===wall)break;
  instant+=wall-observed;
 }
 return instant+999;
}
const dateText=t=>dateLocal(t)?dateLocal(t).split('-').reverse().join('/'):'Sin fecha';
const future=n=>end(dateAfter(Date.now(),n));
const currencies=['PEN','USD','COP','MXN','CLP','ARS','BOB','VES','BRL','EUR','USDT'];
const peruPaymentMethods=['Yape','Plin','PagoEfectivo','Tunki','Bim','Transferencia bancaria (CCI)','Transferencia bancaria','Tarjeta','Efectivo'];
const paymentLogos=new Map([
 ['Plin','https://cdn.brandfetch.io/idLmfzu21M/w/800/h/800/theme/dark/icon.png?c=1bxid64Mup7aczewSAYMX&t=1792449712125'],
 ['PagoEfectivo','https://pay.dlocal.com/views/2.0/images/payments/EF.png'],
 ['Tunki','https://images.seeklogo.com/logo-png/39/1/tunki-logo-png_seeklogo-390757.png'],
 ['Bim','https://bim.pe/assets/img/logo-bim-bm.svg']
]);



function paymentMethods(){
 return preferences.currency==='PEN'?peruPaymentMethods:[];
}
const genericPaymentIcons=new Map([
 ['Transferencia bancaria (CCI)','M12 43 64 16l52 27v9H12z M25 59v39 M51 59v39 M77 59v39 M103 59v39 M12 108h104'],
 ['Transferencia bancaria','M12 43 64 16l52 27v9H12z M25 59v39 M51 59v39 M77 59v39 M103 59v39 M12 108h104'],
 ['Tarjeta','M18 32h92v64H18z M18 48h92 M29 76h22'],
 ['Efectivo','M14 34h100v60H14z M76 64a12 12 0 1 0-24 0 12 12 0 1 0 24 0 M28 64h8 M92 64h8']
]);

function providerPayment(p){
 return {method:p.paymentMethod??(p.yape?'Yape':''),detail:p.paymentDetail??p.yape??''};
}
function providerPaymentEntries(p){
 return Array.isArray(p.payments)?p.payments:(providerPayment(p).method?[p]:[]);
}
function paymentImage(method, customLogo){
 if(customLogo)return '<img class="payment-method-image custom-payment-logo" alt="" src="'+e(customLogo)+'">';
 if(method==='Yape')return '<img class="payment-method-image" alt="" src="data:image/png;base64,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">';
 const icon=genericPaymentIcons.get(method);
 if(icon){
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><path d="'+icon+'" fill="none" stroke="#5180c1" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  return '<img class="payment-method-image" alt="" src="data:image/svg+xml,'+encodeURIComponent(svg)+'">';
 }
 const logo=paymentLogos.get(method);
 return logo?'<img class="payment-method-image" alt="" referrerpolicy="no-referrer" data-hide-on-error src="'+e(logo)+'">':'';
}
function providerPaymentBadge(p){
 const {method,detail}=providerPayment(p);
 if(!method)return '';
 if(method==='Yape'&&detail&&!p.paymentLogo)return yapeCopyIcon(detail);
 const label=(detail?'Copiar dato de ':'Método: ')+method;
 const image=paymentImage(method,p.paymentLogo);
 const style='payment-method-badge'+(image?' payment-logo-only':'');
 const content=image||'<span>'+e(method)+'</span>';
 if(!detail)return '<span class="'+style+'" title="'+e(method)+'" aria-label="'+e(method)+'">'+content+'</span>';
 return '<button type="button" class="'+style+'" title="'+e(label)+'" aria-label="'+e(label)+'" data-action="copy" data-id="'+e(detail)+'">'+content+'</button>';
}
function providerPaymentBadges(p){
 return providerPaymentEntries(p).map(providerPaymentBadge).join('');
}
function providerPaymentFields(p,suffix=''){
 const {method,detail}=providerPayment(p);
 const list=paymentMethods();
 const selected=!list.length||p.paymentCustom===true||(method&&!list.includes(method))?'custom':method;
 const options=[opt('','Sin registrar',selected),...list.map(name=>opt(name,name,selected)),opt('custom','Otro método',selected)];
 const selector=list.length?field('Método de pago',select('paymentMethod'+suffix,options)):'<input type="hidden" name="paymentMethod'+suffix+'" value="custom">';
 const helpId='payment-logo-help'+suffix;
 return '<div class="wide provider-payment-fields" data-payment-row="'+suffix+'">'+selector+
  '<div data-payment-custom'+(selected==='custom'?'':' hidden')+'>'+
  '<label class="payment-name">Nombre del método'+input('paymentName'+suffix,selected==='custom'?method:'','text')+'</label>'+
  '<label class="provider-file-control">Subir logo'+input('paymentLogo'+suffix,'','file','accept="image/png,image/jpeg,image/webp" aria-describedby="'+helpId+'"')+'</label>'+
  '<small class="payment-logo-help" id="'+helpId+'">128 × 128 px · PNG transparente, JPG o WebP · 5 MB máx.</small>'+
  (p.paymentLogo?'<label class="payment-logo-remove"><input type="checkbox" name="removePaymentLogo'+suffix+'"> Quitar logo actual</label>':'')+'</div>'+
  field('Número o referencia',input('paymentDetail'+suffix,detail),true)+
  '<div class="payment-method-preview" aria-live="polite">'+(method?paymentImage(method,p.paymentLogo)+'<span>'+e(method)+'</span>':'')+'</div>'+
  '<button type="button" class="payment-row-remove" data-remove-payment aria-label="Quitar método de pago">Quitar método</button></div>';
}

const money=(n,c='PEN')=>{if(c==='USDT')return new Intl.NumberFormat('es-PE',{minimumFractionDigits:2,maximumFractionDigits:2}).format(n||0)+' USDT';try{return new Intl.NumberFormat('es-PE',{style:'currency',currency:c}).format(n||0)}catch{return (n||0).toFixed(2)+' '+c}};
const emptyDatabase=()=>({platforms:[],providers:[],clients:[],accounts:[],sales:[],receipts:[],expenses:[]});
const baseStorageKey='membresias-html-v2';
const activeAuthUserId=window.kenAuth?.user?.id||'';
const storageKey=activeAuthUserId?baseStorageKey+'-u-'+activeAuthUserId:baseStorageKey;
const settingsKey=storageKey+'-settings';
const lastBackupExportKey=storageKey+'-last-backup-export';
const backupReminderStartKey=storageKey+'-backup-reminder-start';
const privacyFields=[
 ['email','Correos y usuarios','Correos de las cuentas y de invitación'],
 ['time','Días y fechas','Contadores, vencimientos y fechas de pago'],
 ['amount','Precios e importes','Precios, saldos, cobros y pagos'],
 ['pin','PIN','PIN de los perfiles'],
 ['profile','Perfiles','Nombres de perfiles y cupos'],
 ['password','Contraseñas','Claves y su botón de copia'],
 ['name','Nombres','Nombres de clientes y proveedores'],
 ['contact','Contacto y datos de pago','WhatsApp, Telegram, Yape y QR de proveedores'],
 ['note','Notas e historial de cuentas','Observaciones y movimientos que pueden incluir datos privados']
];
const hideField=key=>preferences.privacyActive&&preferences.hiddenFields.includes(key);
function maskPrivateText(value,visible=2){
 const chars=Array.from(String(value??''));
 const prefix=Math.min(visible,Math.max(0,chars.length-1));
 return chars.slice(0,prefix).join('')+'*'.repeat(chars.length-prefix);
}
const privateValue=(key,value)=>hideField(key)?maskPrivateText(value,key==='password'?0:2):value;
const displayDate=value=>hideField('time')?'**/**/****':dateText(value);
const displayMoney=(value,currency)=>hideField('amount')?(({USD:'$',EUR:'€',PEN:'S/'})[currency]||currency||'S/')+' xx.xx':money(value,currency);
const defaultPreferences={currency:'PEN',country:'+51',membershipDays:30,clientWarning:3,providerWarning:5,backupReminderDays:7};
const previousChargeTemplate='¡Hola {cliente}! Te escribimos para recordarte que tu servicio de *{plataforma}* ({perfil}) {aviso}.\n{saldo}\n¿Deseas continuar con tu servicio?';
const messageTemplates={
 charge:{
  label:'Cobro al cliente',
  text:'¡Hola, {cliente}! Te escribo por el pago de tu servicio de *{plataforma}*.\n\n*Cuenta:* {correo}\n*Perfil:* {perfil}\n*Período:* {periodo}\n{saldo}\n\n{datos_pago}\n\nCuando hagas el pago, envíame el comprobante por aquí. ¡Gracias!',
  sample:{cliente:'Ana',plataforma:'Netflix',correo:'ana.ejemplo@correo.com',perfil:'Perfil 2',periodo:'del 01/11/2026 al 30/11/2026',aviso:'vence el 30/11/2026',saldo:'*Saldo pendiente:* S/ 12.00',datos_pago:'*Método de pago:* Yape\n*Número:* 900 000 000\n*Titular:* Tu nombre'}
 },
 renewal:{
  label:'Solicitud de renovación al proveedor',
  text:'¡Hola {proveedor}! Quiero renovar el siguiente servicio:\nPlataforma: {plataforma}\nCorreo: {correo}\nContraseña: {clave}\nVencimiento actual: {vencimiento}\n¿Me confirmas el importe y método de pago? Gracias.',
  sample:{proveedor:'Proveedor de ejemplo',plataforma:'Netflix',correo:'ejemplo@example.com',clave:'Clave de ejemplo',vencimiento:'30/11/2026'}
 },
 payment:{
  label:'Confirmación de pago al proveedor',
  text:'¡Hola {proveedor}! Te confirmo el pago de la renovación.\nPlataforma: {plataforma}\nCorreo: {correo}\nImporte pagado: {importe}\nFecha de pago: {fecha_pago}\nNuevo vencimiento: {vencimiento}\n¿Me confirmas la recepción del pago? Gracias.',
  sample:{proveedor:'Proveedor de ejemplo',plataforma:'Netflix',correo:'ejemplo@example.com',importe:'S/ 20.00',fecha_pago:'22/11/2026',vencimiento:'22/12/2026'}
 },
 access:{
  label:'Entrega de datos de acceso',
  text:'¡Hola {cliente}! Aquí tienes los datos de acceso para *{plataforma}*:\n\n*Correo/Usuario:* {correo}\n*Clave:* {clave}\n*Perfil asignado:* {perfil}\n*PIN:* {pin}\n*Vencimiento:* {vencimiento}\n\nPor favor, no modificar la clave ni crear perfiles adicionales.',
  sample:{cliente:'Ana',plataforma:'Netflix',correo:'ejemplo@example.com',clave:'Clave de ejemplo',perfil:'Perfil 1',pin:'1234',vencimiento:'30/11/2026'}
 },
 clientRenewal:{
  label:'Renovación confirmada al cliente',
  text:'¡Hola {cliente}! Tu suscripción a *{plataforma}* ha sido renovada.\n\n*Perfil/Cupo:* {perfil}\n*Nueva fecha de vencimiento:* {vencimiento}\n\n¡Gracias por tu confianza!',
  sample:{cliente:'Ana',plataforma:'Netflix',perfil:'Perfil 1',vencimiento:'30/12/2026'}
 },
 invitation:{
  label:'Confirmación de invitación al cliente',
  text:'¡Hola {cliente}! La invitación a *{plataforma}* fue enviada a {correo_invitacion}.\n*Vencimiento:* {vencimiento}',
  sample:{cliente:'Ana',plataforma:'Spotify',correo_invitacion:'ana@example.com',vencimiento:'30/11/2026'}
 }
};
function preferenceNumber(value,fallback,min,max){
 const number=Number(value);
 return value!==''&&value!=null&&Number.isInteger(number)&&number>=min&&number<=max?number:fallback;
}
function supportedCountryZones(country){
 return (Object.hasOwn(countryZones,country)?countryZones[country].slice(1):[]).filter(([zone])=>{
  try{new Intl.DateTimeFormat('en',{timeZone:zone});return true}catch{return false}
 });
}
function dateZone(country,requested){
 const zones=supportedCountryZones(country);
 return zones.find(([zone])=>zone===requested)?.[0]||zones[0]?.[0]||'';
}
function readPreferences(source){
 let stored=source;
 if(!stored){
  stored={};
  try{stored=JSON.parse(localStorage.getItem(settingsKey))||{}}catch{}
 }
 const dateCountry=Object.hasOwn(countryZones,stored.dateCountry)?stored.dateCountry:'';
 return {
  dateCountry,timeZone:dateZone(dateCountry,stored.timeZone),
  currency:currencies.includes(stored.dashboardCurrency)?stored.dashboardCurrency:(currencies.includes(stored.currency)?stored.currency:'PEN'),
  theme:stored.theme==='dark'?'dark':'light',
  brand:typeof stored.brand==='string'?stored.brand.trim().slice(0,80):'',
  privacyActive:stored.privacyActive===true,
  hiddenFields:privacyFields.map(([key])=>key).filter(key=>!Array.isArray(stored.hiddenFields)||stored.hiddenFields.includes(key)),
  country:/^\+[1-9]\d{0,2}$/.test(stored.country)?stored.country:defaultPreferences.country,
  membershipDays:preferenceNumber(stored.membershipDays,defaultPreferences.membershipDays,1,365),
  clientWarning:preferenceNumber(stored.clientWarning,defaultPreferences.clientWarning,0,365),
  providerWarning:preferenceNumber(stored.providerWarning,defaultPreferences.providerWarning,0,365),
  backupReminderDays:preferenceNumber(stored.backupReminderDays,defaultPreferences.backupReminderDays,1,365),
  chargePaymentMethod:typeof stored.chargePaymentMethod==='string'?stored.chargePaymentMethod.slice(0,80):'',
  chargePaymentDetail:typeof stored.chargePaymentDetail==='string'?stored.chargePaymentDetail.slice(0,160):'',
  chargePaymentHolder:typeof stored.chargePaymentHolder==='string'?stored.chargePaymentHolder.slice(0,120):'',
  resetProtection:stored.resetProtection&&typeof stored.resetProtection.salt==='string'&&typeof stored.resetProtection.hash==='string'?stored.resetProtection:null,
  resetLock:stored.resetLock&&typeof stored.resetLock==='object'?stored.resetLock:{fails:0,until:0},
  templates:Object.fromEntries(Object.entries(messageTemplates).map(([key,template])=>{
   const value=stored.templates?.[key];
   return [key,typeof value==='string'&&value.trim()?(key==='charge'&&value===previousChargeTemplate?template.text:value):template.text];
  }))
 };
}
let preferences=readPreferences();
function formatTemplate(text,values){
 return text.replace(/\{([a-z_]+)\}/g,(match,key)=>Object.hasOwn(values,key)?values[key]:match);
}
function chargePaymentText({chargePaymentMethod,chargePaymentDetail,chargePaymentHolder}){
 return [['Método de pago',chargePaymentMethod],['Número o cuenta',chargePaymentDetail],['Titular',chargePaymentHolder]]
  .map(([label,value])=>[label,String(value||'').trim()]).filter(([,value])=>value)
  .map(([label,value])=>' *'+label+':* '+value).join('\n').trim();
}
function signedMessage(text,brand=preferences.brand){
 const name=brand.trim();
 return name?text.trimEnd()+'\n\n'+name:text;
}
function openWhatsAppMessage(phone,text){
 window.open('https://wa.me/'+phone.slice(1)+'?text='+encodeURIComponent(signedMessage(text)),'_blank','noopener,noreferrer');
}
function savePreferences(next,refresh=true){
 if(window.kenAuth?.isLocked)return;
 const zoneChanged=preferences.timeZone!==next.timeZone;
 preferences=next;
 currency=next.currency;
 window.kenCloud?.save();
 if(zoneChanged){
  window.resetClientCalendar?.();
  updateHeaderClock();
 }
 if(refresh)render();
}
function demoDatabase(){
 let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
 const now=Date.now();
 const db={platforms:['Netflix','Disney+','HBO Max','Prime Video','Spotify','Crunchyroll','Paramount+','Star+'],providers:[],clients:[],accounts:[],sales:[],receipts:[],expenses:[]};
 db.providers=[
  {id:uid(),name:'Carlos Streaming',phone:'+51987000111',platforms:'Netflix, Disney+, HBO Max',yape:'987000111',note:'Responde rápido',qr:''},
  {id:uid(),name:'Lucía Digital',phone:'+51987000222',platforms:'Prime Video, Paramount+, Star+',yape:'987000222',note:'',qr:''},
  {id:uid(),name:'Music Pro Perú',phone:'+51987000333',platforms:'Spotify, Crunchyroll',yape:'987000333',note:'Pago los lunes',qr:''}
 ];
 const names=['Juan Pérez','María López','Diego Ramos','Valeria Torres','Luis Quispe','Camila Rojas','Andrés Flores','Sofía Mendoza','Jorge Castillo','Lucero Vargas','Miguel Soto','Daniela Paredes','Renzo Gutiérrez','Fiorella Chávez','Kevin Salazar','Alejandra Ruiz','Bruno Medina','Paola Herrera','Óscar Núñez','Thalía Campos','Erick Villanueva','Nathaly Cruz','Marco Aguilar','Rosa Delgado'];
 db.clients=names.map((n,i)=>{const tg=i%6===5;return{id:uid(),name:n,channel:tg?'Telegram':'WhatsApp',contact:tg?'@'+n.split(' ')[0].toLowerCase()+'_'+(100+i):'+519'+String(10000000+Math.floor(rnd()*89999999)),note:''}});
 const specs=[
  ['Netflix','Cuenta madre',0,5,32,22,9,'netflix1@mail.com'],['Netflix','Cuenta madre',0,5,16,22,9,'netflix2@mail.com'],
  ['Disney+','Cuenta madre',0,4,25,14,6,'disney1@mail.com'],['HBO Max','Cuenta madre',0,5,12,12,5,'hbo1@mail.com'],
  ['Prime Video','Cuenta madre',1,5,5,10,5,'prime1@mail.com'],['Prime Video','Perfil suelto',1,1,20,4,7,'prime2@mail.com'],
  ['Paramount+','Cuenta madre',1,4,9,9,4,'paramount1@mail.com'],['Star+','Cuenta madre',1,4,-2,9,5,'star1@mail.com'],
  ['Spotify','Por invitación',2,5,18,7,6,'spotify1@mail.com'],['Crunchyroll','Cuenta madre',2,5,27,6,4,'crunchy1@mail.com']
 ];
 let ci=0;
 for(const [service,mode,pi,n,left,cost,price,email] of specs){
  const a={id:uid(),service,mode,email,pass:'Clave'+Math.floor(1000+rnd()*8999)+'!',cost,currency:'PEN',suggested:price,provider:db.providers[pi].id,expires:end(dateLocal(now+left*DAY)),slots:[],activity:[]};
  for(let i=0;i<n;i++)a.slots.push({id:uid(),name:mode==='Por invitación'?'Invitación '+String(i+1).padStart(2,'0'):mode==='Perfil suelto'?'Perfil único':'Perfil '+(i+1),pin:mode==='Cuenta madre'?String(1000+Math.floor(rnd()*8999)):''});
  db.accounts.push(a);
  db.expenses.push({account:a.id,provider:a.provider,currency:'PEN',amount:cost,date:now-Math.floor(5+rnd()*22)*DAY,expires:a.expires});
  const sold=Math.min(n,mode==='Perfil suelto'?1:Math.max(1,n-1-Math.floor(rnd()*2)));
  for(let i=0;i<sold;i++){
   const c=db.clients[ci++%db.clients.length],s=a.slots[i];
   const exp=end(dateLocal(now+Math.max(-4,Math.min(left+3,Math.floor(rnd()*34)-5))*DAY));
   const created=now-Math.floor(1+rnd()*28)*DAY;
   const v={id:uid(),account:a.id,slot:s.id,client:c.id,price,currency:'PEN',expires:exp,created,note:'',inviteEmail:mode==='Por invitación'?c.name.split(' ')[0].toLowerCase()+'@gmail.com':'',invited:mode==='Por invitación'?rnd()>.25:false};
   db.sales.push(v);s.sale=v.id;
   const paid=rnd()>.3?price:(rnd()>.5?Math.floor(price/2):0);
   if(paid)db.receipts.push({sale:v.id,amount:paid,currency:'PEN',date:created+Math.floor(rnd()*2)*DAY});
   a.activity.push({date:created,text:'Cupo '+s.name+' asignado a '+c.name});
  }
 }
 db.hiddenPlatforms=[];db.platformIcons=[];
 return db;
}
let db;
function sanitizeDatabase(raw){
 const obj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
 for(const key of Object.keys(emptyDatabase()))raw[key]=raw[key].filter(key==='platforms'?(v=>typeof v==='string'):obj);
 for(const a of raw.accounts){
  a.slots=Array.isArray(a.slots)?a.slots.filter(s=>obj(s)&&s.id):[];
  if(!Array.isArray(a.activity))a.activity=[];
  if(!Number.isFinite(a.expires))a.expires=Date.now();
 }
 const accounts=new Map(raw.accounts.map(a=>[a.id,a]));
 const clients=new Set(raw.clients.map(c=>c.id));
 const keptSales=new Set();
 raw.sales=raw.sales.filter(v=>{
  const a=accounts.get(v.account);
  if(!a||!clients.has(v.client))return false;
  if(!v.closed){
   const s=a.slots.find(x=>x.id===v.slot);
   if(!s||(s.sale&&s.sale!==v.id))return false;
   s.sale=v.id;
  }
  keptSales.add(v.id);
  return true;
 });
 for(const a of raw.accounts)for(const s of a.slots)if(s.sale&&!keptSales.has(s.sale))s.sale=null;
 raw.receipts=raw.receipts.filter(r=>keptSales.has(r.sale));
 raw.expenses=raw.expenses.filter(x=>accounts.has(x.account));
 return raw;
}
let invalidLegacyDatabase=null;
function loadDatabase(){
 if(window.kenAuth?.isLocked)return emptyDatabase();
 let text=null;
 try{text=localStorage.getItem(storageKey)}catch{}
 if(text===null)return new URLSearchParams(location.search).has('demo')?demoDatabase():emptyDatabase();
 try{
  const raw=JSON.parse(text);
  if(raw===null||typeof raw!=='object'||Array.isArray(raw))throw Error('formato');
  for(const key of Object.keys(emptyDatabase()))if(!Array.isArray(raw[key]))raw[key]=[];
  return sanitizeDatabase(raw);
 }catch{
  invalidLegacyDatabase=text;
  return emptyDatabase();
 }
}
db=loadDatabase();
const pageFiles = {
 Dashboard: 'dashboard.html',
 Clientes: 'clientes.html',
 Stock: 'stock.html',
 Servicios: 'servicios.html',
 Proveedores: 'proveedores.html',
 Pagos: 'pagos.html',
 Plataforma: 'plataforma.html',
 'Configuración': 'configuracion.html'
};
const pageModules={Dashboard:'dashboard',Clientes:'clientes',Agenda:'agenda',Stock:'stock',Servicios:'servicios',Proveedores:'proveedores',Pagos:'pagos',Plataforma:'plataforma','Configuración':'configuracion'};
const pages=['Dashboard','Clientes','Stock','Servicios','Pagos','Proveedores','Plataforma','Agenda','Configuración'];
const loadingPageModules=new Map();
let pageNavigationSequence=0;
let appInitialized=false;
const urlParams = new URLSearchParams(location.search);
let page = pages.includes(decodeURIComponent(location.hash.slice(1)))?decodeURIComponent(location.hash.slice(1)):document.body?.dataset?.page||'Dashboard';
let platform = urlParams.get('platform') || '';
let serviceView = urlParams.get('serviceView') || 'Cuentas';
let clientView = urlParams.get('clientView') || 'Membresías';
let dashboardRankingView = 'Stock';
let term = '';
let currency = preferences.currency;
let toastTimer;
async function ensurePageModule(name){
 if(window.pageRenderers?.[name])return;
 const file=pageModules[name];
 if(!file)throw Error('No existe el módulo de '+name+'.');
 if(!loadingPageModules.has(name))loadingPageModules.set(name,new Promise((resolve,reject)=>{
  const script=document.createElement('script');
  script.src='js/pages/'+file+'.js';
  script.onload=()=>resolve();
  script.onerror=()=>{loadingPageModules.delete(name);reject(Error('No se pudo cargar la sección '+name+'.'))};
  document.head.appendChild(script);
 }));
 await loadingPageModules.get(name);
 if(!window.pageRenderers?.[name])throw Error('La sección '+name+' no pudo inicializarse.');
}
function prefetchPageModule(name){
 const file=pageModules[name];
 if(!file||window.pageRenderers?.[name]||navigator.connection?.saveData||document.querySelector('link[data-page-prefetch="'+file+'"]'))return;
 const link=document.createElement('link');
 link.rel='prefetch';link.as='script';link.href='js/pages/'+file+'.js';link.dataset.pagePrefetch=file;
 document.head.appendChild(link);
}
function prefetchPageModules(){
 for(const name of pages)prefetchPageModule(name);
}
document.addEventListener('pointerover',event=>{
 const item=event.target.closest?.('[data-action="page"]');
 if(item)prefetchPageModule(item.dataset.id);
},{passive:true});
document.addEventListener('focusin',event=>{
 const item=event.target.closest?.('[data-action="page"]');
 if(item)prefetchPageModule(item.dataset.id);
});
async function navigatePage(name,{history=true,reset=true}={}){
 if(!pages.includes(name))return;
 if(name===page&&history)return;
 const sequence=++pageNavigationSequence;
 const main=$('#main');
 if(main){
  main.setAttribute('aria-busy','true');
  main.innerHTML='<section class="startup-loading page-loading" role="status" aria-live="polite"><span class="startup-spinner" aria-hidden="true"></span><div><h1>Abriendo '+e(name)+'</h1><p>Preparando esta sección…</p></div></section>';
 }
 try{
  await ensurePageModule(name);
  if(sequence!==pageNavigationSequence)return;
  page=name;
  if(reset){platform='';term=''}
  if(history){
   const url=new URL(location.href);
   url.hash=encodeURIComponent(name);
   window.history.pushState({page:name},'',url);
  }
  render();
  window.scrollTo(0,0);
 }catch(error){
  if(sequence!==pageNavigationSequence)return;
  console.error(error);
  if(main){
   main.removeAttribute('aria-busy');
   main.innerHTML='<article class="card startup-error"><h2>No se pudo abrir '+e(name)+'</h2><p>Revisa tu conexión e inténtalo otra vez. Tus datos no se modificaron.</p>'+btn('Reintentar','page',name,'','primary')+'</article>';
  }else notify(error.message||'No se pudo abrir la sección.');
 }
}
window.addEventListener('popstate',()=>{
 const next=decodeURIComponent(location.hash.slice(1));
 if(pages.includes(next)&&next!==page)navigatePage(next,{history:false,reset:false});
});
async function openAgendaMembership(id){
 const membership=sale(id);
 if(!membership||membership.closed)return;
 await ensurePageModule('Clientes');
 page='Clientes';clientView='Membresías';clientFilter='all';onlyFlagged=false;platform='';term='';
 const url=new URL(location.href);url.hash=encodeURIComponent('Clientes');
 window.history.pushState({page:'Clientes'},'',url);
 render();
 requestAnimationFrame(()=>{
  const card=$('#clientResults [data-membership-id="'+CSS.escape(id)+'"]');
  card?.focus({preventScroll:true});card?.scrollIntoView({block:'center'});
 });
}
const cashChartPeriods={
 day:{label:'Día',caption:'Últimos 30 días',count:30,keyLength:10},
 month:{label:'Mes',caption:'Últimos 12 meses',count:12,keyLength:7},
 year:{label:'Año',caption:'Últimos 5 años',count:5,keyLength:4}
};
let cashChartPeriod='day';
const dockLabels=['Inicio','Clies.','Stock','Serv.','Pagos','Prov.','Pant.','Agenda','Ajustes'];
const svgIcon=d=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+d+'</svg>';
const icons=[
 svgIcon('<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>'),
 svgIcon('<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><path d="M16 4.6a3.2 3.2 0 0 1 0 6.2M18 14.3c1.8.8 3 2.5 3 5.7"/>'),
 svgIcon('<path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5z"/><path d="M3 7.5 12 12l9-4.5M12 12v9"/>'),
 svgIcon('<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>'),
 svgIcon('<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19M6.5 15h4"/>'),
 svgIcon('<path d="M2 6h11v10H2z"/><path d="M13 9h4l4 3v4h-8z"/><circle cx="6.5" cy="18" r="1.8"/><circle cx="17" cy="18" r="1.8"/>'),
 svgIcon('<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 21h8M12 17v4"/>'),
 svgIcon('<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M7 2v4m10-4v4M3 9h18m-13 4h3m3 0h3m-9 4h3"/>'),
 svgIcon('<circle cx="12" cy="12" r="3"/><path d="M12 3v2m0 14v2M3 12h2m14 0h2M5.6 5.6 7 7m10 10 1.4 1.4m0-12.8L17 7M7 17l-1.4 1.4"/><circle cx="12" cy="12" r="7"/>')
];
const account=id=>db.accounts.find(x=>x.id===id);
const client=id=>db.clients.find(x=>x.id===id);
const provider=id=>db.providers.find(x=>x.id===id);
const sale=id=>db.sales.find(x=>x.id===id);
const slot=(a,id)=>a?.slots.find(x=>x.id===id);
const active=()=>db.sales.filter(x=>!x.closed).sort((a,b)=>a.expires-b.expires);
const platforms=()=>[...new Set([...(db.platforms||[]),...db.accounts.map(a=>a.service)])].sort((a,b)=>a.localeCompare(b,'es'));
const accountInStock=a=>!a.archived&&!a.down&&!a.stockPaused&&a.expires>Date.now();
const slotInStock=(a,s)=>!!s&&!s.sale&&!s.stockPaused&&accountInStock(a);
const free=()=>db.accounts.flatMap(a=>a.slots.filter(s=>slotInStock(a,s)).map(s=>[a,s]));
const settled=v=>db.receipts.filter(r=>r.sale===v.id).reduce((n,r)=>n+r.amount,0);
const due=v=>Math.max(0,Math.round((v.price-settled(v))*100)/100);
function notify(msg){clearTimeout(toastTimer);$('#toast').textContent=msg;$('#toast').hidden=false;toastTimer=setTimeout(()=>$('#toast').hidden=true,3600)}
function save(){if(window.kenAuth?.isLocked)return;window.kenCloud?.save();render()}
const btn=(label,action,id='',extra='',style='')=>'<button type="button" class="'+style+'" data-action="'+action+'" data-id="'+e(id)+'" data-extra="'+e(extra)+'">'+e(label)+'</button>';
const heading=(title,sub,action='')=>'<header><div><h1>'+title+'</h1><p>'+sub+'</p></div>'+action+'</header>';
const grid=items=>items.length?'<div class="grid">'+items.join('')+'</div>':'<div class="empty">No hay registros para mostrar.</div>';
const row=x=>'<div class="row">'+x+'</div>';
const card=x=>'<article class="card">'+x+'</article>';
const opt=(val,label,selected)=>'<option value="'+e(val)+'"'+(String(selected)===String(val)?' selected':'')+'>'+e(label)+'</option>';
const field=(label,control,wide=false)=>'<label'+(wide?' class="wide"':'')+'>'+label+control+'</label>';
function input(name,value='',type='text',attrs=''){return '<input name="'+name+'" type="'+type+'" value="'+e(value)+'" '+attrs+'>'}
const select=(name,items)=>'<select name="'+name+'">'+items.join('')+'</select>';
const currencyPicker=(name,selected)=>{const sel=currencies.includes(selected)?selected:currencies[0];return '<div class="currency-field" role="radiogroup" aria-label="Moneda"><span>Moneda</span><div class="currency-chips">'+currencies.map(c=>'<label class="currency-chip"><input type="radio" name="'+name+'" value="'+c+'"'+(c===sel?' checked':'')+'><span>'+c+'</span></label>').join('')+'</div></div>'};
const note=(value='')=>'<textarea name="note" rows="2">'+e(value)+'</textarea>';
const days=t=>(dateUTC(dateLocal(t))-dateUTC(dateLocal(Date.now())))/DAY;
function timer(t,warningDays=preferences.clientWarning){if(hideField('time'))return '<span class="badge" aria-label="Estado oculto">******</span> <span class="time" aria-label="Tiempo restante oculto">**d **h **m **s</span>';let d=days(t),overdue=t<=Date.now();return '<span class="badge '+(overdue?'bad':d<=warningDays?'warn':'ok')+'">'+(overdue?'Vencido':d===0?'Vence hoy':d<=warningDays?'Vence pronto':'Activo')+'</span> <span class="time'+(overdue?' overdue':'')+'" data-time="'+t+'"></span>'}
function tick(){document.querySelectorAll('[data-time]').forEach(el=>{const timestamp=Number(el.dataset.time),delta=timestamp-Date.now(),x=Math.floor(Math.abs(delta)/1000);el.classList.toggle('overdue',delta<=0);el.textContent=Math.floor(x/86400)+'d '+[Math.floor(x/3600)%24,Math.floor(x/60)%60,x%60].map((n,i)=>String(n).padStart(2,'0')+'hms'[i]).join(' ')})}
function filters(counts){
 const badge=n=>counts?' <span class="chip-count">'+n+'</span>':'';
 const total=counts?Object.values(counts).reduce((a,b)=>a+b,0):0;
 const all=btn('Todos','platform','','',platform?'':'primary').replace('</button>',badge(total)+'</button>');
  const names=catalogPlatforms().sort((a,b)=>((counts?.[b]||0)-(counts?.[a]||0))||a.localeCompare(b,'es'));
  const options=names.map(name=>'<button type="button" class="platform-filter'+(name===platform?' primary':'')+'" data-action="platform" data-id="'+e(name)+'" aria-pressed="'+(name===platform)+'">'+platformIcon(name)+'<span>'+e(name)+'</span>'+badge(counts?counts[name]||0:0)+'</button>');
 return '<div class="strip">'+all+'<div class="platform-filter-scroll">'+options.join('')+'</div></div>';
}
function copyIcon(label,value){
 const action=' data-action="copy" data-id="'+e(value)+'"';
 return '<button type="button" class="copy-icon"'+action+' title="'+e(label)+'" aria-label="'+e(label)+'"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg></button>';
}
function credentials(a){
 const email=a.email?privateValue('email',a.email):'Sin usuario';
 const password=a.pass?(hideField('password')?'********':'••••••••'):'Sin clave';
 const obs=privateValue('note',a.obs);
 return row('<span class="credential-text" title="'+e(email)+'">'+e(email)+'</span>'+copyIcon('Copiar usuario',a.email))+
  row('<span class="credential-text">'+e(password)+'</span>'+copyIcon('Copiar clave',a.pass))+
  (a.obs?row('<span class="credential-text" title="'+e(obs)+'">'+e(obs)+'</span>'+copyIcon('Copiar obs',a.obs)):'');
}
function whatsappContactIcon(whatsapp){
 const link=' href="https://wa.me/'+whatsapp.slice(1)+'" target="_blank" rel="noopener noreferrer"';
 return '<a class="whatsapp-contact"'+link+' title="Abrir chat en WhatsApp" aria-label="Abrir chat en WhatsApp"><svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M12 1a10.8 10.8 0 0 0-9.4 16.1L1 23l6-1.6A10.8 10.8 0 1 0 12 1Zm0 2a8.8 8.8 0 1 1-4.4 16.4l-.4-.2-3.4.9.9-3.3-.3-.4A8.8 8.8 0 0 1 12 3Z"/><path d="M8.5 6.7c-.3 0-.7.1-1 .5-.4.4-.9 1.1-.9 2.2 0 1.4 1 3 2.4 4.4 1.5 1.5 3.6 2.7 5.4 2.7 1 0 2.1-.5 2.5-1.3.3-.6.3-1.2.2-1.3-.1-.2-.4-.3-.7-.4l-1.9-.9c-.3-.1-.5-.1-.7.2l-.8 1c-.2.2-.4.2-.7.1a7.8 7.8 0 0 1-3-2.6c-.2-.3-.2-.5 0-.7l.6-.7c.2-.2.2-.4.1-.6L9.2 7c-.1-.3-.4-.3-.7-.3Z"/></svg></a>';
}
function yapeCopyIcon(number){
 const action=' data-action="copy" data-id="'+e(number)+'"';
 return '<button type="button" class="yape-copy"'+action+' title="Copiar n&#250;mero de Yape" aria-label="Copiar n&#250;mero de Yape"><img src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEgAAABICAMAAABiM0N1AAAAjVBMVEUAAAD///////////////////////////////////////+LPZkQy7T48/nx5/LFnsyZVqahYq2SSZ/iz+XNqtPh+fa3hr++ksaobrPTttku0b3q2+ul6+Pbw98fzrlM2Mewermvernw/Pvp2+x44tVp39DD8uyW6N+H5drS9fG07+il7OPTt9la3Mw91cJnqFFrAAAACnRSTlMA79+fIM+/UEAww3ZB3gAAAoJJREFUWMPt2Etv4jAUBeAMFErvsR3bcd4J4Vno8///vLlOqVjMZmJnpFn0LAAh8encGzkSScZslgsKzGr5mHznYU1RWTx8OU+/KDK/nsY+7ERLvtOCZsg6SR5plmyS5TzQMlnNAy0Smik/0DzQ80cjxNDlkVA+iK80XRSUc5vvXGIgdu55Doe6cait4Gy3YgiHBt/jJb/y2/UixCEYYmB4EdvDVjR+W10olPuR8q4Z2LiKCOjgoeacX7iQ4LwGj8ZrPr8JkX92Zw+9BEMnP9rplJ/HQg0FQ7n/+fXUNJ8e6sIhuoh7TlFn7e6cKQY68JJGZnilKOhZfBzy17e3nDhRjbp/dodsexUDyZayouYPKWDbMKhVWSkd9gAUO3oPNxlyWskKsMh2wF6jVtDKIZsAyV4S1QAVsNxFGhRUIi1QKq2n7ChDSbRDlYFLwcivsVLAwE5adu0hC7dD5tEMhl0PoTrSFKhCxhi4EPF0vRtdhozithMg5YEddO8BjXaHnt2KhyNKrfx7qEbBGAr/ywwgAyU1agftKpgJjXZwPBH6FJU0QAloC+1N8DcTIIN9CUA63FJoaF6PM1U96axpABoVSQBpZQ2vXgUd2hRIjd9sW/oGBRSftt6VRVWVkyDKjgrIbuf1XcNY3KInQRwHK1tX3AVYU5TuXU6EpMFdgHbvRxmyI5neipjCHWWLOvAO2Y/M3mXy5lIYlALWoqJ7wiB2SmVRx0IKSP3Jl7FQhYJI80skpADlp1OxUI89Hf10sVANk1oYioYUOFrFQ9Qbnf5xxf6rf0c/0FzQYh5nNd8jjc08ED/WWs/hLGZ7EDXnozHuFHnl1tznlsflKng7y81I/AaRjtxLM7lhlAAAAABJRU5ErkJggg==" width="38" height="38" alt=""></button>';
}
function contactButton(c,agenda=false){
 const contact=c.contact||'';
 const validPhone=/^\+[1-9]\d{7,14}$/.test(contact);
 const validHandle=/^@[a-zA-Z0-9_]{5,32}$/.test(contact);
  const whatsapp=c.channel==='WhatsApp'?whatsappPhone(contact):'';
  if(whatsapp)return whatsappContactIcon(whatsapp);
 if(c.channel==='Telegram'&&(validPhone||validHandle))return btn(agenda?'Telegram':privateValue('contact',contact),'openLink','https://t.me/'+(validHandle?contact.slice(1):contact),'','contact-button');
 return agenda?'':'<small>'+e(privateValue('contact',contact)||'Sin contacto')+'</small>';
}
const comboSiblings=v=>v.comboId?db.sales.filter(x=>x.comboId===v.comboId&&x.id!==v.id&&!x.closed):[];
function clientMatches(v,query){
 if(!query)return true;
 const c=client(v.client);
 const a=account(v.account);
 const fields=a?.archived?[c?.name,c?.contact,a?.service]:[c?.name,c?.contact,a?.email,v.inviteEmail,a?.service];
 if(fields.some(value=>normText(value).replace(/\s+/g,' ').includes(query.replace(/\s+/g,' '))))return true;
 if(!/^[+\d\s().-]+$/.test(query)||!/^\+?\d[\d\s().-]*$/.test(c?.contact||''))return false;
 const digits=query.replace(/\D/g,'');
 return !!digits&&c.contact.replace(/\D/g,'').includes(digits);
}
function accountModeLabel(mode,kind){
 if(mode==='Cuenta madre')return 'Cuenta completa';
 return mode==='Otro servicio'&&kind?kind:mode;
}
function recordAccountActivity(a,text){
 (a.activity??=[]).push({date:Date.now(),text});
}
const platformLogos = {};
let platformLogosLoadPromise = null;
function loadPlatformLogos(){
 if(Object.keys(platformLogos).length)return Promise.resolve();
 if(!platformLogosLoadPromise){
  platformLogosLoadPromise=fetch('js/platform-logos.json',{credentials:'same-origin'})
   .then(response=>{if(!response.ok)throw new Error('No se pudieron cargar los iconos');return response.json()})
   .then(logos=>{Object.assign(platformLogos,logos)})
   .catch(()=>{platformLogosLoadPromise=null});
 }
 return platformLogosLoadPromise;
}
const platformDomains={"Apple TV+": "tv.apple.com", "YouTube Premium": "youtube.com", "YouTube TV": "tv.youtube.com", "Peacock": "peacocktv.com", "Hulu": "hulu.com", "ViX": "vix.com", "DAZN": "dazn.com", "Pluto TV": "pluto.tv", "Tubi": "tubi.tv", "MUBI": "mubi.com", "Discovery+": "discoveryplus.com", "Plex": "plex.tv", "Rakuten TV": "rakuten.tv", "Rakuten Viki": "viki.com", "Sony LIV": "sonyliv.com", "JioHotstar": "hotstar.com", "ZEE5": "zee5.com", "iQIYI": "iqiyi.com", "WeTV": "wetv.vip", "Viu": "viu.com", "Bilibili": "bilibili.com", "Youku": "youku.com", "Hoichoi": "hoichoi.tv", "KOCOWA+": "kocowa.com", "HIDIVE": "hidive.com", "RetroCrush": "retrocrush.tv", "Twitch": "twitch.tv", "Globoplay": "globoplay.globo.com", "Universal+": "universalplus.com", "Zapping": "zapping.com", "Flow": "flow.com.ar", "Cindie": "cindie.tv", "Mercado Play": "mercadolibre.com", "RTVCPlay": "rtvcplay.co", "Ondamedia": "ondamedia.cl", "Cine.ar Play": "cine.ar", "Caracol Play": "caracolplay.com", "atresplayer": "atresplayer.com", "Filmin": "filmin.es", "RTVE Play": "rtve.es", "Mitele": "mitele.es", "SkyShowtime": "skyshowtime.com", "Canal+": "canalplus.com", "ARTE": "arte.tv", "Viaplay": "viaplay.com", "ITVX": "itv.com", "BritBox": "britbox.com", "BBC iPlayer": "bbc.co.uk", "NOW": "nowtv.com", "Joyn": "joyn.de", "RTL+": "plus.rtl.de", "Videoland": "videoland.com", "Stan": "stan.com.au", "Binge": "binge.com.au", "Kayo Sports": "kayosports.com.au", "Foxtel": "foxtel.com.au", "U-NEXT": "unext.jp", "TVer": "tver.jp", "TVING": "tving.com", "Coupang Play": "coupangplay.com", "Watcha": "watcha.com", "Shahid": "shahid.mbc.net", "OSN+": "osnplus.com", "STARZPLAY Arabia": "starzplay.com", "TOD": "tod.tv", "AMC+": "amcplus.com", "Shudder": "shudder.com", "Acorn TV": "acorn.tv", "ALLBLK": "allblk.tv", "MGM+": "mgmplus.com", "STARZ": "starz.com", "Sling TV": "sling.com", "Fubo": "fubo.tv", "Philo": "philo.com", "Frndly TV": "frndlytv.com", "The Roku Channel": "therokuchannel.roku.com", "Xumo Play": "play.xumo.com", "The Criterion Channel": "criterionchannel.com", "Kanopy": "kanopy.com", "Hoopla": "hoopladigital.com", "Curiosity Stream": "curiositystream.com", "MagellanTV": "magellantv.com", "Nebula": "nebula.tv", "Gaia": "gaia.com", "Hayu": "hayu.com", "NBA League Pass": "nba.com", "NFL Game Pass": "nfl.com", "MLB.TV": "mlb.com", "F1 TV": "f1tv.formula1.com", "UFC Fight Pass": "ufcfightpass.com", "ESPN": "espn.com", "Fanatiz": "fanatiz.com", "FIFA+": "plus.fifa.com", "Fandango at Home": "athome.fandango.com", "PBS": "pbs.org", "ChatGPT": "chatgpt.com", "ChatGPT Plus": "chatgpt.com", "Gemini": "gemini.google.com", "Google AI Pro": "one.google.com", "Claude": "claude.ai", "Claude Pro": "claude.ai", "Microsoft Copilot": "copilot.microsoft.com", "GitHub Copilot": "github.com", "Perplexity": "perplexity.ai", "Grok": "grok.com", "DeepSeek": "deepseek.com", "Le Chat": "chat.mistral.ai", "Poe": "poe.com", "Meta AI": "meta.ai", "NotebookLM": "notebooklm.google.com", "Hugging Face": "huggingface.co", "Cursor": "cursor.com", "Windsurf": "windsurf.com", "Replit": "replit.com", "Lovable": "lovable.dev", "Bolt": "bolt.new", "Midjourney": "midjourney.com", "Adobe Firefly": "firefly.adobe.com", "Leonardo AI": "leonardo.ai", "Ideogram": "ideogram.ai", "Freepik AI": "freepik.com", "Runway": "runwayml.com", "Pika": "pika.art", "Kling AI": "klingai.com", "Luma AI": "lumalabs.ai", "HeyGen": "heygen.com", "Synthesia": "synthesia.io", "ElevenLabs": "elevenlabs.io", "Suno": "suno.com", "Udio": "udio.com", "Gamma": "gamma.app", "Jasper": "jasper.ai", "Character.AI": "character.ai", "Phind": "phind.com", "You.com": "you.com", "Spotify": "spotify.com", "Spotify Premium": "spotify.com", "Apple Music": "music.apple.com", "YouTube Music": "music.youtube.com", "Amazon Music": "music.amazon.com", "Deezer": "deezer.com", "TIDAL": "tidal.com", "Qobuz": "qobuz.com", "SoundCloud": "soundcloud.com", "Bandcamp": "bandcamp.com", "Pandora": "pandora.com", "iHeartRadio": "iheart.com", "SiriusXM": "siriusxm.com", "Audiomack": "audiomack.com", "Anghami": "anghami.com", "JioSaavn": "jiosaavn.com", "JOOX": "joox.com", "Boomplay": "boomplay.com", "KKBOX": "kkbox.com", "Audible": "audible.com", "TuneIn": "tunein.com", "Mixcloud": "mixcloud.com", "Beatport": "beatport.com", "Epidemic Sound": "epidemicsound.com", "Artlist": "artlist.io", "Soundstripe": "soundstripe.com", "YouTube": "youtube.com", "Vimeo": "vimeo.com", "Dailymotion": "dailymotion.com", "Kick": "kick.com", "TikTok": "tiktok.com", "Rumble": "rumble.com", "Patreon": "patreon.com", "CapCut": "capcut.com", "VEED": "veed.io", "Descript": "descript.com", "InVideo": "invideo.io", "Filmora": "filmora.wondershare.com", "Loom": "loom.com", "StreamYard": "streamyard.com", "Restream": "restream.io", "Canva": "canva.com", "Canva Pro": "canva.com", "Premiere Pro": "adobe.com", "DaVinci Resolve": "blackmagicdesign.com", "Final Cut Pro": "apple.com", "DGO": "directvgo.com", "Movistar Plus+": "movistarplus.es", "TelevisaUnivision": "televisaunivision.com", "Samsung TV Plus": "samsungtvplus.com", "beIN SPORTS": "beinsports.com", "Eurosport": "eurosport.com", "FloSports": "flosports.tv", "OneFootball": "onefootball.com", "Microsoft 365": "microsoft365.com", "Google Workspace": "workspace.google.com", "Google One": "one.google.com", "iCloud+": "icloud.com", "Dropbox": "dropbox.com", "Box": "box.com", "MEGA": "mega.io", "Notion": "notion.so", "Figma": "figma.com", "Slack": "slack.com", "Zoom": "zoom.us", "Grammarly": "grammarly.com", "QuillBot": "quillbot.com", "DeepL": "deepl.com", "Adobe Creative Cloud": "adobe.com", "Envato": "envato.com", "Miro": "miro.com", "Trello": "trello.com", "ClickUp": "clickup.com", "Asana": "asana.com", "Todoist": "todoist.com", "Xbox Game Pass": "xbox.com", "PlayStation Plus": "playstation.com", "Nintendo Switch Online": "nintendo.com", "EA Play": "ea.com", "Ubisoft+": "ubisoft.com", "GeForce NOW": "nvidia.com", "Apple Arcade": "apple.com", "Humble Choice": "humblebundle.com", "Coursera": "coursera.org", "Udemy": "udemy.com", "Skillshare": "skillshare.com", "Domestika": "domestika.org", "Platzi": "platzi.com", "MasterClass": "masterclass.com", "Duolingo": "duolingo.com", "Babbel": "babbel.com", "Kindle Unlimited": "amazon.com", "Everand": "everand.com", "Storytel": "storytel.com", "Kobo Plus": "kobo.com", "NordVPN": "nordvpn.com", "ExpressVPN": "expressvpn.com", "Surfshark": "surfshark.com", "CyberGhost VPN": "cyberghostvpn.com", "Proton VPN": "protonvpn.com", "Private Internet Access": "privateinternetaccess.com", "IPVanish": "ipvanish.com", "Hotspot Shield": "hotspotshield.com", "Windscribe": "windscribe.com", "TunnelBear": "tunnelbear.com", "Atlas VPN": "atlasvpn.com", "ZenMate": "zenmate.com", "Mullvad VPN": "mullvad.net", "PureVPN": "purevpn.com", "Hide.me": "hide.me", "StrongVPN": "strongvpn.com", "VyprVPN": "vyprvpn.com", "IVPN": "ivpn.net", "PrivateVPN": "privatevpn.com", "Norton VPN": "norton.com", "McAfee Safe Connect": "mcafee.com", "Avast SecureLine VPN": "avast.com", "Bitdefender VPN": "bitdefender.com", "FastestVPN": "fastestvpn.com", "UltraVPN": "ultravpn.com", "DramaBox": "dramaboxapp.com", "ReelShort": "reelshort.com", "ShortMax": "shortmax.com", "GoodShort": "goodshort.com", "NetShort": "netshort.com", "FlickReels": "flickreels.com", "MoboReels": "moboreels.com", "ShortTV": "shorttv.com", "Melolo": "melolo.net", "DreameShort": "dreameshort.com", "MiniShort": "minishort.com", "TopShort": "topshort.com", "Vudu": "vudu.com", "Crackle": "crackle.com", "Freevee": "freevee.amazon.com", "Pantaya": "pantaya.com", "Cinelatino": "cinelatino.com", "Vevo": "vevo.com", "Funimation": "funimation.com", "Izzi": "izzi.mx", "Blim TV": "blim.tv", "Totalplay": "totalplay.com.mx", "Lionsgate Play": "lionsgateplay.com", "Sky Go": "sky.com", "Rai Play": "raiplay.it", "Mediaset Infinity": "mediasetinfinity.mediaset.it", "Magenta TV": "telekom.de", "Dekkoo": "dekkoo.com", "Revry": "revry.tv", "Hallmark Movies Now": "hallmarkmoviesnow.com", "Sundance Now": "sundancenow.com", "IFC Films Unlimited": "ifcfilmsunlimited.com", "Screambox": "screambox.com", "Qello Concerts": "qello.com", "Fandor": "fandor.com", "Anime Onegai": "animeonegai.com", "Wakanim": "wakanim.tv", "BroadwayHD": "broadwayhd.com", "Topic": "topic.com", "WOW Presents Plus": "wowpresentsplus.com"};
const platformCategories={"ChatGPT": "IA", "ChatGPT Plus": "IA", "Gemini": "IA", "Google AI Pro": "IA", "Claude": "IA", "Claude Pro": "IA", "Microsoft Copilot": "IA", "GitHub Copilot": "IA", "Perplexity": "IA", "Grok": "IA", "DeepSeek": "IA", "Le Chat": "IA", "Poe": "IA", "Meta AI": "IA", "NotebookLM": "IA", "Hugging Face": "IA", "Cursor": "IA", "Windsurf": "IA", "Replit": "IA", "Lovable": "IA", "Bolt": "IA", "Midjourney": "IA", "Adobe Firefly": "IA", "Leonardo AI": "IA", "Ideogram": "IA", "Freepik AI": "IA", "Runway": "IA", "Pika": "IA", "Kling AI": "IA", "Luma AI": "IA", "HeyGen": "IA", "Synthesia": "IA", "ElevenLabs": "IA", "Suno": "IA", "Udio": "IA", "Gamma": "IA", "Jasper": "IA", "Character.AI": "IA", "Phind": "IA", "You.com": "IA", "Spotify": "Música y audio", "Spotify Premium": "Música y audio", "Apple Music": "Música y audio", "YouTube Music": "Música y audio", "Amazon Music": "Música y audio", "Deezer": "Música y audio", "TIDAL": "Música y audio", "Qobuz": "Música y audio", "SoundCloud": "Música y audio", "Bandcamp": "Música y audio", "Pandora": "Música y audio", "iHeartRadio": "Música y audio", "SiriusXM": "Música y audio", "Audiomack": "Música y audio", "Anghami": "Música y audio", "JioSaavn": "Música y audio", "JOOX": "Música y audio", "Boomplay": "Música y audio", "KKBOX": "Música y audio", "Audible": "Música y audio", "TuneIn": "Música y audio", "Mixcloud": "Música y audio", "Beatport": "Música y audio", "Epidemic Sound": "Música y audio", "Artlist": "Música y audio", "Soundstripe": "Música y audio", "YouTube": "Video y creación", "Vimeo": "Video y creación", "Dailymotion": "Video y creación", "Kick": "Video y creación", "TikTok": "Video y creación", "Rumble": "Video y creación", "Patreon": "Video y creación", "Nebula": "Video y creación", "CapCut": "Video y creación", "VEED": "Video y creación", "Descript": "Video y creación", "InVideo": "Video y creación", "Filmora": "Video y creación", "Loom": "Video y creación", "StreamYard": "Video y creación", "Restream": "Video y creación", "Canva": "Video y creación", "Canva Pro": "Video y creación", "Premiere Pro": "Video y creación", "DaVinci Resolve": "Video y creación", "Final Cut Pro": "Video y creación", "DGO": "TV en vivo", "Fubo": "TV en vivo", "Sling TV": "TV en vivo", "Zapping": "TV en vivo", "YouTube TV": "TV en vivo", "Pluto TV": "TV en vivo", "Xumo Play": "TV en vivo", "The Roku Channel": "TV en vivo", "Philo": "TV en vivo", "Frndly TV": "TV en vivo", "Movistar Plus+": "TV en vivo", "TelevisaUnivision": "TV en vivo", "Samsung TV Plus": "TV en vivo", "Plex": "TV en vivo", "DAZN": "Deportes", "F1 TV": "Deportes", "NBA League Pass": "Deportes", "NFL Game Pass": "Deportes", "MLB.TV": "Deportes", "UFC Fight Pass": "Deportes", "ESPN": "Deportes", "Fanatiz": "Deportes", "FIFA+": "Deportes", "Kayo Sports": "Deportes", "beIN SPORTS": "Deportes", "Eurosport": "Deportes", "FloSports": "Deportes", "OneFootball": "Deportes", "Microsoft 365": "Productividad y nube", "Google Workspace": "Productividad y nube", "Google One": "Productividad y nube", "iCloud+": "Productividad y nube", "Dropbox": "Productividad y nube", "Box": "Productividad y nube", "MEGA": "Productividad y nube", "Notion": "Productividad y nube", "Figma": "Productividad y nube", "Slack": "Productividad y nube", "Zoom": "Productividad y nube", "Grammarly": "Productividad y nube", "QuillBot": "Productividad y nube", "DeepL": "Productividad y nube", "Adobe Creative Cloud": "Productividad y nube", "Envato": "Productividad y nube", "Miro": "Productividad y nube", "Trello": "Productividad y nube", "ClickUp": "Productividad y nube", "Asana": "Productividad y nube", "Todoist": "Productividad y nube", "Xbox Game Pass": "Juegos", "PlayStation Plus": "Juegos", "Nintendo Switch Online": "Juegos", "EA Play": "Juegos", "Ubisoft+": "Juegos", "GeForce NOW": "Juegos", "Apple Arcade": "Juegos", "Humble Choice": "Juegos", "Coursera": "Educación y lectura", "Udemy": "Educación y lectura", "Skillshare": "Educación y lectura", "Domestika": "Educación y lectura", "Platzi": "Educación y lectura", "MasterClass": "Educación y lectura", "Duolingo": "Educación y lectura", "Babbel": "Educación y lectura", "Kindle Unlimited": "Educación y lectura", "Everand": "Educación y lectura", "Storytel": "Educación y lectura", "Kobo Plus": "Educación y lectura", "atresplayer": "TV en vivo", "NordVPN": "VPN", "ExpressVPN": "VPN", "Surfshark": "VPN", "CyberGhost VPN": "VPN", "Proton VPN": "VPN", "Private Internet Access": "VPN", "IPVanish": "VPN", "Hotspot Shield": "VPN", "Windscribe": "VPN", "TunnelBear": "VPN", "Atlas VPN": "VPN", "ZenMate": "VPN", "Mullvad VPN": "VPN", "PureVPN": "VPN", "Hide.me": "VPN", "StrongVPN": "VPN", "VyprVPN": "VPN", "IVPN": "VPN", "PrivateVPN": "VPN", "Norton VPN": "VPN", "McAfee Safe Connect": "VPN", "Avast SecureLine VPN": "VPN", "Bitdefender VPN": "VPN", "FastestVPN": "VPN", "UltraVPN": "VPN", "DramaBox": "Dramas", "ReelShort": "Dramas", "ShortMax": "Dramas", "GoodShort": "Dramas", "NetShort": "Dramas", "FlickReels": "Dramas", "MoboReels": "Dramas", "ShortTV": "Dramas", "Melolo": "Dramas", "DreameShort": "Dramas", "MiniShort": "Dramas", "TopShort": "Dramas"};
const platformPresets={
 'Netflix':['N','#b30920'],'Disney+':['D+','#123077'],'HBO Max':['MAX','#4d28aa'],
 'Prime Video':['PV','#006d98'],'Paramount+':['P+','#0754bc'],'Crunchyroll':['CR','#a74100'],
 'Movistar TV':['M','#006e8a'],'Claro Video':['CV','#b71929'],'DIRECTV GO':['DGO','#004b85'],
 'IPTV':['TV','#374760'],'Star+':['S+','#763b94'],'Combo Plus':['C+','#204776'],
 'Apple TV+':['TV+','#191c24'],'YouTube Premium':['YT','#c41522'],'Peacock':['PK','#26334a'],
 'Hulu':['H','#076840'],'ViX':['ViX','#9b3a09'],'DAZN':['DZ','#222635'],
 'Pluto TV':['PT','#32326a'],'Tubi':['TU','#620b91'],'MUBI':['M','#132d46'],
 'NordVPN':['N','#4687c6'],'ExpressVPN':['EX','#da3940'],'Surfshark':['SS','#12603f'],
 'CyberGhost VPN':['CG','#ffcc00'],'Proton VPN':['PV','#6d4aff'],'Private Internet Access':['PIA','#e4262c'],
 'IPVanish':['IPV','#4a7c2f'],'Hotspot Shield':['HS','#00a99d'],'Windscribe':['WS','#1a7a6e'],
 'DramaBox':['DB','#ff3b5c'],'ReelShort':['RS','#ff6a00'],'ShortMax':['SM','#e0218a']
};
function platformAppearance(name){return (db.platformIcons||[]).find(icon=>icon.name===name)||{}}
const platformChoices=[...new Set([...Object.keys(platformPresets),...Object.keys(platformDomains)])];
const logoSearch=value=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'');
const logoCategories=['Cine y series',...new Set(Object.values(platformCategories))];
function automaticPreset(name){return platformChoices.find(p=>logoSearch(p)===logoSearch(name))||''}
const platformColorPalette=['#2563eb','#059669','#d97706','#dc2626','#7c3aed','#0891b2','#db2777','#65a30d','#ea580c','#4338ca','#0d9488','#be123c','#854d0e','#1d4ed8','#15803d','#9333ea','#b45309','#0e7490','#c2410c','#4f46e5','#16a34a','#e11d48','#0284c7','#a16207'];
function buildPlatformColorMap(){
 const map=new Map();
 const used=new Set();
 const names=catalogPlatforms();
 for(const name of names){
  const style=platformAppearance(name);
  const preset=style.preset||automaticPreset(name);
  const presetColor=platformPresets[preset]?.[1];
  if(presetColor&&!used.has(presetColor)){map.set(name,presetColor);used.add(presetColor)}
 }
 let i=0;
 for(const name of names){
  if(map.has(name))continue;
  while(used.has(platformColorPalette[i%platformColorPalette.length])&&i<platformColorPalette.length*4)i++;
  const color=platformColorPalette[i%platformColorPalette.length];
  map.set(name,color);used.add(color);i++;
 }
 return map;
}
let platformColorMap=null;
function platformColor(name){return (platformColorMap??=buildPlatformColorMap()).get(name)||'#324d7d'}
function platformIcon(name,style=platformAppearance(name)){
 const preset=style.preset||automaticPreset(name);
 const domain=platformDomains[preset];
 const googleFavicon=domain?'https://www.google.com/s2/favicons?sz=128&domain='+encodeURIComponent(domain):'';
 const image=style.image||platformLogos[preset]||googleFavicon;
 const isGoogleFallback=!!googleFavicon&&image===googleFavicon;
 const mark=platformPresets[preset]?.[0]||name.trim().split(/\s+/).map(w=>w[0]).join('').slice(0,3).toUpperCase()||'TV';
 const color=catalogPlatforms().includes(name)?platformColor(name):(platformPresets[preset]?.[1]||'#324d7d');
 return '<span class="platform-icon" style="--platform-color:'+color+'" aria-hidden="true">'+e(mark)+(image?'<img alt="" loading="lazy" referrerpolicy="no-referrer" data-remove-on-error'+(isGoogleFallback?' data-remove-if-small':'')+' src="'+e(image)+'">':'')+'</span>';
}
function platformBadge(name){
 return '<span class="badge badge-service" style="--platform-color:'+platformColor(name)+'" title="'+e(name)+'">'+e(name)+'</span>';
}
const catalogPlatforms=()=>platforms().filter(name=>!(db.hiddenPlatforms||[]).includes(name));
function removePlatform(name){
 const linked=db.accounts.some(a=>a.service===name);
 const message=linked?'¿Quitar '+name+' del catálogo? Sus cuentas y pagos seguirán disponibles.':'¿Eliminar '+name+' del catálogo?';
 if(!confirm(message))return;
 db.platforms=(db.platforms||[]).filter(x=>x!==name);
 if(linked)db.hiddenPlatforms=[...new Set([...(db.hiddenPlatforms||[]),name])];
 else db.platformIcons=(db.platformIcons||[]).filter(x=>x.name!==name);
 save();
}
function cardActionMenu(name,actions){
 const title=e(name);
 return '<details class="platform-tile-menu"><summary title="Opciones de '+title+'" aria-label="Opciones de '+title+'">'+
  '<svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="12" cy="19" r="1.8"/></svg></summary>'+
  '<div class="platform-tile-menu-actions">'+actions+'</div></details>';
}
let lastBackupExportAt=0;
let backupReminderStartedAt=Date.now();
function backupTimestamp(key){return key===lastBackupExportKey?lastBackupExportAt:backupReminderStartedAt}
function lastBackupExportText(){
 const timestamp=backupTimestamp(lastBackupExportKey);
 return timestamp?dateText(timestamp)+' · '+regionalFormatter('time').format(timestamp):'Aún no se ha exportado un respaldo';
}
function backupReminderText(now=Date.now()){
 if(!Object.values(db).some(value=>Array.isArray(value)&&value.length))return '';
 const lastExport=backupTimestamp(lastBackupExportKey);
 let start=lastExport||backupTimestamp(backupReminderStartKey);
 const elapsed=now-start;
 if(elapsed<=preferences.backupReminderDays*86400000)return '';
 const days=Math.floor(elapsed/86400000);
 return 'Han pasado '+days+(days===1?' día':' días')+' sin exportar un respaldo.';
}
function updateBackupReminder(){
 const badge=$('#backupReminderBadge'),notice=$('#backupReminderNotice');
 const text=backupReminderText();
 if(badge)badge.hidden=!text;
 if(notice){notice.hidden=!text;notice.textContent=text}
}
function syncAndroidReminders(){
 const send=window.kenStoreSyncReminders;
 if(!send)return;
 const notificationStart=(expires,warning)=>{
  const previousDay=new Date(dateUTC(dateLocal(expires))-(warning+1)*DAY);
  return Number.isFinite(+previousDay)?end(previousDay.toISOString().slice(0,10))+1:NaN;
 };
 const accounts=db.accounts.filter(a=>!a.archived);
 const accountsByDate=warning=>a=>notificationStart(a.expires,warning);
 const collected=new Map();
 for(const receipt of db.receipts)collected.set(receipt.sale,(collected.get(receipt.sale)||0)+receipt.amount);
 send({
  payments:accounts.filter(a=>a.cost>0).map(accountsByDate(preferences.providerWarning)).filter(Number.isFinite),
  collections:db.sales.filter(v=>Math.round((v.price-(collected.get(v.id)||0))*100)>0).length,
  expirations:accounts.map(accountsByDate(preferences.providerWarning)).filter(Number.isFinite)
 });
}
function render(){
 if(window.kenAuth?.isLocked){const m=$('#main');if(m)m.innerHTML='';return}
 const main=$('#main');
 main?.removeAttribute('aria-busy');
 platformColorMap=null;
 const dark=preferences.theme==='dark';
 document.documentElement.dataset.theme=preferences.theme;
 ($('#navItems')||$('#nav')).innerHTML=pages.map((p,i)=>'<button type="button" data-action="page" data-id="'+e(p)+'"'+(p===page?' class="active" aria-current="page"':'')+'><span class="nav-icon" aria-hidden="true">'+icons[i]+'</span><span>'+e(p)+'</span></button>').join('');
 const navEl=$('#nav');
 if(navEl&&window.kenAuth?.user){
  let authBox=$('#authUserBox');
  if(!authBox){
   authBox=document.createElement('div');
   authBox.id='authUserBox';
   authBox.className='auth-user-box';
   navEl.appendChild(authBox);
  }
  const u=window.kenAuth.user;
  const expText=(u.plan==='permanente'||u.expiresAt===null)?'Sin vencimiento':'Vence '+dateText(u.expiresAt);
  authBox.innerHTML='<div class="auth-user-info"><strong>'+e(u.name)+'</strong><small>'+e(window.kenAuth.planLabel(u.plan))+' · '+e(expText)+'</small></div><button type="button" class="auth-logout-btn" data-action="logout">Cerrar sesión</button>';
 }
 const dock=$('#mobileDock');
 if(dock){
  dock.style.setProperty('--idx',String(Math.max(0,pages.indexOf(page))));
  const dockBg='<div class="mobile-dock-bg" aria-hidden="true"><span class="mobile-dock-side left"></span><svg class="mobile-dock-notch" viewBox="0 0 64 56" preserveAspectRatio="none"><defs><linearGradient id="dockGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="var(--dock-top)"/><stop offset="55%" stop-color="var(--dock-mid)"/><stop offset="100%" stop-color="var(--dock-bot)"/></linearGradient></defs><path fill="url(#dockGrad)" d="M0,0 C11,0 11,33 32,33 C53,33 53,0 64,0 L64,56 L0,56 Z"/></svg><span class="mobile-dock-side right"></span></div>';
  dock.innerHTML=dockBg+pages.map((p,i)=>'<button type="button" data-action="page" data-id="'+e(p)+'" title="'+e(p)+'" aria-label="'+e(p)+'"'+(p===page?' class="active" aria-current="page"':'')+'><span class="dock-icon" aria-hidden="true">'+icons[i]+'</span><span class="dock-label" aria-hidden="true">'+dockLabels[i]+'</span></button>').join('');
 }
 let pageHtml;
 try{
  const renderer = window.pageRenderers?.[page];
  pageHtml = renderer ? renderer() : '<article class="card"><h2>Página no encontrada</h2></article>';
 }
 catch(err){console.error(err);pageHtml='<article class="card"><h2>No se pudo mostrar esta página</h2><p>'+e(err.message)+'</p><p>Tus datos no se modificaron. Prueba con otra sección o exporta un respaldo desde Configuración.</p></article>'}
 if(main)main.innerHTML=pageHtml;
 document.querySelectorAll('[data-action="toggleTheme"]').forEach(themeButton=>{
  themeButton.textContent=dark?'Modo claro':'Modo oscuro';
  themeButton.setAttribute('aria-pressed',String(dark));
 });
 document.querySelectorAll('[data-action="togglePrivacy"]').forEach(privacyButton=>{
  if(privacyButton.id==='headerPrivacy'){
   const label=preferences.privacyActive?'Mostrar datos':'Ocultar datos';
   privacyButton.setAttribute('aria-label',label);
   privacyButton.title=label;
  }else privacyButton.textContent=preferences.privacyActive?'Ver datos':'Activar privacidad';
  privacyButton.setAttribute('aria-pressed',String(preferences.privacyActive));
 });
 document.querySelectorAll('[name="appCurrency"]').forEach(el=>{if(el.type==='radio')el.checked=el.value===currency;else el.value=currency});
 tick();
 if(typeof window.afterPageRender==='function')window.afterPageRender();
 syncAndroidReminders();
}
function show(title,body,submit,onSubmit,buttons='',showCancel=true){
 const d=$('#modal');if(d.open)d.close();
 d.innerHTML='<header><h2>'+e(title)+'</h2><button type="button" data-action="close" aria-label="Cerrar">×</button></header><form id="form">'+(submit?'<button type="submit" hidden tabindex="-1" aria-hidden="true"></button>':'')+'<div class="fields">'+body+'</div><div class="row actions">'+buttons+(showCancel?btn('Cancelar','close'):'')+(submit?'<button class="primary" type="submit">'+e(submit)+'</button>':'')+'</div></form>';
 $('#form').onsubmit=ev=>{ev.preventDefault();const form=ev.currentTarget;new Promise(resolve=>resolve(onSubmit?.(Object.fromEntries(new FormData(form)),form,ev.submitter))).catch(err=>notify(err.message||'No se pudo guardar.'))};d.showModal();
}
const close=()=>$('#modal').close();
const backupFormat='panel-membresias';
const backupVersion=1;
const backupIterations=600000;
const backupLimit=16*1024*1024;
function backupCrypto(){
 const engine=globalThis.crypto;
 if(!engine?.subtle)throw Error('Abre este panel en un navegador compatible para usar respaldos cifrados.');
 return engine;
}
function backupBase64(bytes){
 let binary='';
 for(let i=0;i<bytes.length;i+=0x8000)binary+=String.fromCharCode(...bytes.subarray(i,i+0x8000));
 return btoa(binary);
}
function backupBytes(value){
 if(typeof value!=='string')throw Error('El archivo de respaldo tiene datos incompletos.');
 return Uint8Array.from(atob(value),c=>c.charCodeAt(0));
}
async function backupKey(password,salt){
 const engine=backupCrypto();
 const material=await engine.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveKey']);
 return engine.subtle.deriveKey({name:'PBKDF2',salt,iterations:backupIterations,hash:'SHA-256'},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
async function makeBackup(snapshot,password){
 const engine=backupCrypto();
 const salt=engine.getRandomValues(new Uint8Array(16));
 const iv=engine.getRandomValues(new Uint8Array(12));
 const ciphertext=await engine.subtle.encrypt({name:'AES-GCM',iv},await backupKey(password,salt),new TextEncoder().encode(JSON.stringify(snapshot)));
 return JSON.stringify({format:backupFormat,version:backupVersion,salt:backupBase64(salt),iv:backupBase64(iv),data:backupBase64(new Uint8Array(ciphertext))});
}
function validateBackup(snapshot){
 const object=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
 const string=value=>typeof value==='string';
 const dated=value=>typeof value==='number'&&Number.isFinite(new Date(value).getTime());
 const amount=value=>Number.isFinite(value)&&value>=0;
 const currency=value=>currencies.includes(value);
 const rows=['platforms','providers','clients','accounts','sales','receipts','expenses'];
 const image=value=>!value||(string(value)&&/^data:image\/(?:png|jpeg|webp);base64,[a-zA-Z0-9+/=\s]+$/.test(value));
 const fail=()=>{throw Error('Los registros del respaldo son incompatibles o están incompletos.')};
 if(!object(snapshot)||rows.some(key=>!Array.isArray(snapshot[key])))fail();
 if(!snapshot.platforms.every(string))fail();
 if(snapshot.hiddenPlatforms!==undefined&&(!Array.isArray(snapshot.hiddenPlatforms)||!snapshot.hiddenPlatforms.every(string)))fail();
 if(snapshot.platformIcons!==undefined&&(!Array.isArray(snapshot.platformIcons)||!snapshot.platformIcons.every(i=>object(i)&&string(i.name)&&image(i.image))))fail();
 function index(records,validate){
  const indexed=new Map();
  for(const r of records){
   if(!object(r)||!string(r.id)||!r.id||indexed.has(r.id)||!validate(r))fail();
   indexed.set(r.id,r);
  }
  return indexed;
 }
  const optionalText=(record,keys)=>keys.every(key=>record[key]===undefined||record[key]===null||string(record[key]));
  const activity=value=>value===undefined||value===null||(Array.isArray(value)&&value.every(event=>object(event)&&dated(event.date)&&string(event.text)));
  const renewal=value=>value===undefined||value===null||(object(value)&&string(value.provider)&&dated(value.expires)&&dated(value.sentAt));
  const accounts=index(snapshot.accounts,a=>string(a.service)&&Array.isArray(a.slots)&&dated(a.expires)&&amount(a.cost)&&currency(a.currency)&&
   optionalText(a,['mode','email','pass','obs','provider'])&&activity(a.activity)&&renewal(a.renewalRequest));
  const clients=index(snapshot.clients,c=>string(c.name)&&optionalText(c,['channel','contact','note']));
  const providers=index(snapshot.providers,p=>string(p.name)&&image(p.qr)&&image(p.paymentLogo)&&optionalText(p,['phone','platforms','yape','note','paymentMethod','paymentDetail'])&&
   (p.payments===undefined||(Array.isArray(p.payments)&&p.payments.every(entry=>object(entry)&&
    string(entry.paymentMethod)&&entry.paymentMethod.trim()&&optionalText(entry,['paymentDetail'])&&image(entry.paymentLogo)))));
  const slots=new Map(snapshot.accounts.map(a=>[a.id,index(a.slots,s=>string(s.name)&&optionalText(s,['pin','sale']))]));
 const sales=index(snapshot.sales,v=>accounts.has(v.account)&&clients.has(v.client)&&
   (v.closed?dated(v.closed):slots.get(v.account)?.get(v.slot)?.sale===v.id)&&dated(v.expires)&&dated(v.created)&&amount(v.price)&&currency(v.currency)&&
   optionalText(v,['note','inviteEmail','comboId'])&&(v.start===undefined||dated(v.start)));
 for(const a of snapshot.accounts){
  if(a.provider&&!providers.has(a.provider))fail();
  for(const s of a.slots){
   const v=sales.get(s.sale);
   if(s.sale&&(!v||v.closed||v.account!==a.id||v.slot!==s.id))fail();
  }
 }
 if(!snapshot.receipts.every(r=>object(r)&&sales.has(r.sale)&&dated(r.date)&&amount(r.amount)&&currency(r.currency)))fail();
 if(!snapshot.expenses.every(x=>object(x)&&accounts.has(x.account)&&dated(x.date)&&dated(x.expires)&&amount(x.amount)&&currency(x.currency)))fail();
 return snapshot;
}
async function readBackup(raw,password){
 let envelope;
 try{envelope=JSON.parse(raw)}catch{throw Error('Selecciona un archivo de respaldo válido.')}
 if(envelope?.format!==backupFormat||envelope?.version!==backupVersion)throw Error('Este archivo no corresponde a un respaldo compatible del panel.');
 let salt,iv,data;
 try{
  salt=backupBytes(envelope.salt);
  iv=backupBytes(envelope.iv);
  data=backupBytes(envelope.data);
 }catch{throw Error('El archivo de respaldo está incompleto o dañado.')}
 if(salt.length!==16||iv.length!==12||data.length<16)throw Error('El archivo de respaldo está incompleto o dañado.');
 const engine=backupCrypto();
 const key=await backupKey(password,salt);
 let snapshot;
 try{
  const clear=await engine.subtle.decrypt({name:'AES-GCM',iv},key,data);
  snapshot=JSON.parse(new TextDecoder().decode(clear));
 }catch{throw Error('La contraseña es incorrecta o el archivo de respaldo está dañado.')}
 return validateBackup(snapshot);
}
async function buildStreamDeskExcel(){
 const xmlHeader='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
 const spreadsheet='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
 const relationships='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
 const drawing='http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing';
 const mainDrawing='http://schemas.openxmlformats.org/drawingml/2006/main';
 const chartNamespace='http://schemas.openxmlformats.org/drawingml/2006/chart';
 const encoder=new TextEncoder();
 const parts=new Map();
 const sheets=[];
 const types=[];
 const names=new Set(['resumen','cuentas','clientes','proveedores','medios de pago','ventas','cobros','pagos','historial de cuentas','configuración','datos de recuperación']);
 const put=(path,xml)=>parts.set(path,typeof xml==='string'?encoder.encode(xml):xml);
 const escape=value=>String(value??'').replace(/[^\u0009\u000a\u000d\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/gu,'�')
  .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
 const xtext=value=>escape(String(value??'').replace(/_x[\da-f]{4}_/gi,match=>'_x005F_'+match.slice(1)));
 const col=index=>{
  let result='';
  for(let n=index+1;n>0;n=Math.floor((n-1)/26))result=String.fromCharCode(65+(n-1)%26)+result;
  return result;
 };
 const quoted=name=>"'"+name.replace(/'/g,"''")+"'";
 const type=(path,content)=>types.push('<Override PartName="/'+path+'" ContentType="'+content+'"/>');
 const rels=items=>xmlHeader+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+
  items.map(({kind,target,external},i)=>'<Relationship Id="rId'+(i+1)+'" Type="'+relationships+'/'+kind+'" Target="'+escape(target)+'"'+(external?' TargetMode="External"':'')+'/>').join('')+'</Relationships>';
 const addSheet=(name,widths,accent='315AB8')=>{
  const sheet={name,widths,accent,rows:new Map(),merges:[],links:[],charts:[],images:[],freeze:0,filter:''};
  sheets.push(sheet);
  return sheet;
 };
 const styled=(value,style)=>({value,style});
 const formula=(expr,value,style=5)=>({expr,value,style});
 const serial=value=>{
  if(!Number.isFinite(value)||value<=0)return '';
  const day=dateUTC(dateLocal(value));
  return Number.isFinite(day)?day/DAY+25569:'';
 };
 const date=value=>styled(serial(value),4);
 const moneyCell=value=>styled(value,5);
 const yes=value=>value?'Sí':'No';
 const round=value=>Math.round((value+Number.EPSILON)*100)/100;
 function row(sheet,number,values,style=0,height){
  if(number>1048576||values.length>16384)throw Error('Los datos superan el límite de filas o columnas de Excel.');
  sheet.rows.set(number,{values,style,height});
 }
 function banner(sheet,title,subtitle,end='H',logo=''){
  row(sheet,1,[logo?'':title,...(logo?[title]:[])],1,38);
  sheet.merges.push((logo?'B1':'A1')+':'+end+'1');
  row(sheet,2,[subtitle],2,22);
  sheet.merges.push('A2:'+end+'2');
  if(logo)sheet.images.push(logo);
 }
 function table(sheet,number,headers,values,freeze=true){
  row(sheet,number,headers,3,27);
  values.forEach((values,i)=>row(sheet,number+i+1,values,i%2?6:0,19));
  if(freeze){
   sheet.freeze=number;
   sheet.filter='A'+number+':'+col(headers.length-1)+(number+values.length);
  }
 }
 function uniqueService(name){
  const base=String(name).replace(/[\\/:*?\[\]]/g,' ').replace(/^'+|'+$/g,'').trim()||'Servicio';
  let result=base.slice(0,31).replace(/'+$/,'');
  for(let i=2;names.has(result.toLowerCase())||result.toLowerCase()==='history';i++){
   const suffix=' ('+i+')';
   result=base.slice(0,31-suffix.length).replace(/'+$/,'')+suffix;
  }
  names.add(result.toLowerCase());return result;
 }
 function sum(range,criteria){
  return 'SUMIFS('+range+','+criteria.map(([column,condition])=>column+','+condition).join(',')+')';
 }
 const colRange=(sheet,column)=>quoted(sheet)+'!$'+column+':$'+column;
 const range=(sheet,column,first,last)=>quoted(sheet.name)+'!$'+column+'$'+first+':$'+column+'$'+last;
 const source=JSON.parse(JSON.stringify({ ...db,preferences }));
 const accounts=new Map(source.accounts.map(item=>[item.id,item]));
 const clients=new Map(source.clients.map(item=>[item.id,item]));
 const providers=new Map(source.providers.map(item=>[item.id,item]));
 const sales=new Map(source.sales.map(item=>[item.id,item]));
 const receiptsBySale=new Map();
 for(const entry of source.receipts)receiptsBySale.set(entry.sale,(receiptsBySale.get(entry.sale)||0)+entry.amount);
 const exported=Date.now();
 const today=serial(exported);
 const stamp=dateLocal(exported);
 const month=stamp.slice(0,7);
 const monthStart=dateUTC(month+'-01')/DAY+25569;
 const selected=preferences.currency;
 const serviceNames=[...new Set([...source.platforms,...(source.hiddenPlatforms||[]),...source.accounts.map(item=>item.service)])]
  .filter(name=>typeof name==='string'&&name.trim()).sort((a,b)=>a.localeCompare(b,'es'));
 const summary=addSheet('Resumen',[32,12,12,13,16,16,16,16,16,13,13,13,13,13,13,13,13]);
 banner(summary,'StreamDesk | Resumen','Exportado '+stamp+' · Los importes se agrupan por moneda. La pestaña Datos de recuperación conserva la copia íntegra.', 'I');
 row(summary,4,['Moneda',selected,'Mes',styled(monthStart,7)]);
 const platformsData=serviceNames.map(name=>{
  const owned=source.accounts.filter(a=>a.service===name);
  const accountIds=new Set(owned.map(a=>a.id));
  const serviceSales=source.sales.filter(v=>accountIds.has(v.account));
  const saleIds=new Set(serviceSales.map(v=>v.id));
  const serviceReceipts=source.receipts.filter(r=>saleIds.has(r.sale));
  const serviceExpenses=source.expenses.filter(x=>accountIds.has(x.account));
  return {name,owned,serviceSales,serviceReceipts,serviceExpenses,
    available:owned.reduce((total,a)=>total+(a.archived||a.down||a.stockPaused||a.expires<=exported?0:a.slots.filter(s=>!s.sale&&!s.stockPaused).length),0)};
 });
 const movements=[
  ['Ventas','H','I','J','price','created','serviceSales'],
  ['Cobros','E','F','G','amount','date','serviceReceipts'],
  ['Pagos','E','F','G','amount','date','serviceExpenses']
 ];
 function monthlyFormula(kind,serviceCell,currencyCell,monthCell){
  const [sheet,amount,unit,date]=kind;
  const serviceCriterion='SUBSTITUTE(SUBSTITUTE(SUBSTITUTE('+serviceCell+',"~","~~"),"*","~*"),"?","~?")';
  return sum(colRange(sheet,amount),[[colRange(sheet,'A'),serviceCriterion],[colRange(sheet,unit),currencyCell],
   [colRange(sheet,date),'">="&'+monthCell],[colRange(sheet,date),'"<"&EDATE('+monthCell+',1)']]);
 }
 function monthlyValue(kind,item,unit){
  const [,,,,amount,date,group]=kind;
  return round(item[group].reduce((sum,x)=>sum+(x.currency===unit&&dateLocal(x[date]).startsWith(month)?x[amount]:0),0));
 }
 const serviceSheets=new Map(platformsData.map(item=>[item.name,uniqueService(item.name)]));
 const summaryValues=platformsData.map((item,i)=>{
  const n=9+i;
  const amounts=movements.map(kind=>monthlyValue(kind,item,selected));
  const net=round(amounts[1]-amounts[2]);
  return [item.name,item.owned.filter(a=>!a.archived).length,
   formula('COUNTIF('+colRange(serviceSheets.get(item.name),'K')+',"Disponible")',item.available,0),
   item.serviceSales.filter(v=>!v.closed).length,
   ...movements.map((kind,i)=>formula(monthlyFormula(kind,'A'+n,'$B$4','$D$4'),amounts[i])),
   formula('F'+n+'-G'+n,net),formula('ABS(H'+n+')',Math.abs(net))];
 });
 table(summary,8,['Plataforma','Cuentas','Stock libre','Membresías','Ventas del mes','Cobros del mes','Pagos del mes','Neto del mes','Magnitud del neto'],summaryValues);
 const totalRow=9+summaryValues.length;
 const totals=[1,2,3,4,5,6,7].map(i=>{
  const total=summaryValues.reduce((sum,values)=>sum+(values[i]?.value??values[i]),0);
  return formula(summaryValues.length?'SUM('+col(i)+'9:'+col(i)+(totalRow-1)+')':'0',round(total),i>=4?12:13);
 });
 row(summary,totalRow,['Total',...totals],3,22);
 const dailyHeader=totalRow+3;
 const days=Array.from({length:30},(_,i)=>today-29+i);
 const dailyValue=(items,day)=>round(items.reduce((n,x)=>n+(x.currency===selected&&serial(x.date)===day?x.amount:0),0));
 const dailyRows=days.map((day,i)=>{
  const n=dailyHeader+1+i;
  const expr=sheet=>sum(colRange(sheet,'E'),[[colRange(sheet,'F'),'$B$4'],[colRange(sheet,'G'),'A'+n]]);
  return [styled(day,4),formula(expr('Cobros'),dailyValue(source.receipts,day)),formula(expr('Pagos'),dailyValue(source.expenses,day))];
 });
 table(summary,dailyHeader,['Fecha','Cobros','Pagos'],dailyRows,false);
 const labels=summaryValues.map(row=>row[0]);
 if(labels.length){
  summary.charts.push({kind:'bar',title:'Stock por plataforma',anchor:[9,2,16,16],
   labels,category:range(summary,'A',9,totalRow-1),series:[{name:'Cupos libres',color:'315AB8',ref:range(summary,'C',9,totalRow-1),values:summaryValues.map(row=>row[2].value)}]});
  summary.charts.push({kind:'donut',title:'Rentabilidad · magnitud por plataforma',anchor:[9,17,16,31],
   labels,category:range(summary,'A',9,totalRow-1),series:[{name:'Magnitud',ref:range(summary,'I',9,totalRow-1),values:summaryValues.map(row=>row[8].value)}]});
 }
 summary.charts.push({kind:'line',title:'Cobros y pagos · últimos 30 días',anchor:[9,32,16,46],
  labels:days,dates:true,category:range(summary,'A',dailyHeader+1,dailyHeader+30),series:[
   {name:'Cobros',color:'315AB8',ref:range(summary,'B',dailyHeader+1,dailyHeader+30),values:dailyRows.map(row=>row[1].value)},
   {name:'Pagos',color:'C36519',ref:range(summary,'C',dailyHeader+1,dailyHeader+30),values:dailyRows.map(row=>row[2].value)}]});
 for(const item of platformsData){
  const appearance=(source.platformIcons||[]).find(icon=>icon.name===item.name)||{};
  const image=appearance.image||platformLogos[appearance.preset||item.name]||'';
  const logo=/^data:image\/(png|jpeg);base64,/i.test(image)?image:'';
  const accent=platformColor(item.name).replace(/^#/,'');
  const sheet=addSheet(serviceSheets.get(item.name),[22,26,14,23,13,29,22,14,11,16,19,24,15,16,17,39,39,16,14,14,14,14,14,14],/^[0-9a-f]{6}$/i.test(accent)?accent:'315AB8');
  banner(sheet,item.name,'Perfiles y membresías · Cuentas agrupadas · Foto del '+stamp,'Q',logo);
  row(sheet,4,['Moneda',formula("'Resumen'!B4",selected,0),'Mes',formula("'Resumen'!D4",monthStart,7)]);
  row(sheet,5,['Cobros del mes','Pagos del mes','Neto del mes'],3,23);
  const cash=monthlyValue(movements[1],item,selected), paid=monthlyValue(movements[2],item,selected);
  row(sheet,6,[formula(monthlyFormula(movements[1],logo?'$B$1':'$A$1','$B$4','$D$4'),cash),
   formula(monthlyFormula(movements[2],logo?'$B$1':'$A$1','$B$4','$D$4'),paid),formula('A6-B6',round(cash-paid))]);
  const profiles=[];
  for(const a of item.owned){
   for(const slot of a.slots){
    const v=sales.get(slot.sale);
    const c=clients.get(v?.client);
    const p=providers.get(a.provider);
    const status=a.archived?'Cuenta archivada':a.down?'Cuenta caída':v?(v.expires<=exported?'Vencida':'Activa'):
     a.stockPaused||slot.stockPaused?'Fuera de stock':a.expires<=exported?'Cuenta vencida':'Disponible';
    const index=profiles.length+10;
    const liveState=a.archived||a.down||(!v&&(a.stockPaused||slot.stockPaused))?status:
     v?formula('IF(J'+index+'<TODAY(),"Vencida","Activa")',status,0):
     formula('IF(O'+index+'<TODAY(),"Cuenta vencida","Disponible")',status,0);
    const phone=c?.channel==='WhatsApp'&&/^\+[1-9]\d{7,14}$/.test(c.contact||'')?c.contact.slice(1):'';
    if(phone)sheet.links.push({ref:'R'+index,url:'https://wa.me/'+phone});
    profiles.push([slot.name,c?.name,c?.channel,c?.contact,slot.pin,a.email,a.pass,moneyCell(v?.price),v?.currency,date(v?.expires),
     liveState,p?.name,
     moneyCell(a.cost),a.currency,date(a.expires),a.id,v?.id,phone?styled('Abrir chat',11):'']);
   }
  }
  table(sheet,9,['Perfil / cupo','Cliente','Canal','Contacto','PIN','Correo de cuenta','Clave','Precio venta','Moneda','Vence cliente','Estado','Proveedor','Costo cuenta','Moneda cuenta','Vence cuenta','ID de cuenta','ID de venta','WhatsApp'],profiles);
  if(profiles.length)sheet.statusRange='K10:K'+(9+profiles.length);
  const metricLabels=['Cobros','Pagos','Neto'];
  for(let i=0;i<3;i++){
   const record=sheet.rows.get(5+i)||{values:[]};
   const values=record.values.slice();
   values[19]=metricLabels[i];
   values[20]=formula(['A6','B6','C6'][i],[cash,paid,round(cash-paid)][i]);
   row(sheet,5+i,values,record.style,record.height);
  }
  sheet.charts.push({kind:'bar',title:'Mes seleccionado · cobros, pagos y neto',anchor:[19,8,24,23],
   labels:metricLabels,category:range(sheet,'T',5,7),series:[{name:'Importe',color:'315AB8',ref:range(sheet,'U',5,7),values:[cash,paid,round(cash-paid)]}]});
 }
 function dataSheet(name,title,headers,values,widths){
  const sheet=addSheet(name,widths);
  banner(sheet,title,'StreamDesk · Exportado '+stamp,col(headers.length-1));
  table(sheet,4,headers,values);
  return sheet;
 }
 dataSheet('Cuentas','Cuentas registradas',['Plataforma','ID','Modalidad','Proveedor','Correo / usuario','Contraseña','Costo','Moneda','Vencimiento','Estado','Cupos','Observaciones','Precio sugerido','Tipo personalizado'],
  source.accounts.map(a=>[a.service,a.id,accountModeLabel(a.mode,a.kindCustom||a.kind),providers.get(a.provider)?.name,a.email,a.pass,moneyCell(a.cost),a.currency,date(a.expires),
   a.archived?'Archivada':a.down?'Caída':a.stockPaused?'Fuera de stock':'En uso',a.slots.length,a.obs,moneyCell(a.suggested),a.kindCustom||a.kind]),[21,24,20,22,28,22,14,12,16,18,10,35,16,24]);
 dataSheet('Clientes','Directorio de clientes',['Nombre','ID','Canal','Contacto','Moroso','Nota'],
  source.clients.map(c=>[c.name,c.id,c.channel,c.contact,yes(c.flagged),c.note]),[30,25,17,25,12,55]);
 dataSheet('Proveedores','Directorio de proveedores',['Nombre','ID','WhatsApp','Plataformas','Nota','Archivado','QR guardado'],
  source.providers.map(p=>[p.name,p.id,p.phone,p.platforms,p.note,yes(p.archived),yes(p.qr)]),[28,25,22,30,44,14,14]);
 dataSheet('Medios de pago','Métodos de pago por proveedor',['Proveedor','ID de proveedor','Método','Referencia','Logo propio'],
  source.providers.flatMap(p=>providerPaymentEntries(p).map(entry=>{const {method,detail}=providerPayment(entry);return [p.name,p.id,method,detail,yes(entry.paymentLogo)];})),[28,25,28,42,14]);
 dataSheet('Ventas','Historial de ventas',['Plataforma','ID de venta','ID de cuenta','ID de cupo','ID de cliente','Cliente','Perfil','Precio','Moneda','Fecha de venta','Vencimiento','Fecha de cierre','Correo invitación','Invitación enviada','Nota','ID combo','Cobrado','Saldo'],
  source.sales.map((v,i)=>{
   const a=accounts.get(v.account),r=5+i,paid=round(receiptsBySale.get(v.id)||0);
   return [a?.service,v.id,v.account,v.slot,v.client,clients.get(v.client)?.name,a?.slots.find(s=>s.id===v.slot)?.name,
    moneyCell(v.price),v.currency,date(v.created),date(v.expires),date(v.closed),v.inviteEmail,yes(v.invited),v.note,v.comboId,
    formula(sum(colRange('Cobros','E'),[[colRange('Cobros','B'),'B'+r]]),paid),formula('MAX(0,ROUND(H'+r+'-Q'+r+',2))',Math.max(0,round(v.price-paid)))];
  }),[19,24,24,24,24,26,18,13,11,16,16,16,28,17,36,24,13,13]);
 dataSheet('Cobros','Cobros recibidos',['Plataforma','ID de venta','Cliente','ID de cliente','Monto','Moneda','Fecha'],
  source.receipts.map(r=>{const v=sales.get(r.sale);return [accounts.get(v?.account)?.service,r.sale,clients.get(v?.client)?.name,v?.client,moneyCell(r.amount),r.currency,date(r.date)];}),[22,25,29,25,16,12,16]);
 dataSheet('Pagos','Pagos a proveedores',['Plataforma','ID de cuenta','Proveedor','ID de proveedor','Monto','Moneda','Fecha','Vigencia hasta'],
  source.expenses.map(x=>[accounts.get(x.account)?.service,x.account,providers.get(x.provider)?.name,x.provider,moneyCell(x.amount),x.currency,date(x.date),date(x.expires)]),[22,25,29,25,16,12,16,16]);
 dataSheet('Historial de cuentas','Movimientos de cuentas',['Plataforma','ID de cuenta','Correo de cuenta','Fecha','Movimiento'],
  source.accounts.flatMap(a=>(a.activity||[]).map(x=>[a.service,a.id,a.email,date(x.date),x.text])),[23,25,30,16,66]);
 dataSheet('Configuración','Configuración exportada',['Ajuste','Valor'],
  Object.entries(source.preferences).flatMap(([key,value])=>key==='templates'?Object.entries(value).map(([name,text])=>['Plantilla '+name,text]):
   [[({currency:'Moneda',brand:'Marca',country:'Código de país',theme:'Tema',membershipDays:'Duración predeterminada',privacyActive:'Privacidad',hiddenFields:'Campos ocultos',clientWarning:'Aviso a clientes',providerWarning:'Aviso a proveedores',backupReminderDays:'Recordatorio de respaldo'})[key]||key,Array.isArray(value)?value.join(', '):value]]),[32,105]);
 const recovery=addSheet('Datos de recuperación',[13,115]);
 banner(recovery,'Copia íntegra de los datos','JSON dividido por filas. Para reconstruirlo, concatena los fragmentos de la columna B en orden, sin separadores.','B');
 const snapshot=JSON.stringify(source);
 const fragments=[];
 for(let i=0;i<snapshot.length;){
  let end=Math.min(i+28000,snapshot.length);
  if(end<snapshot.length&&/[\ud800-\udbff]/.test(snapshot[end-1]))end--;
  fragments.push([fragments.length+1,snapshot.slice(i,end)]);
  i=end;
 }
 table(recovery,4,['Parte','Fragmento JSON'],fragments);

 const font=(size,color,bold=false)=>'<font><sz val="'+size+'"/><color rgb="FF'+color+'"/><name val="Calibri"/>'+(bold?'<b/>':'')+'</font>';
 const fill=color=>'<fill><patternFill patternType="solid"><fgColor rgb="FF'+color+'"/><bgColor indexed="64"/></patternFill></fill>';
 const cellStyle=(font,fill=0,num=0)=>'<xf numFmtId="'+num+'" fontId="'+font+'" fillId="'+fill+'" borderId="0" xfId="0" applyFont="1"'+(fill?' applyFill="1"':'')+(num?' applyNumberFormat="1"':'')+'/>';
 put('xl/styles.xml',xmlHeader+'<styleSheet xmlns="'+spreadsheet+'"><numFmts count="2"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/><numFmt numFmtId="165" formatCode="mm/yyyy"/></numFmts>'+
  '<fonts count="8">'+font(11,'18233B')+font(22,'FFFFFF',true)+font(11,'465879')+font(11,'FFFFFF',true)+font(11,'18634E',true)+font(11,'815415',true)+font(11,'982D44',true)+font(11,'2355A9',true)+'</fonts>'+
  '<fills count="7"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>'+['142441','294E8C','F0F4FB','E4F4F0','FFF0D6'].map(fill).join('')+'</fills>'+
  '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'+
  '<cellXfs count="14">'+[cellStyle(0),cellStyle(1,2),cellStyle(2,4),cellStyle(3,3),cellStyle(0,0,164),cellStyle(0,0,4),cellStyle(0,4),cellStyle(0,0,165),cellStyle(4,5),cellStyle(5,6),cellStyle(6,6),cellStyle(7,4),cellStyle(3,3,4),cellStyle(3,3)].join('')+'</cellXfs>'+
  '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>'+
  '<dxfs count="3">'+[['18634E','E4F4F0'],['982D44','FBE9ED'],['815415','FFF0D6']].map(([ink,background])=>
   '<dxf><font><b/><color rgb="FF'+ink+'"/></font>'+fill(background)+'</dxf>').join('')+'</dxfs></styleSheet>');
 type('xl/styles.xml','application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml');
 function worksheetCell(input,address,defaultStyle){
  const spec=input&&typeof input==='object'?input:{value:input};
  const value=spec.value;
  const style=spec.style??defaultStyle;
  const prefix='<c r="'+address+'" s="'+style+'"';
  if(spec.expr)return prefix+(typeof value==='string'?' t="str"':'')+'><f>'+escape(spec.expr)+'</f><v>'+escape(value)+'</v></c>';
  if(value==null||value==='')return style?prefix+'/>':'';
  if(typeof value==='number'&&Number.isFinite(value))return prefix+'><v>'+value+'</v></c>';
  if(typeof value==='boolean')return prefix+' t="b"><v>'+(value?1:0)+'</v></c>';
  return prefix+' t="inlineStr"><is><t xml:space="preserve">'+xtext(String(value).slice(0,32767))+'</t></is></c>';
 }
 const colors=['315AB8','229A85','E5A64A','8660C6','D86E89','7590B9','38A9CF','AE62A2'];
 const chartCache=(tag,values)=>'<c:'+tag+'>'+(tag==='numCache'?'<c:formatCode>General</c:formatCode>':'')+
  '<c:ptCount val="'+values.length+'"/>'+values.map((value,i)=>'<c:pt idx="'+i+'"><c:v>'+escape(value)+'</c:v></c:pt>').join('')+'</c:'+tag+'>';
 const shape=color=>'<c:spPr><a:solidFill><a:srgbClr val="'+color+'"/></a:solidFill></c:spPr>';
 function chartXml(chart){
  const isLine=chart.kind==='line',isDonut=chart.kind==='donut';
  const category=chart.dates?'numRef':'strRef';
  const catCache=chart.dates?'numCache':'strCache';
  const series=chart.series.map((serie,i)=>{
   const style=isLine?'<c:spPr><a:ln w="28575"><a:solidFill><a:srgbClr val="'+serie.color+'"/></a:solidFill></a:ln></c:spPr>':
    isDonut?chart.labels.map((_,j)=>'<c:dPt><c:idx val="'+j+'"/>'+shape(colors[j%colors.length])+'</c:dPt>').join(''):shape(serie.color);
   return '<c:ser><c:idx val="'+i+'"/><c:order val="'+i+'"/><c:tx><c:v>'+escape(serie.name)+'</c:v></c:tx>'+style+
    '<c:cat><c:'+category+'><c:f>'+escape(chart.category)+'</c:f>'+chartCache(catCache,chart.labels)+'</c:'+category+'></c:cat>'+
    '<c:val><c:numRef><c:f>'+escape(serie.ref)+'</c:f>'+chartCache('numCache',serie.values)+'</c:numRef></c:val></c:ser>';
  }).join('');
  const axes='<c:axId val="100"/><c:axId val="200"/>';
  const axisConfig='<c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/>';
  const bottom=isLine?'b':'l',side=isLine?'l':'b';
  const links=(id)=>'<c:crossAx val="'+id+'"/><c:crosses val="autoZero"/>';
  const dateFormat='<c:numFmt formatCode="dd/mm" sourceLinked="0"/>';
  const categoryAxes=chart.dates?'<c:dateAx><c:axId val="100"/>'+axisConfig+'<c:axPos val="'+bottom+'"/>'+dateFormat+
   '<c:tickLblPos val="nextTo"/>'+links(200)+'<c:baseTimeUnit val="days"/></c:dateAx>':
   '<c:catAx><c:axId val="100"/>'+axisConfig+'<c:axPos val="'+bottom+'"/><c:tickLblPos val="nextTo"/>'+links(200)+'</c:catAx>';
  const valueAxes='<c:valAx><c:axId val="200"/>'+axisConfig+'<c:axPos val="'+side+'"/><c:majorGridlines/><c:tickLblPos val="nextTo"/>'+links(100)+'<c:crossBetween val="between"/></c:valAx>';
  const data=isDonut?'<c:doughnutChart><c:varyColors val="1"/>'+series+'<c:holeSize val="55"/></c:doughnutChart>':
   isLine?'<c:lineChart><c:grouping val="standard"/>'+series+axes+'</c:lineChart>'+categoryAxes+valueAxes:
   '<c:barChart><c:barDir val="bar"/><c:grouping val="clustered"/>'+series+'<c:gapWidth val="50"/>'+axes+'</c:barChart>'+categoryAxes+valueAxes;
  return xmlHeader+'<c:chartSpace xmlns:c="'+chartNamespace+'" xmlns:a="'+mainDrawing+'"><c:chart><c:title><c:tx><c:rich><a:bodyPr/><a:lstStyle/><a:p><a:r><a:rPr lang="es-PE" sz="1200" b="1"/><a:t>'+escape(chart.title)+'</a:t></a:r></a:p></c:rich></c:tx></c:title>'+
   '<c:plotArea><c:layout/>'+data+'</c:plotArea>'+((isDonut||isLine)?'<c:legend><c:legendPos val="b"/></c:legend>':'')+
   '<c:plotVisOnly val="1"/><c:dispBlanksAs val="zero"/></c:chart></c:chartSpace>';
 }
 let chartId=0,mediaId=0;
 const marker=(tag,column,row,offset=0)=>'<xdr:'+tag+'><xdr:col>'+column+'</xdr:col><xdr:colOff>'+offset+'</xdr:colOff><xdr:row>'+row+'</xdr:row><xdr:rowOff>'+offset+'</xdr:rowOff></xdr:'+tag+'>';
 function addDrawing(sheet,number,sheetRels){
  const drawingRels=[],anchors=[];
  for(const image of sheet.images){
   const match=/^data:image\/(png|jpeg);base64,([a-z0-9+/=\s]+)$/i.exec(image);
   if(!match)continue;
   try{
    const ext=match[1]==='jpeg'?'jpg':'png',path='media/image'+(++mediaId)+'.'+ext;
    put('xl/'+path,Uint8Array.from(atob(match[2]),c=>c.charCodeAt(0)));
    drawingRels.push({kind:'image',target:'../'+path});
    const id=drawingRels.length;
    anchors.push('<xdr:oneCellAnchor>'+marker('from',0,0,38100)+'<xdr:ext cx="419100" cy="419100"/>'+
     '<xdr:pic><xdr:nvPicPr><xdr:cNvPr id="'+id+'" name="Logo"/><xdr:cNvPicPr/></xdr:nvPicPr><xdr:blipFill><a:blip r:embed="rId'+id+'"/>'+
     '<a:stretch><a:fillRect/></a:stretch></xdr:blipFill><xdr:spPr><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:oneCellAnchor>');
   }catch{}
  }
  for(const chart of sheet.charts){
   const path='charts/chart'+(++chartId)+'.xml';
   put('xl/'+path,chartXml(chart));
   type('xl/'+path,'application/vnd.openxmlformats-officedocument.drawingml.chart+xml');
   drawingRels.push({kind:'chart',target:'../'+path});
   const id=drawingRels.length,[c1,r1,c2,r2]=chart.anchor;
   anchors.push('<xdr:twoCellAnchor editAs="oneCell">'+marker('from',c1,r1)+marker('to',c2,r2)+
    '<xdr:graphicFrame><xdr:nvGraphicFramePr><xdr:cNvPr id="'+id+'" name="'+escape(chart.title)+'"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr>'+
    '<xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm><a:graphic><a:graphicData uri="'+chartNamespace+'"><c:chart xmlns:c="'+chartNamespace+'" r:id="rId'+id+'"/></a:graphicData></a:graphic></xdr:graphicFrame><xdr:clientData/></xdr:twoCellAnchor>');
  }
  if(!anchors.length)return '';
  const file='drawing'+number+'.xml';
  put('xl/drawings/'+file,xmlHeader+'<xdr:wsDr xmlns:xdr="'+drawing+'" xmlns:a="'+mainDrawing+'" xmlns:r="'+relationships+'">'+anchors.join('')+'</xdr:wsDr>');
  put('xl/drawings/_rels/'+file+'.rels',rels(drawingRels));
  type('xl/drawings/'+file,'application/vnd.openxmlformats-officedocument.drawing+xml');
  sheetRels.push({kind:'drawing',target:'../drawings/'+file});
  return '<drawing r:id="rId'+sheetRels.length+'"/>';
 }
 const workbookRels=[];
 for(const [index,sheet] of sheets.entries()){
  const n=index+1,file='sheet'+n+'.xml',sheetRels=[];
  const data=[...sheet.rows].sort(([a],[b])=>a-b).map(([r,{values,style,height}])=>{
   const cells=Array.from(values,(value,i)=>worksheetCell(value,col(i)+r,style)).join('');
   return '<row r="'+r+'"'+(height?' ht="'+height+'" customHeight="1"':'')+'>'+cells+'</row>';
  }).join('');
  const hyperlinks=sheet.links.map(link=>{
   sheetRels.push({kind:'hyperlink',target:link.url,external:true});
   return '<hyperlink ref="'+link.ref+'" r:id="rId'+sheetRels.length+'"/>';
  }).join('');
  const statusRules=sheet.statusRange?'<conditionalFormatting sqref="'+sheet.statusRange+'">'+
   ['OR(K10="Disponible",K10="Activa")','OR(K10="Vencida",K10="Cuenta vencida")','OR(K10="Fuera de stock",K10="Cuenta archivada")']
    .map((expr,i)=>'<cfRule type="expression" dxfId="'+i+'" priority="'+(i+1)+'"><formula>'+escape(expr)+'</formula></cfRule>').join('')+'</conditionalFormatting>':'';
  const drawingRef=addDrawing(sheet,n,sheetRels);
  if(sheetRels.length)put('xl/worksheets/_rels/'+file+'.rels',rels(sheetRels));
  const panes=sheet.freeze?'<pane ySplit="'+sheet.freeze+'" topLeftCell="A'+(sheet.freeze+1)+'" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A'+(sheet.freeze+1)+'" sqref="A'+(sheet.freeze+1)+'"/>':'';
  put('xl/worksheets/'+file,xmlHeader+'<worksheet xmlns="'+spreadsheet+'" xmlns:r="'+relationships+'"><sheetPr><tabColor rgb="FF'+sheet.accent+'"/></sheetPr>'+
   '<sheetViews><sheetView showGridLines="0" workbookViewId="0">'+panes+'</sheetView></sheetViews><sheetFormatPr defaultRowHeight="16"/><cols>'+
   sheet.widths.map((width,i)=>'<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+width+'" customWidth="1"/>').join('')+'</cols><sheetData>'+data+'</sheetData>'+
   (sheet.filter?'<autoFilter ref="'+sheet.filter+'"/>':'')+
   (sheet.merges.length?'<mergeCells count="'+sheet.merges.length+'">'+sheet.merges.map(ref=>'<mergeCell ref="'+ref+'"/>').join('')+'</mergeCells>':'')+
   statusRules+(hyperlinks?'<hyperlinks>'+hyperlinks+'</hyperlinks>':'')+drawingRef+'</worksheet>');
  type('xl/worksheets/'+file,'application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml');
  workbookRels.push({kind:'worksheet',target:'worksheets/'+file});
 }
 workbookRels.push({kind:'styles',target:'styles.xml'});
 put('xl/_rels/workbook.xml.rels',rels(workbookRels));
 put('_rels/.rels',rels([{kind:'officeDocument',target:'xl/workbook.xml'}]));
 put('xl/workbook.xml',xmlHeader+'<workbook xmlns="'+spreadsheet+'" xmlns:r="'+relationships+'"><bookViews><workbookView/></bookViews><sheets>'+
  sheets.map((sheet,i)=>'<sheet name="'+escape(sheet.name)+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join('')+
  '</sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>');
 type('xl/workbook.xml','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml');
 put('[Content_Types].xml',xmlHeader+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'+
  '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'+
  '<Default Extension="png" ContentType="image/png"/><Default Extension="jpg" ContentType="image/jpeg"/>'+types.join('')+'</Types>');
 return zipStreamDeskParts(parts,encoder);
}

async function zipStreamDeskParts(parts,encoder){
 const crcTable=new Uint32Array(256);
 for(let i=0;i<256;i++){
  let value=i;
  for(let j=0;j<8;j++)value=(value>>>1)^((value&1)?0xedb88320:0);
  crcTable[i]=value;
 }
 const chunks=[],directory=[];
 let offset=0,centralLength=0;
 for(const [path,bytes] of parts){
  const name=encoder.encode(path);
  let crc=0xffffffff;
  for(const byte of bytes)crc=(crc>>>8)^crcTable[(crc^byte)&255];
  crc=(crc^0xffffffff)>>>0;
  let payload=bytes,method=0;
  if(typeof CompressionStream==='function'&&bytes.length>256){
   try{
    const stream=new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'));
    const compressed=new Uint8Array(await new Response(stream).arrayBuffer());
    if(compressed.length<bytes.length){payload=compressed;method=8}
   }catch{}
  }
  if(bytes.length>0xffffffff||offset+payload.length+name.length+30>0xffffffff)throw Error('El archivo supera el tamaño de Excel que puede generar este navegador.');
  const local=new Uint8Array(30+name.length),l=new DataView(local.buffer);
  l.setUint32(0,0x04034b50,true);l.setUint16(4,20,true);l.setUint16(6,0x800,true);l.setUint16(8,method,true);l.setUint16(12,33,true);
  l.setUint32(14,crc,true);l.setUint32(18,payload.length,true);l.setUint32(22,bytes.length,true);l.setUint16(26,name.length,true);local.set(name,30);
  const central=new Uint8Array(46+name.length),c=new DataView(central.buffer);
  c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x800,true);
  c.setUint16(10,method,true);c.setUint16(14,33,true);c.setUint32(16,crc,true);c.setUint32(20,payload.length,true);
  c.setUint32(24,bytes.length,true);c.setUint16(28,name.length,true);c.setUint32(42,offset,true);central.set(name,46);
  chunks.push(local,payload);directory.push(central);
  offset+=local.length+payload.length;centralLength+=central.length;
 }
 if(directory.length>65535||offset+centralLength>0xffffffff)throw Error('El archivo de Excel es demasiado grande.');
 const end=new Uint8Array(22),e=new DataView(end.buffer);
 e.setUint32(0,0x06054b50,true);e.setUint16(8,directory.length,true);e.setUint16(10,directory.length,true);
 e.setUint32(12,centralLength,true);e.setUint32(16,offset,true);
 return new Blob([...chunks,...directory,end],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}

async function exportStreamDeskExcel(button){
 if(button.disabled)return;
 button.disabled=true;
 button.textContent='Preparando Excel…';
 try{
  const file=await buildStreamDeskExcel();
  const anchor=document.createElement('a');
  const url=URL.createObjectURL(file);
  try{
   anchor.href=url;
   anchor.download='StreamDesk-'+dateLocal(Date.now())+'.xlsx';
   document.body.append(anchor);
   anchor.click();
  }finally{anchor.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)}
  close();notify('Excel generado. Revisa tus descargas.');
 }catch(error){
  notify(error.message||'No se pudo generar el archivo de Excel.');
 }finally{button.disabled=false;button.textContent='Descargar Excel'}
}


const resetKeyStore=storageKey+'-resetkey';
const resetLockStore=storageKey+'-resetlock';
const resetKeyIterations=200000;
const resetKeyMinLength=6;
function readResetKey(){
 return preferences.resetProtection||null;
}
function readResetLock(){
 const l=preferences.resetLock||{};return {fails:Number.isInteger(l.fails)?l.fails:0,until:Number.isFinite(l.until)?l.until:0}
}
function writeResetLock(lock){preferences={...preferences,resetLock:lock};window.kenCloud?.save()}
async function deriveResetHash(password,salt){
 const engine=backupCrypto();
 const material=await engine.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveBits']);
 return new Uint8Array(await engine.subtle.deriveBits({name:'PBKDF2',salt,iterations:resetKeyIterations,hash:'SHA-256'},material,256));
}
async function storeResetKey(password){
 const salt=backupCrypto().getRandomValues(new Uint8Array(16));
 const hash=await deriveResetHash(password,salt);
 preferences={...preferences,resetProtection:{salt:backupBase64(salt),hash:backupBase64(hash)}};
 writeResetLock({fails:0,until:0});
 window.kenCloud?.save();
}
async function checkResetKey(password){
 const stored=readResetKey();
 if(!stored)return false;
 const lock=readResetLock();
 if(lock.until>Date.now())throw Error('Demasiados intentos fallidos. Espera '+Math.ceil((lock.until-Date.now())/1000)+' s para volver a intentar.');
 const hash=await deriveResetHash(String(password||''),backupBytes(stored.salt));
 const expected=backupBytes(stored.hash);
 let diff=hash.length^expected.length;
 for(let i=0;i<hash.length;i++)diff|=hash[i]^(expected[i]||0);
 if(diff===0){writeResetLock({fails:0,until:0});return true}
 const fails=lock.fails+1;
 writeResetLock({fails,until:fails>=5?Date.now()+Math.min(900,60*(fails-4))*1000:0});
 return false;
}
function wipeAllData(){
 db=emptyDatabase();
 try{
  for(let i=localStorage.length-1;i>=0;i--){
   const key=localStorage.key(i);
   if(key&&key.startsWith(storageKey+'-corrupto-'))localStorage.removeItem(key);
  }
 }catch{}
 page='Dashboard';platform='';term='';clientView='Membresías';serviceView='Cuentas';clientFilter='all';onlyFlagged=false;
 save();
}
function setResetKeyDialog(){
 const has=!!readResetKey();
 show(has?'Cambiar clave de restablecimiento':'Crear clave de restablecimiento',
  '<p class="wide">Esta clave se pedirá para borrar todos los datos del panel. Guárdala bien: si la olvidas, no se puede recuperar desde aquí.</p>'+
  (has?field('Clave actual',input('current','','password','required autocomplete="current-password"'),true):'')+
  field('Nueva clave (mínimo '+resetKeyMinLength+' caracteres)',input('password','','password','required minlength="'+resetKeyMinLength+'" autocomplete="new-password"'),true)+
  field('Repite la nueva clave',input('repeatPassword','','password','required minlength="'+resetKeyMinLength+'" autocomplete="new-password"'),true),
  'Guardar clave',async(f,form,submitter)=>{
   if(f.password.length<resetKeyMinLength)throw Error('Usa una clave de al menos '+resetKeyMinLength+' caracteres.');
   if(f.password!==f.repeatPassword)throw Error('Las claves deben coincidir.');
   if(submitter)submitter.disabled=true;
   try{
    if(has&&!(await checkResetKey(f.current)))throw Error('La clave actual es incorrecta.');
    await storeResetKey(f.password);
    close();render();
    notify(has?'Clave actualizada.':'Clave creada.');
   }finally{if(submitter)submitter.disabled=false}
  });
}
function resetDataDialog(){
 if(!readResetKey()){notify('Primero crea una clave de restablecimiento.');setResetKeyDialog();return}
 show('Borrar todos los datos',
  '<p class="wide"><strong>Se eliminarán todas tus plataformas, cuentas, clientes, ventas, cobros y pagos.</strong> Tu configuración y tu clave se conservan. Esta acción no se puede deshacer; si quieres conservar algo, exporta antes un respaldo.</p>'+
  field('Clave de restablecimiento',input('password','','password','required autocomplete="current-password"'),true)+
  field('Escribe BORRAR para confirmar',input('confirmText','','text','required autocomplete="off"'),true),
  'Borrar todo',async(f,form,submitter)=>{
   if(f.confirmText.trim().toUpperCase()!=='BORRAR')throw Error('Escribe BORRAR para confirmar.');
   if(submitter)submitter.disabled=true;
   try{
    if(!(await checkResetKey(f.password)))throw Error('Clave incorrecta.');
    if(!confirm('Última confirmación: se borrará toda la información del panel. ¿Continuar?'))return;
    wipeAllData();
    close();
    notify('Todos los datos fueron borrados.');
   }finally{if(submitter)submitter.disabled=false}
  });
}
function backupMenu(){
 show('Respaldo y Excel','<p class="wide">Exporta un respaldo cifrado para trasladar o restaurar tus datos en StreamDesk.</p>'+
  '<p class="wide">Descarga el Excel para trabajar con tus datos fuera del panel. Incluye credenciales y datos de pago sin cifrar. Guárdalo en un lugar privado.</p>',null,null,
  btn('Exportar respaldo','exportBackup','','','primary')+btn('Importar respaldo','restoreBackup')+
  btn('Descargar Excel','exportExcel'),false);
}
function exportBackupDialog(){
 show('Exportar respaldo','<p class="wide">Se descargará un archivo cifrado, incluidas las credenciales. Guarda la contraseña para poder recuperarlo.</p>'+
  field('Contraseña de respaldo',input('password','','password','required minlength="8" autocomplete="new-password"'),true)+
  field('Repite la contraseña',input('repeatPassword','','password','required minlength="8" autocomplete="new-password"'),true),'Descargar respaldo',async(f,form,submitter)=>{
   if(f.password.length<8)throw Error('Usa una contraseña de al menos 8 caracteres.');
   if(f.password!==f.repeatPassword)throw Error('Las contraseñas deben coincidir.');
   submitter.disabled=true;
   try{
    const payload=await makeBackup({...db,preferences},f.password);
    if(!form.isConnected||!$('#modal').open)return;
    const anchor=document.createElement('a');
    const url=URL.createObjectURL(new Blob([payload],{type:'application/json'}));
    anchor.href=url;
    anchor.download='respaldo-membresias-'+dateLocal(Date.now())+'.json';
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
    lastBackupExportAt=Date.now();
    const backupDate=$('#lastBackupExport');
    if(backupDate)backupDate.textContent=lastBackupExportText();
    updateBackupReminder();
    close();
    notify('Respaldo cifrado descargado.');
   }finally{submitter.disabled=false}
  });
}
function restoreBackupDialog(){
 show('Importar respaldo','<p class="wide">El archivo importará y reemplazará los datos actuales de este panel. Si deseas conservarlos, exporta antes una copia.</p>'+
  field('Archivo de respaldo',input('backupFile','','file','required accept=".json,application/json"'),true)+
  field('Contraseña de respaldo',input('password','','password','required autocomplete="current-password"'),true),'Verificar e importar',async(f,form,submitter)=>{
   if(!f.backupFile?.size||f.backupFile.size>backupLimit)throw Error('Selecciona un archivo de respaldo de hasta 16 MB.');
   submitter.disabled=true;
   try{
    const snapshot=await readBackup(await f.backupFile.text(),f.password);
    if(!form.isConnected||!$('#modal').open)return;
    const confirmed=confirm('¿Importar y reemplazar los datos actuales? Se cargarán '+snapshot.accounts.length+' cuentas, '+snapshot.clients.length+' clientes y '+snapshot.sales.length+' registros de venta.');
    if(!confirmed)return;
    if(!window.kenCloud?.isReady?.())throw Error('La nube todavía no está lista. No se reemplazaron los datos; espera a que termine la carga e inténtalo de nuevo.');
    const previousDb=db,previousPreferences=preferences,previousCurrency=currency;
    try{
     const restoredPrefs=snapshot.preferences;
     delete snapshot.preferences;
     db=sanitizeDatabase(snapshot);
     if(restoredPrefs&&typeof restoredPrefs==='object'&&!Array.isArray(restoredPrefs)){
      preferences=readPreferences(restoredPrefs);currency=preferences.currency;
      window.resetClientCalendar?.();updateHeaderClock();
     }
     await window.kenCloud.persist();
    }catch(error){
     db=previousDb;preferences=previousPreferences;currency=previousCurrency;
     window.resetClientCalendar?.();updateHeaderClock();render();
     throw Error('No se guardó el respaldo en la nube y se conservaron los datos anteriores. '+(error?.message||''));
    }
    close();
    render();
    notify('Respaldo importado y guardado en la nube.');
   }finally{submitter.disabled=false}
  });
}
function period(value=future(30)){
 return field('Fecha de vencimiento',input('date',dateLocal(value),'date','required'))+field('Días desde hoy',input('duration','','number','min="1" step="1"'))+
 '<div class="wide row">'+[7,15,30,60,365].map(n=>btn(n===365?'1 año':n+' días','duration',n)).join('')+'</div>';
}
function setDuration(n){
 if(!Number.isInteger(n)||n<1||n>36500)return;
 const form=$('#form');
 let date=dateAfter(Date.now(),n);
 if(n===365&&form.elements.duration.dataset.year==='yes'){
  const [year,month,day]=dateLocal(Date.now()).split('-').map(Number);
  const last=new Date(Date.UTC(year+1,month,0)).getUTCDate();
  date=(year+1)+'-'+pad2(month)+'-'+pad2(Math.min(day,last));
 }
 form.elements.date.value=date;
}
const positive='min="0" step="0.01" required';
const currencyField=c=>'<input type="hidden" name="currency" value="'+e(currencies.includes(c)?c:preferences.currency)+'">';
function contactFields(c={}){
 const channel=c.channel==='Telegram'?'Telegram':'WhatsApp';
 const hint=channel==='Telegram'?'@usuario o celular':'Número de WhatsApp';
 return field('Nombre del cliente',input('name',c.name,'text','required'),true)+
 '<div class="wide client-contact-fields">'+
 field('Canal',select('channel',['WhatsApp','Telegram'].map(x=>opt(x,x,channel))))+
 field('<span data-contact-label>'+hint+'</span>',input('contact',c.contact,'text','autocomplete="off" inputmode="'+(channel==='Telegram'?'text':'tel')+'" placeholder="'+(channel==='Telegram'?'@usuario':'+51…')+'"'))+'</div>'+
 field('Nota del cliente',input('clientNote',c.note||'','text','maxlength="200"'),true)+'<label class="wide platform-reset"><input type="checkbox" name="flagged"'+(c.flagged?' checked':'')+'> Cliente moroso / lista negra</label>';
}
function saleContactFields(draft={}){
 const selected=client(draft.savedClient);
 const picker=db.clients.length?field('Cliente guardado',select('savedClient',[
  opt('','Nuevo cliente',draft.savedClient),
  ...agendaClients().map(c=>opt(c.id,[privateValue('name',c.name),privateValue('contact',c.contact)].filter(Boolean).join(' · '),draft.savedClient))
 ]),true):'';
 return picker+contactFields(selected||draft);
}
function normalize(channel,value){
 const v=(value||'').trim();if(!v)return '';
 if(channel==='Telegram'&&/^@[a-zA-Z0-9_]{5,32}$/.test(v))return v;
 const phone=v.replace(/[\s().-]/g,'');
 if(/^519\d{8}$/.test(phone))return '+'+phone;
 if(channel==='WhatsApp'&&preferences.country!=='+51'&&/^\d{7,12}$/.test(phone)){
  const international=preferences.country+phone;
  if(/^\+[1-9]\d{7,14}$/.test(international))return international;
 }
 if(/^9\d{8}$/.test(phone))return '+51'+phone;
 if(/^\+[1-9]\d{7,14}$/.test(phone))return phone;
  throw Error('Escribe el número con código de país, por ejemplo +51…, o un @ válido de Telegram.');
 }
function whatsappPhone(value){
 try{return normalize('WhatsApp',value)}catch{return ''}
}
function saveClient(f,old){
 const contact=normalize(f.channel,f.contact);
 const name=(f.name||'').trim();
 if(!name)throw Error('Escribe el nombre del cliente.');
 if(!old){
  const match=contact&&db.clients.find(c=>c.contact===contact&&c.channel===f.channel);
  if(match)return match;
 }
 const note=f.clientNote!==undefined?String(f.clientNote).trim():(old?.note||'');
 const c={id:old?.id||uid(),name,contact,channel:f.channel,note,flagged:!!f.flagged};
 if(old)Object.assign(old,c);else db.clients.push(c);
 return old||c;
}
function editProvider(id){
 const p=provider(id)||{};
 const saved=providerPaymentEntries(p);
 const drafts=new Map((saved.length?saved:[{}]).map((entry,index)=>[index?'-'+index:'',entry]));
 let nextIndex=drafts.size;
 show(id?'Editar proveedor':'Agregar proveedor','<div class="wide provider-compact">'+
  field('Nombre',input('name',p.name,'text','required'))+field('WhatsApp',input('phone',p.phone,'tel'))+
  field('Plataformas',input('platforms',p.platforms))+
  '<label class="provider-file-control">'+(p.qr?'Cambiar QR':'Subir QR')+
  input('qr','','file','accept="image/png,image/jpeg,image/webp"')+'</label>'+
  '<div class="wide provider-payment-editor"><div class="provider-payment-heading"><strong>Métodos de pago</strong>'+
  '<button type="button" data-add-payment>Agregar método</button></div><div data-provider-payments>'+
  [...drafts].map(([suffix,entry])=>providerPaymentFields(entry,suffix)).join('')+'</div></div>'+
  field('Notas',note(p.note),true)+'</div>','Guardar',async(f,form,submitter)=>{
  const name=f.name.trim();
  if(!name)throw Error('Escribe el nombre del proveedor.');
  const phone=normalize('WhatsApp',f.phone);
  if(submitter)submitter.disabled=true;
  try{
   const entries=[...drafts];
   let qr=p.qr;
   if(f.qr?.size){
    if(f.qr.size>1000000||!['image/png','image/jpeg','image/webp'].includes(f.qr.type))throw Error('Usa un PNG, JPG o WebP de hasta 1 MB.');
    qr=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(f.qr)});
   }
   const payments=[];
   for(const [suffix,entry] of entries){
    const selection=f['paymentMethod'+suffix];
    const paymentCustom=selection==='custom';
    const paymentMethod=paymentCustom?(f['paymentName'+suffix]||'').trim():selection;
    const paymentDetail=(f['paymentDetail'+suffix]||'').trim();
    const file=paymentCustom?f['paymentLogo'+suffix]:null;
    if(!paymentMethod){
     if(paymentDetail||file?.size)throw Error('Elige o escribe el nombre de cada método que tenga datos de pago.');
     continue;
    }
    const paymentLogo=paymentCustom?(file?.size?await platformImage(file,true):f['removePaymentLogo'+suffix]?'':entry.paymentLogo||''):'';
    payments.push({paymentMethod,paymentDetail,paymentCustom,paymentLogo});
   }
   if(!form.isConnected||!$('#modal').open)return;
   const first=payments[0]||{paymentMethod:'',paymentDetail:'',paymentCustom:false,paymentLogo:''};
   Object.assign(p,{id:id||uid(),name,phone,platforms:f.platforms,...first,
    yape:first.paymentMethod==='Yape'?first.paymentDetail:'',payments,note:f.note,qr});
   if(!id)db.providers.push(p);
   close();save();
  }finally{if(submitter)submitter.disabled=false}
 });
 const form=$('#form');
 const list=form.querySelector('[data-provider-payments]');
 if(!list)return;
 function bindPaymentRow(row,entry,suffix){
  const picker=row.querySelector('[name="paymentMethod'+suffix+'"]');
  const custom=row.querySelector('[data-payment-custom]');
  const name=row.querySelector('[name="paymentName'+suffix+'"]');
  const preview=row.querySelector('.payment-method-preview');
  const logoInput=row.querySelector('[name="paymentLogo'+suffix+'"]');
  const removeLogo=row.querySelector('[name="removePaymentLogo'+suffix+'"]');
  let previewVersion=0;
  async function updatePaymentPreview(){
   const version=++previewVersion;
   custom.hidden=picker.value!=='custom';
   const method=custom.hidden?picker.value:name.value.trim();
   let logo=custom.hidden||removeLogo?.checked?'':entry.paymentLogo;
   const file=custom.hidden?null:logoInput.files[0];
   if(file){
    try{logo=await platformImage(file,true)}
    catch(err){if(version===previewVersion&&row.isConnected)notify(err.message)}
   }
   if(version!==previewVersion||!row.isConnected)return;
   const image=paymentImage(method,logo);
   preview.innerHTML=image?image+'<span>'+e(method)+'</span>':'';
  }
  picker.addEventListener('change',updatePaymentPreview);
  name.addEventListener('input',updatePaymentPreview);
  logoInput.addEventListener('change',updatePaymentPreview);
  removeLogo?.addEventListener('change',updatePaymentPreview);
  row.querySelector('[data-remove-payment]').addEventListener('click',()=>{
   drafts.delete(suffix);
   row.remove();
   form.querySelector('[data-add-payment]').focus();
  });
  updatePaymentPreview();
 }
 for(const row of list.children)bindPaymentRow(row,drafts.get(row.dataset.paymentRow),row.dataset.paymentRow);
 form.querySelector('[data-add-payment]').addEventListener('click',()=>{
  const suffix='-'+nextIndex++;
  const entry={};
  drafts.set(suffix,entry);
  list.insertAdjacentHTML('beforeend',providerPaymentFields(entry,suffix));
  const row=list.lastElementChild;
  bindPaymentRow(row,entry,suffix);
  row.querySelector('select,[name="paymentName'+suffix+'"]').focus();
 });
}
const modes=['Cuenta madre','Perfil suelto','Por invitación','Otro servicio'];
const otherKinds=['Perfil','Licencia / clave','Código de activación','Asiento / cupo','Invitación','Acceso completo','Otro'];
const kindPrefix=k=>({'Perfil':'Perfil ','Licencia / clave':'Licencia ','Código de activación':'Código ','Asiento / cupo':'Asiento ','Invitación':'Invitación ','Acceso completo':'Acceso ','Otro':'Ítem '}[k]||'Ítem ');
async function platformImage(file,square=false){
 if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>5000000)throw Error('Usa una imagen PNG, JPG o WebP de hasta 5 MB.');
 let bitmap;
 try{bitmap=await createImageBitmap(file)}catch{throw Error('No se pudo leer la imagen. Selecciona otro archivo.')}
 try{
  const canvas=document.createElement('canvas');
  const scale=Math.min(1,128/Math.max(bitmap.width,bitmap.height));
  const width=Math.max(1,Math.round(bitmap.width*scale)),height=Math.max(1,Math.round(bitmap.height*scale));
  canvas.width=square?128:width;canvas.height=square?128:height;
  canvas.getContext('2d').drawImage(bitmap,(canvas.width-width)/2,(canvas.height-height)/2,width,height);
  return canvas.toDataURL('image/png');
 }finally{bitmap.close()}
}
function editPlatform(oldName){
 const current=platformAppearance(oldName);
 const choices=[...platformChoices].sort((a,b)=>(Boolean(platformLogos[b])-Boolean(platformLogos[a]))||a.localeCompare(b,'es'));
 show(oldName?'Editar plataforma':'Agregar plataforma',
  '<div class="wide platform-name-row"><div class="platform-preview" id="platformPreview">'+platformIcon(oldName)+'</div>'+
  field('Nombre de la plataforma',input('name',oldName,'text','required maxlength="80"'))+'</div>'+
  '<fieldset class="wide platform-gallery"><legend>Elige una imagen o logo</legend><div class="logo-filters"><input type="search" id="logoSearch" placeholder="Buscar un servicio" aria-label="Buscar logo">'+select('logoCategory',[opt('','Todas'),...logoCategories.map(c=>opt(c,c))])+'</div><div class="logo-choices">'+
  ['',...choices].map(p=>'<label class="logo-choice" data-logo-name="'+e(p)+'"><input type="radio" name="preset" value="'+e(p)+'"'+((current.preset||'')===p?' checked':'')+'>'+platformIcon(p||oldName,{preset:p})+'<span>'+e(p||'Automático')+'</span></label>').join('')+'</div></fieldset>'+
  field('Subir tu propia imagen',input('image','','file','accept="image/png,image/jpeg,image/webp" aria-describedby="platform-image-help"')+
   '<small id="platform-image-help">128 × 128 px recomendado · PNG transparente, JPG o WebP · Máx. 5 MB</small>',true)+
  (current.image?'<label class="wide platform-reset"><input type="checkbox" name="removeImage">Quitar imagen actual</label>':''),'Guardar',async f=>{
  const name=f.name.trim();
  if(!name)throw Error('Escribe el nombre de la plataforma.');
  if(catalogPlatforms().some(x=>x!==oldName&&x.toLocaleLowerCase('es')===name.toLocaleLowerCase('es')))throw Error('Esa plataforma ya está registrada.');
  const image=f.image?.size?await platformImage(f.image):f.removeImage?'':current.image;
  db.platformIcons=[...(db.platformIcons||[]).filter(x=>x.name!==oldName),{name,preset:f.preset,image}];
  const restored=(db.hiddenPlatforms||[]).find(x=>x.toLocaleLowerCase('es')===name.toLocaleLowerCase('es'));
  db.hiddenPlatforms=(db.hiddenPlatforms||[]).filter(x=>x!==restored);
  db.platforms=[...(db.platforms||[]).filter(x=>x!==oldName),name];
  if(restored&&restored!==name)db.accounts.filter(a=>a.service===restored).forEach(a=>{a.service=name});
  if(oldName)db.accounts.filter(a=>a.service===oldName).forEach(a=>{a.service=name});
  close();save();
 });
 const preview=$('#platformPreview');
 let previewVersion=0;
 if(preview)$('#form').addEventListener('input',async ev=>{
  const form=ev.currentTarget;
  if(ev.target.id==='logoSearch'||ev.target.name==='logoCategory'){
   const query=logoSearch(form.querySelector('#logoSearch').value);
   const category=form.elements.logoCategory.value;
   for(const tile of form.querySelectorAll('.logo-choice')){
    const name=tile.dataset.logoName;
    const group=platformCategories[name]||'Cine y series';
    tile.hidden=Boolean(name&&(!logoSearch(name).includes(query)||(category&&group!==category)));
   }
   return;
  }
  if(ev.target.name==='preset'&&!oldName&&!form.elements.name.value.trim())form.elements.name.value=ev.target.value;
  const version=++previewVersion;
  const file=form.elements.image?.files[0];
  let image=form.elements.removeImage?.checked?'':current.image;
  if(file){
   try{image=await platformImage(file)}catch(err){if(version===previewVersion)notify(err.message)}
  }
  if(version===previewVersion)preview.innerHTML=platformIcon(form.elements.name.value,{preset:form.elements.preset.value,image});
 });
}
function newAccount(){show('Agregar a Servicios',field('Modalidad',select('mode',modes.map(x=>opt(x,accountModeLabel(x)))),true),'Continuar',f=>accountForm(null,f.mode))}
function retainedSlots(current,count){
 const slots=[...current];
 for(let i=slots.length-1;i>=0&&slots.length>count;i--){
  if(!slots[i].sale)slots.splice(i,1);
 }
 return slots;
}
function prepareProfiles(current,count,limit){
 const editor=$('#profileEditor');
 if(!editor)return;
 const drafts=new Map();
 function renderProfiles(){
  for(const field of editor.querySelectorAll('input'))drafts.set(field.name,field.value);
  const n=Number(count?.value||limit);
  if(!Number.isInteger(n)||n<1||n>100)return;
  const slots=retainedSlots(current,n);
  editor.innerHTML=Array.from({length:n},(_,i)=>{
   const s=slots[i];
   const key=s?.id||'new-'+i;
   const name='profileName-'+key,pin='profilePin-'+key;
   return '<div class="profile-fields"><small>Perfil '+(i+1)+(s?.sale?' · Asignado':'')+'</small>'+
    field('Nombre del perfil',input(name,drafts.get(name)??s?.name??'','text','placeholder="Nombre opcional"'))+
    field('PIN',input(pin,drafts.get(pin)??s?.pin??'','text','inputmode="numeric" placeholder="Opcional"'))+'</div>';
  }).join('');
 }
 count?.addEventListener('input',renderProfiles);
 renderProfiles();
}
function accountSales(a){
 return db.sales.filter(v=>v.account===a.id&&!v.closed);
}
function accountHasHistory(a){
 return db.sales.some(v=>v.account===a.id)||db.expenses.some(x=>x.account===a.id)||(a.activity||[]).length>0;
}
function reviewAccountRemoval(a){
 if(!a||a.archived)return;
 const members=accountSales(a);
 const back=btn('Volver a editar','editAccount',a.id);
 if(members.length){
  const rows=members.map(v=>'<li><div class="row"><strong>'+e(privateValue('name',client(v.client)?.name||'Cliente'))+
   '</strong>'+btn('Trasladar','moveMembership',v.id)+btn('Editar membresía','editSale',v.id)+'</div></li>').join('');
  show('Membresías de '+a.service,'<p class="wide">Puedes trasladar cada membresía ahora o retirar la cuenta conservando a sus clientes para reasignarlos después.</p><ul class="wide">'+rows+'</ul>',null,null,
   back+btn('Retirar y conservar clientes','archiveWithMembers',a.id,'','danger'));
  return;
 }
 const archive=accountHasHistory(a);
 const label=archive?'Archivar cuenta':'Eliminar definitivamente';
 show(label,'<p class="wide">'+e(a.service)+' · '+e(privateValue('email',a.email)||accountModeLabel(a.mode,a.kindCustom||a.kind))+'</p>'+
  '<p class="wide">'+(archive?'Se conservarán las ventas, cobros, pagos y el historial. Puedes restaurarla desde Servicios → Archivadas.':'La cuenta se borrará del panel. Esta acción es definitiva.')+'</p>',
  null,null,back+btn(label,'confirmAccountRemoval',a.id,'','danger'));
}
function transferMembership(v){
 if(!v||v.closed)return;
 const origin=account(v.account);
 const originSlot=slot(origin,v.slot);
 const destinations=free().filter(([a])=>a!==origin&&a.service===origin.service&&a.mode===origin.mode);
 const back=btn('Volver a la cuenta','reviewAccountRemoval',origin.id);
 if(!destinations.length){
  show('Trasladar membresía','<p class="wide">Necesitas un cupo libre en otra cuenta de la misma plataforma y modalidad.</p>',null,null,back);
  return;
 }
 const options=destinations.map(([a,s],i)=>opt(String(i),
  (privateValue('email',a.email)||a.service+' '+(i+1))+' · '+privateValue('profile',s.name)));
 show('Trasladar membresía',field('Cuenta y cupo de destino',select('destination',options),true),'Trasladar',f=>{
  const [target,targetSlot]=destinations[Number(f.destination)]||[];
  if(!target||account(target.id)!==target||!slotInStock(target,targetSlot)||
   v.closed||v.account!==origin.id||originSlot?.sale!==v.id||
   slot(target,targetSlot.id)!==targetSlot)throw Error('Ese cupo ya no está disponible para el traslado.');
  originSlot.sale=null;
  targetSlot.sale=v.id;
  v.account=target.id;
  v.slot=targetSlot.id;
  if(target.mode==='Por invitación')v.invited=false;
  const name=client(v.client)?.name||'Cliente';
  recordAccountActivity(origin,'Membresía de '+name+' trasladada a otra cuenta');
  recordAccountActivity(target,'Membresía de '+name+' recibida desde otra cuenta');
  save();
  reviewAccountRemoval(origin);
  notify('Membresía trasladada.');
 },back);
}
function accountForm(id,mode){
 const a=account(id); mode=a?.mode||mode;
 const available=catalogPlatforms().filter(name=>name!==a?.service);
 if(a)available.push(a.service);
 if(!available.length){show('Agregar plataforma','<p class="wide">Registra una plataforma para poder crear una cuenta.</p>',null,null,btn('Ir a Plataforma','page','Plataforma','','primary'));return}
 const selected=a?.service||platform;
 show((id?'Editar ':'Agregar ')+accountModeLabel(mode),field('Plataforma','<select name="service" required>'+[opt('','Seleccionar plataforma',selected),...available.map(x=>opt(x,x,selected))].join('')+'</select>')+
 field('Proveedor',select('provider',[opt('','Sin asignar',a?.provider),...db.providers.filter(p=>!p.archived||p.id===a?.provider).map(p=>opt(p.id,p.name,a?.provider))]))+
 field('Correo o usuario',input('email',a?.email))+field('Contraseña',input('pass',a?.pass,'password'))+
 field('Obs',input('obs',a?.obs),true)+
 field('Costo de la cuenta',input('cost',a?.cost??0,'number',positive))+currencyField(a?.currency||preferences.currency)+
 field('Precio sugerido',input('suggested',a?.suggested,'number','min="0" step="0.01"'))+
 (mode==='Otro servicio'?field('¿Qué incluye este servicio?',select('kind',otherKinds.map(x=>opt(x,x,a?.kind||'Perfil'))))+field('Nombre personalizado (opcional)',input('kindCustom',a?.kindCustom||'','text','maxlength="40" placeholder="Ej: Pantalla, Licencia anual"')):'')+
 (mode!=='Perfil suelto'?field(mode==='Por invitación'?'Cantidad de invitaciones':mode==='Otro servicio'?'Cantidad de ítems':'Cantidad de perfiles',input('count',a?.slots.length??5,'number','min="1" max="100" required')):'')+
 (mode!=='Por invitación'?'<details class="wide profile-settings"><summary>'+(mode==='Otro servicio'?'Nombres y PIN de los ítems':'Nombres y PIN de los perfiles')+'</summary><div id="profileEditor"></div></details>':'')+
 period(a?.expires||future(30))+
 (a?'<div class="wide row account-management">'+
   (a.archived?btn('Restaurar cuenta','restoreAccount',a.id):
    btn(a.stockPaused?'Volver al stock':'Quitar stock','toggleAccountStock',a.id)+
    btn(a.mode==='Cuenta madre'?'Eliminar cuenta completa':'Retirar cuenta','reviewAccountRemoval',a.id,'','danger'))+'</div>':''),
 id?'Guardar cuenta':'Crear cuenta',f=>{
 if(!available.includes(f.service))throw Error('Selecciona una plataforma registrada.');
 const n=mode==='Perfil suelto'?1:Number(f.count);
 const data={service:f.service.trim(),mode,email:f.email,pass:f.pass,obs:f.obs,cost:+f.cost,currency:f.currency,suggested:f.suggested===''?null:+f.suggested,provider:f.provider,expires:end(f.date)};
 if(mode==='Otro servicio'){data.kind=f.kind||'Perfil';data.kindCustom=(f.kindCustom||'').trim()}
 const current=a?.slots||[];
 const occupied=current.filter(s=>s.sale).length;
 if(!Number.isInteger(n)||n<Math.max(1,occupied)||n>100)throw Error('La cantidad debe estar entre '+Math.max(1,occupied)+' y 100. Los cupos ocupados se conservan.');
 const profilesBefore=new Map(current.map(s=>[s.id,{name:s.name,pin:s.pin}]));
 const slots=retainedSlots(current,n);
 if(mode!=='Por invitación'){
  for(const s of slots){
   const name=f['profileName-'+s.id]?.trim();
   if(name)s.name=name;
   const pin=f['profilePin-'+s.id];
   if(pin!==undefined)s.pin=pin.trim();
  }
 }
 const prefix=mode==='Otro servicio'?((f.kindCustom||'').trim()?f.kindCustom.trim()+' ':kindPrefix(f.kind)):mode==='Por invitación'?'Invitación ':'Acceso ';
 const names=new Set(slots.map(s=>s.name));
 let number=1;
 while(slots.length<n){
  const key='new-'+slots.length;
  let name=f['profileName-'+key]?.trim()||'';
  if(!name){
   do{name=prefix+String(number++).padStart(2,'0')}while(names.has(name));
  }
  names.add(name);
  slots.push({id:uid(),name,pin:f['profilePin-'+key]?.trim()||''});
 }
 const result=a||{id:uid()};
 if(a&&data.expires!==a.expires)recordAccountActivity(a,'Vigencia modificada de '+dateText(a.expires)+' a '+dateText(data.expires));
 if(a&&slots.length!==current.length)recordAccountActivity(a,'Cantidad de cupos modificada de '+current.length+' a '+slots.length);
 if(a&&(data.obs||'')!==(a.obs||''))recordAccountActivity(a,'Obs actualizada');
 const changed=slots.filter(s=>{
  const old=profilesBefore.get(s.id);
  return old&&(s.name!==old.name||s.pin!==old.pin);
 }).length;
 if(a&&changed)recordAccountActivity(a,changed===1?'Datos de un perfil actualizados':'Datos de '+changed+' perfiles actualizados');
  Object.assign(result,data,{slots});
  if(!a){
   db.accounts.push(result);
   if(result.cost>0)db.expenses.push({account:result.id,provider:result.provider,currency:result.currency,amount:result.cost,date:Date.now(),expires:result.expires});
  }
  close();save();
 if(!a&&mode==='Perfil suelto'&&result.expires>Date.now())show('Perfil suelto creado','<p class="wide">El perfil está disponible en Stock.</p>',null,null,btn('Vender ahora','sell',result.id,result.slots[0].id,'primary'));
 });
 prepareProfiles(a?.slots||[],document.querySelector("#form").elements?.namedItem('count'),1);
}
const group=(title,fields,columns=2)=>'<fieldset class="wide sale-group sale-columns-'+columns+'"><legend>'+title+'</legend>'+fields+'</fieldset>';
function sellComboDialog(firstAccount,firstSlot,customerDraft){
 const options=free();
 if(options.length<2){notify('Necesitas al menos 2 cupos libres para armar un combo.');return}
 const slotKey=(a,s)=>'slot-'+a.id+'-'+s.id;
 const dateKey=(a,s)=>'date-'+slotKey(a,s);
 const list=options.map(([a,s])=>{
  const selected=a.id===firstAccount&&s.id===firstSlot;
  return '<div class="wide sale-group"><label class="platform-reset"><input type="checkbox" name="'+e(slotKey(a,s))+'"'+(selected?' checked':'')+'> '+e(a.service)+' · '+e(s.name)+'</label>'+
   '<div data-combo-date'+(selected?'':' hidden')+'>'+field('Vencimiento de este cupo',input(dateKey(a,s),selected?customerDraft?.date:'','date',selected?'':'disabled'),true)+'</div></div>';
 }).join('');
 show('Vender combo','<fieldset class="wide sale-group"><legend>Cupos incluidos (elige 2 o más)</legend><div class="wide" style="max-height:220px;overflow:auto">'+list+'</div></fieldset>'+
  (options.some(([a])=>a.mode==='Por invitación')?field('Correo del cliente para los cupos por invitación',input('inviteEmail',customerDraft?.inviteEmail,'email'),true):'')+
  group('Cliente',saleContactFields(customerDraft&&{...customerDraft,note:customerDraft.clientNote}),3)+
  group('Pago',field('Precio total del combo',input('price','','number',positive))+currencyField(preferences.currency)+field('Pago recibido',input('paid',0,'number',positive)))+
  group('Vencimiento general',period(future(preferences.membershipDays)))+
  '<small class="wide">Cada cupo sin fecha propia usará el vencimiento general.</small>',
  'Vender combo',f=>{
  const chosen=options.filter(([a,s])=>f[slotKey(a,s)]==='on');
  if(chosen.length<2)throw Error('Selecciona al menos 2 cupos para el combo.');
   if(chosen.some(([a,s])=>!slotInStock(a,s)||account(a.id)!==a))throw Error('Uno de los cupos elegidos ya no está disponible.');
   const inviteEmail=f.inviteEmail?.trim();
   if(chosen.some(([a])=>a.mode==='Por invitación')&&!inviteEmail)throw Error('Ingresa el correo para enviar las invitaciones.');
  const price=+f.price,paid=+f.paid;
  const contact=normalize(f.channel,f.contact);
  if(!f.name.trim())throw Error('Escribe el nombre del cliente.');
  const expirations=chosen.map(([a,s])=>end(f[dateKey(a,s)]||f.date));
  if(expirations.some(date=>!Number.isFinite(date)))throw Error('Revisa las fechas de vencimiento.');
   const customer=client(f.savedClient)||saveClient({...f,contact});
  const comboId=uid();
  const n=chosen.length;
  const base=Math.floor(price/n*100)/100;
  let assigned=0;
  const prices=chosen.map((_,i)=>{
   if(i<n-1){assigned+=base;return base}
   return Math.round((price-assigned)*100)/100;
  });
  let paidLeft=Math.round(paid*100)/100;
  chosen.forEach(([a,s],i)=>{
   const portion=prices[i];
   const record={id:uid(),account:a.id,slot:s.id,client:customer.id,price:portion,currency:f.currency,expires:expirations[i],created:Date.now(),note:'',comboId};
    if(a.mode==='Por invitación')record.inviteEmail=inviteEmail;
   db.sales.push(record);s.sale=record.id;
   recordAccountActivity(a,'Cupo '+s.name+' asignado a '+customer.name+' (combo)');
   const portionPaid=i===n-1?paidLeft:Math.min(portion,paidLeft);
   if(portionPaid>0){db.receipts.push({sale:record.id,amount:portionPaid,currency:f.currency,date:Date.now()});paidLeft=Math.round((paidLeft-portionPaid)*100)/100}
  });
  close();save();
  notify('Combo vendido: '+n+' cupos asignados a '+customer.name+'.');
 });
 const form=$('#form');
 for(const [a,s] of options){
  const checkbox=form.elements[slotKey(a,s)];
  const date=form.elements[dateKey(a,s)];
  checkbox.addEventListener('change',()=>{
   date.disabled=!checkbox.checked;
   date.closest('[data-combo-date]').hidden=!checkbox.checked;
  });
 }
}
function saleForm(a,s,v){
 if(!v&&(!a||!s||!slotInStock(a,s)||account(a.id)!==a))throw Error('Este cupo ya no está disponible.');
 const c=(v&&client(v.client))||{};
 const archived=!!a.archived;
 const invitation=a.mode==='Por invitación';
 const expiry=v?.expires||future(preferences.membershipDays);
 const destinations=v&&!v.closed?free().filter(([target])=>target.service===a.service&&target.mode===a.mode):[];
 const stock=v&&!v.closed
  ?field(archived?'Asignar perfil disponible':'Perfil libre de stock',select('stockDestination',[opt('',archived?'Pendiente de asignar':'Conservar perfil actual'),
   ...destinations.map(([target,cupo],i)=>opt(String(i),
    (privateValue('email',target.email)||target.service)+' · '+privateValue('profile',cupo.name)+' · Vence '+displayDate(target.expires)))]),true)+
   (destinations.length?'':'<small class="wide">No hay perfiles libres de este servicio y modalidad.</small>')
  :'';
 const profile=invitation
  ? field('Correo para la invitación',input('inviteEmail',v?.inviteEmail,'email','required'),true)
  : archived?'':field('Perfil para WhatsApp (opcional)',input('profile',v?(v.accessProfile??s.name):'','text','placeholder="Dejar vacío para omitir"'))+field('PIN',input('pin',archived?'':s.pin));
 const payment=field('Precio acordado',input('price',v?.price??a.suggested??0,'number',positive))+currencyField(v?.currency||preferences.currency)+field('Pago recibido',input('paid',0,'number',positive));
 const body='<p class="wide sale-context"><strong>'+e(a.service)+'</strong> · '+(archived?'Pendiente de reasignar':e(s.name))+(a.down&&!archived?' · <span class="badge bad">Cuenta caída</span>':'')+'</p>'+
  group('Cliente',v?contactFields(c):saleContactFields(),3)+group(invitation?'Invitación':'Perfil',stock+profile)+group('Pago',payment,'pay')+
  group('Vencimiento',period(expiry))+
  '<details class="wide sale-note"'+(v?.note?' open':'')+'><summary>Nota de la membresía</summary>'+field('Nota',note(v?.note))+'</details>';
 const buttons=(v?btn('Liberar perfil','release',v.id,'','danger'):btn('Agregar más cuentas','sellCombo',a.id,s.id))+'<button type="submit" value="save">Solo guardar</button>';
 show(v?'Editar membresía':'Vender',body,v?'Guardar y notificar':'Vender y notificar',(f,form,submitter)=>{
 const price=+f.price,paid=+f.paid,expires=end(f.date);
 const moving=!!f.stockDestination;
 const [target,targetSlot]=moving?(destinations[Number(f.stockDestination)]||[]):[a,s];
 if(moving&&(!v||v.closed||v.account!==a.id||v.slot!==s.id||s.sale!==v.id||
  !target||account(target.id)!==target||slot(target,targetSlot.id)!==targetSlot||!slotInStock(target,targetSlot)||
  target.service!==a.service||target.mode!==a.mode))throw Error('Ese perfil ya no está disponible. Abre la edición nuevamente.');
 const already=v?settled(v):0;
 if(already&&v.currency!==f.currency)throw Error('La moneda no se puede cambiar después de registrar un pago.');
 const contact=normalize(f.channel,f.contact);if(!f.name.trim())throw Error('Escribe el nombre del cliente.');
 if(!v&&(!a||!s||!slotInStock(a,s)||account(a.id)!==a))throw Error('El cupo ya no está disponible.');
 const selected=client(f.savedClient)||client(v?.client);
 const customer=saveClient({...f,contact},selected);
 const record=v||{id:uid(),account:a.id,slot:s.id,created:Date.now()};
 const emailChanged=invitation&&v&&f.inviteEmail!==v.inviteEmail;
 Object.assign(record,{client:customer.id,price,currency:f.currency,expires,note:f.note,inviteEmail:f.inviteEmail});
 if(moving){
  s.sale=null;
  targetSlot.sale=record.id;
  record.account=target.id;
  record.slot=targetSlot.id;
  if(invitation)record.invited=false;
  else record.accessProfile=targetSlot.name;
  recordAccountActivity(a,'Membresía de '+customer.name+' trasladada desde '+s.name);
  recordAccountActivity(target,'Membresía de '+customer.name+' trasladada a '+targetSlot.name);
 }else if(emailChanged){record.invited=false;recordAccountActivity(a,'Correo de invitación cambiado: queda pendiente de enviar')}
 if(!invitation&&!moving){
  const accessProfile=(f.profile||'').trim();
  const profile=accessProfile||s.name;
  record.accessProfile=accessProfile;
  if(v&&(profile!==s.name||f.pin!==s.pin))recordAccountActivity(a,'Datos del perfil '+s.name+' actualizados');
  s.name=profile;s.pin=f.pin;
 }
 if(!v){
  db.sales.push(record);s.sale=record.id;
  recordAccountActivity(a,'Cupo '+s.name+' asignado a '+customer.name);
 }
 if(paid)db.receipts.push({sale:record.id,amount:paid,currency:f.currency,date:Date.now()});
 close();save();
 if(submitter?.value!=='save'&&(moving?target:a).down)notify('Cambios guardados. Elige un perfil de stock para enviar los datos nuevos.');
 else if(submitter?.value!=='save'&&!invitation)message(record,'access');
 else if(submitter?.value!=='save'&&invitation)notify('Membresía guardada. Confirma el envío de la invitación desde Clientes.');
 },buttons);
 const form=$('#form');
 form.elements.stockDestination?.addEventListener('change',event=>{
  const moving=!!event.target.value;
  for(const name of ['profile','pin']){
   if(form.elements[name])form.elements[name].disabled=moving;
  }
 });
}
function renew(v){
 const a=account(v.account);
 if(a?.archived){notify('Asigna primero un perfil disponible a esta membresía.');return}
 const suggested=end(dateAfter(Math.max(Date.now(),v.expires),30));
 show('Renovar membresía','<p class="wide">'+e(client(v.client).name)+' · Vence '+dateText(v.expires)+'</p>'+field('Precio de renovación',input('price',v.price,'number',positive))+field('Pago recibido ahora',input('paid',0,'number',positive))+period(suggested),client(v.client).channel==='Telegram'?'Guardar y preparar mensaje':'Guardar y abrir WhatsApp',f=>{
 const expires=end(f.date);if(expires<=v.expires||expires<=Date.now())throw Error('El nuevo vencimiento debe ser posterior al actual y a hoy.');

 const start=v.expires>Date.now()?v.expires+1:Date.now();
 v.closed=Date.now();
 const next={...v,id:uid(),closed:null,created:Date.now(),start,expires,price:+f.price};
 const assigned=slot(a,v.slot);
 db.sales.push(next);assigned.sale=next.id;
 recordAccountActivity(a,'Membresía de '+client(v.client).name+' renovada hasta '+dateText(expires));
 if(+f.paid)db.receipts.push({sale:next.id,amount:+f.paid,currency:v.currency,date:Date.now()});
 close();save();message(next,'renew');
 });
}
function collect(v){
 show('Registrar cobro','<p class="wide">'+e(client(v.client).name)+' · Saldo '+money(due(v),v.currency)+'</p>'+field('Importe recibido',input('amount',due(v),'number','min="0.01" step="0.01" required')),'Guardar cobro',f=>{
  const amount=+f.amount;
  if(!Number.isFinite(amount)||amount<=0)throw Error('El importe debe ser mayor a cero.');
  db.receipts.push({sale:v.id,amount,currency:v.currency,date:Date.now()});
  close();save();
 });
}
function renewalTracker(a){
 const lastPayment=db.expenses.filter(x=>x.account===a.id).reduce((latest,x)=>Math.max(latest,x.date),0);
 const p=provider(a.provider);
 const providerPhone=p?.phone;
 const chatPhone=whatsappPhone(providerPhone);
 const actions=(providerPhone?btn('Renovar','requestProviderRenewal',a.id):'')+(chatPhone?whatsappContactIcon(chatPhone):'')+(p?providerPaymentBadges(p):'');
 if(!actions&&!lastPayment)return '';
 return '<div class="renewal-tracker">'+
  (actions?'<div class="renewal-line"><div class="renewal-tools">'+actions+'</div></div>':'')+
  (lastPayment?'<small class="renewal-payment">Último pago · '+displayDate(lastPayment)+'</small>':'')+'</div>';
}
function requestProviderRenewal(a){
 const p=provider(a.provider);
 if(!p?.phone){notify('Agrega el WhatsApp del proveedor para solicitar la renovación.');return}
 const phone=normalize('WhatsApp',p.phone);
 const text=formatTemplate(preferences.templates.renewal,{
  proveedor:p.name,plataforma:a.service,correo:a.email||'Sin registrar',
  clave:a.pass||'Sin registrar',vencimiento:dateText(a.expires)
 });
 openWhatsAppMessage(phone,text);
}
function pay(a){
 const p=provider(a.provider);
 show('Registrar pago y renovar', '<p class="wide">'+e(a.service)+' · '+e(p?.name||'Sin proveedor')+' · Vigencia actual '+dateText(a.expires)+'</p>'+
 field('Importe pagado',input('amount',a.cost,'number',positive))+currencyField(a.currency)+field('Fecha de pago',input('paidDate',dateLocal(Date.now()),'date','required'))+period(end(dateAfter(Math.max(Date.now(),a.expires),30)))+
 (p?.qr?'<img class="qr wide" src="'+e(p.qr)+'" alt="QR del proveedor">':'')+
 (p&&providerPaymentEntries(p).length?'<div class="wide row">'+providerPaymentBadges(p)+'</div>':''),'Guardar y avisar',f=>{
 const expires=end(f.date);if(expires<=a.expires||expires<=Date.now())throw Error('Indica un nuevo vencimiento posterior al actual y a hoy.');
 const date=end(f.paidDate);if(dateLocal(date)>dateLocal(Date.now()))throw Error('La fecha de pago no puede ser futura.');
 db.expenses.push({account:a.id,provider:a.provider,currency:f.currency,amount:+f.amount,date,expires});
 delete a.renewalRequest;
 a.cost=+f.amount;a.currency=f.currency;a.expires=expires;close();save();
  const phone=whatsappPhone(p?.phone);
  if(!phone){
  notify('Pago guardado. Agrega el WhatsApp del proveedor para poder notificarlo.');
  return;
 }
 const text=formatTemplate(preferences.templates.payment,{
  proveedor:p.name,plataforma:a.service,correo:a.email||'Sin registrar',
  importe:money(+f.amount,f.currency),fecha_pago:dateText(date),vencimiento:dateText(expires)
 });
  openWhatsAppMessage(phone,text);
 });
}
function message(v,kind){
 const a=account(v.account),s=slot(a,v.slot),c=client(v.client),d=days(v.expires),date=dateText(v.expires);
 if(a?.archived&&kind==='access'){notify('Asigna primero un perfil disponible para enviar los datos de acceso.');return}
 const values={
  cliente:c.name,plataforma:a.service,perfil:s.name,vencimiento:date,
  correo:a.email||'Sin usuario',clave:a.pass||'Sin clave',pin:s.pin||'Sin PIN',
  correo_invitacion:v.inviteEmail||'Sin correo'
 };
 let key='access';
 if(kind==='charge'){
  key='charge';
  values.correo=a.mode==='Por invitación'?(v.inviteEmail||'Sin correo'):a.email||'Sin usuario';
  values.perfil=a.mode==='Por invitación'?'':(v.accessProfile??s.name);
  values.periodo=v.start?'del '+dateText(v.start)+' al '+date:'hasta el '+date;
  values.datos_pago=chargePaymentText(preferences);
  values.aviso=v.expires<=Date.now()?'venció el '+date:d===0?'vence hoy ('+date+')':'vence el '+date+' ('+d+' '+(d===1?'día restante':'días restantes')+')';
  values.saldo=due(v)>0?'*Saldo pendiente:* '+money(due(v),v.currency):'*Valor de referencia para renovar:* '+money(v.price,v.currency);
 }else if(kind==='renew')key='clientRenewal';
 else if(a.mode==='Por invitación'){
  if(!v.invited){notify('Confirma primero que enviaste la invitación.');return}
  key='invitation';
 }
 let template=preferences.templates[key];
 if(key==='access'){
  values.perfil=v.accessProfile??s.name;
  values.pin=s.pin||'';
  const omitProfile=!String(values.perfil||'').trim();
  const omitPin=!String(values.pin).trim();
  if(omitProfile)values.perfil='';
  if(omitPin)values.pin='';
  if(omitProfile&&omitPin&&template===messageTemplates.access.text){
   template='*Correo/Usuario:* {correo}\n*Clave:* {clave}';
  }else{
   template=template.split('\n').filter(line=>{
    const tokens=[...line.matchAll(/\{([a-z_]+)\}/g)].map(match=>match[1]);
    return !tokens.length||!tokens.every(token=>(omitProfile&&token==='perfil')||(omitPin&&token==='pin'));
   }).join('\n');
  }
 }
 const text=formatTemplate(template,values).replace(/\n[\t ]*\n(?:[\t ]*\n)+/g,'\n\n');
 let url='';
 if(c.channel==='WhatsApp'){
   const phone=whatsappPhone(c.contact);
   if(!phone){notify('Registra un WhatsApp válido: 9 dígitos o un número con código de país.');return}
   openWhatsAppMessage(phone,text);
  return;
 }
 if(c.contact&&c.channel==='Telegram')url='https://t.me/'+(c.contact.startsWith('@')?c.contact.slice(1):c.contact);
 show('Vista previa del mensaje','<div class="wide"><p>'+e(c.name)+' · '+e(c.contact||'Sin contacto registrado')+'</p><pre>'+e(text)+'</pre>'+(c.channel==='Telegram'?'<small>Copia el mensaje y pégalo en el chat de Telegram.</small>':'')+'</div>',null,null,btn('Copiar mensaje','copy',text)+(url?btn('Abrir '+c.channel,'openLink',url,'','primary'):''),false);
}
async function copy(value){
 if(!value){notify('Campo vacío.');return}
 try{await navigator.clipboard.writeText(value)}catch{const t=document.createElement('textarea');t.value=value;($('#modal').open?$('#modal'):document.body).append(t);t.select();const ok=document.execCommand('copy');t.remove();if(!ok)throw Error('El navegador no permitió copiar.')}
 notify('Copiado');
}
function setMobileMenu(open){
 const toggle=$('#mobileMenu');
 if(!toggle)return;
 toggle.setAttribute('aria-expanded',String(open));
 toggle.setAttribute('aria-label',open?'Cerrar menú':'Abrir menú');
 document.body?.classList.toggle('mobile-menu-open',open);
}
document.addEventListener('keydown',ev=>{
 if(window.kenAuth?.isLocked)return;
 if(ev.key==='Escape'){
  const menu=document.querySelector('.platform-tile-menu[open]');
  if(menu){menu.open=false;menu.querySelector('summary').focus();return}
 }
 const toggle=$('#mobileMenu');
 if(ev.key==='Escape'&&toggle?.getAttribute('aria-expanded')==='true'){
  setMobileMenu(false);toggle.focus();
 }
});
document.addEventListener('click',ev=>{
 if(window.kenAuth?.isLocked)return;
 const platformMenuSummary=ev.target.closest('.platform-tile-menu > summary');
 document.querySelectorAll('.platform-tile-menu[open]').forEach(menu=>{
  if(menu!==platformMenuSummary?.parentElement)menu.open=false;
 });
 if(!ev.target.closest('aside'))setMobileMenu(false);
 const b=ev.target.closest('[data-action]');if(!b)return;
 const {action,id,extra}=b.dataset;
 try{switch(action){
 case 'retryLoad':location.reload();break;
 case 'mobileMenu':setMobileMenu(true);$('.drawer-close').focus();break;
 case 'closeMobileMenu':setMobileMenu(false);$('#mobileMenu').focus();break;
 case 'logout':window.kenAuth?.logout();break;
 case 'page':setMobileMenu(false);if($('#modal').open)close();navigatePage(id);break;
 case 'platform':platform=id;render();break;
 case 'openPlatformAccounts':
   serviceView='Cuentas';platform=id;navigatePage('Servicios',{reset:false});break;
 case 'openAgendaMembership':{
  openAgendaMembership(id).catch(error=>{console.error(error);notify('No se pudo abrir la membresía.')});
  break;
 }
 case 'serviceView':serviceView=id;platform='';render();break;
 case 'clientView':clientView=id;render();break;
 case 'dashboardRankingView':dashboardRankingView=id;render();break;
 case 'cashChartPeriod':
  if(Object.hasOwn(cashChartPeriods,id)){
   cashChartPeriod=id;
   render();
   $(`[data-action="cashChartPeriod"][data-id="${id}"]`)?.focus({preventScroll:true});
  }
  break;
 case 'calendarMonth':shiftCalendarMonth(+id);render();break;
 case 'calendarDay':calendarDay=id;render();break;
 case 'clientFilter':clientFilter=id;if(typeof refreshClientResults==='function')refreshClientResults();document.getElementById('clientFilter-'+clientFilterOptions().findIndex(o=>o[0]===id))?.focus();break;
 case 'toggleOnlyFlagged':onlyFlagged=!onlyFlagged;render();break;
 case 'close':close();break;
 case 'toggleTheme':
   try{savePreferences({...preferences,theme:preferences.theme==='dark'?'light':'dark'})}
   catch{notify('No se pudo guardar el tema en este navegador.')}
   break;
 case 'togglePrivacy':
   const hiddenFields=b.id==='headerPrivacy'&&!preferences.privacyActive?
    [...new Set([...preferences.hiddenFields,'email','password','pin','contact'])]:preferences.hiddenFields;
   if(!preferences.privacyActive&&!hiddenFields.length){notify('Selecciona qué ocultar en Configuración → Privacidad.');break}
   if($('#modal')?.open)close();
   term='';
   try{savePreferences({...preferences,hiddenFields,privacyActive:!preferences.privacyActive})}
   catch{notify('No se pudo cambiar la privacidad en este navegador.')}
   break;
 case 'backupMenu':
   if($('#mobileMenu')?.getAttribute('aria-expanded')==='true'){setMobileMenu(false);$('#mobileMenu').focus()}
   backupMenu();break;
 case 'installApp':window.streamDeskPwa?.install(id).catch(()=>notify('El navegador no pudo abrir la instalación.'));break;
 case 'loadDemo':if(confirm('¿Cargar datos de ejemplo? Se reemplazará lo que tengas ahora en el panel.')){db=demoDatabase();save();notify('Datos de ejemplo cargados.')}break;
 case 'exportBackup':exportBackupDialog();break;
 case 'restoreBackup':restoreBackupDialog();break;
 case 'exportExcel':exportStreamDeskExcel(b);break;
 case 'testWhatsAppTemplate':{
  const template=b.closest('.settings-template');
  const preview=template.querySelector('[data-template-preview]');
  const showPreview=preview.hidden;
  if(showPreview)updateTemplatePreview(template.querySelector('[data-template]'));
  preview.hidden=!showPreview;
  b.setAttribute('aria-expanded',String(showPreview));
  b.textContent=showPreview?'Ocultar prueba':'Probar mensaje';
  break;
 }
 case 'setResetKey':setResetKeyDialog();break;
 case 'resetData':resetDataDialog();break;
 case 'copy':copy(id).catch(err=>notify(err.message));break;
 case 'openLink':window.open(id,'_blank','noopener,noreferrer');break;
 case 'duration':$('#form').elements.duration.value=id;$('#form').elements.duration.dataset.year=id==='365'?'yes':'no';setDuration(+id);break;
 case 'editProvider':editProvider(id);break;
 case 'editPlatform':editPlatform(id);break;
 case 'removePlatform':removePlatform(id);break;
 case 'archiveProvider':if(confirm('¿Quitar este proveedor de la lista? Se conservarán las cuentas y pagos vinculados.')){provider(id).archived=true;save()}break;
 case 'newAccount':newAccount();break;
 case 'sellCombo':sellComboDialog(id,extra,id&&$('#form')?Object.fromEntries(new FormData($('#form'))):undefined);break;
 case 'editAccount':accountForm(id);break;
 case 'toggleSlotStock':{
  const a=account(id),s=slot(a,extra);
  if(!s||a.archived||s.sale)break;
  s.stockPaused=!s.stockPaused;
  if(page==='Stock'&&platform&&!stockCounts()[platform])platform='';
  save();
  if(page==='Servicios'){
   document.querySelectorAll('.account-slots [data-action="toggleSlotStock"]').forEach(button=>{
    if(button.dataset.id===id&&button.dataset.extra===extra)button.closest('details.account-slots').open=true;
   });
  }
  notify(s.stockPaused?'Perfil fuera de stock.':accountInStock(a)?'Perfil disponible para vender.':'Perfil habilitado. La cuenta debe estar vigente y en stock.');
  break;
 }
 case 'toggleAccountStock':{
  const a=account(id);
  if(!a||a.archived)break;
  a.stockPaused=!a.stockPaused;
  close();save();
  notify(a.stockPaused?'Cuenta fuera de stock.':'Cuenta habilitada para stock.');
  break;
 }
 case 'toggleAccountDown':{
  const a=account(id);
  if(!a||a.archived)break;
  a.down=!a.down;
  recordAccountActivity(a,a.down?'Cuenta marcada como caída':'Cuenta marcada como recuperada');
  save();
  notify(a.down?'Cuenta caída. Sus perfiles se retiraron del stock.':'Cuenta marcada como recuperada.');
  break;
 }
 case 'reviewAccountRemoval':reviewAccountRemoval(account(id));break;
 case 'accountHistory':{
  const a=account(id);
  if(a&&typeof accountHistory==='function')show('Historial de '+a.service,accountHistory(a),null,null);
  break;
 }
 case 'archiveWithMembers':{
  const a=account(id);
  if(!a||a.archived)break;
  if(confirm('¿Retirar esta cuenta y conservar las membresías pendientes para reasignarlas después? Se mantendrán clientes, vencimientos, cobros e historial.')){
   a.archived=true;recordAccountActivity(a,'Cuenta retirada conservando sus membresías para reasignación');
   close();save();notify('Cuenta retirada. Las membresías se conservaron para reasignarlas.');
  }
  break;
 }
 case 'moveMembership':transferMembership(sale(id));break;
 case 'confirmAccountRemoval':{
  const a=account(id);
  if(!a||a.archived)break;
  if(accountSales(a).length){reviewAccountRemoval(a);break}
  const archive=accountHasHistory(a);
  if(archive)a.archived=true;
  else db.accounts=db.accounts.filter(item=>item!==a);
  close();save();
  notify(archive?'Cuenta archivada.':'Cuenta eliminada.');
  break;
 }
 case 'restoreAccount':{
  const a=account(id);
  if(!a?.archived)break;
  a.archived=false;
  a.stockPaused=true;
  serviceView='Cuentas';platform='';term='';
  close();save();notify('Cuenta restaurada fuera de stock.');
  break;
 }
 case 'sell':saleForm(account(id),slot(account(id),extra));break;
 case 'editSale':{const v=sale(id),a=account(v.account);saleForm(a,slot(a,v.slot),v);break}
 case 'renew':renew(sale(id));break;
 case 'release':{const v=sale(id),a=account(v.account);if(confirm(a.mode==='Por invitación'?'¿Ya retiraste al miembro anterior? Confirma para liberar el cupo.':'¿Liberar el perfil y conservar la venta en el historial?')){v.closed=Date.now();const assigned=slot(a,v.slot);assigned.sale=null;recordAccountActivity(a,'Cupo '+assigned.name+' liberado');close();save()}break}
 case 'message':message(sale(id),extra);break;
 case 'collect':collect(sale(id));break;
 case 'invite':{const v=sale(id);if(confirm('¿Ya enviaste la invitación desde la plataforma?')){v.invited=true;save();message(v,'access')}break}
 case 'toggleBlacklist':{const c=client(id);c.flagged=!c.flagged;save();break}
 case 'requestProviderRenewal':requestProviderRenewal(account(id));break;
 case 'pay':pay(account(id));break;
 case 'qr':{const p=provider(id);show('QR de '+p.name,'<img class="qr wide" src="'+e(p.qr)+'" alt="QR del proveedor">',null,null);break}
 case 'chooseAccount':{
  const list=db.accounts.filter(a=>!a.archived&&a.provider===id);
  if(!list.length){notify('Este proveedor todavía no tiene cuentas asignadas.');break}
  if(list.length===1){requestProviderRenewal(list[0]);break}
  show('Seleccionar cuenta',field('Cuenta a renovar',select('account',list.map(a=>opt(a.id,a.service+' · '+a.email))),true),'Abrir WhatsApp',f=>{close();requestProviderRenewal(account(f.account))});break;
 }
 }}catch(err){notify(err.message)}
});
document.addEventListener('invalid',ev=>{
 const field=ev.target;
 if(field.form?.id!=='settingsForm')return;
 for(let details=field.closest('details');details;details=details.parentElement.closest('details')){
  details.open=true;
 }
},true);
document.addEventListener('submit',ev=>{
 if(window.kenAuth?.isLocked)return;
 const form=ev.target;
 if(form.id!=='settingsForm')return;
 ev.preventDefault();
 const fields=Object.fromEntries(new FormData(form));
 const templates=Object.fromEntries(Object.keys(messageTemplates).map(key=>[key,fields[key].trim()]));
 if(Object.values(templates).some(value=>!value)){notify('Completa todas las plantillas de WhatsApp.');return}
 try{
  const hiddenFields=privacyFields.map(([key])=>key).filter(key=>fields['privacy-'+key]==='on');
  savePreferences({...preferences,brand:fields.brand.trim(),country:fields.country,
   dateCountry:Object.hasOwn(countryZones,fields.dateCountry)?fields.dateCountry:'',
   timeZone:dateZone(fields.dateCountry,fields.dateTimeZone),membershipDays:+fields.membershipDays,
   privacyActive:preferences.privacyActive&&hiddenFields.length>0,hiddenFields,
   clientWarning:+fields.clientWarning,providerWarning:+fields.providerWarning,
   chargePaymentMethod:fields.chargePaymentMethod.trim().slice(0,80),
   chargePaymentDetail:fields.chargePaymentDetail.trim().slice(0,160),
   chargePaymentHolder:fields.chargePaymentHolder.trim().slice(0,120),
   backupReminderDays:preferenceNumber(fields.backupReminderDays,preferences.backupReminderDays,1,365),templates});
  notify('Configuración guardada.');
 }catch{notify('No se pudo guardar la configuración en este navegador.')}
});
document.addEventListener('toggle',ev=>{
 const details=ev.target;
 if(details.open&&details.classList.contains('settings-template')&&typeof fitTemplateEditor==='function')fitTemplateEditor(details.querySelector('textarea'));
},true);
window.addEventListener('resize',()=>{
 if(typeof fitTemplateEditor==='function')document.querySelectorAll('.settings-template[open] textarea').forEach(fitTemplateEditor);
});
document.addEventListener('input',ev=>{
 if(window.kenAuth?.isLocked)return;
 const t=ev.target;
 if(t.dataset.template){
  if(typeof fitTemplateEditor==='function')fitTemplateEditor(t);
  if(typeof updateTemplatePreview==='function')updateTemplatePreview(t);
 }
 if(t.name==='brand'&&t.form?.id==='settingsForm'&&typeof updateTemplatePreview==='function')t.form.querySelectorAll('[data-template]').forEach(updateTemplatePreview);
 if(t.name?.startsWith('chargePayment')&&t.form?.id==='settingsForm')updateTemplatePreview(t.form.elements.charge);
 if(t.id==='search'&&typeof refreshClientResults==='function'){term=t.value;refreshClientResults()}
 if(t.id==='stockSearch'&&typeof refreshStockResults==='function'){term=t.value;refreshStockResults()}
 if(t.id==='servicesSearch'&&typeof refreshServicesResults==='function'){term=t.value;refreshServicesResults()}
 if(t.id==='providersSearch'&&typeof refreshProvidersResults==='function'){term=t.value;refreshProvidersResults()}
 if(t.id==='agendaSearch'){term=t.value;const results=$('#agendaResults');if(results)results.innerHTML=agendaResults(term)}
 if(t.name==='duration'){t.dataset.year='no';setDuration(+t.value)}
});
document.addEventListener('change',ev=>{
 if(window.kenAuth?.isLocked)return;
 const t=ev.target;
 if(t.name==='savedClient'){
  const c=client(t.value);
  const fields=t.form.elements;
  fields.name.value=c?.name||'';
  fields.channel.value=c?.channel==='Telegram'?'Telegram':'WhatsApp';
  fields.contact.value=c?.contact||'';
  fields.clientNote.value=c?.note||'';
  fields.flagged.checked=!!c?.flagged;
  fields.channel.dispatchEvent(new Event('change',{bubbles:true}));
 }
 if(t.name==='channel'){
  const fields=t.closest('.client-contact-fields');
  if(fields){
   const telegram=t.value==='Telegram';
   const contact=fields.querySelector('[name="contact"]');
   fields.querySelector('[data-contact-label]').textContent=telegram?'@usuario o celular':'Número de WhatsApp';
   contact.placeholder=telegram?'@usuario':'+51…';
   contact.inputMode=telegram?'text':'tel';
  }
 }
 if(t.name==='dateCountry'&&t.form?.id==='settingsForm'&&typeof dateZoneOptions==='function'){
  const zones=t.form.elements.dateTimeZone;
  zones.innerHTML=dateZoneOptions(t.value,dateZone(t.value,''));
 }
 if(t.name==='appCurrency'&&currencies.includes(t.value)){
  try{
   savePreferences({...preferences,currency:t.value},false);
   const summary=t.closest('.settings-currency')?.querySelector('summary strong');
   if(summary)summary.textContent=currency;
  }catch{
   document.querySelectorAll('[name="appCurrency"]').forEach(option=>{option.checked=option.value===currency});
   notify('No se pudo guardar la moneda.');
  }
 }
});
window.addEventListener('resize',()=>{if(typeof drawChart==='function')drawChart()});
function updateHeaderClock(now=new Date()){
 const clock=$('#headerClock');
 if(!clock)return;
 clock.dateTime=now.toISOString();
 clock.firstElementChild.textContent=dateText(now.getTime());
 clock.lastElementChild.textContent=regionalFormatter('time').format(now);
}
document.addEventListener('DOMContentLoaded',async()=>{
 const main=$('#main');
 const navItems=$('#navItems');
 if(navItems)navItems.innerHTML=pages.map((name,index)=>'<button type="button" disabled aria-disabled="true"><span class="nav-icon" aria-hidden="true">'+icons[index]+'</span><span>'+e(name)+'</span></button>').join('');
 if(main)main.innerHTML='<section class="startup-loading" role="status" aria-live="polite"><span class="startup-spinner" aria-hidden="true"></span><div><h1>Preparando tu espacio</h1><p>Validando el acceso y abriendo tus datos protegidos…</p></div></section>';
 try{if(window.kenAuth?.ready)await window.kenAuth.ready}catch(error){
  console.error('No se pudo validar la sesión:',error);
  if(main)main.innerHTML='<article class="card startup-error"><h2>No se pudo cargar el espacio</h2><p>Revisa tu conexión e inténtalo de nuevo. Tus datos no se modificaron.</p><button type="button" class="primary" data-action="retryLoad">Reintentar</button></article>';
  return;
 }
 if(!window.kenAuth?.user){const m=$('#main');if(m)m.innerHTML='';return}
 if(!window.kenAuth?.validatedAuthUserId){
  if(main)main.innerHTML='<article class="card startup-error"><h2>No se pudo verificar el acceso</h2><p>Comprueba tu conexión e inténtalo de nuevo. Tus datos siguen protegidos.</p><button type="button" class="primary" data-action="retryLoad">Reintentar</button></article>';
  return;
 }
 if(window.kenAuth?.isLocked){
  const m=$('#main');if(m)m.innerHTML='';
  return;
 }
 await window.kenCloud?.bind({
  namespace:'manager',
  userId:window.kenAuth.validatedAuthUserId,
  getLocal:()=>({database:db,preferences}),
  getLegacyBackup:()=>{
   const legacy={};
   try{
    const database=localStorage.getItem(storageKey);
    const storedPreferences=localStorage.getItem(settingsKey);
    if(database!==null)legacy.database=database;
    if(storedPreferences!==null)legacy.preferences=storedPreferences;
   }catch{}
   return Object.keys(legacy).length?JSON.stringify(legacy):invalidLegacyDatabase;
  },
  clearLegacy:()=>{
   for(const key of [storageKey,settingsKey,lastBackupExportKey,backupReminderStartKey,resetKeyStore,resetLockStore])localStorage.removeItem(key);
   for(let i=localStorage.length-1;i>=0;i--){const key=localStorage.key(i);if(key&&key.startsWith(storageKey+'-corrupto-'))localStorage.removeItem(key)}
   invalidLegacyDatabase=null;
  },
  setLocal:value=>{
   if(!value||typeof value!=='object'||!value.database||typeof value.database!=='object')return;
   const remoteDb=value.database;
   for(const key of Object.keys(emptyDatabase()))if(!Array.isArray(remoteDb[key]))remoteDb[key]=[];
   db=sanitizeDatabase(remoteDb);
   if(value.preferences&&typeof value.preferences==='object'){
    preferences=readPreferences(value.preferences);
    currency=preferences.currency;
   }
   if(appInitialized)render();
  }
 });
 if(!window.kenCloud?.isReady?.()){
  const main=$('#main');
  if(main)main.innerHTML='<article class="card"><h2>No se pudieron cargar los datos</h2><p>No se pudo conectar con Supabase. No se muestran copias locales. Revisa tu sesión y vuelve a cargar.</p></article>';
  return;
 }
 try{await ensurePageModule(page)}catch(error){console.error(error);notify(error.message||'No se pudo cargar la sección')}
 updateHeaderClock();
 setInterval(()=>{
  if(window.kenAuth?.isLocked)return;
  tick();
  updateHeaderClock();
 },1000);
 setInterval(()=>{if(!window.kenAuth?.isLocked)updateBackupReminder()},60000);
 updateBackupReminder();
 appInitialized=true;
 render();
 const hydratePlatformLogos=()=>loadPlatformLogos().then(()=>{if(appInitialized&&!window.kenAuth?.isLocked)render()});
 if('requestIdleCallback' in window)requestIdleCallback(hydratePlatformLogos,{timeout:2000});
 else setTimeout(hydratePlatformLogos,700);
 if('requestIdleCallback' in window)requestIdleCallback(prefetchPageModules,{timeout:2500});
 else setTimeout(prefetchPageModules,1200);
});
document.addEventListener('visibilitychange',()=>{
 if(!document.hidden&&!window.kenAuth?.isLocked){updateHeaderClock();updateBackupReminder()}
});
if('serviceWorker' in navigator && (location.protocol==='https:'||location.protocol==='http:')){
 navigator.serviceWorker.register('sw.js').catch(()=>{});
}
