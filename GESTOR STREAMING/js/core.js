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
const uid=()=>crypto.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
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
  calendarDay=dateLocal(Date.now());
  calendarMonth=calendarDay.slice(0,7);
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
async function navigatePage(name,{history=true,reset=true}={}){
 if(!pages.includes(name))return;
 if(name===page&&history)return;
 const sequence=++pageNavigationSequence;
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
 }catch(error){console.error(error);notify(error.message||'No se pudo abrir la sección.')}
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
const platformLogos={"Claro Video": "data:image/png;base64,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", "Combo Plus": "data:image/png;base64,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", "Crunchyroll": "data:image/png;base64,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", "DIRECTV GO": "data:image/png;base64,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", "Disney+": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAF8AAABkCAYAAADg8eybAAAppElEQVR42uWdd7xdZZX3v+vZ+5TbE5JACtIDhBKEgCAGEAHp6lAEReHVYXQGBhAcO2OSURkLOlhHQRwLiAqCiiCIlAwlGHpIKClCQnpCyu3nnrOf9f6x9znn2e3cG2Z85/287+VzyCn77LP3WutZ5bfKI+T+nevBrUH4/IjJFIqno3oyIgcjuitIB4iAhIcIoDRepl9L/PX/tX8a+yf23H1PANXwf6oDqKwGfR6Re6mau+HhdWk6xv8k+705AvMszNqNQvFKMOch3pQmRQHR7LNIkur/L/xF96Maf0vdewYw4TFaWwf2l1SHr4NnVsIcA/M0wb4UhZrULRx9MXjXYPxJEIBai6AgBom+J614+P/Bn6pDTlXAoiIhjTywtU0EwWexj/0wRd+kzIb/zPIptH0b438ULIitgXiANDn8P/3n3oMkBep/doVo40mAGh8M2NoPqA5dBk/VXAUmcVXzglBadwtSPBep1gCPvwrFJUOhZhH0jaiwVse7n/0fYJ6qIgRQ8LGV26hMPR8O0LoK8sKj5hiYZymM/zpe6W9Dwov/30d4cR5ZC05aHJf32JHP8zSstBAKyTlmR247UkEENaR4ELK1B3vTH0J6z1dpEL741tPxir8DtaHE7+ivSoZkyRht/GiqJev7+l88T95K0TF+vkMrRoEAxCMI3sXII7+HOSZi7dGdlL0nEX9fqNmQW2NRG5p4nff+WJg1yu+Jc2xLnmiG2hqje5nLmLxz6Q4Ig1rwDFpbxvDI4bCwzwBKSS6KCB9kE15ylqrkLM8WqkEkdMmIVqRI9gP3dXQezeFr0ocQmt/LO3/sYZrXlKu+su7L5NAoU4AMBAFSnE6pcCGgAseVKQUL8AqHoIEmzjjKiSVfyiU6vYxBqMbs1YyyCBuH74BEyigaRjTjFFmqp9XqcKRffCGoPkel8yifUu0ojDczVPV1wssYQgEnsJCxqlBpvaozaSw75kBJxvVrC7pphu9OMmjMEQp1T2QAm3HzxvkhMahVjJlJqfdoH+Q08E2kcrwxGUmRbEKS4cW6xB2T/f1rebY6uqp3r7v+mc04UBz1FmOGaWELG9y24HtgT/PBe0tCSWYTQ/IuXFprp/+2MEHy9EILw62tmSqJ80jOKtA8QdN8ZmgWKOQuS+8IH2GfaHlIrq7WFsTO1FDyBomZ401Jc9XGlnvjWiWH7i4WJWmVMpo7KpJeOTFzImlmSMbqUPe3I4RR2McHmdAMCJKClbgpk1QhsgORbN5KMnGQrk6IlGpT5yIcfaoa94YkIbki0X1oHFlN2cmsNzMMWUzYEgioJuyL+0IajKqfYaKPMeWY8dEc6U4trdGILTlvScYKkbExLSl1klBr0kpyJecnNS5sWXqfVt6Oe07nCzbD2MdWhlfyQ4LnqBKRsUu1OEtjLDpfY9IwRk2VUCNjCoRGC7wlrt4kCyiTuGpRac2MxgLVuMrW+Hn8uHSMpk4kX6qkhTuZ9HyS9mGHbLKMEoPImBZkPHEi2Q5FJjQkaTg5pbKSAV/CZkQC76eWbqurbqigUY53CSyyg56k/PWzVKN5crRaKc7KEzcQc5yB1AJM2IwoC+anCSnpC5NWwUYWDrMDEix5HqGk8RrZgSQHkoh4s3TwaNiOZBBe8smlEjqNdSdAk15X3AD7aenWOD5CcmnJDriUWefOuCkZjUE7CrA6YjuWlaeS8I507LGCy2jRtEquqydNf9dvHGVIwwWa5TGM1R64jFJGhy3gr5e0GeW3UkST/CR6nguZgh2i84rJcEnrasczidUk+RFsrkGTHJhgLDf/Rj/bkayWjs1lHIuhbng/LVaH5Kws1yVViSRfkgfI6JiLyBvAZuS/RmDZUbsqb4CJOsp9a7wUpuXKSETIrlclgt8kuoyur2UHAqLRMJVUulZGQR12gPIylkWgOQZYWqGFGVhWwg5qC0ZIUue3InrM6MobI3ZWkkuktZ8/1ihacpLtmodEkkYiM4OqjEg/pb40f2XEbEZdRaUNt597Q8LoSRLNQTUzDdEYPZvMYEySVWLhv1ZDhNbFrMQ0v2NM/OZ1NF0v2VBBJropOeVsklZRLqQci3Ab6b2ssDsvgJIxRKpj0P3SaqWI46rZECxRwBTDz7wiFNuhWA6JLAK1ClQGoFoBa6EyBIENP/cL4BknOtUcVdTCexPSVWu5ULd7n4nzRu6pX0eSx15eMYbVkRtBZiQgUhJXZ3IQXqQpIH43lHdCS+Ogcycod0K5DUpt0FaCggdFH3wBLyoUCCqwfQP0boF1q2DzBujrC89fLILvhwxSTUPEsXpNzYk5NF/4W1VeOCT1R8dK8nT/DhB5tNXhQroaJtTE70FKO0N5IlIehy2UwCh4Fkb6YXB9KNGeRA8vTBAVfRg/ASZOhCkHw7ieULn2boGVy2HJInjlFegfgFIRCoWQCS6x1ZVYifnmLQG/2MqQUXK/IIw/Q2Nc1YzlPyrBJQeYGwskIE0MVjzEjEOKuyDF8eAXQSrY2ja02gvV3lCigxrYkYTEOfq0UAzVTHsnTJkKu+0O06fDnrtDmw9rXoMFC2Dhk7BpC7SXQ+bVmZBZk6nZmSzNgyc0o57TTcgrwvgzdYelPM9bkVHcyqQak2aSQ+gKa3L9HjCK6na0+jpa6wcdaWayGmUlJp+XdXViLdSq4ZvlMuy2Gxx2CBw1C3abChvWwz33w58ege290NGWJjR5qcUkM7K+pzlFtQ3iv0tbE9zBeTQp6XmSLWlmZfJSEUqImYCYHhCwug0NtoAdricdQkIrO15T6V63tVAdARvApElw9OFw5gmw7x6wdBn85Hb4zyeh4IePwObjCzEEOUvC81aExlapMOHdOirRM1+3AsFkDC6lIHRgZDyYAkof1m4DrUSZCDM68DmWyhx1ADYJa9u1WoVKBSZNgDPfAe8/DcZ3wh33wfd/BVu2h6sgsDmSraOUjGv268QVe7TPmBvX0dJ03UzidVZAJqapDkyGSmo8mhVhgoehC0M3mADLZlS3hyvB+IgYRCR8RBWNYqTxXvNawt9sHFt/1I+n+TokfEQMz4NyCRkahoXPw1OLYepEOPftcOTBsHQlvLIu9KSUdOVb414yXNIkndzqu4QX6dG+/9wGEU1dlzpldCmCm4xSvyTqadIlgo2L8jDaCVIGM4SyFaSGiIdpnNO5XofQMeLW3yNNfJcALp/c6xUl9Pvbysj6zfDAn2FoBN59DJz5NlizEZ5ZDm3lbLgnRtQ8sFEy0NLmsR4dB8wNiU5CepOcMg6DRiF4fYmLIM6qETEYbUOkgJoBkMEGk8NDmsQzLqHJeZ48JvlfgiHN581VLgqUCuHzR59Dlq2Ckw6DDxwPW/vhsSXQXsqu4UwyFZO2nbHa0zhjPDoPmBsj6mgEzyS2adxcXUWJw8SGCtAiIj54Q2CqGDGhion+a6qlVnX3hjdSt59mDM4KihjfXkKWvAqPL4G3HwLnHwN9w8gji5H2cjPZIjmFs5JaaunV4nzXo/PAuenAxxtFf4tDbIkROy5pJpRgBMUg6iOmChIgmDEQchRiS87zTEaY3AaMxn+qSEcZWbkB+c/n0ZMOg7PfBhu3IY+/FH6m2rA/cfc6h9gxtzi+GoRdztG4/94CYpD6xaazPuLoOkkkZ8Lg0IS3L9oaoawHIa0KVHe0J0sT39FWyRYNI+XtA9gZu6F3XA0TupALr0XufgLtaQ9bGOrNVzGXMwneadrJ0eZ3hV3O1SYSmJ2FCl1lSdiL6HXEDHWC5iRx1T1esxIx8sZ6Jt5wUisjQEoypeDBlj7s22eiP/8EDAxj3vMFZOkatL0IgaJuiF3PlVia78dc02QbqeLRffDcWOleXUdGy6ahThpOUOgGesYk9LTJUBc4hteBe5OGPakrJatxwuzAQ9JuX+zc5DRiOO9bhfY25MVVsH0A3nM0ut+umN8+jtjIRjTarqShwEjYkszcd/Q7Hl0Hz435rY6+Fsdger6HbzxEBLWWIAj56xkPz/caBFaSxE16SAmIwPUSGsebtIv6Rh4xhyDxG0nGZAkBQHsZeWIZ7DoRTjsCqgHy4PNRDBAuJ4lWs3ECubpXJWTZhjqrprxPGxLq4OiNQ4yHWosdqMBIDYoFCt3tFAs+gVWG+4dgqBqW+Bd8vLYivu9hrWJVM0A2GSXB0lRn0Bpm2fF8rI5ejRDLOkXeTbUGPR0Ev/88TB6Pd/pcZPHKhvrJwpXVuXhNwAqqdZJPfb+6OI04xlXEYKsBnu/xzuNncvKxB/OmXScyY58pdHeUGRga4YXla1m9dguLl67l0SeX8cKytQTbQ7i20F5GRAgCbZFoEadrSTBGGBkJwvs2QqHgEdTDfBlj225mnZMmyvpa1Iaoo6eVULC29aPvOQp7w2Vw3zOYC/8NKReaIF4mk7XZk6LaYIKqU6vZxMycZYOggdLeVuIX11/GGSe8uXHqkWqNwCpTJxeYvucusZ997qXV/ObeZ7j97qdYtGglWMXvKmPEEFibXREHGM9QrVRhuErnpB6KBY/hSpXBLf34XW051SzaokYoL9MmGZh7gnOi8aLfQKGnE7nrKfjjM5TfeShywkwq9z6D6W5DA+vg/XFvQVSjKvW6etJG/kLMrh/QuHsY4Q6eYWRrPxd+6ERu/PrFfGzuz/npLx/B+CbU7Qp77D6Jg/eZxtQpO3HSMQdw2EG7sVNPR4jOW+WuBxbx/Z/N5+4HF0PNUuwqY1UTfQIaEn6gws5TxvPZS0/l7JPfTFu5wLbeQT5z7e+49bdPIAUPz/McD4OxtXxqiyXRqh8rWZfjCfQPI4fvzRl3fBb/6RXc9p4v4ZX8RD5BE4zIUUkonvQcMrdpD+JWWX2fbf3DDA6NsHLN6zz91AoqFoaHa1QqNTas3caiZ17h0QUv8bPbH+fndz7BU4tWUiz67LfXLuy392Qu+JsjOeLQPVmxdgurlq8L7YLvNVsdPI/qYJW3HL43j9z6Txz7ln3o6SrT3lZkp54Ozj31MGYe+CbuenAJ1ZoN4YrRjHEsQs/zqoh7X1kG2H1uQUoFglc3MnO/aZzzjpm8sHAZG5euxW8voVYTgVV+ZrDhG3lvulDTCY7mhQbVAAYrUCzgd5RxE+4iEoFhEVxercFwaHwPnbkHF19wLBeedSSdbSVGagHf+vGDzLnuLgb7hih2lEOjXAvYeVI3S+69mgcXLGXV+q1cedHxLFmxnk/9629Yt7Wfx35xJe/5h+u5595FFLvbEuqrBbCcWXtJvnRnvecEUcYI1b5h9n3bfvz+tk/yxCMv8MHzrsVrK2KtRkl+TeeAc1aCScHJCSnwiwVKE3oodrWjKs3ycpUwUWSVmtWwEcPz8LraKXS28czzr3Hpx3/C2876Grfe8yxF3+OfLj6R+266nBkzdmWkb5hi0ccOVPj7C45h+crN3P3wi1x50fE8+swrnHDBt7nrpoepVS2VSpV1m/qg4IVdNZnN046f38gHmISrmediSsax6ZVjFfzOMsue+gu/v20BU4sFuif2UKvZyK83UfLHS2M9Jg2BiLfbRRr3iV3jZHJcRBf2FYKaZdy4Dr77L+cz71t3s3TZOoptJQAqAxUQuOi9R3PtZ85i4vgO1m/u431X/piHHn4RY+G6L53PSbP3Z+L4Dlat3crR53yDyvZBzjhjFjd/44Nc/8sFfGLer/G7yuHy3qHJIWNICWZWK2R93vw3GKnB8EioRsuFtGTHPKaMpIyCZ8YdNjdNeGlOe5FE1BrjokGMwQYBU6fuxA1fej/rNvfy8PwX8dpLBFbxywX8YoGnn1jBHx5bylGH7cn03Sdy9ilvZuELa/nLC2uolgpcdsFsutpLLF+5mSMP3p2vfv5sLv/gsXznpkf4xBd/i99RGlPgJcbgGeP0nbWYRJIXCUsycxf/TBXaOsqcfMJMSu1FNm7YhvG9RHuVZKRcNRZNm/TS9Rxc2oGVU5BAdALPQE05cJ8pqCoz9pmC11EOEU3Pw6oQKJQmdLN4yWpO+/D3eXLxa3S1l/j1tz/EQUdO50/zX2LV+u30DVY45vC9uPj8t7J52yAnXXw9//SF2yl3t+EVC3gFH79YwC8U8HwfMV4YDTuPWs0yMjjShLeNQTyD53l4no/vRw+vgDgzF4zJiLJjyZ06cz1soIzraefOG/6Br3z6LGy9k9YkVBhuVJ8+n5+CZCUhLW7SJJYeMxgj+L5PTYSe7jZEhP1235lAIegbCpdksRBKokKpu4MNG3r5m0t+xAM/u4Tpu0/iZ1//AMe+91t89YYHWLrqddau3Yo1huXL14e/2d7GcF8lbJB3XVTfQFsR3/OiTKdhZNsgH7/kHezU08HnvnYXfrkAKLVqEEap1oZ52cCGhOoo4XkGUaU6MAIlH98LYQKrFjESGdK4+hHfY9PWQV5bt40D95lMe08HQ4MVPE8aGiZV0VZvHRJtqCi/aWiS+jxLFeFICVSHqlT7KzBUbZS8dHWVmX3kdKo1y7a+IV5+dTNBfyVE8TrbKI/rYPWqLXz0X+7g3h9czJv3m8onL30n/3z1bTCxi1127mbDhi0U2stUB0eYPLGbmTOmcuKRe9PVUUIV+gcr3PPoUp58fjX9AxVsNQA/VIGbtw1z7T+dwfPLN/CLXz+BtBXZeZce9po6nu7uNmbuO5m9d53Axi39fO3GhxgeGKZWDfj4P76TZ5as5oEHl4T36xsILF7ZjwVyCvi+oTo0wtJXNzJ71l50d7QxOFBBxKBGHS/LOl0pmqjdjPVkSQamn849Gs9QHa5C1bL3jGmcdtwBnDp7f2bsMxlV2H/PnXn455cD0D84wsuvbmTJ8g3c8afF/O7BFxkeqlHaqYsHH3iRX977HBecdigfOectfO+Wx6kGlqduvYwLP3cbDzzwAl/8xOlcddFs2sqFlK38xIeO5aKrb+MXv32a39x4MTff9Rw33/wYjz63kt6BCl+58hR+deezXHLB2/jqVafQVvRT55h92J6ccM51XPr3J/Dlq05lxilfxS8U+NwVp/Cu4w/g1/ct4ppv3kMh8uNDn04RzyAjAWs29VIq+nT3tLFh/baoxMU67WCupEuzN1dsVKvpQL8pKU9k3sUI1aEq++83la996j2ccfyBmWPFrCqeMXS2F5l1wK7MOmBXLnzXLO5++GUu+tQv2NZfQYoFrrvpMc4/5RB23qmTU47ZnyUrNjBtUjcH7bMLu08Zz+c+ejzPLl3H4qUb2LhlgK19Q2wfrFIZrtLbN8wd9yzirNPezKmz9+XoN+/Gsy+v46WX1rF05WYOP2Aab5+9L/f86QVOm70v7zx6OsOVKstee53e/gojlRpPPP8a+x+6J9/89Jl85+YFLF+xid/eeDHvOm4GAG+eMZXb71vMSy+vg4IBK43YTGsB6zZuB2DKzuNYung1tlxo4mxW8Txp5i9UnQEkxqlSztLrCcIbY6hVahx6yB7c+x+XMDBU4fpbH+elFRtZ9NIaTjruAD71oeN4+dVNXPDJX+D5woF7T+ag6ZM56pDdmDVjGqcdsx+XXnQM875+D35HiReWb2Tpys3M2HNnDp4+mb+8tgVVmDSug9mH7g7AoqXreezpVaxcv50Vr23h1TXbqG7qC3V20efko6djrdLTWeZbnzmDEy+4gQXPrWbWjKmceNQ+fPbmP3PD7U9y6ux9ufmu57jiS3cyHFioBrB9gJ9d/2EGh6t84QcP8v2vnM+7jptB70CF93/yFq771JnMOuhNvLTwL1x6+cn84wVHY63iGaEWKDtP6ATg5q99kO39Q3jGEAQWY4S53/4Dv7xtAYXOMjawTml9FCCq4Ee5vVyi118bz0OHhjjvzFl8/UcP8pVv3tPE3Qcr7LfvVACGKzWefmEtVKo8sfDVxjk+dMFb+dG8s5k6sRuMwRhDYKG3vxIJhmKKoRZsbyvyvVsWssuELo46eDfOOvEg2oo+xoSg3xMvrOXT3/wTD8x/mRl774yqsuy1rbzjiL04/dSDWbhkDSLCTj3tnPGhY/j3z70LgLNPOoizTzgQK/DOj/yYlWu3ct4pM/nXH83n9LfP4KNnHwHAVdfezV33LuZnXz6PWhCqjO6uNnadPI5aYCNXVin64XzACeM76OoqYxBqgcX3Dd2d5Qj3c2dLuICdRmony591A60osUOhwPyFKzjrpJlQ8PDKJTo6ywxsHaC9rRjWoniGjo4SlYKPX/CwVcsukzr5X++exdKVr/Ptmxfg+T5qQ+O8+9TxqELVKj0RKDdhp04eumcJHx8J+Ifz38K0dZ2s3dTPpm0DeMZw3kkHcMuXz+GID9zAtEldbN4+yKe+cz+3fPEsrrnsBD77vQcBKBZ99thtIrtM6KR3oMKGLQP0DlTo7Rtm27YhZu47hYIfJvm/csXJANx23xJu/O79fPTykxjf1cbiFRthfCffvOkxfnj7E6Hj4BmGtw3wdxfO5qtXnsYV1/yGW+94klJ3mSAIEIFt2wcxnW0E7vANsbFBG/7oul4ilBIK3W384Y+LOfmYGfzhp5fy3st/Su/mfsQzLlwUQg9KlO0StvaNcOkX72T1+l629Q3T3tnG4LrtvPfctzBlYrh0/7jwVaZN6mz8/kGzp/PvnzuDR59cyR4z38TJR+1N38AIn/nuA1z9vfn8eO6ZHHPY7hQLHoEq9y14ldvuf4kLTjmQz198LKowNFzDGEFV+cbNf2beF+6EznJ4M4MjHBmptkvPP5LxXW28snYrf/v5Ozj6pIO49qpTWbBoFS++tJ5Ce4nhkRqDgyOhGTWC3drPwFAVgK29w2zd3IdUa2gt7CswkffVrP93p07Vk7ZJQrsVa7GSwNDNKnS18bG5t/Paum0sve/T/M0Zh6L9FTb3DTX4Vih4FHyfgudRKPhUqpbFyzfTN1wDz2dwUx8nnHIQX7z0eAAeX7yGh+Yvwy8WUKBc8Jg0sQvfN1z3s8d56wdu5JzP3M73f/M0bz98D75x5YmgMDQSUC769A1VGaoGfPk/HmNwuMoRB0xFBF5Z38sxh+0WqaA2/vkzp3P/T/+Wp353GZdffgJPvrSOas0yvqsNa5Xlq7byhctP5MGf/B1t5QJXfeUPWA3tnTGGQtGnUCxQLBWQYpH2crHhAUqxQKlYwC8V8EvFKIAjXUzlaBU/X9qbtZD1z+ugVqGjzEc+8Qs+fsmJ/OrfPsCCD85m9Zb+RvHR9m3DzdRifRiRJwTWZ9q0cXzkkrdz1QffSmdbkYHhKpd/7V7sUI3egREE2H1yDw8ueIX5x63mlT9+jOpIjd6hKhN62hpS89uHlzH/2TV0d5bYsHWAgu+xeMk6Pn/DI1x72fEMVWrc+eBS3n3cvgRWufy8I2Je2Z3jOljx6hZWrt/OPruOx4hw0lF7cdJRewFw4T/fweNPvBqiqEEAGJpJQUGt0hVBKP2DI6gYbFSf1JztY9LJmcY8GHH9fJMItNxQuckcRVARSuM7+Pr37udPC1bwnc+/m/e982BUYerO3Xz6knewcfMA1irGE3zf0NlR4h2H78GRB+/KxIiIK9dv50Pzfs8Tz65BxnWwdn0fAOu3DiJi+Ng1f2D+kyv5+3MP4y0zJrOld5gNWwb4zfzl/OuPF9C3bZA75i+jf2iESn+VQncb/3bTQlas3sb6LQO8vHgdf/rzq8yeuWuD6EtXb+WaHz3KT276M8e9Yz/2mNIT2pxawEClxrKVrzPv+w9x9/0vUhjXEaYwxURFthrWaURQwbTJPXhG2PD6QFhqQiJX4PZ+ZUzMEm//j2k6AUHkyZAgvnGCYIPvGYYHqzA0wtxPn87VFx+LGBNv88r4W7m+l1/d9wLfuGkh69f1UuwqE1iLWuWIg6axYcsAq1Zvwy/5jPQOg+/RPa4dzwjD1RpDW4eQ9iJGpNlXbMNEiwLBQAV8g1/y0UC57H2zmLHnROY/+xp3Pbyc7Zv6wVpuvObdfPjMmQSB5fyrf8P9j7/CwNAII33DoYtog3ipdwQLeKLYSo2ZB01l+m4TuPOhFxkerjamkDVRzAjjt9qca0oT2RRvxpUaq9kxJCqVJcYEEbdWB/yCz/D2Id5zxiHc/vXz2LRtkC/+8GGm7zaBPaaOY1xXiVrNsm7rIKvWbufRRWt49JnVbNmwHdqKFEuFMMEeMTiI1JVXDNNznieRZNrG7xcKXpS31sxEeIglaQOXCQYqjcBH2ot4Bro6Syy+5cNMndjJ8ys2ccRFP6YyMIJX8vBEQlXjwsJuUiTSKrWhsKLD6ywhos3rUY23rDZaV607hioBrGWqmqQrGlWoiWARqgFIR5mHnl7F9Xc8w4o12/jW9Y+EtqKtgCn6IeMrQRjY+B6UChTHdYQekY2n7Qqd5ea1CwQRTOsXvAZ5A+uULqZ6njWKMqXRkFzs8RvJbAQqvUMc9da9mBp5Wvc8/gqV3hFK3aGgBKrhyrca7+OVZmZMFQrtpRA6D4LU4KyoP8kZphRFuLap//2xEF4iY1v/TwU0Ok5NGEhs7a3w0at/C0YoTuhAoiBKFTwjeB0FxKu7oUpgk7iRRPGExOfYRYpSs6ZcmTqT8uo/tcmsek18ZAgPPyAMCmuB5YGnVoWgmKuzVcLux9jsHKfrUBSrEeopgtH6ddZrchRVp6JCnWKyCHDzG2+QMcOYKEJzimMtbtlfnQKC7wumO0QAAxu2woaHhlQMkMZ7sfRcqqsxy2CYnLloyS7IxPhF1ezBE57HQXtNBOD13mGeXfY6Wi6EjJekb+5IvWp8TKPYcN66NVjRcGGoO/LGJiBlbXpClnoTtMkkPA7hbd0OmAzM34QrI1BxJms0vaMUYzMb5WQMTdOJzo9UFlEy2u4zxmx5Hu1tBawqz//ldTZuGcYrRKlASeh499ziMiE9qUVVQWyo3pz7U03UGakBYzFZyWiJJL5eRGUlnT5sNk6YRAK6RVGre2yj78v93HndyFJ5znPnITnP877jnt/Csys2Y0R4dW0vdqiK73uhKh2t+LaeJDdOst6hj4rBigm3TsEVWEmdx2Q2PIhxyrsT3Slu8GWc8ecu0WOM8RLVBl6c4ClCJxmafHgtHu5xrhA0z28xmPYS3711ESs39rFyYz+oiQgvGcKSqIpwV6lJCKQjoBq9lnoFd8ZoevFmfkZjhMc0vBmtT+6QZBGS644mAjT3IiUnRSlZbUakqyMyi2llB/e4SleNhTMyakzeuQNrlc2vD2C8SG3E2j414Tba+Pli77u1OdFrqwihGgq1v41+o55GjBEqIjxNzqXKSlINXiZdVx8jtElUAyQ7HE3OKIG8ySTSojFFM4yvxItkNSSyXyqwfvMQiOIV/MhHt4lZadYxnolGByX0hqw0Zzw3ftY07INGdiEEoaMx79Ep/borWfftVCTSV5KGG0y86SE208Z1USXHe5K8nSSac7THLPmSNw287g1G7mmjzUhj9TSqil/wG8/Dn/Xi7f+u56NE5TTuCBoTb2MSC27jeoRqqtowkaXRwDsCFMGXBI4fqwhLEccdBSAZTQ6kUVFjMprG4oCd2w2jWc0EktVmlDdwQJ1C5LxRv3WpTARRjapn65QZquMF2ei+66s1cLJT9eoEG4uvGrU6MffXIBIFWVJvWstyJWNW3q1icwxoUpfHVkqyQyRZE2qcau0mg+vPVRJEl7FOadTGCnAnfSCKaP18EdGMxPW7uOPSbXqMesyXd6eZ2+YOEuKqoLBUxVobYaNRFUSD8NJCxyfrOWP1kgnd7v4bw4ySK4OUatLGtWREs5mjdyXV1KDShH3rIxRp4rHRN2zjWsKmhSbMi0TjwxpwgnGmXbmwgUYeVhAfA1//zTqUoBKDOiwGUYsg+A2vJiapcSOcjkoz+pto1Q/loqMJiFpC31gzg61RNglLViAL+R0iEob+IQ2ifgRsCAeIIuo14QETqRd1OmLCUDZiimkilo33I6l3mWQiNWOj1WAAK428gJ9SFzFIOcOjySN8TLebbLDOkXbFRBhRhvFFRo9wW46IT04HTzBBmwQPRc82MRnEaWEwCVAtIq51ItVGNUJd3RjH3XQqQxqfR2pHCSU/syWSDGKTjPYymEC6bLseN9SPCSNAnBtoQWyRMfr3MvrGYbHKsTojQNTDRF6MakLVqFN5Vpf6+rBqY5tEdSdmkZjA2DC68fmbfgpbkRw8H5NmTGoySR06iJeXa0zaJS3tkuVmMvqY9dROPC0mH2oC83E8HJUQhjaNjJV1VGQdCKuf16bnZrp9YQ1mmCYjxDRXgjN708+U2FRU6iV0d/S+kbQ6qs/HaUi3iVKPpum5iMkoU8mQfk2OnJSxbRnouHQxgMwlfKwbXiOI2DbauZv+fKQyTKS7NXIxGwGl4+83PCMDEkQBWGKQa51hRh3iS1ZgIzkST7wMOoNxdUIrBiuu7cgpzM2KaE3O1CqRFs1tGeMZJTk10K0ecxeNQbGRR1LvkLXx3eIgod9pwgkpwUlGvUFshKSfHuGV3L8wZ2iRyfJo4sidYrAm65ykBwUJ2UIgrfbtSupSTXtCItmDL4SM3YY0um4bmVsTqWvrGGLr/Ga0laR1YgLN2FrJ1I20cY5RfFSGMVJO9aoKLZ5nu5IiblAkocSTbBbIqorL6QTMBdQknxHJZrjcPbI0MZaY+B6S2EhzC6IGrXs1ri6vG3BjmrlNSWy4Uk/AiMb7C6xUfEVfFzHTogSnZPrzMa/HpN1SSX/HSgbOT4vRV5mzycjGeUbdDS7Zhahxw2jdYEkyg7UmAwyNxtWo/Ls56NRhhBEH15Gmeyk2oapEERFV3WxAluP5EUSXzCIl+pQyW/glnrWSUOI1y3inpD/RfpPVISgZjJec6SHu8a59SRp0Y7IH1eUAgjZ1HxmNgslrywoSJbLkxgfV5UaRhY1QLKlOUiCbSWM3iSxYI4sjOelJIeNcZLdzxgiescpSz8lpEfXSbnHW2JkUA0zDebB542RSBcYkGJRiikbVb08YxdyNre/+LDm7QmTMX8uc7Gqa7b1Z3YCS0e+bV6ooGV5UI1uVl8Xy0sn5rDFlmfYlbyqKNKdlZe6MmtfdmLMVSjhNxCpyt2Hz8OOqwSK8Ik04Lm+SXsaPOXPrg9ydnHeA8CmpSqQRc3ePTqYas1ZOju0xWaswDSJqrEE66ZmZnJlrMWDS4hVRtYvY3vmYYeW8YdAbEU8a2ya29Dayl5uK5EtE7m6bGQFdjMku0aXV8MCMCX4moZvJUS3kjLJMr5YG7J4lTLTahdxROeILyI0sv6JiQMX63k+0NrQUr+g1zLPkeCI5TcKNi9KMcpCsC82V9ITBlOT8SuO02bt9w1kMclZCHvKapd4kC+pwjS857bNkxC6NoMviFT2tDi63DP00vLo5c4XHPtVnLR8PgW5jU5uJSItubgeHb4m/S96w1CSzTKKenQSo53oxXnq2AvGptHHvJ6PzMrXlXtaeLMlcWc4EWXJXvyLGolZtYK5i4bxe5swRj/nzlTlzDD+/+mWmnjhOip1vQ6tBWLhj0vrXJHO34qgdk6ErideuIDkJd8eoJqU3z9MwLUa0SGK3z1bj5se6B4/EKzHjGFGLSYVoQKHdt7XBb7Hwk99izhzDvHm2edo5c4SHMKbafYsUe86hNhgNOPakmTh3JsY2XEovMrQmXTiVTLSnCJTIGbg6OqsyoiW+r+nZ9hoQ3xZVm4kPdUq4NVGFbJ0S7/oczET5iKe2ubWIOvP665GWVbCBohrgt/s6sv02O+1N53PAEmXevOSGfdHzWdf7Uhr8jil0fCRMkdkanolGzDrDrh0PIB7NmhYeT4b0m6SeJycWGGVwNFll2VFUGpv64RBINV3OrS3eJzyXqIapwDrR679hG8xVAhuEI9E97MjQ9Vop/yNPfaTmZpolnW0wCoo5+psX4xeukWLHJHQErLWoKJ4YxJMG8Y3nFM8mgrOsyR6SAcal9Ly0gCakNaqZktRoH5ZW0q92dOI3Pg8JbVDEBmEOOFwFSqAW0XA+ghTR6uAmRkautguuuD6CM9zdOTHp3L8Kc+YY+9gVP7QDI4czMnidWl2HKRr8socpSL5rJflzbnLH80rOVyTboAkZA44yMCPyBnjk7egzxh1IszYUEgFTkJA+RaNW1zEyeJ0d6T/CLrjieubMMXGMebTsxLm/8rj1vSEAfcwPphhjTsfYkzH+wYJMQ6QDY8Qar1lWSI6aMFlFVSYjd+y6pV4aM8lSY60ktaG7M/R8TNJtwmbYZgWDJleTDVuQUIwNwkl+qgOKrsHa57Hca629i4c/ui5Fx8Tf/wbTwSBxDYNi9AAAAABJRU5ErkJggg==", "HBO Max": "data:image/png;base64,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", "IPTV": "data:image/png;base64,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", "Movistar TV": "data:image/png;base64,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", "Netflix": "data:image/png;base64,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", "Paramount+": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAGQAAABkCAYAAABw4pVUAAAaV0lEQVR42u2deZgU1dXGf/dWdc8+7IsiiKKCRoEou7igiUTc0IALEURxTYILQeMWEYxRs2kwChIENIZFcFfQREGDILIokgRQkV1kGRCYfbqr7vfHqZqqnukhMBtjvq7n6Ydhpru66r5nfc85txRVHWOMZiwGlAFgqOlNxL0IrXtg6AhuC5ROI3VUPoxbCnoXis/BXYqr32CK+sj7o2IMirHKTfZRlfSEg43FbOUAcJO5Csf9KdCHiNYYwAWM90odyVdVAdr7N+a6oBejnQlMsqdXWuMDAuK/8RpzGlH3T0T06RggBhhc71OqSjBTR7meYDyRVWgiPjgswnAbk9WKZKCopGAMj99ExHocmwxiOBgUCp1a4xrB46IwRLBwKKbMuYNp9jMVQdEhn2EzWzlcF7+XTGsieGCAlQKjVsyYBixPwDPItCZynbmX2cphjLETNcRH6VozggwmU0Ycg+WZptRRF8ZM4RDFpsi5gWn2ZB8DVQ7GCNMZiyVAFAedAqMeQLFwwY0R072Yqj5jsLEUY4wGNFvcRaTpHuVmKnXUx+EQwaLUXUpbfTrgihZcH7+KqDWdshQYhwWUKBZlDGGymiEmK5cPidKTGG4KkMOiJZoyPmY/fTU5sR4ouhODFBiH5bCIAZru5NBDQ+QiIlhe/p06Ds/hYmOh3YttcHtjNF7y991gJZS8Kma3YSbH9aid7wS7Y1BCSeleNorjcMvpkAZ3aG/xFeC4YAyYGOAk4dNUKN215KU0WNr7nPGAanhSpjz7dJyNMS3KGZcGBIJWAoBbVs6jQQZYETiqFRzVCNKjkGGD7fEIcReKYlBUBpu/he3fghuDeIkHUgR0RM7tNixwRENwWthondYQ9FoBWnsLVSoLSQa0PxL6Hg+d20KvY6FtY2iWDTnRA59vXynszoevdsOyjfJasR627JTzEwWdFmheAzBboHWa4npz2OGwNDgOUCxSfEp7uKArXNAFerSDaJLYz3j+wTdDYd+iq9D1whh8vAFeWwlvrIQNWyWUURkiDA0BmMMKiOUvQhGkZcPA02D4GXBOR4iG6Ezfd6iQP1HqwMJGCDBjZMHDQBWUwdv/hikLYd4qoBR0pqiq6/4/A8RfWLcQ7Ey4ti/ccR6c2DoRBH/Rk0m8AeKOvOfrfZAVhcbpsqB2Fdy0awLNCr9n4QZ4ZB7MWybBgp0Bjvfe/3lALA1OTBz1ed3hoYFilkAk03i+RCGLYnnOveIiho973oDjmsOI3smBc1w5nx9tKSW/d93AdwH843N4YA4sWe0FEFb9m7F6BcTWEC+E1i3gN5fDtb0TtcHXBFfCcBaug2+LYWDnQMJ9k7WvBGYuA9vAuHnQrikM6w4ZmTD4VEizK3//zE+g59FwdNNEs+fnLFpDmYEn5sO4OVBYAHaWaGK9rVG9mSgD8QIY0AueuhraNwkW3tLJTVpOFC6dCI1ugrfXwCWdoc8xEt6m2yLBo6bD/iLY/A18tQMmDZfzxV0RgBkrYcMOOOkIuGMmbH60sgnUXkHaccV33XUunH8i3DANPv4PWNn1pykWpz74YJ3mFBqMAyYO914Ozw6FxhkidWFHGzYlhTH4YB288BF8uBaeew9yG8OtZ4sJs7S8t1s7MDbMXyrR0vSRcNHJci5Li9S3yob7XoYnXoWYhjIH0qLQKsc7T+i7/fzEceGIRjC0D2wrhk/WSP5SH5marmsw3BhELPjrz+Dhi4Iw1bZkERwTmCLjmY59JfD+F/DmKtECSuGMDpAZDRJzhSSBH3wJT/0M7r0K5nwimuH/3TXQMgdOPgooEY2csRQWb4DieJDlqxAQWsm1OS6kWSJAj10j96HcA0d3DdqHaC1ZdnYmvDgSzu8ki2V55mhfidx8jtfZtXmvZN9hc7J8I3R/GG48G5ZugQlXQq/2snhaQX4pbNkPJ7WQ9/9rO5zQQhbScUUD5nwGT/wdjm0Bc1bArj9CViT4jrgL2/ZDu8by/28KICcC2WlBVGZpmPoxjHjGQ9qquwjMrjMzFYP0dHh1FJzbAWKOaIp/I/uLYdjz8OtL4KUVkJMOYwYEEZUCdhXA7f3h8UFQ6sCuwsQwOCdNwPCDglNaJ0ZzAL3bw6A75eesdNi5H9o18STdSyjHzoUTW8KxLWHCQnjxOi938XxLzIFre4p/GTpBNAVdN6DUuoYoBcqRBXllFFxwYgBGOB/QCi59Bl5dCKTDl4/Bcc3EhGkvksorlEW3dWXHX/FcFX9O9r7SuPybFQ20w9YSMJz/G/FD914pptX/W1iTbA3PLIabJ4Kd7uUqDd2HWIAbh2dvrBoMx8BfPoJ3VoKVJjnJyL/B+t2JF9Q8S8JXS1fdKBkGIGkCaYK/ZUQCMHwNWL4VHnzVY4bT4IUP4aVVgQ8Kh+wxB27qA7+6UiJGSzdwp25bcqGjBsLQ7lVrxq5C2F4A918qgFzQG7p3gE+/SXSaYRCq2ypZ8XxhNtMx4nd+1AW6dITGjeH6s2HDt1AQCwUa4ftzYdwAGNyvbkCpNZNlaXCK4MyuMH8UGDcITw90XDQB7jwPzuxweEm9SYth6UaYPCS5loWTSAXsL4POY2HzNtDR2qPyawUQpUA7kJ0BK8ZCh2aJ9jzuiHTtK4VGaSKpMUf+vnKr0B7Z6UEdpD4PP4jYXQz7iuHYpgKAr9lFMciMBPfgf8bSsGgDnPEQaCvoP28QJksrcErgkSsEjLi32PtKZOFtC55eBNOXy83EHaHUbS3JXeNM+bm+wfA129bQKgtOaC4/Ryy57rgLT/4T5n4u91BYJi9Lyz2cfgzcfgE4hQJKg/Ahvqnq3gVuPsNLrryzflsMP3wSHngVRr8gTtXSiX7FmIZS1k68lognMCVl8LNn4e45cMUUAcKn810DD14I7dqBW1I7AlVj6kQZQXXWLRLf+4mU40LTTMiIwq0TwVjw2WbYtA+OawlNMio73YbQPOH7ixVfw/2vwpyPYfNOWPQFPH8DHNfCY6S97D4jAs1y4ZXFUoGsqYDpmmqHWwwDukOfY+UCK0Yda7ZLFdBxoH1L6NwG0iMHHBc67MgYIDcNuraFI5sEK7Vme6JWW56W/KQ7nHKSrEVNoy5dE4lyXSAN7h0QVOb8SMTS8PlO2LAbXr8L2raGoX1heC9o0yig0Rvq8NPxzeHWfjDg+9DrJHjpNnHiuwo8JiIUylsK7j6/dsxvtaMsS4sz69cN5t+ePEsuc4J6+DtfQF4BXNn1wMWmhnL4JOXzy6FnO/he6+D3Pksc9j0xB04ZB19uEtNV3TDYrqk43XBm1bRF1AoIuv4nBBXAughdy8NvVXvFNIDreiQW0SoKkvIqm2k2DD8d7lsHOr36gOjq5h1OGbQ5Ei4+2dMYFVDrcS+2d0O21tQRGL55tHTQy1XrEZgJIkfXCHVvQjV6Xwiu6g6Zjb0Omvr0IZYCVQoXdhVuyJceX0KXbRYSLpzoqToCQyuYsRwuGA8L1oW6FGubMA018D2+ANbnBV2V2hPGY5pCn05gSqrv3HV1F8JE4ZIuic5tzU7Ymg9/WwoT3odtBbB6p7TcUItT1H7jglZw2xwYMh7mLoEfPAoPvOnZkVoCxT/H7mJYu0vqL0++C/NWy89rdnnX433fwK41u1FdHWlx49C8OfQ8JjF+f/Xf0GUMTJoP/9kMx/0SfveeZ8JM7foMS8Mf5sP4ORDNhEgjAeKhF2DI5KCrxNQCIsZIMezWl6DjPZC3D34xA3o8DB9v9nIXTw7O6QgqO+h0qXNAtALK4NR20DQjMBtKwT3nwJ+uhFghOLthWG+YepX0S9VWmOt6dYmVX8P9syCSA2XFECuVu4k2hpn/gHve9PIEt+bmCgXtG8O8G6HP8RDPk5LuC9fD8NOCohwIL/e9NrJG1THTurpS0+f4UAtNyMFt2Qud2sMZPWDjPvldbTla1wiJV+rAsClQUgxxA+d1g+ZNJDGLG7By4Im3YF1ekFHXNDdxjHxvXiFcdA40awJ78oOmbeWFxBHLAyRevYhPV/cKu7RJTLYtr74QSYOP7oV/3gmXfl/qHlYtlDt9v2FruGMO/GstWOmQlQmzb4aFd8GRzUUydQTK8uGB1yrXNKodySnY+C3c+gN4/aewYDQUuckLY707BBl/nQKiANeBtFzho8LRk/Lac0afJW0+xkh1rXVO7URZPiX+t6Uw8R2I5khiOqQP5EagUyuYcqMXejtgZcHMD2Hh+lAPcQ3YbICTWsJ1PcUMntgKrulWIZL03t+hefVpIX3IPI8jdHmbRpXpqPBQDSpQ5drImrWC216Cq5+SIZy4A5EsGHlWwAr07wQX9hKgLEt6wUbNqd05EDfE9FY8ry907ZtDNFvykUMVxEPWEIx0bzROTy75PuHmurWTNfvNBY+9C+NflJKvtsVfnNcVTj4iMCnGwKOXQXouxGPSBrp8FbywvOZaklD7cQPGN9nGMS1zICfTm/KqU5OlpDOjeaNE2+y44j9eWw2ffRNkzjWVTN9nvLMW7p8uoa3rk5oW3NIvMVt3jZiVkf3BLfIiOxvGvCy5kFa1k5tYWgRgwZewYktIWzxEctMg0w7ajOrWqRtonZmYNFlKXnsL4YbnYPF6uPs1WLc7MRKrDiWyfg9cPVGiJ8fP+Uqh8wnQv6MIhc8v+RHVvf2hzVFSxbQzYOMm+P17Xg7lVt9UASzeBL96Cz7aBNdOlfv2/Yi/+Ok2RCP1lambxFYagL2lkrm+vhKWrYW+v4bCUumzOlCv1IEcuDEQc2Hos5C3G6xoqOU0Bj8/W4BwTKIGGyNBxbjLJFcwRiak/jBXuiOrGwb77aZdj4RVW6Dvg7BpOzy7CBZ+5bWmJjCr1cvYdU2iDp8z2l4AU5fAO6vERJgiuLhLwPFUNxO/bTYs/lR8gU+VOKXQ/hi4opt8t6WST2Vd0xO6nywOPpIGBXtg3JvVD4P9puzMCFzUGdx8iNgwcwnM/lT6BxLKwKoeuaySeJCdKqBTc2m/fPwnkJ4Gw34IY9+CrfsOHZS4Kw0FUz+GCW+CnR2wp5YGFYfex4uddk3VUYyl4PeDpTveiYOVCc+9D59sqZ6D903oZ9/AU+/D8AtFg9+6DcYPgtbZFUbt4vVVD1HwbUmiEPijZcbAw4PhjrNhe37QWG0O0Yl/vAl+OkUKPQ7BVFWsBEiDWQtlVOD8EwJtSqYlZ3aAy8+EF/8B0UaSLI56GebfVv2Gu2aZsGCURJlNc6E45oEb8iOOK5pcHS2xD9W2o6VbPHyRfr/SwM7Q0jMvfkJ4sNrr1xX2FMOQSVBSIoUe43qjZQVwSicoicG2PPh+6wMnnH4z9W8vgbnLoahETN8HK+D1VXKtpfHkk1YH2i30qEaB8DxyiQDiC4Sff+WXeVakGlGdro6RKygInFj4C1tmBartF6sO5oJ8+lopuG4qrN8IVoZERH6puNMJ8MSVsG0zDD0LWucGfqXKfMHI+NrIAZK3aK+T8r45smBp9qHt7lBelCJoZ2qUXpmq31vklRzqmssyBBKQV1C5ryrcHuOaxFDwYEzVA3PhtYVg54jf0ApMGTRpDn8fDTM/gqJSuL2fN7KgDmJGxcDdP4T27SFWDDoDVm+GMx6ThNGog4+8/CKV6waUe7LG7o17RGi1fegBhD7kUqYN+/fBV7sqA+Ia+GqPXLSlYVu+mKADNcT5YLz2b3holoARdzwH6bG7b9wKUQf+Mg8GngkdWxwcE+BHRrlRePTHQqUoI6Tk8i9g6BNw9u+Ca67K0fvXvqMAdhUFPctr8pLf19Y99Ui/K09qP99ZeWEV8PDb8NBcmL0Khk1LbD6rKnLZuAdGTBaOyvVn0y0xVTf/SFo273pNIpc7+x+aXfYz+MtPg97fl451pwwimRLBLVwJ5z4Ga3ceOPoySBvpZRPh/XVw03R4ZYU3L+8mmqzlW6qXpVcPEO/fReuSbNWh4Cfd4IEZcPkjcGpbaJKeXIriHoCFZXDZ07B7t9c+47WiuiVwVFv47UDYsg9mLICup0qV0phDq1n75uW3A6FVK+jQBmL5YhYjubBpGwx4HL7Zn5zy8YtrxzaFplnQbwxMWgBX90xke/2caOWmeqLf8Xc5s+GTTRKH+zfgNzeMnuUNv2TA1A/ETlfcFcH16A6j4JaZ8Olqocv9fEMhrPJvBskE1bQlEMuD288RwGKOF1oeZGnYH/g5vQP8eTgsvw/GDJHvcGIQyYYNW+DCJ2B/aeKwjp/slcThjwvg75+KyaMMRkyFL3cF71dKzNqnWyQ8d+sjU3ddoQVWb4HPdyT+7fMdcGU36fRr1hR++SPYXSBBgJ+P+CNr89dBt3Hw1wXeHLiT2IB3bje4urt8JmrB0SfBNT0ESH+qyrfl7kFESn7Ne1BnySEeHADPjJD+ADcupeBP1sKgSd5ogQmmgpWSSmFZHMZ5Q0aD+sLZHWHtjoAjM8iMyf49YnKrwwjY1Z6Uyoe3Vwf0t61lAQHatYR318Lo/pVNh6WEdLz4T1C4J3Eo3y+ARbLg8cvLm0e4pges+UZ28SnzHL5tQZNs2RCgRdahZdx+ufXG02Xw5s4potGRXPjHR/DzljDhisSZkKMaSbQG8MF6GH2e7ApR0ay9uQpUrPrNcnZ1q3doeHkFjD43sJ2+c+t3AnRvH3Sb+NO3xmsyGzIJCvfKAsTiiWGqUwSjBsEpR8hGZJlR2YPkuXnw3Dshh6VEU1s0hr4d4MZzoP+JiY1rB+Lh/BmQ0f1g13747Sy5HjsHJr4uzQq/ODeox4Q3uxl3iRCn8dCWIJaGojjM+xeYtHruXHRcUOmw7EvhdnyzYXvDL61z5ILt0CyI4zniW2bCsn+JzwiDoZSYrazGwuQaI2CUuvDke0JaRnPkc1a2ZN3KksV85T3ZoEwdBNUf9jv+zOBjl8BV50Fsn7clYCaM/ivMWuntz+IFIP7MyKlHCpdme3URn9J/dw1s+Vp2vatXQHxbHy+E5xYnTxDD/y8fKV4kUu4nfpUimTi0zBV6XykY/z50fgCWrRMnWRYPnHm5dLrQqgOM7JcY6RzoulWoBm55wvT8MOjfC2L7JdfSGkZMgs+2eTS/W7k2UvH4y0Iv6lGHYRzBNTJf/vwiyCtKpLXDrKfjac6yLTDyObGtjqkiiXPgkctkmGfoc3DbM/DF1qoJSq0kPL60mzhq579sfeEaeOht2F2UuLuQD9Ssm+F7J0CsQObQCwvhx3+W8oIOhcNhk+jTN6u2w7xPxRfVpBesRoBYUdi9HSYsCrijZA40rxCGTPSa2ZJEH5YW8vDcbnDFafDTWfDCPCnZ6rSq43nHBZUp+2SZgzCzWsGKDTBoQmI9x6dOGqXBjJuhSWMoK5LN1b7aBJdPCkJ3U0Wy/Ojfxf9ZumZlYl3TLkKdBk/Ng73FibUPE2qGHjYN1oUIw2SakZENU4bJnlYTXgO7kTjdqqRNa6+Ueyx0aStfeDDJ4j0XwPtL4c5XEjNzf6O0U1rB3F/IKJ6JiaNfuAxun105k/eZhn/vgDmLhCeLu3DYRtqMkRntHdvh4XmJWhJ3xFSNnQvzFiUWmhIA8bLyUzuJkx4x2QPOHETVMg4XdoaISm4GKyWHBrq3hS6d4fczYfoniWVgS0uy26s9/HGE1OSNC3YuPPU6PL0w2NEh7DfvfknMnLIawBSu48rmkePfFjtqa6lZRCx4YzU8ONsDwz1AopkGq9ZDn0egqBhc678D4n+ub4fkNRe/hTXuBm2uvtka0kM+8LNpwsnpkKOOeAt+c0+4a5DkW0pLdn7r89J4F7HkHi0Nb/0H3loCOquW2oyohXZ9ZUnD88//Jv9Pj0iLzNVPe+Hsf6v3a8gvgq3bQUX+e4arlCSQmdlwSpuQmTTBy++k9OfflQq2gr24C2S0gL15MHKWd41usHeX5YHy2EAYeBbE9oolcOIw+M+wfLPcY1GZ7NGidO0NsNbKjnLGc/AbN4mkfLIVhj8jtYuDWeDycTTr4N+LC9nZcN8AoVbKtyT3Xn98H95aATu8+fGoLYuolWxqM32Z1HS++ho6HS29yuFz+P7owi4w73PY9o20FOUXwIwlkJsLUz+C+cslb6mtrWVrdXsm7VEfxGUUWll1taeUnDc9DZbeB0c3CdpN465wXT+fDc+/BDQSqj0rHY5rBcc2E4c9ZzkUlgjNcdQREl01SpcGt6glpgtP27/Mgwv/ADvzJUdx4sj257Z3jw16vyw/jKyPXRoMNMuRRDLscywtrG1+URBg4HqC4tvPzBDj6AS9VBmWB4gVzC1mRYTFzS8K5kU0dXOPdl1sUeGY+hsq370PdpsqJMMKmThbzKeuMPaMESlXRhrristkx/Nysff3iLK8XeS83zl8h7eJrVNM7OT+NEzfmNBomkvV+8ijPAedpCBn6ulZJN95QGp7oSqaoPreGyf1BM8GdqQASQGSOlKApABJHSlAUoCkjroBxHVLUw/qbiBb2bluqUaxywPEpFblsD7rE9C7NIZ1aO+B66nj8D3sXp5qv04DSzzWMwXI4XzOpwJwl2hwXifmuikHf5h9eQwXV7+uyY8sxeilRLyHracODsMD7sGwjK9YppmtHJQz/rvx8O7/WZOlwBnPByquGGPEnWxxF5GmexDDoby0kzrqQTssSt1l2J+ezhGnOZrVKMaqOErfgENxKuKq58jKcUsw+gYmdYuxGiUma7CxeFatosy5FRsLhZMCpY7BUDjYWDhmJFPVZww2FrOVI5HVbOUwxthMsydTwn1EsdEJ5f/UUZtmSqOIYlPs3M+z9mTGGJvZyqnc8OehxPD4TUTUE9g6nRgOBoVKhcU11AoXhSGCRdwtwTF3MMWeWL7mVe564b/henMaij8R4XR5RpF30vKoIBWVHYRhMt56afxHt8ZYREnsdv4aXV4RjKq3IQm/8cb4ELBuwaEPUbS0tVP1c+xSR9DvpctBcNEsBiYwSU2vtMYczL4wY4xmLEY6loDrTG80FwE9MHQEtwVKpaUUJelW2KVAHlqvxbjLiDtvMC3qz5opxqAYq5I2n/4fhplB6ZvsldQAAAAASUVORK5CYII=", "Prime Video": "data:image/png;base64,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", "Star+": "data:image/png;base64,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"};
Object.assign(platformLogos,{"Apple Arcade": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iIzFjMWMxZSIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0iTS4xOTggMTguMjRhLjk3Ljk3IDAgMCAxLS4xOTQtLjU3MXYtLjk1NXMwLS41NzEuNTYzLS4zMTNjMCAwIDYuOTE5IDMuMTM1IDguMDMzIDMuNjI2YTcuOCA3LjggMCAwIDAgMy40MDguNzI5IDguMiA4LjIgMCAwIDAgMy4zOTYtLjcyOWw4LjAzNy0zLjYyNmMuNTU5LS4yNTguNTU5LjMxMy41NTkuMzEzdi45NTVhMS4wNCAxLjA0IDAgMCAxLS4xOTguNTc1Yy0uMTkuMjU4LS41MTUuNTM5LTEuNDExLjk1OS0uNzEzLjMzNy02LjIzIDIuODE4LTYuOTk1IDMuMTdhOCA4IDAgMCAxLTMuNC43MjkgOC4zNCA4LjM0IDAgMCAxLTMuODItLjkyN2MtMS40MzUtLjY1LTUuODQ5LTIuNjMxLTYuNTY3LTIuOTcyLS45LS40MjgtMS4xNTMtLjY1NC0xLjQxMS0uOTYzbTEuNDExLTUuOTczIDYuOTg3LTMuMTdhOCA4IDAgMCAxIDIuMTY0LS42MzR2NS43MDdjMCAuMzk2LjU3MS42OTcgMS4yMzYuNjk3czEuMTQxLS4zMTMgMS4xNDEtLjY5N1Y4LjQ3OWMuNzc4LjEwNSAxLjU0LjMxMyAyLjI2My42MThsNi45ODcgMy4xN2MuNTc5LjI3MyAxLjYwOS43NjEgMS42MDkgMS41MzhzLTEuMDExIDEuMjM2LTEuNjA5IDEuNTNsLTYuOTg3IDMuMTdhOC4yIDguMiAwIDAgMS0zLjM5Ni43MjkgNy44IDcuOCAwIDAgMS0zLjQwOC0uNzI5bC02Ljk4Ny0zLjE3QzEuMDExIDE1LjA0MiAwIDE0LjU3NCAwIDEzLjgwMXMxLjAzLTEuMjY0IDEuNjA5LTEuNTM0bTEuODA3IDIuMjQ3Yy43Ny4zOTYgMS42ODMuMzk2IDIuNDUzIDAgLjY4Mi0uMzk2LjY4Ni0xLjAyNiAwLTEuNDE5YTIuNyAyLjcgMCAwIDAtMi40NTMgMGMtLjY4LjM5Mi0uNjY2IDEuMDIgMCAxLjQxOU0xMiA3LjU5NWEzLjM1IDMuMzUgMCAxIDEgMy4zNDktMy4zNTF2LjAwM2MwIDEuODQ5LTEuNSAzLjM0OC0zLjM0OSAzLjM0OCIvPjwvZz48L3N2Zz4=", "Apple Music": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iI2ZhMjQzYyIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0iTTIzLjk5NCA2LjEyNGE5LjIgOS4yIDAgMCAwLS4yNC0yLjE5Yy0uMzE3LTEuMzEtMS4wNjItMi4zMS0yLjE4LTMuMDQzYTUgNSAwIDAgMC0xLjg3Ny0uNzI2IDEwLjUgMTAuNSAwIDAgMC0xLjU2NC0uMTVjLS4wNC0uMDAzLS4wODMtLjAxLS4xMjQtLjAxM0g1Ljk4NnEtLjIyNy4wMTQtLjQ1NS4wMjZjLS43NDcuMDQzLTEuNDkuMTIzLTIuMTkzLjQtMS4zMzYuNTMtMi4zIDEuNDUyLTIuODY1IDIuNzgtLjE5Mi40NDgtLjI5Mi45MjUtLjM2MyAxLjQwOGExMSAxMSAwIDAgMC0uMSAxLjE4YzAgLjAzMi0uMDA3LjA2Mi0uMDEuMDkzdjEyLjIyM3EuMDE0LjIxMS4wMjcuNDI0Yy4wNS44MTUuMTU0IDEuNjI0LjQ5NyAyLjM3My42NSAxLjQyIDEuNzM4IDIuMzUzIDMuMjM0IDIuODAxLjQyLjEyNy44NTYuMTg3IDEuMjkzLjIyOC41NTUuMDUzIDEuMTEuMDYgMS42NjcuMDZoMTEuMDNhMTMgMTMgMCAwIDAgMS41Ny0uMWMuODIyLS4xMDYgMS41OTYtLjM1IDIuMjk1LS44MWE1LjA1IDUuMDUgMCAwIDAgMS44OC0yLjIwN2MuMTg2LS40Mi4yOTMtLjg3LjM3LTEuMzI0LjExMy0uNjc1LjEzOC0xLjM1OC4xMzctMi4wNC0uMDAyLTMuOCAwLTcuNTk1LS4wMDMtMTEuMzkzem0tNi40MjMgMy45OXY1LjcxMmMwIC40MTctLjA1OC44MjctLjI0NCAxLjIwNi0uMjkuNTktLjc2Ljk2Mi0xLjM4OCAxLjE0cS0uNTI0LjE1LTEuMDcuMTczYy0uOTUuMDQ1LTEuNzczLS42LTEuOTQzLTEuNTM2YTEuODggMS44OCAwIDAgMSAxLjAzOC0yLjAyMmMuMzIzLS4xNi42Ny0uMjUgMS4wMTgtLjMyNC4zNzgtLjA4Mi43NTgtLjE1MyAxLjEzNC0uMjQuMjc0LS4wNjMuNDU3LS4yMy41MS0uNTE2YTEgMSAwIDAgMCAuMDItLjE5M3EwLTIuNzIzLS4wMDItNS40NDNhLjcuNyAwIDAgMC0uMDI2LS4xODVjLS4wNC0uMTUtLjE1LS4yNDMtLjMwNC0uMjM0LS4xNi4wMS0uMzE4LjAzNS0uNDc1LjA2NnEtMS4xNC4yMjYtMi4yOC40NTZsLTIuMzI1LjQ3LTEuMzc0LjI3OHEtLjAyNC4wMDctLjA0OC4wMTNjLS4yNzcuMDc3LS4zNzcuMjAzLS4zOS40OXEtLjAwMi4wNjMgMCAuMTNjLS4wMDIgMi42MDIgMCA1LjIwNC0uMDAzIDcuODA1IDAgLjQyLS4wNDcuODM2LS4yMTUgMS4yMjctLjI3OC42NC0uNzcgMS4wNC0xLjQzNCAxLjIzM3EtLjUyNi4xNTItMS4wNzUuMTcyYy0uOTYuMDM2LTEuNzU1LS42LTEuOTItMS41NDQtLjE0LS44MTIuMjMtMS42ODUgMS4xNTQtMi4wNzUuMzU3LS4xNS43My0uMjMyIDEuMTA4LS4zMS4yODctLjA2LjU3NS0uMTE2Ljg2LS4xNzdxLjU3NC0uMTI2LjYtLjcxNHYtLjE1cTAtNC40NDEuMDAyLTguODgyYzAtLjEyMy4wMTMtLjI1LjA0Mi0uMzcuMDctLjI4NS4yNzMtLjQ0OC41NDYtLjUxOC4yNTUtLjA2Ni41MTUtLjExMi43NzQtLjE2NXExLjEtLjIyNCAyLjItLjQ0NGwyLjI3LS40NnExLjAwNS0uMjAyIDIuMDEtLjQwM2MuMjItLjA0My40NDItLjA4OC42NjMtLjEwNi4zMS0uMDI1LjUyMy4xNy41NTQuNDgycS4wMTIuMTEuMDEyLjIyMy4wMDMgMi44NjYgMCA1LjczMnoiLz48L2c+PC9zdmc+", "Apple TV+": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iIzBhMGEwYSIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0iTTIwLjU3IDE3LjczNWgtMS44MTVsLTMuMzQtOS4yMDNoMS42MzNsMi4wMiA1Ljk4N2MuMDc1LjIzMS4yNzMuOS41ODYgMi4wMTJsLjI5Ny0uOTk3LjMzLTEuMDA2IDIuMDk0LTYuMDA0SDI0em0tNS4zNDQtLjA2NmE1LjggNS44IDAgMCAxLTEuNTUuMjA3Yy0xLjIzIDAtMS44NC0uNjkzLTEuODQtMi4wODdWOS42NDZoLTEuMDYzVjguNTMyaDEuMTIxVjcuMDgxbDEuNDc2LS42MDJ2Mi4wNjJoMS43MDd2MS4xMTNIMTMuMzh2NS44MDVjMCAuNDQ2LjA3NC43NS4yMTQuOTMycy4zOTYuMjY0Ljc1LjI2NGMuMjA3IDAgLjQ5NS0uMDQxLjg4My0uMTE1em0tNy4yOS01LjM0M2MuMDE3IDEuNzY0IDEuNTUgMi4zNTggMS41NjcgMi4zNjYtLjAxNy4wNDItLjI0OC44NDItLjgwOCAxLjY1OC0uNDg3LjcxLS45OSAxLjQxOC0xLjc5IDEuNDM1LS43ODMuMDE2LTEuMDMtLjQ2Mi0xLjkzLS40NjItLjg5IDAtMS4xNy40NDUtMS45MTMuNDc4LS43NTguMDI1LTEuMzQ0LS43NzUtMS44MzgtMS40ODQtLjk5OC0xLjQ1MS0xLjc2NS00LjA5OC0uNzM0LTUuODguNTEtLjg5IDEuNDI2LTEuNDUxIDIuNDE2LTEuNDYuNzUtLjAxNiAxLjQ2OC41MTIgMS45My41MTJzMS4zMjctLjYyNyAyLjIzNC0uNTM2Yy4zOC4wMTYgMS40NTIuMTU3IDIuMTM2IDEuMTU0LS4wNTguMDMzLTEuMjc4Ljc0My0xLjI3IDIuMjE5TTYuNDY4IDcuOTg4Yy40MDQtLjQ5NS42ODUtMS4xOC42MS0xLjg2NC0uNTg1LjAyNS0xLjI5NC4zODgtMS43MjMuODgzLS4zOC40MzctLjcxIDEuMTM4LS42MTkgMS44MDYuNjUyLjA1IDEuMzI4LS4zMzggMS43MzItLjgyNSIvPjwvZz48L3N2Zz4=", "Asana": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iI2YwNmE2YSIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0iTTE4Ljc4IDEyLjY1M2E1LjIyIDUuMjIgMCAxIDAgMCAxMC40NCA1LjIyIDUuMjIgMCAwIDAgMC0xMC40NG0tMTMuNTYgMGE1LjIyIDUuMjIgMCAxIDAgLjAwMSAxMC40MzkgNS4yMiA1LjIyIDAgMCAwLS4wMDEtMTAuNDM5bTEyLTYuNTI1YTUuMjIgNS4yMiAwIDEgMS0xMC40NCAwIDUuMjIgNS4yMiAwIDAgMSAxMC40NCAwIi8+PC9nPjwvc3ZnPg==", "Audible": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iI2Y4OTkxYyIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0iTTEyLjAwOCAxNy4zNjIgMjQgOS44ODV2Mi4wMjhsLTExLjk5MiA3LjUwOUwwIDExLjkxMlY5Ljg4NmwxMi4wMDggNy40Nzd6bTAtOS4zNzhjLTIuNzA5IDAtNS4wODUgMS4zNjMtNi40NDggMy40Ny4xMTEtLjExMS4xNzUtLjE3NS4yODYtLjI1NCAzLjM3NC0yLjgwNCA4LjIzNy0yLjE3IDEwLjg4MyAxLjM2MmwxLjc1OC0xLjEyNGMtMS4zOTQtMi4wNDQtMy43ODYtMy40NTQtNi40OC0zLjQ1NG0wIDMuNDdhNC40IDQuNCAwIDAgMC0zLjU0OCAxLjgyMSAzLjYgMy42IDAgMCAxIDIuMTM5LS42OTdjMS4yOTkgMCAyLjQ1NS42NjYgMy4yMzIgMS43OWwxLjY3OS0xLjA0NWMtLjcyOS0xLjE1Ny0yLjAyOC0xLjg3LTMuNTAxLTEuODdNMy44OTcgOC40MTJjNC45NDMtMy44OTcgMTEuOTI5LTIuODM2IDE1LjY1MiAyLjM0NGwuMDMxLjAzMiAxLjgyMi0xLjEyNWExMS4yMSAxMS4yMSAwIDAgMC05LjM5NC01LjA4NWMtMy44OTcgMC03LjM2NiAxLjk5Ni05LjM5NCA1LjA4NS4zNjQtLjQxMi44MjQtLjkwMyAxLjI4My0xLjI1MSIvPjwvZz48L3N2Zz4=", "Audiomack": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iI2ZmYTIwMCIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iIzAwMDAwMCI+PHBhdGggZD0iTS4zMzEgMTEuMzc4cy41NDItLjA4OS43NjUuMTQ0LjA3Ny43MTYtLjIyLjcyNGMtLjI5Ni4wMS0uNTcuMDYzLS43NjQtLjE0NGEuNDQ0LjQ0NCAwIDAgMSAuMjE5LS43MjRtNS44ODEgMy4yOTNjLS4wNTIuMDEtLjEwNy0uMDE4LS4xNjQtLjA2LS4zODgtLjU0LS41MjktMi4zOTItLjcwNy0yLjUwMi0uMTg1LS4xMTQtLjg1NCAxLjAyNi0yLjE4Ni45MDMtLjU1Ny0uMDUxLTEuMTI0LS40MTItMS40NTctLjY2Mi4wMy0uNDIuMDM2LTEuNDAzLjg2NS0xLjA4My41MDQuMTk0IDEuMzY3LjcyNiAyLjEyNS0uMjMuODM4LTEuMDU4IDEuMy0uNzUgMS41NzctLjUycy4wOTIgMS40MjUuNTA2IDEuMDljLjQxMy0uMzM0IDIuMDgyLTIuNDEgMi4wODItMi40MXMxLjI5Mi0xLjMwMyAxLjQ5LjA2NyAxLjA0IDIuODg4IDEuMjYzIDIuODQ1IDIuODIyLTUuMzI1IDMuMTk1LTUuNjY2IDEuNjI1LS4yOTYgMS41NjUuNTc4LS4xODcgNi4zMDgtLjE4NyA2LjMwOC0uMTQ3IDEuNTMxLjA5My43MTNjLjA5OS0uMzQuMjA2LS42NDUuMzM5LTEuMDAzYTk4OSA5ODkgMCAwIDAgMi4yNzgtNy4zNjhsLjMxNy0xLjA5YTQgNCAwIDAgMSAuMDk3LS4zM2MuMDQ2LS4xNTQuMDc2LS4yNTUuMDg2LS4yODIuMDI0LS4wNjguMDkyLS4xMi4xODgtLjE1Ny4wOTctLjA2MS4yLS4wNjQuMzE3LS4wNjcuMzAyLS4wMjcuNjkuMDEyIDEuMDQuMTEyLjEwMiAwIC4yMTIuMDM3LjMxNy4xMTJzLjAwNiAwIC4wMTUuMDFjLjAwMyAwIC4wMDUgMCAuMDA4LjAxYS41LjUgMCAwIDEgLjA5OC4wOTVjLjAwMSAwIC4wMDIgMCAuMDA0LjAxYTEgMSAwIDAgMSAuMDUxLjA3M2MuMTk2LjI4Ni4zMTUuODE0LjE5NSAxLjc1LS4zIDIuMzM1LS41MzEgNy4xNC0uNTMxIDcuMTRzLS4wNDcuMjI5LjQzNS0uNzgzcS4wMjctLjA1MS4wNTgtLjA5OGEuNC40IDAgMCAwIC4wOTEtLjA4NWMuMjk4LS4zNTQgMS4wOTctLjU2MyAxLjY1MS0uNTU4LjIzNC4wMjguNDMuMDg3LjU0Ny4xNi4yMTguMzMzLjA5IDEuNTYyLjA5IDEuNTYyLS40NjIuMDQzLTEuMzQxLjI5MS0xLjY1My4zMzctLjMxMS4wNDYtLjc4NSAyLjA3LTEuNDQzIDEuODYzcy0yLjEyNS0xLjEyNy0yLjEyNS0xLjI1M2E5OCA5OCAwIDAgMSAuMTUyLTEuODd2LS4wMTRjLjAyMi0uMjczLjAwMy0uMzkyLS4xMjMtLjEyLS4xMDkuMjM1LS41ODEgMS43MzYtMS4xMDggMy4zNzEtLjA1Ni4xNDMtMS4wNTEgMy4xNTYtMS4xODIgMy41MjMtLjE1Ni40MjctLjI4Ny43NTMtLjM3Ny45MjEtLjEzOC4xODctLjMyNC4zMDQtLjU4My4yMjYtLjY0Ni0uMTk2LTEuNDY1LTEuMDktMS40NzMtMS4zMS0uMDE1LTEuMjUxLjA2LTcuOTc0LS4yNDItNy40MTQtLjMxMS41NzUtMi43MyA0LjU2MS0yLjczIDQuNTYxLS4wNC4wMS0uMDcuMDEtLjEwNi4wMS0uMTcyLS4wMTktLjQzNy0uMDc0LS41MS0uMjM4cS0uMDA3LS4wMTQtLjAxMy0uMDI4bC0uMDE0LS4wNGMtLjAzMy0uMTEtLjA0Ni0uMjMtLjA3NS0uMzI3YTQxIDQxIDAgMCAwLS40NjMtMS40MmMtLjI3OS0uOTA5LS41NjYtMS44MzctLjYxMy0xLjk0LS4wOTItLjItLjIyNy0uMTE2LS4zNDcgMC0uNTQuNDU4LTEuNjg3IDIuNDgtMi43MjMgMi41OSIvPjwvZz48L3N2Zz4=", "Bandcamp": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iIzFkYTBjMyIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0ibTAgMTguNzUgNy40MzctMTMuNUgyNGwtNy40MzggMTMuNXoiLz48L2c+PC9zdmc+", "Beatport": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iIzAxZmY5NSIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iIzAwMDAwMCI+PHBhdGggZD0iTTIxLjQyOSAxNy4wNTVhNy4xIDcuMSAwIDAgMS0uNzk0IDMuMjQ2IDYuOSA2LjkgMCAwIDEtMi4xODEgMi40OTIgNi43IDYuNyAwIDAgMS0zLjA2MyAxLjE2MyA2LjY1IDYuNjUgMCAwIDEtMy4yMzktLjQzNCA2LjggNi44IDAgMCAxLTIuNjY4LTEuOTMyIDcgNyAwIDAgMS0xLjQ4MS0yLjk4MyA3LjEgNy4xIDAgMCAxIC4wNDktMy4zNDUgNyA3IDAgMCAxIDEuNTY2LTIuOTM3bC00LjYyNiA0LjczLTIuNDIxLTIuNDc5IDUuMjAxLTUuMjY1YTMuOCAzLjggMCAwIDAgMS4wNjYtMi42NzVWMGgzLjQxdjYuNjEzYTcuMiA3LjIgMCAwIDEtLjUxOSAyLjc5NCA3IDcgMCAwIDEtMS41NTkgMi4zNTNsLS4xNTMuMTU2YTYuNzcgNi43NyAwIDAgMSAzLjQ5LTEuNzI1IDYuNyA2LjcgMCAwIDEgMy44NDUuNSA2Ljg3IDYuODcgMCAwIDEgMi45NTkgMi41NjQgNy4xIDcuMSAwIDAgMSAxLjExOCAzLjhtLTMuMDg5IDBhMy45IDMuOSAwIDAgMC0uNjExLTIuMTMzIDMuNzUgMy43NSAwIDAgMC0xLjY2Ni0xLjQyNCAzLjY1IDMuNjUgMCAwIDAtMi4xNTgtLjIzMyAzLjcgMy43IDAgMCAwLTEuOTIgMS4wMzcgMy44NSAzLjg1IDAgMCAwLTEuMDMxIDEuOTU1IDMuOSAzLjkgMCAwIDAgLjIwNSAyLjIxM2MuMjgyLjcuNzYgMS4yOTkgMS4zNzQgMS43MjFhMy42NyAzLjY3IDAgMCAwIDIuMDc2LjY0NyAzLjY0IDMuNjQgMCAwIDAgMi42MzUtMS4wOTZjLjM0Ny0uMzUxLjYyMi0uNzcuODEtMS4yMzFzLjI4NS0uOTU2LjI4Ni0xLjQ1NiIvPjwvZz48L3N2Zz4=", "Bilibili": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iIzAwYTFkNiIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0iTTE3LjgxMyA0LjY1M2guODU0cTIuMjY2LjA4IDMuNzczIDEuNTc0UTIzLjk0NiA3LjcyIDI0IDkuOTg3djcuMzZxLS4wNTQgMi4yNjYtMS41NiAzLjc3M2MtMS41MDYgMS41MDctMi4yNjIgMS41MjQtMy43NzMgMS41Nkg1LjMzM3EtMi4yNjYtLjA1NC0zLjc3My0xLjU2Qy4wNTMgMTkuNjE0LjAzNiAxOC44NTggMCAxNy4zNDd2LTcuMzZxLjA1NC0yLjI2NyAxLjU2LTMuNzZ0My43NzMtMS41NzRoLjc3NGwtMS4xNzQtMS4xMmExLjIzIDEuMjMgMCAwIDEtLjM3My0uOTA2cTAtLjUzNC4zNzMtLjkwN2wuMDI3LS4wMjdxLjQtLjM3My45Mi0uMzczdC45Mi4zNzNMOS42NTMgNC40NHEuMTA3LjEwNi4xODcuMjEzaDQuMjY3YS44LjggMCAwIDEgLjE2LS4yMTNsMi44NTMtMi43NDdxLjQtLjM3My45Mi0uMzczYy4zNDcgMCAuNjYyLjE1MS45MjkuNHMuMzkxLjU1MS4zOTEuOTA3cTAgLjUzMi0uMzczLjkwNnpNNS4zMzMgNy4yNHEtMS4xMi4wMjctMS44OC43NzMtLjc2Ljc0OC0uNzg2IDEuODk0djcuNTJxLjAyNiAxLjE0Ni43ODYgMS44OTN0MS44OC43NzNoMTMuMzM0cTEuMTItLjAyNiAxLjg4LS43NzN0Ljc4Ni0xLjg5M3YtNy41MnEtLjAyNi0xLjE0Ny0uNzg2LTEuODk0dC0xLjg4LS43NzN6TTggMTEuMTA3cS41NiAwIC45MzMuMzczLjM3NS4zNzQuNC45NnYxLjE3M3EtLjAyNS41ODYtLjQuOTYtLjM3My4zNzUtLjkzMy4zNzRjLS41Ni0uMDAxLS42ODQtLjEyNS0uOTMzLS4zNzRxLS4zNzUtLjM3My0uNC0uOTZWMTIuNDRxMC0uNTYuMzg2LS45NDcuMzg3LS4zODYuOTQ3LS4zODZtOCAwcS41NiAwIC45MzMuMzczLjM3NS4zNzQuNC45NnYxLjE3M3EtLjAyNS41ODYtLjQuOTYtLjM3My4zNzUtLjkzMy4zNzRjLS41Ni0uMDAxLS42ODQtLjEyNS0uOTMzLS4zNzRxLS4zNzUtLjM3My0uNC0uOTZWMTIuNDRxLjAyNS0uNTg2LjQtLjk2LjM3My0uMzczLjkzMy0uMzczIi8+PC9nPjwvc3ZnPg==", "Box": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iIzAwNjFkNSIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0iTS45NTkgNS41MjNjLS41NCAwLS45NTkuNDItLjk1OS44OTl2Ny41NDlhNC41OSA0LjU5IDAgMCAwIDQuNjEzIDQuNDk0IDQuNzIgNC43MiAwIDAgMCA0LjEzNS0yLjQ1N2MuNzc5IDEuNDM4IDIuMzM3IDIuNDU3IDQuMDc0IDIuNDU3IDIuNTc3IDAgNC42NzQtMi4wMzcgNC42NzQtNC42MTMuMDYtMi40NTctMi4wMzctNC40OTUtNC42MTMtNC40OTUtMS43MzggMC0zLjI5NS45NTktNC4wNzQgMi4zOTctLjc4LTEuNDM4LTIuMzM4LTIuMzk3LTQuMTM1LTIuMzk3LTEuMDc5IDAtMi4wMzguMzYtMi44MTcuODk5VjYuNDIyYS45Mi45MiAwIDAgMC0uODk4LS44OTlNMTcuNjAyIDkuMjZhLjk1Ljk1IDAgMCAwLS43MDQuMTU4Yy0uMzYuMy0uNDc5Ljg5OS0uMTggMS4zMThsMi4zOTcgMy4xMTYtMi4zOTYgMy4xMTVjLS4zLjQyLS4yNC45Ni4xOCAxLjI2LjQxOS4zIDEuMDE2LjI5OCAxLjMxNi0uMTIybDIuMDM5LTIuNjM2IDIuMDk2IDIuNjk3Yy4zLjM2Ljg5OS40MTkgMS4zMTguMTIuMzYtLjMuNDItLjg0LjEyMS0xLjI1OWwtMi4zMzgtMy4xMTUgMi4zMzgtMy4wNTdjLjMtLjQxOS4yOTgtMS4wMTgtLjEyMS0xLjMxOC0uNDgtLjMtMS4wMTktLjI0LTEuMzE4LjE4bC0yLjA5NiAyLjU3Ni0yLjA0LTIuNjk1Yy0uMTQ5LS4xOC0uMzczLS4zLS42MTItLjMzOE00LjYxMyAxMS4xNTRjMS41NTggMCAyLjgxNyAxLjI2IDIuODE3IDIuNzU4IDAgMS41NTgtMS4yNTkgMi43NTYtMi44MTcgMi43NTZzLTIuODE2LTEuMTk4LTIuODE2LTIuNzU2YzAtMS40OTggMS4yNTgtMi43NTggMi44MTYtMi43NThtOC4yNyAwYzEuNTU4IDAgMi44MTYgMS4yNiAyLjgxNiAyLjc1OC0uMDYgMS41NTgtMS4zMTggMi43NTYtMi44MTYgMi43NTYtMS41NTggMC0yLjgxNy0xLjE5OC0yLjgxNy0yLjc1NiAwLTEuNDk4IDEuMjU5LTIuNzU4IDIuODE3LTIuNzU4Ii8+PC9nPjwvc3ZnPg==", "Claude": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iI2Q5Nzc1NyIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0ibTQuNzE0IDE1Ljk1NiA0LjcxOC0yLjY0OC4wNzktLjIzLS4wOC0uMTI4aC0uMjNsLS43OS0uMDQ4LTIuNjk1LS4wNzMtMi4zMzctLjA5Ny0yLjI2NS0uMTIyLS41Ny0uMTIxLS41MzUtLjcwNC4wNTUtLjM1My40OC0uMzIxLjY4NS4wNiAxLjUxOC4xMDQgMi4yNzcuMTU3IDEuNjUxLjA5OCAyLjQ0Ny4yNTVoLjM4OWwuMDU0LS4xNTgtLjEzMy0uMDk3LS4xMDMtLjA5OC0yLjM1Ni0xLjU5Ni0yLjU1LTEuNjg4LTEuMzM2LS45NzItLjcyMi0uNDkxTDIgNi4yMjNsLS4xNTgtMS4wMDguNjU2LS43MjIuODguMDYuMjI0LjA2MS44OTMuNjg2IDEuOTA2IDEuNDc2IDIuNDkgMS44MzMuMzY0LjMwNC4xNDYtLjEwNC4wMTgtLjA3Mi0uMTY0LS4yNzQtMS4zNTQtMi40NDYtMS40NDUtMi40OS0uNjQ0LTEuMDMyLS4xNy0uNjE5YTMgMyAwIDAgMS0uMTAzLS43MjlMNi4yODcuMTMzIDYuNyAwbC45OTUuMTM0LjQyLjM2NC42MTkgMS40MTVMOS43MzUgNC4xNGwxLjU1NSAzLjAzLjQ1NS44OTguMjQzLjgzMi4wOS4yNTVoLjE1OVY5LjAxbC4xMjctMS43MDYuMjM3LTIuMDk1LjIzLTIuNjk1LjA4LS43Ni4zNzYtLjkxLjc0Ny0uNDkyLjU4My4yOC40OC42ODUtLjA2Ny40NDQtLjI4NiAxLjg1MS0uNTU4IDIuOTAzLS4zNjUgMS45NDJoLjIxM2wuMjQzLS4yNDIuOTgzLTEuMzA2IDEuNjUyLTIuMDY0LjcyOC0uODIuODUtLjkwNC41NDctLjQzMWgxLjAzMmwuNzU5IDEuMTI5LS4zNCAxLjE2Ni0xLjA2MyAxLjM0Ny0uODggMS4xNDItMS4yNjMgMS43LS43OSAxLjM2LjA3NC4xMS4xODgtLjAyIDIuODUzLS42MDYgMS41NDItLjI4IDEuODQtLjMxNS44MzIuMzg4LjA5LjM5NS0uMzI3LjgwNy0xLjk2Ny40ODYtMi4zMDcuNDYyLTMuNDM2LjgxMy0uMDQzLjAzLjA0OS4wNjEgMS41NDguMTQ2LjY2Mi4wMzZoMS42MmwzLjAxOC4yMjUuNzkuNTIyLjQ3My42MzgtLjA4LjQ4NS0xLjIxMy42Mi0xLjY0LS4zODktMy44MjUtLjkxLTEuMzEtLjMyOWgtLjE4M3YuMTFsMS4wOTMgMS4wNjggMi4wMDMgMS44MSAyLjUwOCAyLjMzLjEyNy41NzgtLjMyMS40NTUtLjM0LS4wNDktMi4yMDQtMS42NTctLjg1LS43NDctMS45MjUtMS42MmgtLjEyN3YuMTdsLjQ0My42NDkgMi4zNDMgMy41MjEuMTIyIDEuMDgtLjE3LjM1My0uNjA3LjIxMy0uNjY4LS4xMjItMS4zNzItMS45MjQtMS40MTUtMi4xNjgtMS4xNDEtMS45NDMtLjE0LjA4LS42NzQgNy4yNTQtLjMxNi4zNy0uNzI4LjI4LS42MDctLjQ2MS0uMzIyLS43NDcuMzIyLTEuNDc2LjM4OC0xLjkyNC4zMTYtMS41My4yODUtMS45LjE3LS42MzItLjAxMi0uMDQyLS4xNC4wMTgtMS40MzIgMS45NjctMi4xOCAyLjk0NS0xLjcyNCAxLjg0NS0uNDEzLjE2NC0uNzE2LS4zNy4wNjYtLjY2Mi40MDEtLjU4OSAyLjM4Ni0zLjAzNiAxLjQzOS0xLjg4Mi45MjktMS4wODYtLjAwNi0uMTU4aC0uMDU1TDQuMTM4IDE4LjU2bC0xLjEzLjE0Ni0uNDg1LS40NTYuMDYtLjc0Ni4yMzEtLjI0MyAxLjkwNy0xLjMxMloiLz48L2c+PC9zdmc+", "Claude Pro": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iI2Q5Nzc1NyIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0ibTQuNzE0IDE1Ljk1NiA0LjcxOC0yLjY0OC4wNzktLjIzLS4wOC0uMTI4aC0uMjNsLS43OS0uMDQ4LTIuNjk1LS4wNzMtMi4zMzctLjA5Ny0yLjI2NS0uMTIyLS41Ny0uMTIxLS41MzUtLjcwNC4wNTUtLjM1My40OC0uMzIxLjY4NS4wNiAxLjUxOC4xMDQgMi4yNzcuMTU3IDEuNjUxLjA5OCAyLjQ0Ny4yNTVoLjM4OWwuMDU0LS4xNTgtLjEzMy0uMDk3LS4xMDMtLjA5OC0yLjM1Ni0xLjU5Ni0yLjU1LTEuNjg4LTEuMzM2LS45NzItLjcyMi0uNDkxTDIgNi4yMjNsLS4xNTgtMS4wMDguNjU2LS43MjIuODguMDYuMjI0LjA2MS44OTMuNjg2IDEuOTA2IDEuNDc2IDIuNDkgMS44MzMuMzY0LjMwNC4xNDYtLjEwNC4wMTgtLjA3Mi0uMTY0LS4yNzQtMS4zNTQtMi40NDYtMS40NDUtMi40OS0uNjQ0LTEuMDMyLS4xNy0uNjE5YTMgMyAwIDAgMS0uMTAzLS43MjlMNi4yODcuMTMzIDYuNyAwbC45OTUuMTM0LjQyLjM2NC42MTkgMS40MTVMOS43MzUgNC4xNGwxLjU1NSAzLjAzLjQ1NS44OTguMjQzLjgzMi4wOS4yNTVoLjE1OVY5LjAxbC4xMjctMS43MDYuMjM3LTIuMDk1LjIzLTIuNjk1LjA4LS43Ni4zNzYtLjkxLjc0Ny0uNDkyLjU4My4yOC40OC42ODUtLjA2Ny40NDQtLjI4NiAxLjg1MS0uNTU4IDIuOTAzLS4zNjUgMS45NDJoLjIxM2wuMjQzLS4yNDIuOTgzLTEuMzA2IDEuNjUyLTIuMDY0LjcyOC0uODIuODUtLjkwNC41NDctLjQzMWgxLjAzMmwuNzU5IDEuMTI5LS4zNCAxLjE2Ni0xLjA2MyAxLjM0Ny0uODggMS4xNDItMS4yNjMgMS43LS43OSAxLjM2LjA3NC4xMS4xODgtLjAyIDIuODUzLS42MDYgMS41NDItLjI4IDEuODQtLjMxNS44MzIuMzg4LjA5LjM5NS0uMzI3LjgwNy0xLjk2Ny40ODYtMi4zMDcuNDYyLTMuNDM2LjgxMy0uMDQzLjAzLjA0OS4wNjEgMS41NDguMTQ2LjY2Mi4wMzZoMS42MmwzLjAxOC4yMjUuNzkuNTIyLjQ3My42MzgtLjA4LjQ4NS0xLjIxMy42Mi0xLjY0LS4zODktMy44MjUtLjkxLTEuMzEtLjMyOWgtLjE4M3YuMTFsMS4wOTMgMS4wNjggMi4wMDMgMS44MSAyLjUwOCAyLjMzLjEyNy41NzgtLjMyMS40NTUtLjM0LS4wNDktMi4yMDQtMS42NTctLjg1LS43NDctMS45MjUtMS42MmgtLjEyN3YuMTdsLjQ0My42NDkgMi4zNDMgMy41MjEuMTIyIDEuMDgtLjE3LjM1My0uNjA3LjIxMy0uNjY4LS4xMjItMS4zNzItMS45MjQtMS40MTUtMi4xNjgtMS4xNDEtMS45NDMtLjE0LjA4LS42NzQgNy4yNTQtLjMxNi4zNy0uNzI4LjI4LS42MDctLjQ2MS0uMzIyLS43NDcuMzIyLTEuNDc2LjM4OC0xLjkyNC4zMTYtMS41My4yODUtMS45LjE3LS42MzItLjAxMi0uMDQyLS4xNC4wMTgtMS40MzIgMS45NjctMi4xOCAyLjk0NS0xLjcyNCAxLjg0NS0uNDEzLjE2NC0uNzE2LS4zNy4wNjYtLjY2Mi40MDEtLjU4OSAyLjM4Ni0zLjAzNiAxLjQzOS0xLjg4Mi45MjktMS4wODYtLjAwNi0uMTU4aC0uMDU1TDQuMTM4IDE4LjU2bC0xLjEzLjE0Ni0uNDg1LS40NTYuMDYtLjc0Ni4yMzEtLjI0MyAxLjkwNy0xLjMxMloiLz48L2c+PC9zdmc+", "ClickUp": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iIzdiNjhlZSIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0ibTIgMTguNDM5IDMuNjktMi44MjhjMS45NjEgMi41NiA0LjA0NCAzLjczOSA2LjM2MyAzLjczOSAyLjMwNyAwIDQuMzMtMS4xNjYgNi4yMDMtMy43MDRMMjIgMTguNDA1QzE5LjI5OCAyMi4wNjUgMTUuOTQxIDI0IDEyLjA1MyAyNCA4LjE3OCAyNCA0Ljc4OCAyMi4wNzggMiAxOC40MzlNMTIuMDQgNi4xNWwtNi41NjggNS42Ni0zLjAzNi0zLjUyTDEyLjA1NSAwbDkuNTQzIDguMjk2LTMuMDUgMy41MDl6Ii8+PC9nPjwvc3ZnPg==", "Coursera": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iIzAwNTZkMiIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0iTTExLjM3NCAyMy45NzdjLTQuMTgzLS4yMS04LjAwNi0yLjYyNi05Ljk1OS02LjM0Ny0yLjA5Ny0zLjg1OC0xLjg3MS04Ljg2NC43MzItMTIuNDU0QzQuNzQ4IDEuMzM4IDkuNDk3LS42OTggMTQuMjgxLjIzYzQuNTgzLjg1NyA4LjM1MSA0LjQ5NCA5LjM1OCA4LjkxMSAxLjEyMiA0LjM0NC0uNDIzIDkuMTczLTMuOTI1IDEyLjA0LTIuMjg5IDEuOTUzLTUuMjk1IDIuOTU2LTguMzQgMi43OTd6bTcuNzA1LTguMDVhNTg5IDU4OSAwIDAgMC0zLjE3MS0xLjg4N2MtLjkwMyAxLjQ4My0yLjg4NSAyLjI0OC00LjU3IDEuNjY1LTIuMDI0LS42MzktMy4zOTQtMi45ODctMi40ODgtNS4xMzQuODAxLTIuMDA5IDIuNzktMi43MDcgNC4zNTctMi40NjRhNC4yIDQuMiAwIDAgMSAyLjYyMyAxLjY2OWMxLjA3Ny0uNjMxIDIuMTI4LTEuMjE4IDMuMTczLTEuODU1LTIuMDMtMy4xMTgtNi4xNTEtNC4yOTQtOS42NTYtMi43NTQtMy4xMyAxLjQyMy00Ljg5IDQuNjgtNC4zODggNy45MTkuNTQgMy41OTggMy43MyA2LjQ4NiA3LjcxNiA2LjQwNGE3LjY2IDcuNjYgMCAwIDAgNi40MDQtMy41NjMiLz48L2c+PC9zdmc+", "Cursor": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iIzAwMDAwMCIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0iTTExLjUwMy4xMzEgMS44OTEgNS42NzhhLjg0Ljg0IDAgMCAwLS40Mi43MjZ2MTEuMTg4YzAgLjMuMTYyLjU3NS40Mi43MjRsOS42MDkgNS41NWExIDEgMCAwIDAgLjk5OCAwbDkuNjEtNS41NWEuODQuODQgMCAwIDAgLjQyLS43MjRWNi40MDRhLjg0Ljg0IDAgMCAwLS40Mi0uNzI2TDEyLjQ5Ny4xMzFhMS4wMSAxLjAxIDAgMCAwLS45OTYgME0yLjY1NyA2LjMzOGgxOC41NWMuMjYzIDAgLjQzLjI4Ny4yOTcuNTE1TDEyLjIzIDIyLjkxOGMtLjA2Mi4xMDctLjIyOS4wNjQtLjIyOS0uMDZWMTIuMzM1YS41OS41OSAwIDAgMC0uMjk1LS41MWwtOS4xMS01LjI1N2MtLjEwOS0uMDYzLS4wNjQtLjIzLjA2MS0uMjMiLz48L2c+PC9zdmc+", "DAZN": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iIzBjMGMwYyIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2YwZjBlOCI+PHBhdGggZD0ibTE0Ljc3NCA4LjI5MS43NzItMi41OTYuNzkgMi41OTZ6bTMuODQ4IDIuMjY4LTIuMDI1LTYuMTI4cS0uMDY4LS4yMDMtLjE1NC0uMjY2YS41LjUgMCAwIDAtLjI4LS4wNjNoLTEuMTJhLjUuNSAwIDAgMC0uMjg0LjA2OHEtLjA5LjA2Ny0uMTQ5LjI2MWwtMi4wNDUgNi4xMjhxLS4wMzguMDQ4LS4wMzguMTkyIDAgLjIyMy4yNy4yMjNoLjg0cS4xMTQgMCAuMTg3LS4wMWEuMi4yIDAgMCAwIC4xMTYtLjA0OC4zLjMgMCAwIDAgLjA3Ny0uMTE2cS4wMzMtLjA3Ny4wNzItLjIwMmwuMzE4LTEuMDcxaDIuMzA2bC4zMjcgMS4wNTFxLjAzOC4xMzQuMDc3LjIxM2EuNC40IDAgMCAwIC4wODcuMTJxLjA0Ny4wNDMuMTE0LjA1M2guMDAycS4wNjguMDEuMTczLjAxaC44OTdxLjI3IDAgLjI3LS4yMjNhMSAxIDAgMCAwLS4wMDUtLjA5IDEgMSAwIDAgMC0uMDM2LS4xMDh6bS0uOTk0IDIuNDY3aC0uNjQ2cS0uMjUyIDAtLjMzMy4wNzItLjA4Mi4wNzMtLjA4Mi4yOTV2My42MzhsLTEuOTEtMy42NDdxLS4xMTQtLjIzMi0uMjI2LS4yOTUtLjExMS0uMDYyLS4zOS0uMDYzaC0uNTk5cS0uMjUgMC0uMzMyLjA3M3QtLjA4Mi4yOTR2Ni4xMzhxMCAuMjIyLjA3Ny4yOTR0LjMyOC4wNzJoLjY1NnEuMjUgMCAuMzMyLS4wNzJ0LjA4Mi0uMjk0di0zLjY0OGwxLjkxIDMuNjU3cS4xMTUuMjMyLjIyNy4yOTUuMTEuMDYzLjM5LjA2MmguNTk4cS4yNSAwIC4zMzMtLjA3Mi4wODItLjA3Mi4wODItLjI5NHYtNi4xMzhxMC0uMjIyLS4wODItLjI5NC0uMDgyLS4wNzMtLjMzMy0uMDczbTMuMjAzLS41ODEgMS42NjUgMS42NjV2OC4zODVIMS41MDVWMTQuMTFsMS42NjMtMS42NjRhLjYzLjYzIDAgMCAwIDAtLjg5TDEuNTA0IDkuODkxVjEuNTA1aDIwLjk5MXY4LjM4NGwtMS42NjUgMS42NjZhLjYzLjYzIDAgMCAwIDAgLjg5ek0yNCAwSDB2MTAuNjEzTDEuMzg3IDEyIDAgMTMuMzg3VjI0aDI0VjEzLjM4N0wyMi42MTMgMTIgMjQgMTAuNjEzek0xMC42NyAxOC40NjlINy45NmwyLjg1NS00LjAxNGEuNy43IDAgMCAwIC4wODctLjE1NS40LjQgMCAwIDAgLjAxOS0uMTM1di0uNzcycTAtLjIyMi0uMDgyLS4yOTQtLjA4Mi0uMDczLS4zMzQtLjA3M0g2LjM4MnEtLjIyMyAwLS4yOS4wODItLjA2OC4wODItLjA2OC4zNDN2LjU4cTAgLjI1OS4wNjguMzQxLjA2Ny4wODMuMjkuMDgzaDIuNTQ1TDYuMTEgMTguNDY5YS40NC40NCAwIDAgMC0uMTA3LjI3di43OTJxMCAuMjIxLjA4Mi4yOTQuMDgzLjA3Mi4zMzQuMDcyaDQuMjVxLjIyMiAwIC4yOS0uMDgxLjA2OC0uMDgzLjA2OC0uMzQ0di0uNTc5cTAtLjI2LS4wNjgtLjM0MnQtLjI5LS4wODJ6TTkuNDA4IDguMjMzcTAgLjM5Ni0uMDUyLjY2MWExLjEgMS4xIDAgMCAxLS4xNzQuNDMuNjUuNjUgMCAwIDEtLjMxOC4yMzEgMS41IDEuNSAwIDAgMS0uNDg3LjA2OGgtLjc5di00LjE3aC43OXEuNTUuMDAyLjc5LjMyNC4yNC4zMjMuMjQxIDEuMDY3em0xLjM4LTIuNzg5cS0uMzM4LS42ODYtLjkyMS0xLjAxMy0uNTg1LS4zMjgtMS40Ny0uMzI4SDYuNDE4cS0uMjUgMC0uMzMzLjA3Mi0uMDgyLjA3NC0uMDgyLjI5NHY2LjEzOHEwIC4yMjIuMDgyLjI5NXQuMzMzLjA3MmgyLjIxOHExLjU3MiAwIDIuMTUtMS4zNDIuMTM1LS4zMDguMTg4LS42MjJhNSA1IDAgMCAwIC4wNTQtLjc5NlY2LjkxMXEwLS41NS0uMDU0LS44NjhhMi4yIDIuMiAwIDAgMC0uMTkzLS42MTJ6Ii8+PC9nPjwvc3ZnPg==", "DaVinci Resolve": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iIzIzM2E1MSIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0iTTE3LjYyMSAwIDUuOTc3LjAwNGMtMS4zNyAwLTIuNzU2LjM0NS0zLjc2MiAxLjExYTQuOSA0LjkgMCAwIDAtMS42MSAyLjAwM0MuMjMzIDMuOTMgMCA1LjAyIDAgNS45NTFsLjAxMiAxMi4yYy4wMDIgMS42MDQuNDc5IDMuMDU3IDEuNDYxIDQuMTEyLjk4NCAxLjA1NiAyLjQ2MiAxLjY4MyA0LjMzMSAxLjY5MUwxNi44NTYgMjRjMS4yNi4wMDUgMy4wOTUtLjAzNiA0LjMwMy0uNzE0IDEuMDc1LS42MDUgMi4wMjUtMS41NTYgMi40OTctMi45ODQuMjc4LS44NC4zNDUtMi4wODQuMzQ0LTMuMTQ3bC0uMDIxLTExLjEzYy0uMDAyLS44ODgtLjE1LTIuMDIzLS41NDctMi45MzQtLjQyNS0uOTc2LTEuMTgxLTEuODE1LTIuMzIyLTIuNDI1QzIwLjM1My4yNiAxOS4xMjMgMCAxNy42MjIgMHptMCAuOTNjMS4zNzggMCAyLjUzOC4yOTUgMy4wNC41NjUuOTc3LjUyMyAxLjU0NCAxLjE2NiAxLjg4OSAxLjk2LjMxNS43MjEuNDcgMS43OTMuNDczIDIuNTcybC4wMTggMTEuMTNjLjAwMiAxLjAxMy0uMDk3IDIuMjU3LS4yOTggMi44Ni0uMzk2IDEuMjAyLTEuMTQ2IDEuOTQ2LTIuMDYzIDIuNDYyLS44MTQuNDU3LTIuNjEyLjU5My0zLjgyLjU4OGwtMTEuMDUtLjA0NGMtMS42NTctLjAwNy0yLjgzMi0uNTM0LTMuNjI2LTEuMzg2LS43OTItLjg1MS0xLjIxMi0yLjA2LTEuMjEyLTMuNDg1TC45OTkgNS45NWMwLS44MjkuMTk2LTEuODI3LjQ3NC0yLjQzNy4zNDUtLjc1Ny43NS0xLjIwNyAxLjM2NS0xLjY3NEMzLjU4NSAxLjI3IDQuODY4Ljk3IDYuMDguOTd6bS01LjY2IDMuNDIzYy0xLjk3Ni4wODktMy4yMDQgMS42NTgtMy4yMTQgMy4yOS4wMTkgMS40NDMgMS42MzUgMy40ODEgMi44ODQgNC41My4xMi4wOTkuMTU0LjEwOS4zMy4xOC4wNjIuMDI1LjE5OC0uMDQ3LjMyNy0uMTM1LjM2LS4yNDUuOTkzLS45NDcgMS42NDgtMS43MzhhNy43IDcuNyAwIDAgMCAxLjAzMS0xLjY4M2MuNDA5LS44OS4yNjEtMS41OTkuMjM1LTEuODg4YTQgNCAwIDAgMC0uOTktMS42OTIgMy4zNiAzLjM2IDAgMCAwLTIuMjUxLS44NjRtNC4xNzIgNy45MjJhMTAuMiAxMC4yIDAgMCAwLTMuMjQ0LjYxYy0uMTUuMDU4LS4yNi4xLS4zNzQuMTctLjA1Ny4wMzYtLjExLjEzNS0uMTA1LjI5Mi4wMTcuNDMzLjI5IDEuMjc4LjYyNCAyLjI3LjM4NCAxLjEzNSAxLjA2NiAyLjI3IDEuODQ0IDIuNzRhMy4yMyAzLjIzIDAgMCAwIDIuNTMuMzQyYy44MzItLjI0MyAxLjU5NS0uODY4IDEuOTYyLTEuNTQ2Ljk4Ni0xLjgxOC4xOS0zLjU0OC0xLjEyMS00LjQxNy0uNDQ3LS4yOTYtMS4xMzMtLjQ0NS0xLjg5LS40NnEtLjExMS0uMDAxLS4yMjYtLjAwMW0tOC40MzIuMDM4YTYgNiAwIDAgMC0uNzUyLjA0N2MtLjU5Ni4wNzgtLjkzMi4yNzMtMS4yOS41MWEzLjE4IDMuMTggMCAwIDAtMS4zNjUgMS45NzljLS4wNzUuNTUyLS4wODYgMS4wNTMuMDMzIDEuNTA3LjQzMyAxLjM4OSAxLjMyNiAyLjIyMiAyLjg0NyAyLjQ1Mi42MzYuMDI4IDEuMzctLjA2MyAxLjk5LS40NSAxLjI2OS0uNzgyIDIuMDgtMy4xNyAyLjQxMi00Ljc0Mi4wNTMtLjE3Ni4wMzUtLjM1Ny0uMDEzLS40Mi0uMDA1LS4wNjctLjA0NC0uMTEzLS4xOS0uMTgzLS4zOTgtLjE5Mi0xLjMyLS40MTctMi4zNzUtLjZhNy43IDcuNyAwIDAgMC0xLjI5Ny0uMSIvPjwvZz48L3N2Zz4=", "Dailymotion": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iIzAwNjZkYyIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0iTTIxLjgyMyA3LjMyN2ExMS45IDExLjkgMCAwIDAtMi42MDYtMy44MTQgMTIuMSAxMi4xIDAgMCAwLTMuODY2LTIuNTdBMTIuMjUgMTIuMjUgMCAwIDAgMTAuNjE3IDBIMS44MzFhLjYuNiAwIDAgMC0uNjA5LjYwM3YzLjc2NGMwIC4xNjIuMDY0LjMxMi4xNzkuNDI2bDQuMTY0IDQuMTIzYS42MS42MSAwIDAgMCAuNDM5LjE3N2g0LjU2Yy44MDYgMCAxLjU2LjMxMyAyLjEyNS44OC41NTcuNTU5Ljg1NiAxLjI5Ni44NDMgMi4wNzUtLjAyOSAxLjU3MS0xLjM0MyAyLjg0OS0yLjkzMSAyLjg0OWgtNi43NGEuNjEuNjEgMCAwIDAtLjQzMi4xNzYuNjIuNjIgMCAwIDAtLjE3OC40Mjd2My43NjRjMCAuMTYyLjA2My4zMTIuMTc4LjQyN2w0LjEzOSA0LjA5OWEuNjUuNjUgMCAwIDAgLjQ3Ni4yMWgyLjU3MmExMi4zIDEyLjMgMCAwIDAgNC43MzMtLjk0NSAxMi4xNSAxMi4xNSAwIDAgMCAzLjg2Ni0yLjU3MSAxMiAxMiAwIDAgMCAyLjYwNy0zLjgxM2MuNjMzLTEuNDc5Ljk1Ni0zLjA1MS45NTYtNC42N3MtLjMyMS0zLjE5LS45NTYtNC42Njl6TTIuNDQxIDQuMTE4VjEuOTgybDIuOTQ1IDIuNzU1LjAwMSAyLjI5N3ptNC45NzUgMTcuODEzLTIuOTQ1LTIuOTE3di0yLjEzN2wyLjk0NSAyLjc1NXptLTIuMDA0LTUuODMyaDUuMTljMi4yNDggMCA0LjEwNy0xLjgwNyA0LjE0Ny00LjAzYTQuMDMgNC4wMyAwIDAgMC0xLjE5Mi0yLjkzNyA0LjIgNC4yIDAgMCAwLTIuOTk2LTEuMjM5SDYuNjA2VjUuMjE2aDMuOTk2YzEuODMxIDAgMy41NTMuNzA2IDQuODQ5IDEuOTg2YTYuNzI0IDYuNzI0IDAgMCAxLS4xNTIgOS43MzYgNi44OCA2Ljg4IDAgMCAxLTQuNjk3IDEuODRIOC4yNzVMNS40MTIgMTYuMXptMTUuMjg5LjFhMTAuOCAxMC44IDAgMCAxLTIuMzQ1IDMuNDMxIDEwLjkgMTAuOSAwIDAgMS0zLjQ4IDIuMzE0IDExIDExIDAgMCAxLTQuMjYuODQ3SDguNjMzdi0yLjgxNGgxLjkxNmMyLjE0NSAwIDQuMTYxLS44MDIgNS42NzUtMi4yNTRhNy44OCA3Ljg4IDAgMCAwIDIuNDUxLTUuNzI4YzAtMi4xNzctLjg3LTQuMjEtMi40NTEtNS43MjgtMS41MTQtMS40NTQtMy41MjgtMi4yNTQtNS42NzUtMi4yNTRoLTQuMTZMMy4zODMgMS4yMDJoNy4yMzRjMS40NzkgMCAyLjkxMS4yODUgNC4yNTkuODQ3YTExIDExIDAgMCAxIDMuNDggMi4zMTMgMTAuOCAxMC44IDAgMCAxIDIuMzQ1IDMuNDMyYy41NzEgMS4zMy44NiAyLjc0My44NiA0LjIwMnMtLjI4OSAyLjg3My0uODYgNC4yMDMiLz48L2c+PC9zdmc+", "DeepL": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iIzBmMmI0NiIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0iTTIwLjkwNyA0Ljk0IDEyLjY4NS4xODZhMS4zNiAxLjM2IDAgMCAwLTEuMzcgMGwtOC4yMjIgNC43N2ExLjM4IDEuMzggMCAwIDAtLjY4NiAxLjE4M3Y5LjUyNmExLjM4IDEuMzggMCAwIDAgLjY4NiAxLjE5NGw4LjIyMiA0Ljc2LjA2Mi4wMzVMMTUuNDI1IDI0bC0uMDExLTIuMDYxLjAwOC0xLjE0NS4wMDMuMDJ2LS4zODVhLjY5LjY5IDAgMCAxIC4yOTYtLjU2bC4yNjQtLjE1MS4xMjctLjA3aC0uMDA4bDQuODAzLTIuNzhhMS4zOCAxLjM4IDAgMCAwIC42ODYtMS4xOTVWNi4xMzVhMS4zOCAxLjM4IDAgMCAwLS42ODYtMS4xOTVtLTkuODUzIDkuNjg4YTEuNDMgMS40MyAwIDAgMS0uNCAxLjM4NCAxLjQxIDEuNDEgMCAwIDEtMS45NyAwIDEuNDIgMS40MiAwIDAgMSAwLTIuMDYzIDEuNDEgMS40MSAwIDAgMSAyLjA0Mi4wNzZsMy4zMjgtMS45MTYuNjg3LjM4NnptNS43Ny0yLjQxNGExLjQxIDEuNDEgMCAwIDEtMS45NyAwIDEuNDMgMS40MyAwIDAgMS0uMzctMS40NzhsLS4wMTMuMDA4TDEwLjcyIDguNTdsLS4wNTcuMDU3YTEuNDEgMS40MSAwIDAgMS0xLjk3IDAgMS40MiAxLjQyIDAgMCAxIDAtMi4wNjMgMS40MSAxLjQxIDAgMCAxIDEuOTcyIDBjLjM5NC4zNzcuNTI0LjkxOC4zOSAxLjQwN2wzLjc4MSAyLjIuMDE5LS4wMTlhMS40MSAxLjQxIDAgMCAxIDEuOTcyIDAgMS40MjcgMS40MjcgMCAwIDEgMCAyLjA2MXoiLz48L2c+PC9zdmc+", "Dropbox": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iIzAwNjFmZiIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0iTTYgMS44MDcgMCA1LjYyOWw2IDMuODIyIDYuMDAxLTMuODIyem0xMiAwLTYgMy44MjIgNiAzLjgyMiA2LTMuODIyek0wIDEzLjI3NGw2IDMuODIyIDYuMDAxLTMuODIyTDYgOS40NTJ6bTE4LTMuODIyLTYgMy44MjIgNiAzLjgyMiA2LTMuODIyek02IDE4LjM3MWw2LjAwMSAzLjgyMiA2LTMuODIyLTYtMy44MjJ6Ii8+PC9nPjwvc3ZnPg==", "Duolingo": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iIzU4Y2MwMiIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0iTTE0LjQ4NCAxOC4yMTNhNi40MiA2LjQyIDAgMCAwIDQuMzE2IDEuNjYybC4yOTQtLjAwMWE2LjQzIDYuNDMgMCAwIDAgNC45MDUtMi40MjJ2MS45OEE0LjU2NyA0LjU2NyAwIDAgMSAxOS40MzIgMjRINC41NjlhNC41NyA0LjU3IDAgMCAxLTQuNTY3LTQuNTd2LTEuOTJhNi40MyA2LjQzIDAgMCAwIDQuOTg1IDIuMzY1bC4zNS0uMDAxYTYuNCA2LjQgMCAwIDAgNC4xOTEtMS42NDggMy4wNSAzLjA1IDAgMCAwIDIuNDczIDEuMjYgMy4wNSAzLjA1IDAgMCAwIDIuNDgzLTEuMjczbS01LjM0OS0uOTk2YTUuNDIgNS40MiAwIDAgMS0zLjkwOSAxLjY1OGgtLjIzOUE1LjQ1IDUuNDUgMCAwIDEgMCAxNS42MTN2LTcuMTZjLjI4MS0uNjQuNjgtMS4yMTYgMS4xNjktMS42OTlhMy45IDMuOSAwIDAgMSAuNTExLTIuMTI4Ljc1My43NTMgMCAwIDEgMS4yMS0uMTI0bC43NjYuODUxcS4wMS0uMDAzLjAyMS0uMDA1YTMuOSAzLjkgMCAwIDEgLjQxOS0yLjMwOGMuMjQtLjQ1Ljc1Ny0uNTMgMS4xMTQtLjE2NCAwIDAgMy45MzkgMy45NzkgNC4wMzUgNC4wODQgMS41NDIgMS4zNDggNC4wNjYgMS4yODcgNS42ODYtLjE4cS4wMDUtLjAwNC4wMDktLjAwN2wzLjg1NS0zLjljLjMzNi0uMzQ1Ljg2Mi0uMzEgMS4xMTMuMTY0LjM4NS43MjQuNTE4IDEuNTM1LjQxNyAyLjMybC4wMDQuMDAyLjAwNy4wMDIuMDAzLjAwMS43NzYtLjg2YS43NS43NSAwIDAgMSAxLjIwNy4xMjRjLjM4Ny42NzMuNTUzIDEuNDI3LjUwOSAyLjE3M0E1LjQ1IDUuNDUgMCAwIDEgMjQgOC41NjF2Ni45NDFhNS40NSA1LjQ1IDAgMCAxLTUuMDMyIDMuMzczSDE4LjhhNS40MyA1LjQzIDAgMCAxLTMuOTM2LTEuNjg2bC0uMDA5LS4wNjdhMSAxIDAgMCAwIC42ODgtLjMzYy4xNTItLjE2LjI5OS0uMzk3LjI5OS0uNzc2IDAgMC0uMDIyLS4zMTItLjAyNC0uMzI0YTMuNzg3IDMuNzg3IDAgMCAwIDYuNTk4LTIuNTM4di0yLjI0M2EzLjc4OCAzLjc4OCAwIDAgMC03LjU3NCAwdjIuMjQzcTAgLjQuMDc5Ljc3NmEzLjg3IDMuODcgMCAwIDAtMi44NDItMS4yNzhjLTEuMjM5IDAtMi4zMzkuNTIzLTMuMDY0IDEuMzU1cS4wOTYtLjQxMi4wOTctLjg1M3YtMi4yNDNhMy43ODggMy43ODggMCAwIDAtNy41NzUgMHYyLjI0M0EzLjc4NyAzLjc4NyAwIDAgMCA4LjIgMTUuNjE5Yy0uMDA4LjAzNS0uMDM5LjM5NS0uMDM5LjM5NSAwIC4zNzguMTQ3LjYxNi4yOTguNzc1YTEgMSAwIDAgMCAuNjg4LjMzMSAxIDEgMCAwIDAtLjAxMi4wOTdtLjk5Ny4wNzNjLjcyOS4xMzEgMS43MzMuMzA1IDEuNzkyLjMwNWguMTU3Yy4wNTkgMCAxLjc4OS0uMzAzIDEuNzg5LS4zMDNhMi4wNiAyLjA2IDAgMCAxLTMuNzM4LS4wMDJtLS45NzEtMS4zNzljLjI0Ni0xLjMxMyAxLjQ2Mi0yLjI1OSAyLjkxOC0yLjI1OSAxLjMyNCAwIDIuNTIxLjk3IDIuNzYzIDIuMjU5di4xMDVjMCAuMDgyLS4wMjkuMTE1LS4xMDMuMTA2bC0yLjY1OC40NzNoLS4xNTdsLTIuNjYtLjQ3NmMtLjA3NS4wMS0uMTAzLS4wMjMtLjEwMy0uMTA1Wm04LjAyMy02LjM5MmExLjc5OCAxLjc5OCAwIDAgMSAyLjY1OSAxLjU3OHYxLjkxOWExLjc5OCAxLjc5OCAwIDAgMS0zLjU5NSAwdi0xLjU0MnEuMDUuMDA1LjEwMy4wMDVjLjY0IDAgMS4xNi0uNTE4IDEuMTYtMS4xNTYgMC0uMzEyLS4xMjUtLjU5Ni0uMzI3LS44MDRNNS4xNjIgOS40NjFhMS43OTkgMS43OTkgMCAwIDEgMi41NDQgMS42MzZ2MS45MTlhMS43OTggMS43OTggMCAwIDEtMy41OTUgMHYtMS41NzFxLjEzNC4wMzQuMjc4LjAzNGMuNjQxIDAgMS4xNi0uNTE4IDEuMTYtMS4xNTYgMC0uMzQyLS4xNDktLjY1LS4zODctLjg2Mk0uMDAyIDYuNTU0VjQuNTY4QTQuNTY2IDQuNTY2IDAgMCAxIDQuNTY5IDBoMTQuODY1YTQuNTY1IDQuNTY1IDAgMCAxIDQuNTY1IDQuNTY4djIuMDQxYTUgNSAwIDAgMC0uMTY0LS4xOTcgNC44NiA0Ljg2IDAgMCAwLS42NDYtMi4yODQgMS43NSAxLjc1IDAgMCAwLTIuMDctLjc4NiA1IDUgMCAwIDAtLjMyNy0uNzc0aC0uMDAxYy0uMjg3LS41NC0uNzU4LS44MzUtMS4yNDgtLjkwOGExLjY3IDEuNjcgMCAwIDAtMS40NjQuNTE1bC0zLjgyIDMuODY0Yy0xLjIyNiAxLjExLTMuMTI3IDEuMTk5LTQuMzEzLjIwNS0uMTAzLS4xMDktNC4wMjUtNC4wNzEtNC4wMjUtNC4wNzFhMS42NyAxLjY3IDAgMCAwLTEuNDYtLjUxYy0uNDg5LjA3My0uOTYxLjM2Ny0xLjI0OC45MDd2LjAwMnEtLjE5OS4zNzYtLjMyNy43NzFhMS43NSAxLjc1IDAgMCAwLTIuMDcxLjc4MmwtLjAwMS4wMDJhNC44NiA0Ljg2IDAgMCAwLS42NDUgMi4yM3EtLjA4Ni4wOTctLjE2Ny4xOTciLz48L2c+PC9zdmc+", "EA Play": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iIzAwMDAwMCIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0ibTE2LjYzNSA2LjE2Mi01LjkyOCA5LjM3N0g0LjI0bDEuNTA4LTIuM2g0LjAyNGwxLjQ3NC0yLjMzNUgyLjI2NEwuNzkgMTMuMjM5aDIuMTU2TDAgMTcuODRoMTIuMDcybDQuNTYzLTcuMjU5IDEuNjUyIDIuNjZoLTEuNDAxbC0xLjQ3MyAyLjI5OWg0LjM0N2wxLjQ3MyAyLjNIMjR6bS0xMS40NjEuMTA3TDMuNyA4LjYwNGw5LjUyLS4wMzUgMS40NzQtMi4zeiIvPjwvZz48L3N2Zz4=", "ElevenLabs": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iIzAwMDAwMCIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0iTTQuNjA0IDB2MjRoNC45MzFWMHptOS44NiAwdjI0aDQuOTMzVjB6Ii8+PC9nPjwvc3ZnPg==", "Envato": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iIzgxYjQ0MSIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0iTTE2LjE1NiAwYTIuNyAyLjcgMCAwIDAtMS44ODYuOEw0IDExLjI1M2MtLjM4Mi40Mi0uNTU4Ljk3OC0uNDUzIDEuNTcuMTc2Ljk0NSAxLjExNiAxLjU3MSAyLjA2IDEuMzk5bDUuNTQtMS4xM2MuMTItLjAyNS4xODMuMTM2LjA4Mi4yMDRMNS4wODggMTcuMjNjLS43NjkuNDg3LTEuMTE5IDEuMzYtLjg3NSAyLjIzNC4yNDQgMS4xNTEgMS4zOTggMS44MTQgMi41MTYgMS41MzdsOS4xODMtMi4yNmEuMTEuMTEgMCAwIDEgLjExMy4xNzZsLTEuNDMzIDEuNzdjLS4zODMuNDg3LjI0NCAxLjE1Ljc3Ljc2N2w0LjcxNi0zLjg3N2MuODQtLjY5Ny4yODEtMi4wNjItLjgwMy0xLjk1N2wtLjAxMS0uMDA0LTYuMDQ3LjY1YS4xMTEuMTExIDAgMCAxLS4wOC0uMTk5bDUuOTE4LTQuNjA5Yy4zODItLjMxNS42MjgtLjgwMS41MjMtMS4zMjYtLjEwNS0uODAzLS43NjctMS4zMjgtMS42MDctMS4yMjNsLTYuNDMuOTQyYy0uMTEyLjAxNS0uMTc0LS4xMjgtLjA4NC0uMmw2LjM3NS00Ljg2N2MxLjI1Ni0uOTc4IDEuMzYtMi44OTguMjA5LTQuMDE1QTIuNiAyLjYgMCAwIDAgMTYuMTU2IDBNMTMuMSAyMS44NTVhMS4wNyAxLjA3IDAgMCAwLTEuMDczIDEuMDczQTEuMDcgMS4wNyAwIDAgMCAxMy4xIDI0YTEuMDcgMS4wNyAwIDAgMCAxLjA3Mi0xLjA3MiAxLjA3IDEuMDcgMCAwIDAtMS4wNzItMS4wNzMiLz48L2c+PC9zdmc+", "F1 TV": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iI2UxMDYwMCIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0iTTkuNiAxMS4yNGg3LjkxTDE5Ljc1IDlIOS4zOWMtMi44NSAwLTMuNjIuMzQtNS4xNyAxLjgxQzIuNzEgMTIuMyAwIDE1IDAgMTVoMy4zOGMuNzctLjc1IDIuMi0yLjEzIDIuODUtMi43NS45Mi0uODcgMS4zNy0xLjAxIDMuMzctMS4wMU0yMC4zOSA5bC02IDZIMThsNi02em0tMy4yNSAyLjYxSDkuODhjLTIuMjIgMC0yLjYuMTItMy41NSAxLjA3QzUuNDQgMTMuNTcgNCAxNSA0IDE1aDMuMTVsLjc1LS43NWMuNDktLjQ5Ljc1LS41NSAxLjc4LS41NWg1LjM3eiIvPjwvZz48L3N2Zz4=", "FIFA+": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iIzMyNjI5NSIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0iTTAgOC4wNjR2Ny44NzJoMi40ODZ2LTIuODQzaDEuNzI4bC42NzEtMS43MkgyLjQ4NlY5Ljc3NWgyLjkybC42MzctMS43MTF6bTYuODA0IDBMNi44IDE1LjkzNmgyLjQ1N1Y4LjA2NHptNC4xNSAwdjcuODcyaDIuNDg0di0yLjg0M2gxLjcyNmwuNjc3LTEuNzJoLTIuNDAzVjkuNzc1aDIuOTIyTDE3IDguMDY0em03LjY1OCAwLTIuODMgNy44NzJoMi4zNzVsLjMwNi0xLjA1OGgyLjc2OWwuMzIgMS4wNThIMjRsLTIuODM3LTcuODcyem0xLjIzNSAyLjAyMy45ODEgMy4yNzdoLTEuOTI3eiIvPjwvZz48L3N2Zz4=", "Fandango at Home": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iI2ZmNzMwMCIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0iTTEzLjY2NCA2Ljk1NiA4LjA1IDguNDk2bDEuMTQgNC4yMjQgNS42MTUtMS41NCAxLjE0NSA0LjIyLTUuNjE1IDEuNDkgMS4wOTMgNC4yMjQtNS42MTUgMS40OUw0LjQyIDE3LjU0Yy44NDYtLjk5NSAxLjE5NC0yLjM4Ni44NDYtMy43MjgtLjM5OC0xLjM0Mi0xLjM5Mi0yLjM4NS0yLjU4NC0yLjgzMkwxLjI5IDUuNzYzIDEyLjU3IDIuNzh6bTcuMTA2LS4xOThMMTguOTMyLjA1IDAgNS4wNjhsMS44MzggNi43NThhMy4wNSAzLjA1IDAgMCAxIDIuMzg1IDIuMjM2Yy4zNDggMS4xOTMtLjEgMi4zODUtLjk0NCAzLjE4bDEuNzg4IDYuNzA4TDI0IDE4Ljg4MmwtMS43OS02LjcwOGMtMS4xNDItLjItMi4wODYtMS4wNDMtMi40MzQtMi4yMzYtLjI5OC0xLjE5My4xLTIuNDM1Ljk5NC0zLjE4Ii8+PC9nPjwvc3ZnPg==", "Figma": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iIzFlMWUxZSIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0iTTE1Ljg1MiA4Ljk4MWgtNC41ODhWMGg0LjU4OGMyLjQ3NiAwIDQuNDkgMi4wMTQgNC40OSA0LjQ5cy0yLjAxNCA0LjQ5MS00LjQ5IDQuNDkxTTEyLjczNSA3LjUxaDMuMTE3YzEuNjY1IDAgMy4wMTktMS4zNTUgMy4wMTktMy4wMTlzLTEuMzU1LTMuMDE5LTMuMDE5LTMuMDE5aC0zLjExN3ptMCAxLjQ3MUg4LjE0OGMtMi40NzYgMC00LjQ5LTIuMDE0LTQuNDktNC40OVM1LjY3MiAwIDguMTQ4IDBoNC41ODh2OC45ODF6bS00LjU4Ny03LjUxYy0xLjY2NSAwLTMuMDE5IDEuMzU1LTMuMDE5IDMuMDE5czEuMzU0IDMuMDIgMy4wMTkgMy4wMmgzLjExN1YxLjQ3MXptNC41ODcgMTUuMDE5SDguMTQ4Yy0yLjQ3NiAwLTQuNDktMi4wMTQtNC40OS00LjQ5czIuMDE0LTQuNDkgNC40OS00LjQ5aDQuNTg4djguOTh6TTguMTQ4IDguOTgxYy0xLjY2NSAwLTMuMDE5IDEuMzU1LTMuMDE5IDMuMDE5czEuMzU1IDMuMDE5IDMuMDE5IDMuMDE5aDMuMTE3VjguOTgxek04LjE3MiAyNGMtMi40ODkgMC00LjUxNS0yLjAxNC00LjUxNS00LjQ5czIuMDE0LTQuNDkgNC40OS00LjQ5aDQuNTg4djQuNDQxYzAgMi41MDMtMi4wNDcgNC41MzktNC41NjMgNC41MzltLS4wMjQtNy41MWEzLjAyMyAzLjAyMyAwIDAgMC0zLjAxOSAzLjAxOWMwIDEuNjY1IDEuMzY1IDMuMDE5IDMuMDQ0IDMuMDE5IDEuNzA1IDAgMy4wOTMtMS4zNzYgMy4wOTMtMy4wNjh2LTIuOTd6bTcuNzA0IDBoLS4wOThjLTIuNDc2IDAtNC40OS0yLjAxNC00LjQ5LTQuNDlzMi4wMTQtNC40OSA0LjQ5LTQuNDloLjA5OGMyLjQ3NiAwIDQuNDkgMi4wMTQgNC40OSA0LjQ5cy0yLjAxNCA0LjQ5LTQuNDkgNC40OW0tLjA5Ny03LjUwOWMtMS42NjUgMC0zLjAxOSAxLjM1NS0zLjAxOSAzLjAxOXMxLjM1NSAzLjAxOSAzLjAxOSAzLjAxOWguMDk4YzEuNjY1IDAgMy4wMTktMS4zNTUgMy4wMTktMy4wMTlzLTEuMzU1LTMuMDE5LTMuMDE5LTMuMDE5eiIvPjwvZz48L3N2Zz4=", "Filmora": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iIzAwYjhhMCIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0iTTUuNDc1IDBBNS40NjMgNS40NjMgMCAwIDAgMCA1LjQ3NXYxMy4wNUE1LjQ2MyA1LjQ2MyAwIDAgMCA1LjQ3NSAyNGgxMy4wNUE1LjQ2MyA1LjQ2MyAwIDAgMCAyNCAxOC41MjVWNS40NzVBNS40NjMgNS40NjMgMCAwIDAgMTguNTI1IDB6bTQuNTUyIDMuNiA0LjAyNiA0LjAyOS00LjYxNyA0LjYyMy0uMDIyLS4wMjNhMS4wOSAxLjA5IDAgMCAwLS4xNTgtMS4zMzlMNS45OTkgNy42M3pNMTQuNTI4IDhsNC4wMjcgNC4wMy04LjUyOCA4LjUzNkw2IDE2LjUzNnoiLz48L2c+PC9zdmc+", "Foxtel": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iI2VlMzIyNCIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0ibTIuODY3IDEwLjYzMS4zNDEtMS4wMjRIMHY0Ljc3OWgxLjE2di0xLjcyaDEuNDM0bC4zNDEtMS4wMjRIMS4xNnYtMS4wMXptMy4wMy0xLjA4NWEyLjQ1NCAyLjQ1NCAwIDEgMC0uMDA2IDQuOTA4IDIuNDU0IDIuNDU0IDAgMCAwIC4wMDctNC45MDh6bTAgMy43NGExLjI4NyAxLjI4NyAwIDEgMS0uMDA3LTIuNTc0IDEuMjg3IDEuMjg3IDAgMCAxIC4wMDggMi41NzV6bTYuNTA2LTMuNjc5aC0xLjI5N2wtLjgxMiAxLjMwNC0uODItMS4zMDRIOC4xNzdsMS40NjggMi4zMzUtMS41MzYgMi40NDRoMS4yOTdsLjg4OC0xLjQwNS44OCAxLjQwNWgxLjI5N2wtMS41MjktMi40NDR6bS4xMDIgMS4wMjRoMS40MTN2My43NTVoMS4xNlYxMC42M2gxLjIzVjkuNjA3aC0zLjE2em03LjMwNCAwIC4zNDEtMS4wMjRoLTMuMjA4djQuNzc5aDIuODY3bC4zNDEtMS4wMjRoLTIuMDQ2di0uOTE1aDEuNDMybC4zNDEtMS4wMjRoLTEuNzczdi0uNzkyem0yLjE0MyAyLjczVjkuNjA4aC0xLjE2djQuNzc5aDIuODY3TDI0IDEzLjM2MloiLz48L2c+PC9zdmc+", "Freepik AI": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iIzEyNzNlYiIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0iTTQuMzE1IDYuOTM5Yy0uNzAyLjcwMi0xLjIwNCAxLjUwNS0xLjcwNiAyLjMwOGwtLjcwMi0uNDAyYy0uMS0uNDAxLS42MDItLjcwMi0xLjAwNC0uNzAyLS42MDIuMS0uOTAzLjUwMi0uOTAzIDEuMTA0IDAgLjUwMS41MDIuOTAzIDEuMDA0LjgwMy4xIDAgLjIgMCAuMy0uMWwuNzAzLjRjLS40MDEuOTA0LS43MDIgMS44MDctLjgwMyAyLjgxbDEuMjA0LjIwMWMuNDAyLTIuMTA3IDEuMzA1LTQuMDE0IDIuODEtNS41MlptMTIuNTQ0IDcuNjI2Yy0xLjIwNCAwLTIuMTA3LTEuMDAzLTIuMTA3LTIuMTA3IDAtMS4yMDQgMS4wMDQtMi4xMDcgMi4xMDctMi4xMDcgMS4yMDUgMCAyLjEwOCAxLjAwMyAyLjEwOCAyLjEwNyAwIDEuMjA0LS45MDMgMi4xMDctMi4xMDggMi4xMDdtLTcuMzI1IDEuNTA2YTIuOTEgMi45MSAwIDAgMS0yLjkxLTIuOTFjMC0xLjcwNyAxLjMwNC0zLjAxMSAyLjkxLTMuMDExYTIuOTEgMi45MSAwIDAgMSAyLjkxIDIuOTFjMCAxLjYwNi0xLjMwNSAzLjAxLTIuOTEgMy4wMXptMy4zMTEtMTAuMzM3YTkuNDIgOS40MiAwIDAgMC05LjQzMyA5LjQzNGMwIC43MDIuMSAxLjMwNC4yIDIuMDA3IDEuMDA0LjgwMiA0LjIxNiAxLjQwNSA4LjMzIDEuMjA0IDQuNTE2LS4zMDEgOC4yMy0xLjUwNSAxMC40MzctMy40MTIgMC0uMzAxIDAtLjYwMi0uMS0uOTAzLS42MDMtNC44MTctNC42MTctOC4zMy05LjQzNC04LjMzbS0uODAzIDEzLjc0OWMtLjYwMiAwLTEuMjA0LjEtMS44MDYuMXEtMi4xMDggMC0zLjkxNC0uM2MtLjYwMi0uMTAxLTEuMzA0LS4zMDItMi4wMDctLjUwMyAxLjYwNiAyLjkxIDQuODE3IDQuOTE4IDguNDMgNC45MTggNC40MTUgMCA4LjIyOS0zLjAxMSA5LjIzMi03LjEyNWExNi44IDE2LjggMCAwIDEtMy44MTMgMS44MDZjLTEuODA2LjYwMi0zLjkxNCAxLjAwMy02LjEyMiAxLjEwNE0yMy4xODIgNy4zNGMuNTAxLS4xLjkwMy0uNTAyLjgwMy0xLjEwNC0uMS0uNTAyLS41MDItLjkwMy0xLjAwNC0uODAzcy0uODAzLjUwMi0uODAzIDEuMDA0bC0uNzAyLjYwMmMtLjcwMy0uNzAzLTEuNDA1LTEuMzA1LTIuMjA4LTEuODA2bC0uNjAyIDEuMDAzYTExLjIgMTEuMiAwIDAgMSA0LjAxNCA0LjYxNmwxLjEwNC0uNTAxYy0uNDAyLS45MDQtLjkwMy0xLjcwNi0xLjUwNS0yLjUxbC42MDItLjYwMWMuMS4xLjIuMS4zLjF6TTEyLjg0NSAzLjMyNmgtLjgwM2wtLjEtMS4wMDRjLjMwMS0uMi41MDItLjYwMi40MDEtMS4wMDMtLjEtLjYwMi0uNjAyLTEuMTA0LTEuMjA0LTEuMDA0cy0xLjAwMy42MDItMS4wMDMgMS4zMDVxLjE1LjYwMi42MDIuOTAzbC4xIDEuMDA0Yy0xLjEwNC4yLTIuMjA4LjUwMS0zLjIxMSAxLjAwM2wuNTAyIDEuMTA0YTEwLjQgMTAuNCAwIDAgMSA0LjYxNi0xLjEwNGMuODAzIDAgMS41MDUuMSAyLjMwOC4zMDFsLjItMS4yMDRxLTEuMDUzLS4zLTIuNDA4LS4zMDEiLz48L2c+PC9zdmc+", "Fubo": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iI2ZhNDYxNiIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0iTTEwLjg5OCAxNi43MDVIOS4xMTR2LS4yOWMtLjI2NS4xOTYtLjY1Ni40MTYtMS4zMi40MTYtMi4xNTggMC0yLjk5Ni0xLjE2Ny0yLjk5Ni0zLjQzVjkuODA5aDEuNzgzdjMuNTkyYy0uMDA2LjYxNiAwIDEuNzc4IDEuMjg0IDEuNzc4IDEuMjQxIDAgMS4yNDgtMS4xIDEuMjQ4LTEuNzY1VjkuODA5aDEuNzgzdjYuODk2ek00LjEwMSA3LjIwN2MtMS45NjEtLjIxNi0yLjQwNy4yMzMtMi43NjMuNy0uMzE2LjQxMy0uMzU3Ljk4OC0uMzU3IDEuNDAxdi41MDFIMHYxLjY1MmguOTk5djUuMjQ0aDEuNzgzdi01LjI0NGgxLjM0NlY5LjgwOWgtMS4zMXYtLjQ2NWMwLS40NzQuMzgtLjUzMy41NzEtLjUyMWwuMzkyLjAxOHpNMjQgMTMuMjU3YzAtMS45ODQtMS41OTQtMy41OTItMy41NjEtMy41OTItLjgzNSAwLTEuNjAzLjI5LTIuMjEuNzc1LjM4NC40NC42NzcuOTY1Ljg1IDEuNTQzYTEuNyAxLjcgMCAwIDEgMS4zMzctLjY2NmMuOTc1IDAgMS43NjUuODYgMS43NjUgMS45MjJzLS43OSAxLjkyMi0xLjc2NSAxLjkyMmMtLjk2OSAwLTEuNzU3LS44NTEtMS43NjUtMS45MDQgMC0uOTEzLS4zMzItMS43NDctLjg3OC0yLjM4MWEzLjQ1IDMuNDUgMCAwIDAtMi42MTctMS4yMTFjLS42NTEgMC0xLjI2MS4xODMtMS43ODMuNTAyVjcuMjU5bC0xLjc4My4zNXY5LjA5N2gxLjc4M3YtLjI4OGMuNTIyLjMxOSAxLjEzMi40MzIgMS43ODMuNDMyYTMuNDIgMy40MiAwIDAgMCAyLjE3Ni0uNzgxIDQuMiA0LjIgMCAwIDEtLjg3Ni0xLjUzN2MtLjMyMS40MjktLjguNzAyLTEuMzM2LjcwMi0uOTY1IDAtMS43NDctLjg4NC0xLjc0Ny0xLjk3NXMuNzgyLTEuOTc1IDEuNzQ3LTEuOTc1IDEuNzQ4Ljg4NSAxLjc0OCAxLjk3NmMwIDEuOTg0IDEuNiAzLjU5MSAzLjU2NiAzLjU5MUMyMi40IDE2Ljg0OSAyNCAxNS4yNDEgMjQgMTMuMjU3Ii8+PC9nPjwvc3ZnPg==", "GeForce NOW": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iIzc2YjkwMCIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0iTTguOTQ4IDguNzk4di0xLjQzYTcgNyAwIDAgMSAuNDI0LS4wMThjMy45MjItLjEyNCA2LjQ5MyAzLjM3NCA2LjQ5MyAzLjM3NHMtMi43NzQgMy44NTEtNS43NSAzLjg1MWEzLjcgMy43IDAgMCAxLTEuMTU4LS4xODV2LTQuMzQ2YzEuNTI4LjE4NSAxLjgzNy44NTcgMi43NDcgMi4zODVsMi4wNC0xLjcxNHMtMS40OTItMS45NTItNC0xLjk1MmE2IDYgMCAwIDAtLjc5Ni4wMzVtMC00LjczNXYyLjEzOGwuNDI0LS4wMjdjNS40NS0uMTg1IDkuMDEgNC40NyA5LjAxIDQuNDdzLTQuMDggNC45NjQtOC4zMyA0Ljk2NGE2LjUgNi41IDAgMCAxLTEuMDk1LS4wOTd2MS4zMjVjLjMuMDM1LjYxLjA2Mi45MS4wNjIgMy45NTcgMCA2LjgyLTIuMDIzIDkuNTkzLTQuNDA4LjQ1OS4zNzEgMi4zNCAxLjI2MyAyLjczIDEuNjUyLTIuNjMzIDIuMjA4LTguNzcyIDMuOTg0LTEyLjI1MyAzLjk4NC0uMzM1IDAtLjY1My0uMDE4LS45NzEtLjA1M3YxLjg2NEgyNFY0LjA2M3ptMCAxMC4zMjZ2MS4xMzFjLTMuNjU3LS42NTQtNC42NzMtNC40Ni00LjY3My00LjQ2czEuNzU4LTEuOTQ0IDQuNjczLTIuMjYydjEuMjM3SDguOTRjLTEuNTI4LS4xODYtMi43MyAxLjI0NS0yLjczIDEuMjQ1cy42OCAyLjQxMiAyLjczOSAzLjExTTIuNDU2IDEwLjlzMi4xNjQtMy4xOTcgNi41LTMuNTMzVjYuMjAxQzQuMTUzIDYuNTkgMCAxMC42NTMgMCAxMC42NTNzMi4zNSA2LjgwMiA4Ljk0OCA3LjQydi0xLjIzN2MtNC44NC0uNi02LjQ5Mi01LjkzNi02LjQ5Mi01LjkzNiIvPjwvZz48L3N2Zz4=", "Gemini": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iIzQyODVmNCIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0iTTExLjA0IDE5LjMyUTEyIDIxLjUxIDEyIDI0cTAtMi40OS45My00LjY4Ljk2LTIuMTkgMi41OC0zLjgxdDMuODEtMi41NVEyMS41MSAxMiAyNCAxMnEtMi40OSAwLTQuNjgtLjkzYTEyLjMgMTIuMyAwIDAgMS0zLjgxLTIuNTggMTIuMyAxMi4zIDAgMCAxLTIuNTgtMy44MVExMiAyLjQ5IDEyIDBxMCAyLjQ5LS45NiA0LjY4LS45MyAyLjE5LTIuNTUgMy44MWExMi4zIDEyLjMgMCAwIDEtMy44MSAyLjU4UTIuNDkgMTIgMCAxMnEyLjQ5IDAgNC42OC45NiAyLjE5LjkzIDMuODEgMi41NXQyLjU1IDMuODEiLz48L2c+PC9zdmc+", "GitHub Copilot": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iIzFmMjMyOCIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0iTTIzLjkyMiAxNi45OTdDMjMuMDYxIDE4LjQ5MiAxOC4wNjMgMjIuMDIgMTIgMjIuMDJTLjkzOSAxOC40OTIuMDc4IDE2Ljk5N0EuNi42IDAgMCAxIDAgMTYuNzQxdi0yLjg2OWExIDEgMCAwIDEgLjA1My0uMjJjLjM3Mi0uOTM1IDEuMzQ3LTIuMjkyIDIuNjA1LTIuNjU2LjE2Ny0uNDI5LjQxNC0xLjA1NS42NDQtMS41MTdhMTAgMTAgMCAwIDEtLjA1Mi0xLjA4NmMwLTEuMzMxLjI4Mi0yLjQ5OSAxLjEzMi0zLjM2OC4zOTctLjQwNi44OS0uNzE3IDEuNDc0LS45NTJDNy4yNTUgMi45MzcgOS4yNDggMS45OCAxMS45NzggMS45OHM0Ljc2Ny45NTcgNi4xNjYgMi4wOTNjLjU4NC4yMzUgMS4wNzcuNTQ2IDEuNDc0Ljk1Mi44NS44NjkgMS4xMzIgMi4wMzcgMS4xMzIgMy4zNjggMCAuMzY4LS4wMTQuNzMzLS4wNTIgMS4wODYuMjMuNDYyLjQ3NyAxLjA4OC42NDQgMS41MTcgMS4yNTguMzY0IDIuMjMzIDEuNzIxIDIuNjA1IDIuNjU2YS44LjggMCAwIDEgLjA1My4yMnYyLjg2OWEuNi42IDAgMCAxLS4wNzguMjU2bS0xMS43NS01Ljk5MmgtLjM0NGE0IDQgMCAwIDEtLjM1NS41MDhjLS43Ny45NDctMS45MTggMS40OTItMy41MDggMS40OTItMS43MjUgMC0yLjk4OS0uMzU5LTMuNzgyLTEuMjU5YTIgMiAwIDAgMS0uMDg1LS4xMDRMNCAxMS43NDZ2Ni41ODVjMS40MzUuNzc5IDQuNTE0IDIuMTc5IDggMi4xNzlzNi41NjUtMS40IDgtMi4xNzl2LTYuNTg1bC0uMDk4LS4xMDRzLS4wMzMuMDQ1LS4wODUuMTA0Yy0uNzkzLjktMi4wNTcgMS4yNTktMy43ODIgMS4yNTktMS41OSAwLTIuNzM4LS41NDUtMy41MDgtMS40OTJhNCA0IDAgMCAxLS4zNTUtLjUwOG0yLjMyOCAzLjI1Yy41NDkgMCAxIC40NTEgMSAxdjJjMCAuNTQ5LS40NTEgMS0xIDFzLTEtLjQ1MS0xLTF2LTJjMC0uNTQ5LjQ1MS0xIDEtMW0tNSAwYy41NDkgMCAxIC40NTEgMSAxdjJjMCAuNTQ5LS40NTEgMS0xIDFzLTEtLjQ1MS0xLTF2LTJjMC0uNTQ5LjQ1MS0xIDEtMW0zLjMxMy02LjE4NWMuMTM2IDEuMDU3LjQwMyAxLjkxMy44NzggMi40OTcuNDQyLjU0NCAxLjEzNC45MzggMi4zNDQuOTM4IDEuNTczIDAgMi4yOTItLjMzNyAyLjY1Ny0uNzUxLjM4NC0uNDM1LjU1OC0xLjE1LjU1OC0yLjM2MSAwLTEuMTQtLjI0My0xLjg0Ny0uNzA1LTIuMzE5LS40NzctLjQ4OC0xLjMxOS0uODYyLTIuODI0LTEuMDI1LTEuNDg3LS4xNjEtMi4xOTIuMTM4LTIuNTMzLjUyOS0uMjY5LjMwNy0uNDM3LjgwOC0uNDM4IDEuNTc4di4wMjFxMCAuMzk3LjA2My44OTNtLTEuNjI2IDBxLjA2My0uNDk2LjA2My0uODk0di0uMDJjLS4wMDEtLjc3LS4xNjktMS4yNzEtLjQzOC0xLjU3OC0uMzQxLS4zOTEtMS4wNDYtLjY5LTIuNTMzLS41MjktMS41MDUuMTYzLTIuMzQ3LjUzNy0yLjgyNCAxLjAyNS0uNDYyLjQ3Mi0uNzA1IDEuMTc5LS43MDUgMi4zMTkgMCAxLjIxMS4xNzUgMS45MjYuNTU4IDIuMzYxLjM2NS40MTQgMS4wODQuNzUxIDIuNjU3Ljc1MSAxLjIxIDAgMS45MDItLjM5NCAyLjM0NC0uOTM4LjQ3NS0uNTg0Ljc0Mi0xLjQ0Ljg3OC0yLjQ5NyIvPjwvZz48L3N2Zz4=", "Google AI Pro": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iIzQyODVmNCIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0iTTExLjA0IDE5LjMyUTEyIDIxLjUxIDEyIDI0cTAtMi40OS45My00LjY4Ljk2LTIuMTkgMi41OC0zLjgxdDMuODEtMi41NVEyMS41MSAxMiAyNCAxMnEtMi40OSAwLTQuNjgtLjkzYTEyLjMgMTIuMyAwIDAgMS0zLjgxLTIuNTggMTIuMyAxMi4zIDAgMCAxLTIuNTgtMy44MVExMiAyLjQ5IDEyIDBxMCAyLjQ5LS45NiA0LjY4LS45MyAyLjE5LTIuNTUgMy44MWExMi4zIDEyLjMgMCAwIDEtMy44MSAyLjU4UTIuNDkgMTIgMCAxMnEyLjQ5IDAgNC42OC45NiAyLjE5LjkzIDMuODEgMi41NXQyLjU1IDMuODEiLz48L2c+PC9zdmc+", "Grammarly": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iIzE0YTg2MyIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0iTTEyIDI0SC4wMzJWMTJhMTIgMTIgMCAwIDEgMy41MDQtOC40ODZBMTEuOTIgMTEuOTIgMCAwIDEgMTIgMGMzLjMwNSAwIDYuMjk3IDEuMzQ0IDguNDYzIDMuNTE0IDIuMTY0IDIuMTcyIDMuNTA1IDUuMTcyIDMuNTA1IDguNDg2cy0xLjMzOCA2LjMxNC0zLjUwNSA4LjQ4NkExMS45MiAxMS45MiAwIDAgMSAxMiAyNG0yLjg4OS0xMy4xMzctMS4yNzEgMi4yMDVoNC40MThjLS41MDUgMi44ODItMy4wMTggNS4wNzgtNi4wMzYgNS4wNzgtMy4zOCAwLTYuMTMyLTIuNzU3LTYuMTMyLTYuMTQ2UzguNjE4IDUuODU0IDEyIDUuODU0YzEuODIxIDAgMy40NTguODAxIDQuNTg0IDIuMDY5bDEuMTQzLTEuOTg4YTguMjkgOC4yOSAwIDAgMC01LjcyNS0yLjI5Yy00LjYgMC04LjMzMiAzLjc0LTguMzMyIDguMzU1czMuNzMgOC4zNTQgOC4zMzIgOC4zNTQgOC4zMzItMy43MzkgOC4zMzItOC4zNTRjMC0uMzg3LS4wMjktLjc2NS0uMDc5LTEuMTM3eiIvPjwvZz48L3N2Zz4=", "Hugging Face": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iI2ZmZDIxZSIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iIzAwMDAwMCI+PHBhdGggZD0iTTEyLjAyNSAxLjEzYy01Ljc3IDAtMTAuNDQ5IDQuNjQ3LTEwLjQ0OSAxMC4zNzggMCAxLjExMi4xNzggMi4xODEuNTAzIDMuMTg1LjA2NC0uMjIyLjIwMy0uNDQ0LjQxNi0uNTc3YS45Ni45NiAwIDAgMSAuNTI0LS4xNWMuMjkzIDAgLjU4NC4xMjQuODQuMjg0LjI3OC4xNzMuNDguNDA4LjcxLjY5NC4yMjYuMjgyLjQ1OC42MTEuNjg0Ljk1MXYtLjAxNGMuMDE3LS4zMjQuMTA2LS42MjIuMjY0LS44NzRzLjQwMy0uNDg3Ljc2Mi0uNTQzYy4zLS4wNDcuNTk2LjA2Ljc4Ny4yMDNzLjMxLjMxMy40LjQ2N2MuMTUuMjU3LjIxMi40NjguMjMzLjU0Mi4wMS4wMjYuNjUzIDEuNTUyIDEuNjU3IDIuNTQuNjE2LjYwNSAxLjAxIDEuMjIzIDEuMDgyIDEuOTEyLjA1NS41MzctLjA5NiAxLjA1OS0uMzggMS41NzIuNjM3LjEyMSAxLjI5NC4xODcgMS45NjcuMTg3LjY1NyAwIDEuMjk4LS4wNjMgMS45MjEtLjE3OC0uMjg3LS41MTctLjQ0LTEuMDQxLS4zODQtMS41ODEuMDctLjY5LjQ2NS0xLjMwNyAxLjA4MS0xLjkxMyAxLjAwNC0uOTg3IDEuNjQ3LTIuNTEzIDEuNjU3LTIuNTM5LjAyMS0uMDc0LjA4My0uMjg1LjIzMy0uNTQyLjA5LS4xNTQuMjA4LS4zMjMuNC0uNDY3YTEuMDggMS4wOCAwIDAgMSAuNzg3LS4yMDNjLjM1OS4wNTYuNjA0LjI5Ljc2Mi41NDNzLjI0Ny41NS4yNjUuODc0di4wMTVjLjIyNS0uMzQuNDU3LS42Ny42ODMtLjk1Mi4yMy0uMjg2LjQzMi0uNTIuNzEtLjY5NC4yNTctLjE2LjU0Ny0uMjg0Ljg0LS4yODVhLjk3Ljk3IDAgMCAxIC41MjQuMTUxYy4yMjguMTQzLjM3My4zODguNDMuNjI1bC4wMDYuMDRhMTAuMyAxMC4zIDAgMCAwIC41MzQtMy4yNzNjMC01LjczMS00LjY3OC0xMC4zNzgtMTAuNDQ5LTEwLjM3OE04LjMyNyA2LjU4M2ExLjUgMS41IDAgMCAxIC43MTMuMTc0IDEuNDg3IDEuNDg3IDAgMCAxIC42MTcgMi4wMTNjLS4xODMuMzQzLS43NjItLjIxNC0xLjEwMi0uMDk0LS4zOC4xMzQtLjUzMi45MTQtLjkxNy43MWExLjQ4NyAxLjQ4NyAwIDAgMSAuNjktMi44MDNtNy40ODYgMGExLjQ4NyAxLjQ4NyAwIDAgMSAuNjg5IDIuODAzYy0uMzg1LjIwNC0uNTM2LS41NzYtLjkxNi0uNzEtLjM0LS4xMi0uOTIuNDM3LTEuMTAzLjA5NGExLjQ4NyAxLjQ4NyAwIDAgMSAuNjE3LTIuMDEzIDEuNSAxLjUgMCAwIDEgLjcxMy0uMTc0bS0xMC42OCAxLjU1YS45Ni45NiAwIDEgMSAwIDEuOTIxLjk2Ljk2IDAgMCAxIDAtMS45Mm0xMy44MzggMGEuOTYuOTYgMCAxIDEgMCAxLjkyLjk2Ljk2IDAgMCAxIDAtMS45Mk04LjQ4OSAxMS40NThjLjU4OC4wMSAxLjk2NSAxLjE1NyAzLjU3MiAxLjE2NCAxLjYwNy0uMDA3IDIuOTg0LTEuMTU1IDMuNTcyLTEuMTY0LjE5Ni0uMDAzLjMwNS4xMi4zMDUuNDU0IDAgLjg4Ni0uNDI0IDIuMzI4LTEuNTYzIDMuMjAyLS4yMi0uNzU2LTEuMzk2LTEuMzY2LTEuNjMtMS4zMnEtLjAxMS4wMDEtLjAyLjAwNmwtLjA0NC4wMjYtLjAxLjAwOC0uMDMuMDI0cS0uMDE4LjAxNy0uMDM1LjAzNmwtLjAzMi4wNGExIDEgMCAwIDAtLjA1OC4wOWwtLjAxNC4wMjVxLS4wNDkuMDg4LS4xMS4xOWExIDEgMCAwIDEtLjA4My4xMTYgMS4yIDEuMiAwIDAgMS0uMTczLjE4cS0uMDM1LjAyOS0uMDc1LjA1OGExLjMgMS4zIDAgMCAxLS4yNTEtLjI0MyAxIDEgMCAwIDEtLjA3Ni0uMTA3Yy0uMTI0LS4xOTMtLjE3Ny0uMzYzLS4zMzctLjQ0NC0uMDM0LS4wMTYtLjEwNC0uMDA4LS4yLjAyMnEtLjA5NC4wMy0uMjE2LjA4Ny0uMDYuMDI4LS4xMjUuMDYzbC0uMTMuMDc0cS0uMDY3LjA0LS4xMzYuMDg2YTMgMyAwIDAgMC0uMTM1LjA5NiAzIDMgMCAwIDAtLjI2LjIxOSAyIDIgMCAwIDAtLjEyLjEyMSAyIDIgMCAwIDAtLjEwNi4xMjhsLS4wMDIuMDAyYTIgMiAwIDAgMC0uMDkuMTMybC0uMDAxLjAwMWExLjIgMS4yIDAgMCAwLS4xMDUuMjEycS0uMDEzLjAzNi0uMDI0LjA3M2MtMS4xMzktLjg3NS0xLjU2My0yLjMxNy0xLjU2My0zLjIwMyAwLS4zMzQuMTA5LS40NTcuMzA1LS40NTRtLjgzNiAxMC4zNTRjLjgyNC0xLjE5Ljc2Ni0yLjA4Mi0uMzY1LTMuMTk0LTEuMTMtMS4xMTItMS43ODktMi43MzgtMS43ODktMi43MzhzLS4yNDYtLjk0NS0uODA2LS44NTgtLjk3IDEuNDk5LjIwMiAyLjM2MmMxLjE3My44NjQtLjIzMyAxLjQ1LS42ODUuNjQtLjQ1LS44MTItMS42ODMtMi44OTYtMi4zMjItMy4yOTVzLTEuMDg5LS4xNzUtLjkzOC42NDcgMi44MjIgMi44MTMgMi41NjIgMy4yNDQtMS4xNzYtLjUwNi0xLjE3Ni0uNTA2LTIuODY2LTIuNTY3LTMuNDktMS44OTguNDczIDEuMjMgMi4wMzcgMi4xNmMxLjU2NC45MzIgMS42ODYgMS4xNzggMS40NjQgMS41M3MtMy42NzUtMi41MTEtNC0xLjI5N2MtLjMyMyAxLjIxNCAzLjUyNCAxLjU2NyAzLjI4NyAyLjQwNS0uMjM4LjgzOS0yLjcxLTEuNTg3LTMuMjE2LS42NDItLjUwNi45NDYgMy40OSAyLjA1NiAzLjUyMiAyLjA2NCAxLjI5LjMzIDQuNTY4IDEuMDI4IDUuNzEzLS42MjRtNS4zNDkgMGMtLjgyNC0xLjE5LS43NjYtMi4wODIuMzY1LTMuMTk0IDEuMTMtMS4xMTIgMS43ODktMi43MzggMS43ODktMi43MzhzLjI0Ni0uOTQ1LjgwNi0uODU4Ljk3IDEuNDk5LS4yMDIgMi4zNjJjLTEuMTczLjg2NC4yMzMgMS40NS42ODUuNjQuNDUxLS44MTIgMS42ODMtMi44OTYgMi4zMjItMy4yOTVzMS4wODktLjE3NS45MzguNjQ3LTIuODIyIDIuODEzLTIuNTYyIDMuMjQ0IDEuMTc2LS41MDYgMS4xNzYtLjUwNiAyLjg2Ni0yLjU2NyAzLjQ5LTEuODk4LS40NzMgMS4yMy0yLjAzNyAyLjE2Yy0xLjU2NC45MzItMS42ODYgMS4xNzgtMS40NjQgMS41M3MzLjY3NS0yLjUxMSA0LTEuMjk3Yy4zMjMgMS4yMTQtMy41MjQgMS41NjctMy4yODcgMi40MDUuMjM4LjgzOSAyLjcxLTEuNTg3IDMuMjE2LS42NDIuNTA2Ljk0Ni0zLjQ5IDIuMDU2LTMuNTIyIDIuMDY0LTEuMjkuMzMtNC41NjggMS4wMjgtNS43MTMtLjYyNCIvPjwvZz48L3N2Zz4=", "Humble Choice": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iI2NjMjkyOSIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0iTTE3Ljg5NSAxOS4zNDFjLTMuMzg0IDAgMS44MjYtMTkuMTg2IDEuODI2LTE5LjE4NkwxNi4yMzMuMTUxcy0xLjQyNyA0LjUxNS0yLjM3IDkuNTMzaC0zLjAwNWMuMDc4LTEuMDMyLjExNi0yLjA3Ni4wOTktMy4xMTQtLjEzNS04LjI2LTQuOTc0LTYuNzMtNy4xNC00LjgzNUMxLjc1OCAzLjUzOC4wMzMgNi45NjIgMCA5LjZjLjMyOC0uMDE2IDEuNjI0LS4wMjIgMS42MjQtLjAyMlMyLjcwMiA0LjY2IDYuMDg2IDQuNjZjMy4zODUgMC0xLjgzNCAxOS4xODctMS44MzQgMTkuMTg3bDMuNDkuMDAyczEuODAzLTUuMTM2IDIuNy0xMC44NzJsMi44Ny0uMDE3Yy0uMTY3IDEuNDg1LS4yMiAzLjEyNC0uMTk2IDQuNjQ2LjEzNiA4LjI2IDQuOTU2IDYuNDg4IDcuMTIyIDQuNTkzczMuNzgyLTUuOSAzLjc2Mi03LjgyMmMuMDAyLS4wMDItMS42NDUuMDEzLTEuNjY1LjAxMy4wMDYuMTUyLTEuMDU2IDQuOTUxLTQuNDQgNC45NTEiLz48L2c+PC9zdmc+", "ITVX": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iIzExMTExMSIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0iTTE1LjkxIDExLjAxOGE2MCA2MCAwIDAgMC0uOTgtLjI3Yy0uMSAwLS4xNi4wNS0uMi4xNy0uMzUgMS4yLS45IDIuNTMtMS4zOCAzLjM2LS4xNi0uMy0uNDUtLjgzLS43My0xLjNsLTEuMDQtMS44M2MtLjIyLS4zNC0uMzYtLjQzLS42NC0uNDMtLjU3IDAtMS40Mi41MS0xLjQyIDEgMCAuMTYuMDQuMjguMjEuNTcuMi4zMi4zLjYuMy45MiAwIC44Mi0uNjIgMS41Ni0xLjggMS41Ni0uNTUgMC0uOTktLjE2LTEuMjctLjQ1LS4yNy0uMjgtLjQtLjY1LS40LTEuMjd2LTEuMDNjLjIuMDguNDQuMTIuNzMuMTJoLjkzYy4xMyAwIC4xNy0uMDUuMTctLjE2di0xYzAtLjExLS4wNC0uMTctLjE3LS4xN0g2LjU2di0xLjYzYzAtLjItLjA1LS4zMy0uMTYtLjQzLS4xNi0uMTUtLjUtLjIyLS44OS0uMjItLjQgMC0uNzIuMDctLjg5LjIyLS4xLjEtLjE2LjI0LS4xNi40M3Y0YzAgLjY2LS4xIDEuMDItLjM0IDEuMjctLjIuMjItLjUzLjM0LS44OC4zNHMtLjY2LS4xMi0uODQtLjMxYy0uMi0uMi0uMjktLjQ4LS4yOS0uOXYtMi42YzAtLjExLS4wNC0uMTYtLjE2LS4xNkguMThjLS4xMiAwLS4xNy4wNS0uMTcuMTZ2Mi4zNWMwIC45NC4yNSAxLjQ3LjY3IDEuOS41NS41NCAxLjQ4Ljc5IDIuMzguNzkuODggMCAxLjgxLS4zMiAyLjM2LS44MmE0IDQgMCAwIDAgMi42LjgyYzEuNDIgMCAyLjQ3LS42IDMuMDgtMS42LjI3LjQzLjQ3Ljc0LjY3IDEuMDIuMjguNDIuNTQuNTggMS4xMi41OC41NCAwIC44Ny0uMTMgMS4xNy0uNTkuNzgtMS4xOCAxLjQ0LTIuNTkgMS45Mi0zLjg4LjA1LS4xNi4xLS4yOC4xLS4zNSAwLS4wOC0uMDUtLjE0LS4xNy0uMThtLTE0Ljg1LS45MmMuNjYgMCAxLjA3LS40NiAxLjA3LTEuMDUgMC0uNi0uNC0xLjA2LTEuMDctMS4wNi0uNjUtLjAxLTEuMDYuNDYtMS4wNiAxLjA1cy40IDEuMDUgMS4wNiAxLjA1em0yMi44NCA1LjEtMi4yOC0zLjEzYy0uMDUtLjA3LS4wNS0uMTQgMC0uMmwyLjEtMy4wN2MuMDctLjA5LjExLS4xNS4xMS0uMjggMC0uMTItLjA3LS4yNS0uMTktLjM3YS41MS41MSAwIDAgMC0uMzktLjE3LjQuNCAwIDAgMC0uMjQuMWwtMi45IDIuMjJjLS4wNi4wNS0uMTMuMDUtLjIgMGwtMi44OS0yLjIyYS40LjQgMCAwIDAtLjI1LS4xLjUuNSAwIDAgMC0uMzguMTdjLS4xMi4xMi0uMi4yNS0uMi4zNyAwIC4xMy4wNS4yLjExLjI4bDIuMTEgMy4wN2MuMDUuMDYuMDUuMTMgMCAuMmwtMi4yOCAzLjEzYS40Mi40MiAwIDAgMC0uMS4yNmMwIC4xNC4wNi4yNi4xOC4zOC4xMS4xMS4yNC4xOC4zOC4xOC4xIDAgLjE3LS4wNC4yNi0uMWwzLjA2LTIuMjNhLjE3LjE3IDAgMCAxIC4yIDBsMy4wNyAyLjIzYy4wOS4wNi4xNi4xLjI2LjEuMTQgMCAuMjctLjA3LjM4LS4xOC4xMi0uMTIuMTgtLjI0LjE4LS4zOCAwLS4xLS4wNC0uMTctLjEtLjI2Ii8+PC9nPjwvc3ZnPg==", "Kick": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iIzUzZmMxOCIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iIzAwMDAwMCI+PHBhdGggZD0iTTEuMzMzIDBoOHY1LjMzM0gxMlYyLjY2N2gyLjY2N1YwaDh2OEgyMHYyLjY2N2gtMi42Njd2Mi42NjZIMjBWMTZoMi42Njd2OGgtOHYtMi42NjdIMTJ2LTIuNjY2SDkuMzMzVjI0aC04WiIvPjwvZz48L3N2Zz4=", "Kobo Plus": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iI2JmMDAwMCIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0iTTAgMTMuMTkyaC44NzR2My4xMTVsMS4yMS0xLjQzMmgxLjA0N2wtMS4zODUgMS42MTkgMS41MSAyLjEyNUgyLjIxTC44ODkgMTYuNzMySC44NzR2MS44ODdIMHptMy4xNzcgMy41NTVjMC0xLjIyNy41NzUtMS45NTcgMS42NTMtMS45NTcgMS4wNzcgMCAxLjY1NS43MyAxLjY1NSAxLjk1N3MtLjU3NSAxLjk1Ny0xLjY1MSAxLjk1Ny0xLjY1Mi0uNzMxLTEuNjUyLTEuOTU3em0xLjY1MyAxLjM0MWMuNjI3IDAgLjcyMi0uNjQzLjcyMi0xLjM0NCAwLS43LS4wOTUtMS4zNDMtLjcyMi0xLjM0My0uNjI4IDAtLjcyMi42NDYtLjcyMiAxLjM0NnMuMDkxIDEuMzQxLjcyMiAxLjM0MW0yLjk5OS0yLjc2NGguMDE2YTEuMDkgMS4wOSAwIDAgMSAuOTY3LS41MzVjLjg5OCAwIDEuMjkuNzYzIDEuMjkgMS45NTcgMCAxLjA0NS0uMzYyIDEuOTU3LTEuNTgxIDEuOTU3LS45NzggMC0xLjU2NC0uNTU5LTEuNTY0LTEuNjc4di0zLjgzaC44NzJ6bS42OTkgMi43NjdjLjU2IDAgLjY1My0uNzMuNjUzLTEuMzQ0IDAtLjY3Ni0uMDctMS4zOTgtLjY1My0xLjM5OC0uNTI3IDAtLjY5OS43NzEtLjY5OSAxLjM5OCAwIC45MzUuMTQgMS4zNDQuNjk5IDEuMzQ0bTIuMDExLTEuMzQ0YzAtMS4yMjcuNTczLTEuOTU3IDEuNjUtMS45NTcgMS4wNzggMCAxLjY1My43MzEgMS42NTMgMS45NTdzLS41NzUgMS45NTctMS42NTMgMS45NTdjLTEuMDc3IDAtMS42NS0uNzMtMS42NS0xLjk1N20xLjY1NSAxLjM0MWMuNjI5IDAgLjcyNC0uNjQzLjcyNC0xLjM0NCAwLS43LS4wOTUtMS4zNDMtLjcyNC0xLjM0M3MtLjcyMy42NDMtLjcyMyAxLjM0M2MwIC43MDEuMDk0IDEuMzQ0LjcyMyAxLjM0NG03LjEyNi02LjgwN0w1Ljk1NiAxMi40MzkgNC44IDExLjI4MXpNNi4xNDEgNi42MDRoLjkwM3YzLjkzNWgtLjkwM3YtLjE3Yy0uMjQ1LjE3NC0uNTM4LjI3LS44MzkuMjcyLTEuMDE4IDAtMS43OTEtLjkyOC0xLjc5MS0yLjA2N3MuNzczLTIuMDY4IDEuNzkxLTIuMDY4Yy4zMDEuMDAzLjU5NC4wOTguODM5LjI3M3ptLS44MzkgMy4wODhjLjUwMiAwIC44NTctLjQ5My44NTctMS4xMThzLS4zNTUtMS4xMTgtLjg1Ny0xLjExOC0uODY4LjQ5NC0uODY4IDEuMTE4YzAgLjYyMy4zNjYgMS4xMTguODY4IDEuMTE4bTguMDA2LTMuMDg4aC44OTR2My45MzVoLS44OTR2LS4xNGExLjM3IDEuMzcgMCAwIDEtLjc1OS4yNDJjLS45NTEgMC0xLjU5OS0uNzczLTEuNTk5LTEuNzIzVjYuNjA0aC44OTN2Mi4zMTRjMCAuNDM0LjI5Ny44MDEuNzMyLjgwMXMuNzMzLS4zNjcuNzMzLS44MDF6bTguMzMyIDMuOTM1aC0uODk3VjYuNjFoLjg5N3YuMTRjLjIyNC0uMTU1LjQ4OS0uMjM5Ljc2MS0uMjQ0Ljk1IDAgMS41OTkuNzczIDEuNTk5IDEuNzIzdjIuMzFoLS44OTN2LTIuMzFjMC0uNDM0LS4yOTgtLjgtLjczMy0uOC0uNDM0IDAtLjczNC4zNjYtLjczNC44em0tMjAuNzA1IDBILjAxM1Y1LjYyN0gxLjU1Yy45MjcuMDA2IDEuNjg2Ljc3IDEuNjg2IDEuNjk3IDAgLjU0Ni0uMjY0IDEuMDYtLjcwNyAxLjM3OGwxLjM4NCAxLjgzN0gyLjc0MUwxLjU5MiA5LjAxN0guOTM1em0wLTMuOTgydjEuNTI1aC42NDJhLjc2Ny43NjcgMCAwIDAgLjc2NC0uNzYzLjc3Ljc3IDAgMCAwLS43NjQtLjc2M2wtLjAzMi4wMDF6bTE1LjY3OSAzLjA1NHYuMDAzbC41ODguNzg1YTEuOCAxLjggMCAwIDEtLjg3NS4yNDUgMS4zNTMgMS4zNTMgMCAwIDEtMS4zMzEtMS4zNDZsLjAwMi0uMDU5di0xLjdoLS40NzN2LS45MzVoLjQ3M3YtLjk3OGguODk0di45NzhoLjc2OHYuOTM1aC0uNzY1djEuNjg2bC0uMDAyLjA0M2MwIC4yMzQuMTg3LjQzLjQyMi40NDFhLjU0LjU0IDAgMCAwIC4yOTktLjA5OG0tNy4zNTItMS4xNiAxLjc4IDIuMDkySDkuNzg5TDguNDcgOC45MjV2MS42MThoLS45MjJWNS4yOTZoLjkyMnYyLjY4bDEuMDczLTEuMzcyaDEuMjUzem05LjQxNi0xLjk0N2MxLjAxNCAwIDEuOTM0LjkzMSAxLjcxMyAyLjM0NWgtMi41NzdjLjExOC45IDEuMTM3IDEuMzU4IDEuNzQ4LjQ1N2wuNzkuNDU2Yy0uNTA4LjcyLTEuMTEzLjg4Mi0xLjU4NC44ODItLjkzNSAwLTEuODY2LS44NS0xLjg2Ni0yLjA3IDAtMS4xNi43NDItMi4wNyAxLjc3Ni0yLjA3bS43ODIgMS41NjFjLS4xNzUtLjk3OS0xLjQyMy0uOTIzLTEuNjEyIDB6Ii8+PC9nPjwvc3ZnPg==", "Le Chat": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iI2ZhNTIwZiIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0iTTE3LjE0MyAzLjQyOXYzLjQyOGgtMy40Mjl2My40MjloLTMuNDI4VjYuODU3SDYuODU3VjMuNDNIMy40M3YxMy43MTRIMHYzLjQyOGgxMC4yODZ2LTMuNDI4SDYuODU3di0zLjQyOWgzLjQyOXYzLjQyOWgzLjQyOXYtMy40MjloMy40Mjh2My40MjloLTMuNDI4djMuNDI4SDI0di0zLjQyOGgtMy40M1YzLjQyOXoiLz48L2c+PC9zdmc+", "Loom": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iIzYyNWRmNSIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0iTTI0IDEwLjY2NWgtNy4wMThsNi4wNzgtMy41MDktMS4zMzUtMi4zMTItNi4wNzggMy41MDkgMy41MDgtNi4wNzdMMTYuODQzLjk0bC0zLjUwOCA2LjA3N1YwaC0yLjY3djcuMDE4TDcuMTU2Ljk0IDQuODQ0IDIuMjc1bDMuNTA5IDYuMDc3LTYuMDc4LTMuNTA4TC45NCA3LjE1Nmw2LjA3OCAzLjUwOUgwdjIuNjdoNy4wMTdMLjk0IDE2Ljg0NGwxLjMzNSAyLjMxMyA2LjA3Ny0zLjUwOC0zLjUwOSA2LjA3NyAyLjMxMiAxLjMzNSAzLjUwOS02LjA3OFYyNGgyLjY3di03LjAxN2wzLjUwOCA2LjA3NyAyLjMxMi0xLjMzNS0zLjUwOS02LjA3OCA2LjA3OCAzLjUwOSAxLjMzNS0yLjMxMy02LjA3Ny0zLjUwOGg3LjAxN3YtMi42N3ptLTEyIDQuOTY2YTMuNjQ1IDMuNjQ1IDAgMSAxIDAtNy4yOSAzLjY0NSAzLjY0NSAwIDAgMSAwIDcuMjkiLz48L2c+PC9zdmc+", "MEGA": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iI2Q5MjcyZSIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0iTTEyIDBDNS4zNzIgMCAwIDUuMzcyIDAgMTJzNS4zNzIgMTIgMTIgMTIgMTItNS4zNzIgMTItMTJTMTguNjI4IDAgMTIgMG02LjIzIDE2LjI0NGEuMzcuMzcgMCAwIDEtLjM3My4zNzJIMTYuMjlhLjM3LjM3IDAgMCAxLS4zNzItLjM3MnYtNC44MjhjMC0uMDQtLjA0Ni0uMDYtLjA4LS4wMzNsLTMuMzIgMy4zMmEuNzQuNzQgMCAwIDEtMS4wNDMgMGwtMy4zMi0zLjMyYy0uMDI3LS4wMjctLjA4LS4wMDctLjA4LjAzM3Y0LjgyOGEuMzcuMzcgMCAwIDEtLjM3Mi4zNzJINi4xMzZhLjM3LjM3IDAgMCAxLS4zNzItLjM3MlY3Ljc1N2MwLS4yMDYuMTY2LS4zNzIuMzcyLS4zNzJoMS4wNzZhLjc1Ljc1IDAgMCAxIC41MjUuMjJsNC4xMyA0LjEzYS4xOC4xOCAwIDAgMCAuMjYgMGw0LjEzLTQuMTNjLjE0LS4xNC4zMjUtLjIyLjUyNS0uMjJoMS4wNzVjLjIwNiAwIC4zNzIuMTY2LjM3Mi4zNzJ6Ii8+PC9nPjwvc3ZnPg==", "MLB.TV": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iIzA0MWU0MiIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0iTTIyLjAwMyA1LjUzYTEuOTkgMS45OSAwIDAgMSAxLjk5IDEuODI3bC4wMDcuMTc3djguOTI3YTIuMDA3IDIuMDA3IDAgMCAxLTEuODQ4IDIuMDAybC0uMTUuMDA2aC0yMGEyIDIgMCAwIDEtMS40Mi0uNTg2IDEuOTggMS45OCAwIDAgMS0uNTc1LTEuMjQ1TDAgMTYuNDZWNy41MzVhMiAyIDAgMCAxIC41ODMtMS40MjcgMi4wMiAyLjAyIDAgMCAxIDEuMjQyLS41N2wuMTc2LS4wMDdoMjAuMDAyem0tNy41LjcwM0gyLjAwMWExLjMgMS4zIDAgMCAwLS45MjYuMzc1IDEuMyAxLjMgMCAwIDAtLjM3NC45MjZ2OC45MjdhMS4yOCAxLjI4IDAgMCAwIC4zNzQuOTIyYy4yNDYuMjQ1LjU3OS4zODMuOTI2LjM4NGg4LjExNmE5MiA5MiAwIDAgMC0uNDk1LS44NDNIOC42NmMwLTIuNDAyLjgxMi0zLjczIDEuNzg0LTMuOTk1LjEzMy0uMDI0LjA3LS42OC0uMS0uODhoLS41NjFjLS4wOSAwLS4wMzgtLjE2OS0uMDM4LS4xNjlsLjQ1Ni0uOTcyLS4wNjItLjI2Nkg4LjQ1NWwxLjM4My0uOTY3Yy4wNjQtMi41NSAyLjY4LTIuNzQ4IDQuMjU1LTEuNjg2LjkzNy42MiAxLjAwOCAxLjg0OS45MzcgMi42OTgtLjAxMi4wNTQtLjI0NC4wMTgtLjI0NC4wMThzLS4xNi45MzcuMjU3LjkzN2gxLjgzOGMuNzQ5LS4wMyAxLjQ3Mi40NzggMS40NzIuNDc4bC4xNzYtLjY0M3ptNy41IDBoLTUuNTlsMy4yMDcgNS4zNi4yOTYuMDM4LjE4Ny4yNDV2LjIyOWwuMjAyLjA0MS4xODguMjU1di4yMjFsLjIxLjAzNy4yMTEuMjN2LjUxYy4yNTIuMjI4LjUzNi40MTguODQzLjU2My4yODMuMTA4LjMxNS41NjIuNDg2LjgwMy4yMTMuMzUyLjUwNS40OTMuNDQ0LjY5LS4xNDMuNTI2LS42ODIgMS40MTQtMS4xODQgMS40NTZoLTEuOTg2di44NWgyLjQ4OGExLjMgMS4zIDAgMCAwIDEuMjk0LTEuMzExVjcuNTM0aC0uMDAyYTEuMjg1IDEuMjg1IDAgMCAwLTEuMjk0LTEuM3pNNC4wMjIgMTQuNDA0YS44ODguODg4IDAgMCAxLS42MzggMS41MTMuODguODggMCAwIDEtLjg4LS44ODguODg4Ljg4OCAwIDAgMSAxLjUxOC0uNjI1Ii8+PC9nPjwvc3ZnPg==", "MUBI": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iIzBiMGIwYiIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0iTTMuMzU3LjAzM0EzLjM1NyAzLjM1NyAwIDAgMCAwIDMuMzlhMy4zNTcgMy4zNTcgMCAwIDAgMy4zNTcgMy4zNTdBMy4zNTcgMy4zNTcgMCAwIDAgNi43MTMgMy4zOSAzLjM1NyAzLjM1NyAwIDAgMCAzLjM1Ny4wMzNtOC42NDMgMEEzLjM1NyAzLjM1NyAwIDAgMCA4LjY0NSAzLjM5IDMuMzU3IDMuMzU3IDAgMCAwIDEyIDYuNzQ2YTMuMzU3IDMuMzU3IDAgMCAwIDMuMzU3LTMuMzU3QTMuMzU3IDMuMzU3IDAgMCAwIDEyIC4wMzNtLTguNjQzIDguNjFBMy4zNTcgMy4zNTcgMCAwIDAgMCAxMmEzLjM1NyAzLjM1NyAwIDAgMCAzLjM1NyAzLjM1NUEzLjM1NyAzLjM1NyAwIDAgMCA2LjcxMyAxMmEzLjM1NyAzLjM1NyAwIDAgMC0zLjM1Ni0zLjM1N204LjY0MyAwQTMuMzU3IDMuMzU3IDAgMCAwIDguNjQ1IDEyIDMuMzU3IDMuMzU3IDAgMCAwIDEyIDE1LjM1NSAzLjM1NyAzLjM1NyAwIDAgMCAxNS4zNTcgMTIgMy4zNTcgMy4zNTcgMCAwIDAgMTIgOC42NDNtOC42NDMgMEEzLjM1NyAzLjM1NyAwIDAgMCAxNy4yODcgMTJhMy4zNTcgMy4zNTcgMCAwIDAgMy4zNTYgMy4zNTVBMy4zNTcgMy4zNTcgMCAwIDAgMjQgMTJhMy4zNTcgMy4zNTcgMCAwIDAtMy4zNTctMy4zNTdtLTE3LjI4NiA4LjYxQTMuMzU3IDMuMzU3IDAgMCAwIDAgMjAuNjEyYTMuMzU3IDMuMzU3IDAgMCAwIDMuMzU3IDMuMzU2IDMuMzU3IDMuMzU3IDAgMCAwIDMuMzU2LTMuMzU2IDMuMzU3IDMuMzU3IDAgMCAwLTMuMzU2LTMuMzU3Wm04LjY0MyAwYTMuMzU3IDMuMzU3IDAgMCAwLTMuMzU1IDMuMzU4QTMuMzU3IDMuMzU3IDAgMCAwIDEyIDIzLjk2N2EzLjM1NyAzLjM1NyAwIDAgMCAzLjM1Ny0zLjM1NkEzLjM1NyAzLjM1NyAwIDAgMCAxMiAxNy4yNTR6Ii8+PC9nPjwvc3ZnPg==", "Meta AI": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iIzA4NjZmZiIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0iTTYuOTE1IDQuMDNjLTEuOTY4IDAtMy42ODMgMS4yOC00Ljg3MSAzLjExM0MuNzA0IDkuMjA4IDAgMTEuODgzIDAgMTQuNDQ5YzAgLjcwNi4wNyAxLjM2OS4yMSAxLjk3M2E3IDcgMCAwIDAgLjI2NS44NiA1LjMgNS4zIDAgMCAwIC4zNzEuNzYxYy42OTYgMS4xNTkgMS44MTggMS45MjcgMy41OTMgMS45MjcgMS40OTcgMCAyLjYzMy0uNjcxIDMuOTY1LTIuNDQ0Ljc2LTEuMDEyIDEuMTQ0LTEuNjI2IDIuNjYzLTQuMzJsLjc1Ni0xLjMzOS4xODYtLjMyNWMuMDYxLjEuMTIxLjE5Ni4xODMuM2wyLjE1MiAzLjU5NWMuNzI0IDEuMjEgMS42NjUgMi41NTYgMi40NyAzLjMxNCAxLjA0Ni45ODcgMS45OTIgMS4yMiAzLjA2IDEuMjIgMS4wNzUgMCAxLjg3Ni0uMzU1IDIuNDU1LS44NDNhMy43IDMuNyAwIDAgMCAuODEtLjk3M2MuNTQyLS45MzkuODYxLTIuMTI3Ljg2MS0zLjc0NSAwLTIuNzItLjY4MS01LjM1Ny0yLjA4NC03LjQ1LTEuMjgyLTEuOTEyLTIuOTU3LTIuOTMtNC43MTYtMi45My0xLjA0NyAwLTIuMDg4LjQ2Ny0zLjA1MyAxLjMwOC0uNjUyLjU3LTEuMjU3IDEuMjktMS44MiAyLjA1LS42OS0uODc1LTEuMzM1LTEuNTQ3LTEuOTU4LTIuMDU2LTEuMTgyLS45NjYtMi4zMTUtMS4zMDMtMy40NTQtMS4zMDN6bTEwLjE2IDIuMDUzYzEuMTQ3IDAgMi4xODguNzU4IDIuOTkyIDEuOTk5IDEuMTMyIDEuNzQ4IDEuNjQ3IDQuMTk1IDEuNjQ3IDYuNCAwIDEuNTQ4LS4zNjggMi45LTEuODM5IDIuOS0uNTggMC0xLjAyNy0uMjMtMS42NjQtMS4wMDQtLjQ5Ni0uNjAxLTEuMzQzLTEuODc4LTIuODMyLTQuMzU4bC0uNjE3LTEuMDI4YTQ1IDQ1IDAgMCAwLTEuMjU1LTEuOThjLjA3LS4xMDkuMTQxLS4yMjQuMjExLS4zMjcgMS4xMi0xLjY2NyAyLjExOC0yLjYwMiAzLjM1OC0yLjYwMnptLTEwLjIwMS41NTNjMS4yNjUgMCAyLjA1OC43OTEgMi42NzUgMS40NDYuMzA3LjMyNy43MzcuODcxIDEuMjM0IDEuNTc5bC0xLjAyIDEuNTY2Yy0uNzU3IDEuMTYzLTEuODgyIDMuMDE3LTIuODM3IDQuMzM4LTEuMTkxIDEuNjQ5LTEuODEgMS44MTctMi40ODYgMS44MTctLjUyNCAwLTEuMDM4LS4yMzctMS4zODMtLjc5NC0uMjYzLS40MjYtLjQ2NC0xLjEzLS40NjQtMi4wNDYgMC0yLjIyMS42My00LjUzNSAxLjY2LTYuMDg4LjQ1NC0uNjg3Ljk2NC0xLjIyNiAxLjUzMy0xLjUzM2EyLjI2IDIuMjYgMCAwIDEgMS4wODgtLjI4NSIvPjwvZz48L3N2Zz4=", "Miro": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iI2ZmZDAyZiIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iIzA1MDAzOCI+PHBhdGggZD0iTTE3LjM5MiAwSDEzLjlMMTcgNC44MDggMTAuNDQ0IDBINi45NDlsMy4xMDIgNi4zTDMuNDk0IDBIMGwzLjA1IDguMTMxTDAgMjRoMy40OTRMMTAuMDUgNi45ODUgNi45NDkgMjRoMy40OTRMMTcgNS40OTQgMTMuODk5IDI0aDMuNDkzTDI0IDMuNjcyeiIvPjwvZz48L3N2Zz4=", "Mixcloud": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iIzUwMDBmZiIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0ibTIuNDYyIDguNTk2IDEuMzcyIDYuNDloLjMxOWwxLjM3Mi02LjQ5aDIuNDYydjYuODA4SDYuNzQydi01LjY4bC4yMzItLjgxaC0uNDAybC0xLjQzIDYuNDlIMi44NTRsLTEuNDQtNi40OWgtLjM5MWwuMjIyLjgxdjUuNjhIMFY4LjU5NnpNMjQgOC42M3YxLjQyOUwyMS4yNTcgMTIgMjQgMTMuOTQxdjEuNDNsLTMuMjM1LTIuMzI5aC0uMzQ4bC0zLjIyNiAyLjMyOXYtMS40M2wyLjczNC0xLjk0LTIuNzMzLTEuOTQyVjguNjNsMy4yMjUgMi4zMzhoLjM0OHptLTcuODY5IDIuNzV2MS4yNEg5LjMwNHYtMS4yNHoiLz48L2c+PC9zdmc+", "Movistar Plus+": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iIzAxOWRmNCIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0iTTQuNTEyIDUuMTg3Yy0xLjExMy4wMTgtMy4xNjUuNTY3LTQuMTAyIDQuNDAxLS40MDkgMS42Ny0uNTY3IDMuNDEzLS4yMTcgNS40ODUuMzIyIDEuOTEyLjg5MyAzLjU2MiAxLjI3OCA0LjQ3MS4xMzIuMzE0LjMzOS42NC40OTguODQyLjQ1Ni41NzkgMS4yMTcuNTQyIDEuNTM2LjM4NC4zNDgtLjE3Mi43NDgtLjU4Ni42MDUtMS41MzQtLjA3LS40NTgtLjI3Mi0xLjEyNy0uMzg2LTEuNDk5LS4zNDktMS4xNDEtLjgxNC0yLjUxOC0uODU0LTMuNS0uMDU0LTEuMzExLjQ2My0xLjQ4My44MDYtMS41Ni41NzYtLjEyNiAxLjA2LjUwOCAxLjUyIDEuMzAzLjU0OC45NDkgMS40ODggMi42MyAyLjI1NSAzLjkxNS42OTIgMS4xNiAxLjk3IDIuNDAxIDQuMDIgMi4zMTYgMi4wOTEtLjA4NyAzLjYzMy0uODg2IDQuNDI3LTMuNDAyLjU5NC0xLjg4Mi45OTktMy4yODkgMS42NTEtNC43MjkuNzUtMS42NTcgMS43NS0yLjU0MyAyLjU5Mi0yLjI3Mi43ODIuMjUuOTc3IDEuMDE2Ljk4NiAyLjE0LjAwOS45OTYtLjEwNyAyLjA5My0uMTk2IDIuODk4LS4wMzIuMjkzLS4wOS44ODEtLjA2NiAxLjIwNy4wNDcuNjQzLjMyNSAxLjI4NCAxLjA0NiAxLjM4Ni43Ny4xMDkgMS4zODctLjUwNiAxLjYzMy0xLjI1LjA5OC0uMjkzLjE4LS43NDIuMjI1LTEuMDYuMjI2LTEuNjA4LjI4NC0yLjY4OS4xODMtNC4zMzMtLjEyLTEuOTI0LS40OTUtMy42NzgtMS4xNTItNS4xOTYtLjYyNy0xLjQ1Mi0xLjYzNS0yLjM4Mi0yLjkyNy0yLjQ2NC0xLjQzLS4wOTEtMy4wNzIuODYtMy45MzQgMi43MDQtLjc5MyAxLjctMS40MjggMy40NDQtMS44MTQgNC4zMzYtLjM5LjkwMy0uOTY1IDEuNDU5LTEuODQ3IDEuNTUyLTEuMDguMTE0LTIuMDEtLjY3LTIuNjkyLTEuNzktLjU5My0uOTc1LTEuNzctMi44MzItMi40LTMuNDU2LS41OTItLjU4NC0xLjI2Ny0xLjMxNy0yLjY3NC0xLjI5NSIvPjwvZz48L3N2Zz4=", "NBA League Pass": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iIzFkNDI4YSIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0iTTkuMTkgMGEyLjQ4NiAyLjQ4NiAwIDAgMC0yLjQ4NSAyLjQ4NHYxOS4wMjlBMi40OSAyLjQ5IDAgMCAwIDkuMTkgMjRoNS42MTVhMi40OTMgMi40OTMgMCAwIDAgMi40OS0yLjQ4N1YyLjQ4NEEyLjQ5IDIuNDkgMCAwIDAgMTQuODEgMHptMCAuNTg0aDMuMjFjLS42Mi4yMzctLjcwNy41MDgtLjczIDEuMzY2LS4xMDUuMDEtLjMyNS0uMDg3LS4yNS40MzQgMCAwIC4wNDMuMzQ2LjE4LjI4Ni0uMTMzLjkxOC4wMjMuOTktLjkzIDEuMDMxbC0uMDQ3LjA2N2MtLjk1LjA5My0xLjI1LS4wMjctMi4wNSAxLjYwMyAwIDAtLjIwNy41MDUtLjI2OC43MTQtLjE5Ny40MTUtLjY3NCAxLjMyOC0uODE5IDEuOTE5LS4wNDYuMi0uMTQuMjY0LS4wMS41NTMuMTg1LjQxNy0uMTI0LjUyNy45NS40OTZWOS4zcy0uMjg2LjI0Ny0uMzQ2LjM5OGMtLjA2MS4xNDctLjIyNi44OS0uMjIgMS4yMzcuMDE5LjkxNy43NjcgMS42ODMuOTkyIDIuNTk3bC40OTIuMDdjLjI4Mi42MzQgMS40OTUgMi4zNTUgMS43NDMgMi41ODIuMDU3LjE1OS4zNjUuMzU1LjU0NS41NTEuMTQ5LjE0MSAxLjAyNSAxLjEgMi4wNTQgMS42OTItLjAwNy0uMDAxLjE2NC4zNDQuMjQ5LjYxOC0uMzQyLjI3NS4zMi43NzcuNTIgMS42MDkuMDEyLjEwNy0uMTkuMjIyLjExNC40OTUtLjAyMiAxLjI1Ni0uNDAyIDEuOTE4LjI0MSAyLjI2Nkg5LjE5MWExLjkgMS45IDAgMCAxLTEuOS0xLjkwMVYyLjQ4NmExLjkgMS45IDAgMCAxIDEuOS0xLjkwMnptMy44MDQuMDAyaDEuODE1YTEuOSAxLjkgMCAwIDEgMS44OTcgMS44OTh2OS4xOTNhMS43IDEuNyAwIDAgMC0uMjItLjM5N2MwLS4yNTUtLjI3Mi0uMjQ5LS4zNDYtLjM0NC0uMDctLjA4MS4wNjctLjEyOC0uNDA3LS4yMzUtLjA5LS4wNS0uMTU4LS43NDctLjE1OC0uNzQ3LS4wNy0uNDQ3LS4yMjktLjc1NC0uNDY3LTEuMjI3LS4xMi0uMjQzLS4xNzctMS4wMDEtLjMwNS0xLjM4Ni4wNzEtMS43NjctLjQ5My0yLjI4LS45NS0yLjU2OS0uMTc0LS4xMS0uMjYyLS4xOTEtLjQzMy0uMjlsLS4wMDUtLjA4MmMtLjEzMy0uMTI2LS40MDItLjI2NC0uNjIzLS4zNjItLjA2OC0uMDctLjAzNy0uMjIuMDEtLjI3Ni4xNS0uMDIuMzQ4LS4zNTYuNTEzLS43MDMuMTI5LjAwOS4xNzQtLjExOC4yMTQtLjE5LjEzOC0uMjIyLjI4OC0uNDEzLjA5Ni0uNTQyLjQzNS0uNzc3LjE1NC0xLjMwMS0uMDgtMS4zMjEtLjA5NS0uMTk1LS4yNi0uMzE2LS41NTEtLjQybS41NTEgNi4zMzhjLjA2LjMxOS4zNCAxLjkyOS40NTYgMi4xODcuMTIzLjI1OS41MzUgMS4wNS43MyAxLjU0YTEuNjkgMS42OSAwIDAgMC0xLjI5NCAxLjY0NiAxLjY5IDEuNjkgMCAwIDAgMS42OTMgMS42OTEgMS42OSAxLjY5IDAgMCAwIDEuNTc2LTEuMDY2djguNTlhMS44OSAxLjg5IDAgMCAxLTEuNTk4IDEuODc3aC0uMDE3Yy44MzMtLjUwMi4zMTktMS40Ni4xNi0yLjAyMi0uMDEyLS4wMzMuMDE0LS4wNzQuMDI2LS4xLjA0NS0uMDgtLjA0NS0uMjU3LS4wNDUtLjI1Ny0uMDk4LS4wOS0uMTI3LS41NjEtLjE4Mi0uNzcyLS4wODktLjM1OC4xNTctLjk3MS4xNTctMS4xOCAwLS4yMDYtLjE1Ni0uNDkxLS40NDUtLjg1OC0uMDY5LS4wNzgtLjI3Ni0xLjg2LS40NjItMi4zMTMtLjI1OC0uNjIzLS4zMzktLjUyNi0uNjQtMS4yNjYtLjI0LS41MjUtLjA1NS0xLjI5NS0uNTktMy4wODUuMDA1LjAwNi4xMi0uMTEzLjEyLS4xMTNzLS40MjItMS41NS0uNTYxLTEuOTc1LS4zODUtLjQ1Ni0uMzg1LS40NTYuMDAyLS4xNzIuMDEyLS4yMTZjLjAyLS4wNy41MTYtMS4zNjcuNTU4LTEuNDA3LjAwMS0uMDMuNzE3LS41MTQuNzMxLS40NDUiLz48L2c+PC9zdmc+", "NotebookLM": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iIzFmMjMyOCIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0iTTExLjk5OSAzLjIwMUM1LjM3MiAzLjIwMSAwIDguNTI4IDAgMTUuMTAxVjIwLjhoMi4yMTJ2LS41NjhjMC0yLjY2NiAyLjE3OC00LjgyNyA0Ljg2Ni00LjgyN3M0Ljg2NiAyLjE2IDQuODY2IDQuODI3di41NjhoMi4yMTJ2LS41NjhjMC0zLjg3Ny0zLjE3LTcuMDE5LTcuMDc4LTcuMDE5QTcuMDggNy4wOCAwIDAgMCAyLjk5MiAxNC41YTcuMzYgNy4zNiAwIDAgMSA2LjU2OC00LjAxNmM0LjA1NyAwIDcuMzQ3IDMuMjY0IDcuMzQ3IDcuMjg3VjIwLjhoMi4yMTJ2LTMuMDNjMC01LjIzNS00LjI4LTkuNDgxLTkuNTYtOS40ODFhOS41NiA5LjU2IDAgMCAwLTYuMjE3IDIuMjhBOS44IDkuOCAwIDAgMSAxMiA1LjM5M2M1LjQwNiAwIDkuNzg4IDQuMzQ2IDkuNzg4IDkuNzA3djUuN0gyNHYtNS43Yy0uMDAxLTYuNTczLTUuMzczLTExLjktMTIuMDAxLTExLjlaIi8+PC9nPjwvc3ZnPg==", "Notion": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iI2ZmZmZmZiIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iIzAwMDAwMCI+PHBhdGggZD0iTTQuNDU5IDQuMjA4Yy43NDYuNjA2IDEuMDI2LjU2IDIuNDI4LjQ2NmwxMy4yMTUtLjc5M2MuMjggMCAuMDQ3LS4yOC0uMDQ2LS4zMjZMMTcuODYgMS45NjhjLS40Mi0uMzI2LS45ODEtLjctMi4wNTUtLjYwN0wzLjAxIDIuMjk1Yy0uNDY2LjA0Ni0uNTYuMjgtLjM3NC40NjZ6bS43OTMgMy4wOHYxMy45MDRjMCAuNzQ3LjM3MyAxLjAyNyAxLjIxNC45OGwxNC41MjMtLjg0Yy44NDEtLjA0Ni45MzUtLjU2LjkzNS0xLjE2N1Y2LjM1NGMwLS42MDYtLjIzMy0uOTMzLS43NDgtLjg4N2wtMTUuMTc3Ljg4N2MtLjU2LjA0Ny0uNzQ3LjMyNy0uNzQ3LjkzM3ptMTQuMzM3Ljc0NWMuMDkzLjQyIDAgLjg0LS40Mi44ODhsLS43LjE0djEwLjI2NGMtLjYwOC4zMjctMS4xNjguNTE0LTEuNjM1LjUxNC0uNzQ4IDAtLjkzNS0uMjM0LTEuNDk1LS45MzNsLTQuNTc3LTcuMTg2djYuOTUyTDEyLjIxIDE5czAgLjg0LTEuMTY4Ljg0bC0zLjIyMi4xODZjLS4wOTMtLjE4NiAwLS42NTMuMzI3LS43NDZsLjg0LS4yMzNWOS44NTRMNy44MjIgOS43NmMtLjA5NC0uNDIuMTQtMS4wMjYuNzkzLTEuMDczbDMuNDU2LS4yMzMgNC43NjQgNy4yNzl2LTYuNDRsLTEuMjE1LS4xMzljLS4wOTMtLjUxNC4yOC0uODg3Ljc0Ny0uOTMzek0xLjkzNiAxLjAzNWwxMy4zMS0uOThjMS42MzQtLjE0IDIuMDU1LS4wNDcgMy4wODIuN2w0LjI0OSAyLjk4NmMuNy41MTMuOTM0LjY1My45MzQgMS4yMTN2MTYuMzc4YzAgMS4wMjYtLjM3MyAxLjYzNC0xLjY4IDEuNzI2bC0xNS40NTguOTM0Yy0uOTguMDQ3LTEuNDQ4LS4wOTMtMS45NjItLjc0N2wtMy4xMjktNC4wNmMtLjU2LS43NDctLjc5My0xLjMwNi0uNzkzLTEuOTZWMi42NjdjMC0uODM5LjM3NC0xLjU0IDEuNDQ3LTEuNjMyIi8+PC9nPjwvc3ZnPg==", "Pandora": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iIzIyNDA5OSIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0iTTEuODgyIDB2MjRIOC4zMmExLjA4NSAxLjA4NSAwIDAgMCAxLjA4NS0xLjA4NXYtNC42MWgxLjYxMmM3Ljg4IDAgMTEuMTAzLTQuNDQyIDExLjEwMy05LjYzNkMyMi4xMTkgMi4yNTcgMTcuMjQ3IDAgMTIuNjYyIDB6Ii8+PC9nPjwvc3ZnPg==", "Patreon": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iI2ZmNDI0ZCIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0iTTIyLjk1NyA3LjIxYy0uMDA0LTMuMDY0LTIuMzkxLTUuNTc2LTUuMTkxLTYuNDgyLTMuNDc4LTEuMTI1LTguMDY0LS45NjItMTEuMzg0LjYwNEMyLjM1NyAzLjIzMSAxLjA5MyA3LjM5MSAxLjA0NiAxMS41NGMtLjAzOSAzLjQxMS4zMDIgMTIuMzk2IDUuMzY5IDEyLjQ2IDMuNzY1LjA0NyA0LjMyNi00LjgwNCA2LjA2OC03LjE0MSAxLjI0LTEuNjYyIDIuODM2LTIuMTMyIDQuODAxLTIuNjE4IDMuMzc2LS44MzYgNS42NzgtMy41MDEgNS42NzMtNy4wMzEiLz48L2c+PC9zdmc+", "Perplexity": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iIzBiMWYyNCIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iIzIwYjhjZCI+PHBhdGggZD0iTTIyLjM5OCA3LjA5aC0yLjMxVi4wNjhsLTcuNTEgNi4zNTRWLjE1OGgtMS4xNTZ2Ni4xOTZMNC40OSAwdjcuMDlIMS42MDJ2MTAuMzk3SDQuNDlWMjRsNi45MzMtNi4zNnY2LjIwMWgxLjE1NXYtNi4wNDdsNi45MzIgNi4xODF2LTYuNDg4aDIuODg4em0tMy40NjYtNC41MzF2NC41M2gtNS4zNTV6bS0xMy4yODYuMDY3IDQuODY5IDQuNDY0aC00Ljg3ek0yLjc1OCAxNi4zMzJWOC4yNDVoNy44NDdMNC40OSAxNC4zNnYxLjk3MnptMi44ODggNS4wNHYtNi41MzRsNS43NzYtNS43NzZ2Ny4wMTF6bTEyLjcwOC4wMjUtNS43NzYtNS4xNVY5LjA2MWw1Ljc3NiA1Ljc3NnptMi44ODktNS4wNjVIMTkuNTFWMTQuMzZsLTYuMTE1LTYuMTE1aDcuODQ4eiIvPjwvZz48L3N2Zz4=", "Platzi": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iIzk4Y2EzZiIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0iTTEwLjY0IDEuMTI3IDIuNDg1IDkuMjgyYTMuODQgMy44NCAwIDAgMCAwIDUuNDM2bDguMTU1IDguMTU1YTMuODQgMy44NCAwIDAgMCA1LjQzNiAwbDIuNzItMi43MTgtMi43Mi0yLjcxOC0yLjcxOCAyLjcxOEw1LjIwMyAxMmw4LjE1NS04LjE1NSA1LjQzNyA1LjQzNy01LjQzNyA1LjQzNiAyLjcxOCAyLjcyTDIxLjUxMyAxMmEzLjg0IDMuODQgMCAwIDAgMC01LjQzN2wtNS40NDgtNS40MzZhMy44MyAzLjgzIDAgMCAwLTUuNDI1IDB6Ii8+PC9nPjwvc3ZnPg==", "PlayStation Plus": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iIzAwMzc5MSIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0iTTguOTg0IDIuNTk2djE3LjU0N2wzLjkxNSAxLjI2MVY2LjY4OGMwLS42OS4zMDQtMS4xNTEuNzk0LS45OTEuNjM2LjE4Ljc2LjgxNC43NiAxLjUwNXY1Ljg3NWMyLjQ0MSAxLjE5MyA0LjM2Mi0uMDAyIDQuMzYyLTMuMTUyIDAtMy4yMzctMS4xMjYtNC42NzUtNC40MzgtNS44MjctMS4zMDctLjQ0OC0zLjcyOC0xLjE4Ni01LjM5LTEuNTAyem00LjY1NiAxNi4yNDEgNi4yOTYtMi4yNzVjLjcxNS0uMjU4LjgyNi0uNjI1LjI0Ni0uODE4LS41ODYtLjE5Mi0xLjYzNy0uMTM5LTIuMzU3LjEyM2wtNC4yMDUgMS41VjE0Ljk4bC4yNC0uMDg1czEuMjAxLS40MiAyLjkxMy0uNjE1YzEuNjk2LS4xOCAzLjc4NS4wMyA1LjQzNy42NjEgMS44NDguNjAxIDIuMDQgMS40NzIgMS41NzYgMi4wNzItLjQ2NS42LTEuNjIyIDEuMDM2LTEuNjIyIDEuMDM2bC04LjU0NCAzLjEwN1YxOC44NnpNMS44MDcgMTguNmMtMS45LS41NDUtMi4yMTQtMS42NjgtMS4zNTItMi4zMi44MDEtLjU4NiAyLjE2LTEuMDUyIDIuMTYtMS4wNTJsNS42MTUtMi4wMTN2Mi4zMTNMNC4yMDUgMTdjLS43MDUuMjcxLS44MjUuNjMyLS4yMzkuODI2LjU4Ni4xOTUgMS42MzcuMTUgMi4zNDMtLjEyTDguMjQ3IDE3djIuMDc0Yy0uMTIuMDMtLjI1Ni4wNDQtLjM5LjA3My0xLjkzOS4zMzEtMy45OTYuMTk2LTYuMDM4LS40Nzl6Ii8+PC9nPjwvc3ZnPg==", "Plex": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iIzFmMjMyNiIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2U1YTAwZCI+PHBhdGggZD0iTTMuOTg3IDguNDA5Yy0uOTYgMC0xLjU4Ny4yOC0yLjEyLjkzM3YtLjcySDB2OC44OHMuMDM4LjAxOC4xMjcuMDM3Yy4xMzguMDMuODIxLjE4NyAxLjMzMS0uMjQ5LjQ0MS0uMzc3LjU0Mi0uODE0LjU0Mi0xLjMxOHYtMS4yODNjLjUzMy41NzMgMS4xNDcuODEzIDIgLjgxMyAxLjg0IDAgMy4yNTMtMS40OTMgMy4yNTMtMy40OCAwLTIuMTItMS4zNi0zLjYxMy0zLjI2Ni0zLjYxM20xNi43NDggNS41OTUuNDA2LjU5MWMuMzkxLjYxNC44OTQuOTA2IDEuNDkyLjkwOC42MjEtLjAxMiAxLjA2NC0uNTYyIDEuMjI2LS43NTUgMCAwLS4zMDctLjI3LS42ODYtLjcyLS41MTctLjYxNC0xLjIxNC0xLjc1NS0xLjI0LTEuODAzem0tMy4yMDUtMS45NTVjMC0yLjA4LTEuNTItMy42NC0zLjUyLTMuNjRzLTMuNDY3IDEuNTg3LTMuNDY3IDMuNTczYTMuNDggMy40OCAwIDAgMCAzLjUwNyAzLjUyYzEuNDEzIDAgMi42MjYtLjg0IDMuMjUzLTIuMjkzaC0yLjA0bC0uMDkzLjA5M2MtLjQyNy40LS43Mi41MzMtMS4yMjcuNTMzLS43ODcgMC0xLjM3My0uNTA2LTEuNDUzLTEuMjY2aDQuOTg2Yy4wNC0uMjE0LjA1NC0uMzA3LjA1NC0uNTJtLTcuNjcxLS4yMTljMCAuNzY5LjExIDEuNzAxLjg2OCAyLjcyMmwuMDU2LjA2OWMtLjMwNi41MjYtLjc0Mi44OC0xLjI0OC44OC0uMzk5IDAtLjgxNC0uMjExLTEuMTM4LS41NzlhMi4xOCAyLjE4IDAgMCAxLS41MzgtMS40NDFWNi40MDlIOS44NnptOS4yODMgMy40NmgtMi4zOWwyLjI0Ny0zLjMzMi0yLjI0Ny0zLjMzNWgyLjM5bDIuMjQ4IDMuMzM1ek0zLjU3MyAxMy42NjJjLS45MzMgMC0xLjY4LS43NzMtMS42OC0xLjcycy43Ni0xLjY2NiAxLjY4LTEuNjY2IDEuNjguNzMzIDEuNjggMS42OGMwIC45NDYtLjczMyAxLjcwNi0xLjY4IDEuNzA2bTE4LjM2MS0xLjk3NEwyNCA4LjYyMmgtMi4zOTFsLS44NyAxLjI5M3ptLTkuNDA0LS40NjZjLjE2LS43MDYuNzItMS4xMzMgMS40OTMtMS4xMzNzMS4zNzMuNDY3IDEuNTA3IDEuMTMzeiIvPjwvZz48L3N2Zz4=", "RTL+": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iIzBhMmE1ZSIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0iTTAgOS44ODl2NC4yMjJoNy40OThWOS44OUgwem04LjI1IDB2NC4yMjJoNy41VjkuODloLTcuNXptOC4yNTIgMHY0LjIyMkgyNFY5Ljg5aC03LjQ5OHptLTE0LjM2NS45NjZINC4xMmMuNjEgMCAuOTQ1LjI3NS45NDUuNzMzIDAgLjM5Ny0uMjU0LjY2Mi0uNjkxLjcyM2wuOTc3LjgyNGgtLjc1NGwtLjkyNi0uNzk1SDIuNjU2di43OTVoLS41MnptOC4yODEgMGgzLjE2NHYuNDQ4SDEyLjI2djEuODMyaC0uNTJ2LTEuODMyaC0xLjMyMnptOC40MTQgMGguNTE4djEuODMyaDIuMzJ2LjQ0OGgtMi44Mzh6bS0xNi4xNzYuNDI4di42MzFINC4wNmMuMzI1IDAgLjQ3OC0uMTAzLjQ3OC0uMzE2cy0uMTUzLS4zMTUtLjQ3OC0uMzE1eiIvPjwvZz48L3N2Zz4=", "Rakuten TV": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iI2JmMDAwMCIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0iTTIzLjI3NyAyMS4zIDMuOTM5IDI0IC43MjIgMjEuM3pNNy42IDE5LjI3NkgzLjkzOVYwaDYuMDUyYTYuNjUzIDYuNjUzIDAgMCAxIDYuNjUgNi42NDZjMCAyLjIzNC0xLjEwOCA0LjIwNC0yLjc5OSA1LjQxOGw1LjQxOCA3LjIxMWgtNC41ODVsLTQuNDg2LTUuOTc5SDcuNnptMC05LjY0aDIuMzkyYTIuOTkgMi45OSAwIDAgMCAyLjk4OS0yLjk4OSAyLjk5NCAyLjk5NCAwIDAgMC0yLjk4OS0yLjk4Nkg3LjZ6Ii8+PC9nPjwvc3ZnPg==", "Replit": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iI2YyNjIwNyIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0iTTIgMS41QTEuNSAxLjUgMCAwIDEgMy41IDBoN0ExLjUgMS41IDAgMCAxIDEyIDEuNVY4SDMuNUExLjUgMS41IDAgMCAxIDIgNi41Wk0xMiA4aDguNUExLjUgMS41IDAgMCAxIDIyIDkuNXY1YTEuNSAxLjUgMCAwIDEtMS41IDEuNUgxMlpNMiAxNy41QTEuNSAxLjUgMCAwIDEgMy41IDE2SDEydjYuNWExLjUgMS41IDAgMCAxLTEuNSAxLjVoLTdBMS41IDEuNSAwIDAgMSAyIDIyLjVaIi8+PC9nPjwvc3ZnPg==", "Rumble": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iIzg1Yzc0MiIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0iTTE0LjQ1MyAxMy41NDZhMS44OCAxLjg4IDAgMCAwIC4yNzUtMi42NDUgMiAyIDAgMCAwLS4yNzUtLjI3NUEyMS4yIDIxLjIgMCAwIDAgMTAuMTQgNy44NWMtMS4wNjYtLjUxLTIuMjU2LjItMi40MjYgMS40MTRhMjMuNSAyMy41IDAgMCAwLS4xNCA1LjUwMmMuMTE2IDEuMjMgMS4yOTIgMS45NjQgMi4zNzIgMS40OTJhMTkuNiAxOS42IDAgMCAwIDQuNTA2LTIuNzA0em02LjkzMi01LjRhNS44NSA1Ljg1IDAgMCAxIC4wMTQgNy44NzIgMjYuMTUgMjYuMTUgMCAwIDEtMTMuMTA0IDcuODI4IDUuMTE2IDUuMTE2IDAgMCAxLTYuMTY3LTMuNTc4Yy0xLjUyNC01LjItMS4zLTExLjA4LjE3LTE2LjMwNUMzLjA3IDEuMjIgNS42NTEtLjUwMyA4LjMwOC4xMzFjNC45MjUgMS4xNzQgOS41NDUgNC4xOTYgMTMuMDc3IDguMDEzeiIvPjwvZz48L3N2Zz4=", "STARZ": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iIzAwMDAwMCIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0iTTIuMjcgOS4yODNDLjM3NyA5LjI4My4xMyAxMC40NzEuMTMgMTAuODM0YzAgMi4xOTkgMi45MzIgMS4zOTYgMi45MzIgMi4yMzYgMCAuMjA4LS4xNjQuNDI4LS43MzcuNDI4LS42MzEgMC0uNzYtLjI5LS43Ni0uNTFIMGMuMDA1LjQwMi4xNjggMS43MjkgMi4zMjYgMS43MjkgMS42IDAgMi4yODctLjc1MiAyLjI4Ny0xLjcwMyAwLTIuMTgtMi45OTYtMS4zNTUtMi45OTYtMi4xOCAwLS4xNjMuMTI5LS40MDguNjMxLS40MDhzLjYzMS4yNDUuNjMxLjQwOGgxLjQ5YzAtLjM5Mi0uMjA4LTEuNTUtMi4xLTEuNTV6bTIuMjc3LjE0N3YxLjQwNGgxLjQydjMuNzM2aDEuNTQ5di0zLjczNmgxLjQ0VjkuNDNabTUuNjE5IDAtMi4wMzUgNS4xNGgxLjY0M2wuMTgzLS41NThoMS43OTlsLjE4Ni41NThoMS42NGwtMi4wMzUtNS4xNFptMy43NDIgMHY1LjE0aDEuNTQ5di0yLjE2NGwxLjI4OSAyLjE2NGgxLjgzNmwtMS4zMTItMS45MDJjLjctLjMxNC45OTItLjkzLjk5Mi0xLjU1N2gtLjAwMmMwLS45MjgtLjYxMy0xLjY4MS0yLjEyMS0xLjY4MWgtLjAwMnptNC45MyAwdjEuNDA0aDIuMDM3TDE4LjY1IDE0LjU3aDQuMTgybC43OC0xLjQwNGgtMi40NTRsMi4yMjMtMy43MzZabS0zLjM4MSAxLjI2NWguNjgyYy40MTYgMCAuNTguMjI1LjU4LjUwNCAwIC4yOC0uMTY0LjUwNi0uNTguNTA2di0uMDAyaC0uNjgyem0tNC42MDEuNjEuNTU4IDEuNjc3SDEwLjN6bTEyLjgzNiAyLjcxNWEuMzEuMzEgMCAwIDAgMCAuNjE5LjMxLjMxIDAgMCAwIC4zMDgtLjMwOS4zMS4zMSAwIDAgMC0uMzA5LS4zMW0tLjAxNC4wNmguMDEzYS4yNS4yNSAwIDAgMSAuMjQ4LjI1LjI1LjI1IDAgMCAxLS4yNDguMjQ4LjI1LjI1IDAgMCAxLS4wMTMtLjQ5OG0tLjA5NC4wODR2LjMzaC4wNnYtLjEyOWguMDQ4bC4wNy4xM2guMDdsLS4wNzgtLjEzOGEuMS4xIDAgMCAwIC4wNDctLjAzMy4xLjEgMCAwIDAgLjAyLS4wNmMwLS4wNi0uMDQyLS4xLS4xMDYtLjF6bS4wNi4wNjNoLjA2NXEuMDQ4IDAgLjA0OS4wMzktLjAwMS4wMzktLjA0OS4wMzloLS4wNjR6Ii8+PC9nPjwvc3ZnPg==", "Samsung TV Plus": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iIzE0MjhhMCIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0ibTE5LjgxNyAxMC4yOC4wNDYgMi42OTRoLS4wMjNsLS43OC0yLjY5M2gtMS4yODN2My4zOTJoLjg0OGwtLjA0Ni0yLjc4NWguMDIzbC44MzYgMi43ODVoMS4yMjd2LTMuMzkyem0tMTYuMTUgMC0uNjQxIDMuNDI4aC45MjhsLjQ3LTMuMTE4aC4wMjNsLjQ1OSAzLjExOGguOTE2bC0uNjMtMy40Mjd6bTUuMTgxIDAtLjQyNCAyLjYxNGgtLjAyM2wtLjQyNC0yLjYxM0g2LjU4bC0uMDY5IDMuNDI3aC44NmwuMDIzLTMuMDgzaC4wMTFsLjU3MyAzLjA4M2guODcxbC41NzMtMy4wODNoLjAyM2wuMDIzIDMuMDgzaC44NmwtLjA4LTMuNDI3em0tNy4yNjYgMi40NTRhLjUuNSAwIDAgMSAuMDExLjI1MmMtLjAyMy4xMTQtLjEwMy4yMjktLjMzMi4yMjktLjIxOCAwLS4zNDQtLjEyNi0uMzQ0LS4zMXYtLjMzMkgwdi4yNjRjMCAuNzY4LjYwNy45OTcgMS4yNS45OTcuNjE4IDAgMS4xMzQtLjIxOCAxLjIxNC0uNzguMDQ2LS4yOTguMDEyLS40OTIgMC0uNTYxLS4xNi0uNzIyLTEuNDY3LS45MjktMS41NTktMS4zM2EuNS41IDAgMCAxIDAtLjE4M2MuMDIzLS4xMTUuMTA0LS4yMy4zMS0uMjNzLjMyLjEyNy4zMi4zMXYuMjA2aC44NnYtLjI0YzAtLjc0NS0uNjc2LS44Ni0xLjE1Ny0uODYtLjYwOCAwLTEuMTEyLjIwNi0xLjIwNC43NTdhMS4wNCAxLjA0IDAgMCAwIC4wMTIuNDU4Yy4xMzcuNzEgMS4zNjQuOTE3IDEuNTM2IDEuMzUybTExLjE1MiAwYy4wMzQuMDguMDIyLjE4NC4wMTEuMjUzLS4wMjMuMTE0LS4xMDMuMjI5LS4zMzIuMjI5LS4yMTggMC0uMzQ0LS4xMjYtLjM0NC0uMzF2LS4zMzJoLS45MTd2LjI2NGMwIC43NTYuNTk2Ljk4NSAxLjIzOC45ODUuNjE5IDAgMS4xMjMtLjIwNiAxLjIwMy0uNzc5LjA0Ni0uMjk4LjAxMi0uNDgxIDAtLjU2Mi0uMTM3LS43MS0xLjQzMy0uOTI4LTEuNTI0LTEuMzE4YS41LjUgMCAwIDEgMC0uMTgzYy4wMjMtLjExNS4xMDMtLjIzLjMxLS4yMy4xOTQgMCAuMzIuMTI3LjMyLjMxdi4yMDZoLjg0OHYtLjI0YzAtLjc0NS0uNjY1LS44Ni0xLjE0Ni0uODYtLjYwNyAwLTEuMS4xOTUtMS4xOTIuNzU3LS4wMjMuMTQ5LS4wMjMuMjg2LjAxMi40NTguMTM3LjcxIDEuMzQuOTA1IDEuNTEzIDEuMzUybTIuODg4LjQ1OWMuMjQgMCAuMzEtLjE2LjMzMi0uMjUyLjAxMi0uMDM1LjAxMi0uMDkyLjAxMi0uMTI2VjEwLjI4aC44N3YyLjQ2NGMwIC4wNjkgMCAuMTk1LS4wMS4yMy0uMDU4LjY0MS0uNTYyLjg0Ny0xLjE5My44NDctLjYzIDAtMS4xMzQtLjIwNi0xLjE5Mi0uODQ4IDAtLjAzNC0uMDExLS4xNi0uMDExLS4yMjl2LTIuNDY0aC44N3YyLjUzM2MwIC4wNDYgMCAuMDkxLjAxMi4xMjYgMCAuMDkxLjA3LjI1Mi4zMS4yNTJtNy4xNTItLjAzNGMuMjUyIDAgLjMzMi0uMTYuMzU1LS4yNTMuMDExLS4wMzQuMDExLS4wOTEuMDExLS4xMjZ2LS40OTNoLS4zNTV2LS41MDRIMjR2LjkxN2MwIC4wNjkgMCAuMTE1LS4wMTEuMjMtLjA1OC42My0uNTk3Ljg0Ny0xLjIwNC44NDdzLTEuMTQ2LS4yMTctMS4yMDMtLjg0OGMtLjAxMi0uMTE0LS4wMTItLjE2LS4wMTItLjIyOXYtMS40NDRjMC0uMDU3LjAxMi0uMTcyLjAxMi0uMjMuMDgtLjY0MS41OTYtLjg0NyAxLjIwMy0uODQ3czEuMTM1LjIwNiAxLjIwMy44NDhjLjAxMi4xMDMuMDEyLjIyOS4wMTIuMjI5di4xMTVoLS44NnYtLjE5NXMwLS4wOC0uMDExLS4xMjZjLS4wMTItLjA4LS4wOC0uMjUyLS4zNDQtLjI1Mi0uMjUyIDAtLjMyLjE2LS4zNDQuMjUyLS4wMTEuMDQ1LS4wMTEuMTAzLS4wMTEuMTZ2MS41N2MwIC4wNDYgMCAuMDkyLjAxMS4xMjYgMCAuMDkyLjA5Mi4yNTMuMzMzLjI1MyIvPjwvZz48L3N2Zz4=", "Skillshare": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iIzAwZmY4NCIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iIzAwMDAwMCI+PHBhdGggZD0iTTkuNzgzIDYuMDU2YS43Ny43NyAwIDAgMC0uNzczLjc2NGMwIC40MjEuMzQ2Ljc2My43NzMuNzYzYS43Ny43NyAwIDAgMCAuNzcyLS43NjMuNzcuNzcgMCAwIDAtLjc3Mi0uNzY0TTEuODk1IDguMUMuODIxIDguMS4xMTEgOC42MjIuMTExIDkuNDEzYzAgLjYzNC4zODEgMS4wNiAxLjA0OCAxLjIyNWwuODM2LjIxYy4yNDguMDc4LjM0OC4yLjM0Ny4zOSAwIC4yMS0uMjEuMzI3LS40MjQuMzM3LS4zMS4wMTQtLjUzNy0uMTU0LS41NTQtLjQyMkgwYy4wMi44LjgwMiAxLjM2MiAxLjk3NCAxLjM2MiAxLjEwOCAwIDEuODI3LS41MTMgMS44MjctMS4zODIgMC0uNjM0LS4zOTktMS4wMzQtMS4wNTctMS4yMDhsLS44MS0uMjI0Yy0uMjc0LS4wODEtLjM2OS0uMjAyLS4zNjktLjM3MiAwLS4xODUuMTQ2LS4yOTQuMzM1LS4zMTYuMjc0LS4wMzIuNDg2LjA4Ny40ODYuMzgydi4wMkgzLjc4di0uMDJoLS4wMDFjMC0uODM0LS43MDYtMS4yOTQtMS44ODQtMS4yOTR6bTIuNDg1LjExNnY0LjE5aDEuMzE4di0xLjgyMWwxLjI3NCAxLjgyaDEuNjJsLTEuNjI5LTIuMjAxIDEuNjA0LTEuOTc3aC0xLjU2bC0xLjMwOSAxLjc2di0xLjc3em00Ljc0NCAwdjQuMTloMS4zMTh2LTQuMTl6bTIuMDg0IDB2NC4xOTFoMy4yMTh2LTEuMjQ0aC0xLjg5MlY4LjIxN3ptMy45MzcgMHY0LjE5MWgzLjIxOHYtMS4yNDRoLTEuODkyVjguMjE3em0tMTMuMjUgNS4zMDhjLTEuMDc0IDAtMS43ODQuNTIyLTEuNzg0IDEuMzEyIDAgLjYzNS4zODEgMS4wNiAxLjA0OCAxLjIyNWwuODM2LjIxYy4yNDguMDc4LjM0OC4yLjM0Ny4zOSAwIC4yMS0uMjEuMzI4LS40MjQuMzM4LS4zMS4wMTQtLjUzNy0uMTU1LS41NTQtLjQyM0gwYy4wMi44LjgwMiAxLjM2MiAxLjk3NCAxLjM2MiAxLjEwOCAwIDEuODI3LS41MTIgMS44MjctMS4zODIgMC0uNjM0LS4zOTktMS4wMzQtMS4wNTctMS4yMDdsLS44MS0uMjI1Yy0uMjc0LS4wODEtLjM2OS0uMjAxLS4zNjktLjM3MSAwLS4xODYuMTQ2LS4yOTUuMzM1LS4zMTcuMjc0LS4wMzIuNDg2LjA4Ny40ODYuMzgzdi4wMTlIMy43OHYtLjAyaC0uMDAxYzAtLjgzNC0uNzA2LTEuMjk0LTEuODg0LTEuMjk0bTkuMTkuMDE1Yy0xLjIxNSAwLTEuOTg2Ljk1My0xLjk4NiAyLjIwMiAwIDEuMjU3LjcyIDIuMjAyIDEuOTY4IDIuMjAxLjU4IDAgMS4xLS4yODYgMS4zMjYtLjcwMnYuNTloMS4zMTh2LTQuMTc5aC0xLjMxOHYuNTk5Yy0uMjI1LS40MjUtLjcwMi0uNzExLTEuMzA5LS43MTF6bTguNzUxIDBjLTEuMzYgMC0yLjI1My44MzItMi4yNTMgMi4yMDIgMCAxLjM5Ni44NzUgMi4yMDIgMi4yOTYgMi4yMDIgMS4xMSAwIDEuOTUxLS41NDYgMi4wOC0xLjM3aC0xLjNjLS4xMTMuMjYtLjM3My4zNzMtLjc4LjM3My0uNTkgMC0uOTU0LS4yOTUtLjk4LS44NDFoMy4wODdjLjAyNi0uMjM0LjAzNS0uMzY0LjAzNS0uNTgxIDAtMS4xNzktLjg4NC0xLjk4NS0yLjE4NS0xLjk4NW0tMi44Ny4wNDNjLS41MSAwLTEuMDA1LjMyLTEuMTUyLjk0NXYtLjg3NmgtMS4zMjd2NC4xNzloMS4zMjd2LTEuNjEzYzAtLjkyNy4zODItMS4zOTUgMS4xLTEuMzk1YTMgMyAwIDAgMSAuMzkzLjAyNWwuMDA3LTEuMjNhMS4zIDEuMyAwIDAgMC0uMzQ3LS4wMzV6TTQuMzggMTMuNjV2NC4xOTFoMS4zdi0xLjQ4NWgxLjU5djEuNDg1aDEuM1YxMy42NWgtMS4zdjEuNTA1SDUuNjhWMTMuNjV6bTE1LjQ0OC43ODFjLjU2NCAwIC44NzYuMjk1Ljg4NS44NUgxOC45Yy4wMDgtLjUxMS4zNTYtLjg1LjkyNy0uODV6bS04LjM4LjIxN2MuNjYgMCAuOTk3LjQ5NC45OTcgMS4wOTMgMCAuNjA3LS4zMzcgMS4xLS45OTcgMS4xLS42MTYgMC0uOTk3LS40NjgtLjk5Ny0xLjEgMC0uNjM0LjM4Mi0xLjA5My45OTctMS4wOTNtMTEuNzggMS43NDFhLjc3Ljc3IDAgMCAwLS43NzIuNzY0YzAgLjQyMi4zNDUuNzY0Ljc3Mi43NjRhLjc3Ljc3IDAgMCAwIC43NzItLjc2NC43Ny43NyAwIDAgMC0uNzcyLS43NjQiLz48L2c+PC9zdmc+", "SoundCloud": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iI2ZmNTUwMCIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0iTTIzLjk5OSAxNC4xNjVjLS4wNTIgMS43OTYtMS42MTIgMy4xNjktMy40IDMuMTY5aC04LjE4YS42OC42OCAwIDAgMS0uNjc1LS42ODNWNy44NjJhLjc1Ljc1IDAgMCAxIC40NTItLjcyNHMuNzUtLjUxMyAyLjMzMy0uNTEzYTUuMzYgNS4zNiAwIDAgMSAyLjc2My43NTUgNS40MyA1LjQzIDAgMCAxIDIuNTcgMy41NGMuMjgyLS4wOC41NzQtLjEyMS44NjgtLjEyLjg4NCAwIDEuNzMuMzU4IDIuMzQ3Ljk5MnMuOTQ4IDEuNDkuOTIyIDIuMzczTTEwLjcyMSA4LjQyMWMuMjQ3IDIuOTguNDI3IDUuNjk3IDAgOC42NzJhLjI2NC4yNjQgMCAwIDEtLjUzIDBjLS4zOTUtMi45NDYtLjIyLTUuNzE4IDAtOC42NzJhLjI2NC4yNjQgMCAwIDEgLjUzIDBNOS4wNzIgOS40NDhjLjI4NSAyLjY1OS4zNyA0Ljk4Ni0uMDA2IDcuNjU1YS4yNzcuMjc3IDAgMCAxLS41NSAwYy0uMzMxLTIuNjMtLjI1Ni01LjAyIDAtNy42NTVhLjI3Ny4yNzcgMCAwIDEgLjU1NiAwbS0xLjY2My0uMjU3Yy4yNyAyLjcyNi4zOSA1LjE3MSAwIDcuOTA0YS4yNjYuMjY2IDAgMCAxLS41MzIgMGMtLjM4LTIuNjktLjI1Ny01LjIxIDAtNy45MDRhLjI2Ni4yNjYgMCAwIDEgLjUzMiAwbS0xLjY0Ny43N2EyNi4xIDI2LjEgMCAwIDEtLjAwOCA3LjE0Ny4yNzIuMjcyIDAgMCAxLS41NDIgMCAyOCAyOCAwIDAgMSAwLTcuMTQ3LjI3NS4yNzUgMCAwIDEgLjU1IDBtLTEuNjcgMS43NjljLjQyMSAxLjg2NS4yMjggMy41LS4wMjkgNS4zODhhLjI1Ny4yNTcgMCAwIDEtLjUxNCAwYy0uMjEtMS44NTgtLjM5OC0zLjU0OSAwLTUuMzg5YS4yNzIuMjcyIDAgMCAxIC41NDMgMFptLTEuNjU1LS4yNzNjLjM4OCAxLjg5Ny4yNiAzLjUwOC0uMDEgNS40MTItLjAyNi4yOC0uNTE0LjI4My0uNTQgMC0uMjQ0LTEuODc4LS4zNDctMy41NC0uMDEtNS40MTJhLjI4My4yODMgMCAwIDEgLjU2IDBtLTEuNjY4LjkxMWMuNCAxLjI2OC4yNTcgMi4yOTItLjAyNiAzLjU3MmEuMjU3LjI1NyAwIDAgMS0uNTE0IDBjLS4yNDEtMS4yNjItLjM1NC0yLjMxMi0uMDIzLTMuNTcyYS4yODMuMjgzIDAgMCAxIC41NjMgMCIvPjwvZz48L3N2Zz4=", "Spotify": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iIzFkYjk1NCIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iIzAwMDAwMCI+PHBhdGggZD0iTTEyIDBDNS40IDAgMCA1LjQgMCAxMnM1LjQgMTIgMTIgMTIgMTItNS40IDEyLTEyUzE4LjY2IDAgMTIgMG01LjUyMSAxNy4zNGMtLjI0LjM1OS0uNjYuNDgtMS4wMjEuMjQtMi44Mi0xLjc0LTYuMzYtMi4xMDEtMTAuNTYxLTEuMTQxLS40MTguMTIyLS43NzktLjE3OS0uODk5LS41MzktLjEyLS40MjEuMTgtLjc4LjU0LS45IDQuNTYtMS4wMjEgOC41Mi0uNiAxMS42NCAxLjMyLjQyLjE4LjQ3OS42NTkuMzAxIDEuMDJtMS40NC0zLjNjLS4zMDEuNDItLjg0MS42LTEuMjYyLjMtMy4yMzktMS45OC04LjE1OS0yLjU4LTExLjkzOS0xLjM4LS40NzkuMTItMS4wMi0uMTItMS4xNC0uNnMuMTItMS4wMjEuNi0xLjE0MUM5LjYgOS45IDE1IDEwLjU2MSAxOC43MiAxMi44NGMuMzYxLjE4MS41NC43OC4yNDEgMS4ybS4xMi0zLjM2QzE1LjI0IDguNCA4LjgyIDguMTYgNS4xNiA5LjMwMWMtLjYuMTc5LTEuMi0uMTgxLTEuMzgtLjcyMS0uMTgtLjYwMS4xOC0xLjIuNzItMS4zODEgNC4yNi0xLjI2IDExLjI4LTEuMDIgMTUuNzIxIDEuNjIxLjUzOS4zLjcxOSAxLjAyLjQxOSAxLjU2LS4yOTkuNDIxLTEuMDIuNTk5LTEuNTU5LjMiLz48L2c+PC9zdmc+", "Spotify Premium": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iIzFkYjk1NCIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iIzAwMDAwMCI+PHBhdGggZD0iTTEyIDBDNS40IDAgMCA1LjQgMCAxMnM1LjQgMTIgMTIgMTIgMTItNS40IDEyLTEyUzE4LjY2IDAgMTIgMG01LjUyMSAxNy4zNGMtLjI0LjM1OS0uNjYuNDgtMS4wMjEuMjQtMi44Mi0xLjc0LTYuMzYtMi4xMDEtMTAuNTYxLTEuMTQxLS40MTguMTIyLS43NzktLjE3OS0uODk5LS41MzktLjEyLS40MjEuMTgtLjc4LjU0LS45IDQuNTYtMS4wMjEgOC41Mi0uNiAxMS42NCAxLjMyLjQyLjE4LjQ3OS42NTkuMzAxIDEuMDJtMS40NC0zLjNjLS4zMDEuNDItLjg0MS42LTEuMjYyLjMtMy4yMzktMS45OC04LjE1OS0yLjU4LTExLjkzOS0xLjM4LS40NzkuMTItMS4wMi0uMTItMS4xNC0uNnMuMTItMS4wMjEuNi0xLjE0MUM5LjYgOS45IDE1IDEwLjU2MSAxOC43MiAxMi44NGMuMzYxLjE4MS41NC43OC4yNDEgMS4ybS4xMi0zLjM2QzE1LjI0IDguNCA4LjgyIDguMTYgNS4xNiA5LjMwMWMtLjYuMTc5LTEuMi0uMTgxLTEuMzgtLjcyMS0uMTgtLjYwMS4xOC0xLjIuNzItMS4zODEgNC4yNi0xLjI2IDExLjI4LTEuMDIgMTUuNzIxIDEuNjIxLjUzOS4zLjcxOSAxLjAyLjQxOSAxLjU2LS4yOTkuNDIxLTEuMDIuNTk5LTEuNTU5LjMiLz48L2c+PC9zdmc+", "Suno": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iIzAwMDAwMCIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0iTTE2LjUgMEMyMC42NDIgMCAyNCA1LjM3MyAyNCAxMmgtOWMwIDYuNjI3LTMuMzU4IDEyLTcuNSAxMlMwIDE4LjYyNyAwIDEyaDljMC02LjYyNyAzLjM1OC0xMiA3LjUtMTIiLz48L2c+PC9zdmc+", "TIDAL": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iIzAwMDAwMCIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0iTTEyLjAxMiAzLjk5MiA4LjAwOCA3Ljk5NiA0LjAwNCAzLjk5MiAwIDcuOTk2IDQuMDA0IDEybDQuMDA0LTQuMDA0TDEyLjAxMiAxMmwtNC4wMDQgNC4wMDQgNC4wMDQgNC4wMDQgNC4wMDQtNC4wMDRMMTIuMDEyIDEybDQuMDA0LTQuMDA0em00LjAzIDQuMDA0IDMuOTc5LTMuOTc5TDI0IDcuOTk2bC0zLjk3OSAzLjk3OXoiLz48L2c+PC9zdmc+", "The Roku Channel": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iIzY2MmQ5MSIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0ibTE2LjM0IDkuODUzLTIuMjU0IDIuMjU0di0yLjI2SDEyLjEzdjUuNzQ0aDEuOTU3di0yLjMzbDIuMzUzIDIuMzNoMi40NmwtMi45ODgtMi45OSAyLjQ3Ny0yLjQ3NnYzLjQxMWMwIDEuMTMzLjY3OSAyLjE3NyAyLjM5MyAyLjE3Ny44MTUgMCAxLjU2LS40NjIgMS45MjItLjg4bC44OC43NTlIMjR2LTUuNzRoLTEuOTUxdjMuNzE4Yy0uMjIuMzg0LS41MjguNjI3LTEuMDAyLjYyNy0uNDgyIDAtLjcwMy0uMjg2LS43MDMtMS4xOThWOS44NTN6bS00LjU5MSAyLjg2OUEzLjAwNCAzLjAwNCAwIDEgMSA4LjczOCA5LjczYTIuOTk3IDIuOTk3IDAgMCAxIDMuMDExIDIuOTltLTMuMDExLTEuNTdjLS41MTggMC0uOTU2LjcwNC0uOTU2IDEuNTcyIDAgLjg2Ny40MzggMS41Ny45NTYgMS41Ny41MjggMCAuOTY4LS43MDIuOTY4LTEuNTdzLS40MzgtMS41NzItLjk2OC0xLjU3Mm0tMi4yMDYgNC40NDdINC4zMTNMMi41NSAxMy4xNTNoLS41OTR2Mi40NEgwVjguMjZoMi44YzEuNjE2IDAgMi45MzUgMS4xIDIuOTM1IDIuNDUgMCAuODI2LS41MDUgMS41NjItMS4yNzMgMi4wMTNsMi4wNyAyLjg3NW0tMi43NS00Ljg4OEExLjIyNiAxLjIyNiAwIDAgMCAyLjU2IDkuNDc4aC0uNjA0djIuNDUzaC42MDVhMS4yMjUgMS4yMjUgMCAwIDAgMS4yMi0xLjIyMVoiLz48L2c+PC9zdmc+", "TikTok": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iIzAwMDAwMCIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0iTTEyLjUyNS4wMmMxLjMxLS4wMiAyLjYxLS4wMSAzLjkxLS4wMi4wOCAxLjUzLjYzIDMuMDkgMS43NSA0LjE3IDEuMTIgMS4xMSAyLjcgMS42MiA0LjI0IDEuNzl2NC4wM2MtMS40NC0uMDUtMi44OS0uMzUtNC4yLS45Ny0uNTctLjI2LTEuMS0uNTktMS42Mi0uOTMtLjAxIDIuOTIuMDEgNS44NC0uMDIgOC43NS0uMDggMS40LS41NCAyLjc5LTEuMzUgMy45NC0xLjMxIDEuOTItMy41OCAzLjE3LTUuOTEgMy4yMS0xLjQzLjA4LTIuODYtLjMxLTQuMDgtMS4wMy0yLjAyLTEuMTktMy40NC0zLjM3LTMuNjUtNS43MS0uMDItLjUtLjAzLTEtLjAxLTEuNDkuMTgtMS45IDEuMTItMy43MiAyLjU4LTQuOTYgMS42Ni0xLjQ0IDMuOTgtMi4xMyA2LjE1LTEuNzIuMDIgMS40OC0uMDQgMi45Ni0uMDQgNC40NC0uOTktLjMyLTIuMTUtLjIzLTMuMDIuMzctLjYzLjQxLTEuMTEgMS4wNC0xLjM2IDEuNzUtLjIxLjUxLS4xNSAxLjA3LS4xNCAxLjYxLjI0IDEuNjQgMS44MiAzLjAyIDMuNSAyLjg3IDEuMTItLjAxIDIuMTktLjY2IDIuNzctMS42MS4xOS0uMzMuNC0uNjcuNDEtMS4wNi4xLTEuNzkuMDYtMy41Ny4wNy01LjM2LjAxLTQuMDMtLjAxLTguMDUuMDItMTIuMDciLz48L2c+PC9zdmc+", "Todoist": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iI2U0NDMzMiIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0iTTIxIDBIM0MxLjM1IDAgMCAxLjM1IDAgM3YzLjg1OHMzLjg1NCAyLjI0IDQuMDk4IDIuMzhjLjMxLjE4LjY5NC4xNzcgMS4wMDQgMCAuMjYtLjE0NyA4LjAyLTQuNjA4IDguMTM2LTQuNjc1YS43Ny43NyAwIDAgMSAuNzQ4LS4wMWMuMTY0LjA5Ny42MDYuMzQ4Ljg0LjQ4LjIzMi4xMzQuMjIxLjUwMi4wMTMuNjIybC05LjcxMiA1LjU5Yy0uMzQ2LjItLjY5LjIwNC0xLjA0OC4wMDJDMy40NzggMTAuOTA3Ljk5OCA5LjQ2MyAwIDguODgydjIuMDJsNC4wOTggMi4zOGMuMzEuMTguNjk0LjE3NyAxLjAwNCAwIC4yNi0uMTQ3IDguMDItNC42MDkgOC4xMzYtNC42NzZhLjc3Ljc3IDAgMCAxIC43NDgtLjAwOGMuMTY0LjA5Ni42MDYuMzQ3Ljg0LjQ4LjIzMi4xMzMuMjIxLjUuMDEzLjYyLS4yMDguMTIxLTkuMjg4IDUuMzQ2LTkuNzEyIDUuNTktLjM0Ni4yLS42OS4yMDUtMS4wNDguMDAyQzMuNDc4IDE0Ljk1MS45OTggMTMuNTA2IDAgMTIuOTI2djIuMDJsNC4wOTggMi4zOGMuMzEuMTguNjk0LjE3NyAxLjAwNCAwIC4yNi0uMTQ3IDguMDItNC42MDkgOC4xMzYtNC42NzZhLjc3Ljc3IDAgMCAxIC43NDgtLjAwOWMuMTY0LjA5Ny42MDYuMzQ4Ljg0LjQ4LjIzMi4xMzMuMjIxLjUwMi4wMTMuNjIybC05LjcxMiA1LjU5Yy0uMzQ2LjE5OS0uNjkuMjA0LTEuMDQ4LjAwMUMzLjQ3OCAxOC45OTQuOTk4IDE3LjU1IDAgMTYuOTdWMjFjMCAxLjY1IDEuMzUgMyAzIDNoMThjMS42NSAwIDMtMS4zNSAzLTNWM2MwLTEuNjUtMS4zNS0zLTMtMyIvPjwvZz48L3N2Zz4=", "Trello": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iIzAwNTJjYyIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0iTTIxLjE0NyAwSDIuODUzQTIuODYgMi44NiAwIDAgMCAwIDIuODUzdjE4LjI5NEEyLjg2IDIuODYgMCAwIDAgMi44NTMgMjRoMTguMjk0QTIuODYgMi44NiAwIDAgMCAyNCAyMS4xNDdWMi44NTNBMi44NiAyLjg2IDAgMCAwIDIxLjE0NyAwTTEwLjM0IDE3LjI4N2EuOTUzLjk1MyAwIDAgMS0uOTUzLjk1M2gtNGEuOTU0Ljk1NCAwIDAgMS0uOTU0LS45NTNWNS4zOGEuOTUzLjk1MyAwIDAgMSAuOTU0LS45NTNoNGEuOTU0Ljk1NCAwIDAgMSAuOTUzLjk1M3ptOS4yMzMtNS40NjdhLjk0NC45NDQgMCAwIDEtLjk1My45NDdoLTRhLjk0Ny45NDcgMCAwIDEtLjk1My0uOTQ3VjUuMzhhLjk1My45NTMgMCAwIDEgLjk1My0uOTUzaDRhLjk1NC45NTQgMCAwIDEgLjk1My45NTN6Ii8+PC9nPjwvc3ZnPg==", "Tubi": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iIzZhMWZkMCIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0iTTE2LjY5NiAxNS4yNzJ2LS43NTJjLjQuNTQ4IDEuMTA3LjkxNyAxLjkzNC45MTcgMS40NzUgMCAyLjI4LS45NTYgMi4yOC0yLjg2NSAwLTEuNzE0LS44OTMtMi44NTgtMi4yMzUtMi44NTgtLjg1MSAwLTEuNTUuMzQ3LTEuOTc5LjkwOHYtMi4wNmgtMi42NzR2Ni43MXptMS41Ny0yLjYxNGMwIC44MjctLjMzNyAxLjI3NS0uODI3IDEuMjc1LS40ODYgMC0uODM3LS40NTItLjgzNy0xLjI3NXMuMzQyLTEuMjguODM3LTEuMjguODI4LjQ1Mi44MjggMS4yOHpNNi45NCA5Ljk4OHYzLjZjMCAxLjIzNi43NTQgMS44NDEgMS45NTUgMS44NDEuOTU5IDAgMS42MjUtLjM5NiAyLjAyOC0xLjA2NHYuOTFoMi41OTdWOS45ODloLTIuNjc1djMuMTRjMCAuNDkzLS4zNDYuNjkzLS42NjYuNjkzcy0uNTY4LS4xOTItLjU2OC0uNjU1VjkuOTg5Wm0xNC4zOSAwSDI0djUuMjc2aC0yLjY3Wk02LjU1MyAxMS4xMzZjMCAuNzgxLS42MzUgMS40MTUtMS40MiAxLjQxNWExLjQyIDEuNDIgMCAwIDEtMS40MTktMS40MTVjMC0uNzgyLjYzNi0xLjQxNSAxLjQyLTEuNDE1czEuNDIuNjMzIDEuNDIgMS40MTV6TTMuNDkgOS43MDJ2Mi42NjhjLjAwNS42NTMuMzI3LjkyNC45NzYuOTI0LjIyNSAwIC41MjYtLjA1My42NzItLjE2NnYxLjkzMWMtLjQ5LjI0My0uODY5LjM3OC0xLjUzNS4zNzggMCAwLS4wNjkgMC0uMTgtLjAwNmwtLjAwMy4wMDZjLTEuNjE0IDAtMi41MS0xLjAzNS0yLjQ4Mi0yLjY4NnYtLjQ3SDBWOS45OWguOTJWOC41NjNoMi41NjlaIi8+PC9nPjwvc3ZnPg==", "Twitch": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iIzkxNDZmZiIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0iTTExLjU3MSA0LjcxNGgxLjcxNXY1LjE0M0gxMS41N3ptNC43MTUgMEgxOHY1LjE0M2gtMS43MTR6TTYgMCAxLjcxNCA0LjI4NnYxNS40MjhoNS4xNDNWMjRsNC4yODYtNC4yODZoMy40MjhMMjIuMjg2IDEyVjB6bTE0LjU3MSAxMS4xNDMtMy40MjggMy40MjhoLTMuNDI5bC0zIDN2LTNINi44NTdWMS43MTRoMTMuNzE0WiIvPjwvZz48L3N2Zz4=", "UFC Fight Pass": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iI2QyMGEwYSIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0iTTYuMzA4IDcuODQzaDIuNzk3cy0xLjg2IDYuNjM5LTEuOTUxIDYuOTk4Yy0uMTc3LjY5LS4zNTMgMS4zMTYtMi4wNDMgMS4zMTYtMi4wMzcgMC0zLjIyLS4wMDctMy43NzcgMC0uNjk4LjAwNy0xLjUyMS0uNjMzLTEuMjk2LTEuNDY0bDEuOTEtNi44NUg0LjhzLTEuNiA1LjcxLTEuNjM0IDUuODU3Yy0uMDI5LjE0OC0uMTkuNTU3LjY5OC41NjQuNjQuMDE0LjY5LS4xNTUuODAzLS41NjQuMjY4LS45MjIgMS42NC01Ljg1NyAxLjY0LTUuODU3em0xMC4yNzIgMC0uNTA3IDEuODI0SDkuOTg2bC41MDctMS44MjR6bS04LjQwNCA4LjMxNCAxLjQ1OS01LjI0NGg2LjA4NmwtLjUwNyAxLjgyM2gtMy4yNjJsLS45NSAzLjQyMXptMTEuNDctNS4zODVjLS4yNi45NTctLjQ5MyAxLjc3NC0uNzU0IDIuNzM4LS4wNS4xNy0uMTYyLjQxNi0uMTI3LjU3LjA3OC4zNjcgMS4yOS4yMjYgMS43MjYuMjI2aDEuOTQ1Yy0uMTU1LjYxMi0uMzMgMS4yMS0uNSAxLjgxaC00LjYzYy0uNjc2LS4wNjQtMS41NTctLjM1My0xLjQ3Mi0xLjIyNi4wMjgtLjI3NC4xNTYtLjU4NC4yNC0uODg3YTExOTAgMTE5MCAwIDAgMCAxLjI0LTQuNDYzYy4xNzYtLjY0OC4zMTctMS4xOTcuODMtMS40NTcuMzMzLS4xNy44NjEtLjIxOCAxLjI1NS0uMjRIMjRxLS4yNDUuOTEtLjUgMS44MWgtMi42NDNjLS4zMTcgMC0uNjY5LS4wMzYtLjg0NS4wODQtLjE5LjE0MS0uMjk1Ljc3NS0uMzY2IDEuMDM1Ii8+PC9nPjwvc3ZnPg==", "Ubisoft+": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iIzAwNzBmZiIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0iTTIzLjU2MSAxMS45ODhDMjMuMzAxLS4zMDQgNi45NTQtNC44OS42NTYgNi42MzRjLjI4Mi4yMDYuNjYxLjQ3Ny45NDMuNjcyYTExLjggMTEuOCAwIDAgMC0uOTc2IDMuMDY3IDEyIDEyIDAgMCAwLS4xODQgMi4wNzFDLjQzOSAxOC44MTggNS42MjEgMjQgMTIuMDA1IDI0czExLjU1Ni01LjE3IDExLjU1Ni0xMS41NTZ2LS40NTV6bS0yMC4yNyAyLjA2Yy0uMTUyIDEuMjQ2LS4wNTQgMS42MzYtLjA1NCAxLjc4OGwtLjI4Mi4wOThjLS4xMDgtLjIwNi0uMzctLjkzMi0uNDg4LTEuOTA4QzIuMTYzIDEwLjMwOCA0LjcgNi45NiA4LjU3IDYuMzNjMy41NDQtLjUyIDYuOTM3IDEuNjggNy43MjggNC43NThsLS4yODIuMDk4Yy0uMDg3LS4wODctLjIyOC0uMzM2LS43Ny0uODc4LTQuMjgxLTQuMjgxLTExLjAwMi0yLjMyLTExLjk1NiAzLjc0em0xMS4wMDIgMi4wODFhMy4xNSAzLjE1IDAgMCAxLTIuNTkgMS4zNTUgMy4xNSAzLjE1IDAgMCAxLTMuMTU1LTMuMTU1IDMuMTYgMy4xNiAwIDAgMSAyLjkyNy0zLjE0NGMxLjAxOC0uMDQzIDEuOTcyLjUxIDIuNDE2IDEuMzk4YTIuNTggMi41OCAwIDAgMS0uNDU1IDIuOTVjLjI5My4yMDUuNTc1LjQuODU2LjU5NXptNi41OC4xMmMtMS42NjkgMy43ODItNS4xMDYgNS43NjYtOC43NyA1LjcxMi03LjAzNC0uMzQ3LTkuMDgzLTguNDY2LTQuMzgtMTEuMzkzbC4yMDcuMjA2Yy0uMDc2LjEwOC0uMzU4LjMyNS0uNzkxIDEuMTgyLS41MSAxLjA0MS0uNjcyIDIuMDgxLS42MDcgMi43MzIuMzY5IDUuNjcgOC4zMTQgNi44MyAxMS4wNDUgMS4yMTRDMjEuMDU3IDguMjE3IDExLjgyMi40MDEgMy42MjYgNi4zNzRsLS4xODQtLjE4NEM1LjU5OSAyLjgwOCA5LjgxNiAxLjMgMTMuODM3IDIuMzA5YzYuMTQ3IDEuNTUgOS40NTMgNy45NTYgNy4wMzUgMTMuOTR6Ii8+PC9nPjwvc3ZnPg==", "Udemy": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iI2E0MzVmMCIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0iTTEyIDAgNS44MSAzLjU3M3YzLjU3NGw2LjE4OS0zLjU3NCA2LjE5MSAzLjU3NFYzLjU3M3pNNS44MSAxMC4xNDh2OC4xNDRjMCAxLjg1LjU4OSAzLjI0MyAxLjc0MSA0LjIzNFMxMC4xNzcgMjQgMTEuOTczIDI0czMuMjY5LS40ODIgNC40NDgtMS40NzRjMS4xNzktLjk5MSAxLjc2OC0yLjQzOSAxLjc2OC00LjMxNHYtOC4wNjRoLTMuMjQydjcuODVjMCAyLjAzNi0xLjUwOSAzLjA1NS0yLjk0OCAzLjA1NS0xLjQyOCAwLTIuOTQ3LS45OTEtMi45NDctMy4wMjd2LTcuODc4eiIvPjwvZz48L3N2Zz4=", "VEED": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iIzFkMWQxZiIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0iTTIzLjk4NSAzLjQ0OCAxNy41MTQgMTkuMzJhMi40MSAyLjQxIDAgMCAxLTIuMjM1IDEuNTAyaC02LjU0YTIuNDEgMi40MSAwIDAgMS0yLjIzNC0xLjVMLjAxNSAzLjQ0N2EuMTk2LjE5NiAwIDAgMSAuMTgxLS4yN2g2LjU1YS4zOS4zOSAwIDAgMSAuMzY4LjI1NGw0LjkwNSAxMy4wODMgNC44NjYtMTMuMDgyYS4zOS4zOSAwIDAgMSAuMzY3LS4yNTVoNi41NTJjLjEzOSAwIC4yMzQuMTQxLjE4MS4yN3oiLz48L2c+PC9zdmc+", "Viaplay": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iIzE4MDAyZSIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0iTTEuMjc3IDYuNjM4Qy40NzQgOC4yNDMgMCAxMC4wNjcgMCAxMnMuNDc0IDMuNzU3IDEuMjc3IDUuMzYyTDEyIDEyWk0xMiAwYTExLjk3IDExLjk3IDAgMCAwLTcuNzY5IDIuODQ1bDEyLjU0NyA2Ljc0OHY0LjgxNEw0LjIzMSAyMS4xNTVDNi4zMSAyMi45NDIgOS4wNDYgMjQgMTIgMjRjNi42MzggMCAxMi01LjM2MiAxMi0xMlMxOC42MzggMCAxMiAwIi8+PC9nPjwvc3ZnPg==", "Vimeo": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iIzFhYjdlYSIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0iTTIzLjk3NyA2LjQxN2MtLjEwNSAyLjMzOC0xLjc0IDUuNTQzLTQuODk0IDkuNjA5LTMuMjY4IDQuMjQ3LTYuMDI2IDYuMzctOC4yOSA2LjM3LTEuNDEgMC0yLjU3OC0xLjI5NC0zLjU1My0zLjg4MUw1LjMyMiAxMS40UTQuMjQ0IDcuNTI0IDMuMDEgNy41MjNxLS4yNyAwLTEuODgxIDEuMTMybC0xLjEzLTEuNDU3QTMxNSAzMTUgMCAwIDAgMy41MDIgNC4wN0M1LjA4IDIuNzAyIDYuMjY2IDEuOTg1IDcuMDU1IDEuOTFxMi44LS4yNyAzLjQ0NyAzLjgzOS42OTggNC40My45NyA1LjUwNy44MSAzLjY3NSAxLjc3NyAzLjY3NC43NTIgMCAyLjI2NS0yLjM4NSAxLjUwNS0yLjM4MyAxLjYxMi0zLjYyOGMuMTQ0LTEuMzcxLS4zOTUtMi4wNjEtMS42MTQtMi4wNjEtLjU3NCAwLTEuMTY3LjEyLTEuNzc3LjM5QzE0LjkyIDMuMzggMTcuMTY5IDEuNDkgMjAuNDk3IDEuNjFjMi40NzMuMDYgMy42MjggMS42NjQgMy40OTMgNC43OTd6Ii8+PC9nPjwvc3ZnPg==", "Windsurf": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iIzBiMTAwZiIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iIzU4ZThjMSI+PHBhdGggZD0iTTIzLjU1IDUuMDY3YTIuMTc3IDIuMTc3IDAgMCAwLTIuMTggMi4xNzd2NC44NjdhMS43NyAxLjc3IDAgMCAxLTEuNzYgMS43NiAxLjgyIDEuODIgMCAwIDEtMS40NzItLjc2NmwtNC45NzEtNy4xYTIuMiAyLjIgMCAwIDAtMS44MS0uOTQyYy0xLjEzNCAwLTIuMTU0Ljk2NC0yLjE1NCAyLjE1M3Y0Ljg5NmMwIC45NzItLjc5NyAxLjc2LTEuNzYgMS43Ni0uNTcgMC0xLjEzNi0uMjg3LTEuNDcyLS43NjZMLjQwOCA1LjE2QS4yMjQuMjI0IDAgMCAwIDAgNS4yODh2NC4yNDVjMCAuMjE1LjA2Ni40MjMuMTg4LjZsNS40NzUgNy44MThjLjMyNC40NjIuOC44MDUgMS4zNTEuOTNhMi4xNjQgMi4xNjQgMCAwIDAgMi42NDUtMi4wOThWMTEuODljMC0uOTcyLjc4Ny0xLjc2IDEuNzYtMS43NmguMDAyYTEuOCAxLjggMCAwIDEgMS40NzIuNzY2bDQuOTcyIDcuMWEyLjE3MiAyLjE3MiAwIDAgMCAzLjk2LTEuMjEydi00Ljg5NWMuMDAxLS45NzIuNzg5LTEuNzYgMS43Ni0xLjc2aC4xOTVhLjIyLjIyIDAgMCAwIC4yMi0uMjJWNS4yODdhLjIyLjIyIDAgMCAwLS4yMi0uMjJaIi8+PC9nPjwvc3ZnPg==", "YouTube": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iI2ZmZmZmZiIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmMDAwMCI+PHBhdGggZD0iTTIzLjQ5OCA2LjE4NmEzLjAyIDMuMDIgMCAwIDAtMi4xMjItMi4xMzZDMTkuNTA1IDMuNTQ1IDEyIDMuNTQ1IDEyIDMuNTQ1cy03LjUwNSAwLTkuMzc3LjUwNUEzLjAyIDMuMDIgMCAwIDAgLjUwMiA2LjE4NkMwIDguMDcgMCAxMiAwIDEyczAgMy45My41MDIgNS44MTRhMy4wMiAzLjAyIDAgMCAwIDIuMTIyIDIuMTM2YzEuODcxLjUwNSA5LjM3Ni41MDUgOS4zNzYuNTA1czcuNTA1IDAgOS4zNzctLjUwNWEzLjAyIDMuMDIgMCAwIDAgMi4xMjItMi4xMzZDMjQgMTUuOTMgMjQgMTIgMjQgMTJzMC0zLjkzLS41MDItNS44MTRNOS41NDUgMTUuNTY4VjguNDMyTDE1LjgxOCAxMnoiLz48L2c+PC9zdmc+", "YouTube Music": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iI2ZmZmZmZiIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmMDAwMCI+PHBhdGggZD0iTTEyIDBDNS4zNzYgMCAwIDUuMzc2IDAgMTJzNS4zNzYgMTIgMTIgMTIgMTItNS4zNzYgMTItMTJTMTguNjI0IDAgMTIgMG0wIDE5LjEwNGMtMy45MjQgMC03LjEwNC0zLjE4LTcuMTA0LTcuMTA0UzguMDc2IDQuODk2IDEyIDQuODk2czcuMTA0IDMuMTggNy4xMDQgNy4xMDQtMy4xOCA3LjEwNC03LjEwNCA3LjEwNG0wLTEzLjMzMmMtMy40MzIgMC02LjIyOCAyLjc5Ni02LjIyOCA2LjIyOFM4LjU2OCAxOC4yMjggMTIgMTguMjI4czYuMjI4LTIuNzk2IDYuMjI4LTYuMjI4UzE1LjQzMiA1Ljc3MiAxMiA1Ljc3Mk05LjY4NCAxNS41NFY4LjQ2TDE1LjgxNiAxMnoiLz48L2c+PC9zdmc+", "YouTube Premium": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iI2ZmZmZmZiIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmMDAwMCI+PHBhdGggZD0iTTIzLjQ5OCA2LjE4NmEzLjAyIDMuMDIgMCAwIDAtMi4xMjItMi4xMzZDMTkuNTA1IDMuNTQ1IDEyIDMuNTQ1IDEyIDMuNTQ1cy03LjUwNSAwLTkuMzc3LjUwNUEzLjAyIDMuMDIgMCAwIDAgLjUwMiA2LjE4NkMwIDguMDcgMCAxMiAwIDEyczAgMy45My41MDIgNS44MTRhMy4wMiAzLjAyIDAgMCAwIDIuMTIyIDIuMTM2YzEuODcxLjUwNSA5LjM3Ni41MDUgOS4zNzYuNTA1czcuNTA1IDAgOS4zNzctLjUwNWEzLjAyIDMuMDIgMCAwIDAgMi4xMjItMi4xMzZDMjQgMTUuOTMgMjQgMTIgMjQgMTJzMC0zLjkzLS41MDItNS44MTRNOS41NDUgMTUuNTY4VjguNDMyTDE1LjgxOCAxMnoiLz48L2c+PC9zdmc+", "YouTube TV": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iI2ZmZmZmZiIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmMDAwMCI+PHBhdGggZD0iTTIxLjc5NCAxMC42MDloLS42MTh2My4yODZoLS42MDd2LTMuMjg2aC0uNjE3di0uNTA0aDEuODQyem0uMTM1LS41MDRoLjY0OWwuMjAyIDEuNzAzYy4wNTcuNDg4LjExLjkwOC4xNzIgMS40ODRoLjAyNmMuMDU3LS41NzYuMTE0LS45ODYuMTctMS40ODRsLjIwOC0xLjcwM0gyNGwtLjYyMyAzLjc4NGgtLjgyem0tMTUuNzU4LjM4YS44LjggMCAwIDAtLjU1NS0uNTYxYy0uNDkzLS4xMy0yLjQ2NS0uMTMtMi40NjUtLjEzcy0xLjk3MyAwLTIuNDY2LjEzYS43OS43OSAwIDAgMC0uNTU1LjU2QzAgMTAuOTc3IDAgMTIgMCAxMnMwIDEuMDI4LjEzIDEuNTE2YS44LjggMCAwIDAgLjU2LjU2Yy40ODguMTMgMi40Ni4xMyAyLjQ2LjEzczEuOTczIDAgMi40NjYtLjEzYS44LjggMCAwIDAgLjU2LS41NTVjLjEzLS40OTMuMTMtMS41MTYuMTMtMS41MTZzLS4wMDUtMS4wMjgtLjEzNS0xLjUybS0zLjY0OSAyLjQ2di0xLjg5bDEuNjQuOTQ1em02LjYyOS44NjdhLjY1LjY1IDAgMCAxLS4yNjUtLjM5NSAyLjcgMi43IDAgMCAxLS4wNzgtLjcwNnYtLjRhMi40IDIuNCAwIDAgMSAuMDkzLS43MTYuNzIuNzIgMCAwIDEgLjI4LS4zOTQuOTQuOTQgMCAwIDEgLjUwNC0uMTI1cS4zMDYgMCAuNDkzLjEyNWMuMTMuMDk4LjIyOS4yMzMuMjcuMzk0LjA2Mi4yMzQuMDk0LjQ3Mi4wODMuNzE2di40cS4wMS4zNi0uMDgzLjcxMWEuNy43IDAgMCAxLS4yNy4zOTVxLS4xODguMTI0LS41MDguMTI0Yy0uMjE4LS4wMDUtLjM5NS0uMDQ2LS41Mi0uMTN6bS43LS40MzZjLjAzNy0uMDg5LjA1Mi0uMjQuMDUyLS40NDJ2LS44NTZhMS40IDEuNCAwIDAgMC0uMDUyLS40MzYuMTkuMTkgMCAwIDAtLjE4MS0uMTQuMTguMTggMCAwIDAtLjE3Ny4xNGMtLjA0MS4xNC0uMDU3LjI5LS4wNTIuNDM2di44NjFjMCAuMjAzLjAxNi4zNTMuMDUyLjQ0Mi4wMi4wODMuMDk0LjE0LjE4Mi4xMzVhLjE4LjE4IDAgMCAwIC4xNzYtLjE0bTguODgtLjY2di4xNGMwIC4xMzUuMDA2LjI2NS4wMTYuNGEuNC40IDAgMCAwIC4wNjguMTkyLjIuMiAwIDAgMCAuMTU2LjA2Mi4yLjIgMCAwIDAgLjE5Mi0uMTA5Yy4wMzYtLjA3Mi4wNTItLjE5Mi4wNTctLjM2M2wuNTM0LjAzNmExIDEgMCAwIDEgLjAwNi4xcS4wMDEuMzgxLS4yMDguNTctLjIxLjE4Ny0uNTkyLjE4Ny0uNDU4LS4wMDItLjY0My0uMjljLS4xODUtLjI4OC0uMTg3LS40ODktLjE4Ny0uODk0di0uNDgycS0uMDAxLS42MjMuMTkyLS45MDkuMTk1LS4yODcuNjU0LS4yODUuMzIgMCAuNDkzLjEyYy4xMi4wODguMjA3LjIxNy4yNDQuMzYzLjA1Mi4yMjMuMDc4LjQ1Ni4wNjcuNjg1di40NzJ6bS4wNzktMS4xNjJhLjM3LjM3IDAgMCAwLS4wNjMuMTkyIDYgNiAwIDAgMC0uMDE1LjQwNXYuMTk3aC40NTd2LS4xOTdxMC0uMjAzLS4wMjEtLjQwNWEuNC40IDAgMCAwLS4wNjgtLjE5Mi4xNy4xNyAwIDAgMC0uMTQ1LS4wNTcuMTcuMTcgMCAwIDAtLjE0NS4wNTdtLTExLjE3NSAxLjExLS43MDYtMi41NTloLjYxOGwuMjQ5IDEuMTU4cS4wOTMuNDI4LjE0LjczMmguMDJjLjAyMi0uMTQ2LjA2OC0uMzg0LjE0LS43MjdsLjI2LTEuMTYzaC42MThsLS43MTYgMi41NnYxLjIzSDcuNjR2LTEuMjN6bTQuOTA1LTEuNTM2djIuNzY3aC0uNDg4TDEyIDEzLjU1N2gtLjAxNmMtLjEzLjI1NS0uMzMyLjM4NC0uNTk2LjM4NHEtLjI3My0uMDAxLS40MDUtLjE4MS0uMTMyLS4xNzktLjEzLS41NjZ2LTIuMDY2aC42MjN2Mi4wM2EuNy43IDAgMCAwIC4wNDEuMjY0LjE0LjE0IDAgMCAwIC4xMzUuMDc4LjMuMyAwIDAgMCAuMTU2LS4wNTIuMy4zIDAgMCAwIC4xMDktLjEyNHYtMi4xOTZ6bTMuMTkyIDB2Mi43NjdoLS40ODhsLS4wNTItLjMzOGgtLjAxNmMtLjEzLjI1NS0uMzMyLjM4NC0uNTk2LjM4NHEtLjI3My0uMDAxLS40MDUtLjE4MS0uMTMyLS4xNzktLjEzLS41NjZ2LTIuMDY2aC42MjN2Mi4wM2EuNy43IDAgMCAwIC4wNDEuMjY0LjE0LjE0IDAgMCAwIC4xMzUuMDc4LjMuMyAwIDAgMCAuMTU2LS4wNTIuMy4zIDAgMCAwIC4xMDktLjEyNHYtMi4xOTZ6bS0xLjUtLjUyaC0uNjE4djMuMjg3aC0uNjA3di0zLjI4NmgtLjYxOHYtLjUwNGgxLjg0M3YuNTA0em0zLjU2Ljk2MWMtLjAzNi0uMTcxLS4wOTgtLjMtLjE4MS0uMzc5YS41LjUgMCAwIDAtLjM0OC0uMTIuNTYuNTYgMCAwIDAtLjMyMi4xLjY0LjY0IDAgMCAwLS4yMjguMjU0aC0uMDA1VjkuOTY1aC0uNTk3djMuOTNoLjUxNGwuMDYyLS4yNmguMDE1YS41My41MyAwIDAgMCAuMjE4LjIyMy43LjcgMCAwIDAgLjMyMi4wODMuNS41IDAgMCAwIC40NjctLjI5Yy4wOTktLjE5Mi4xNS0uNDk5LjE1LS45MDl2LS40MzZhNSA1IDAgMCAwLS4wNjctLjczN20tLjU3IDEuMTI3YzAgLjE1NS0uMDA2LjMxNi0uMDI2LjQ3MmEuNS41IDAgMCAxLS4wODQuMjQ0LjIuMiAwIDAgMS0uMTU1LjA3Mi4yNi4yNiAwIDAgMS0uMTQtLjAzNi4zLjMgMCAwIDEtLjEwNC0uMTA5di0xLjU2N2EuNC40IDAgMCAxIC4xMDktLjE4Ny4yMi4yMiAwIDAgMSAuMTY2LS4wNzNjLjA1NyAwIC4xMTQuMDI2LjE0NS4wNzNxLjA2NC4xMTYuMDczLjI0OS4wMjEuMjQ5LjAyLjQ5OHoiLz48L2c+PC9zdmc+", "Zoom": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iIzBiNWNmZiIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0iTTUuMDMzIDE0LjY0OUguNzQzYS43NC43NCAwIDAgMS0uNjg2LS40NTguNzQuNzQgMCAwIDEgLjE2LS44MDhMMy4xOSAxMC40MUgxLjA2QTEuMDYgMS4wNiAwIDAgMSAwIDkuMzVoMy45NTdjLjMwMSAwIC41Ny4xOC42ODYuNDU4YS43NC43NCAwIDAgMS0uMTYxLjgwOEwxLjUxIDEzLjU5aDIuNDY0Yy41ODUgMCAxLjA2LjQ3NSAxLjA2IDEuMDZ6TTI0IDExLjMzOGEyLjA2OCAyLjA2OCAwIDAgMC0zLjYwMy0xLjM4IDIuMDYgMi4wNiAwIDAgMC0xLjUzNi0uNjg2Yy0xLjE0IDAtMi4wNjYuOTI2LTIuMDY2IDIuMDY2djMuMzExYTEuMDYgMS4wNiAwIDAgMCAxLjA2LTEuMDZ2LTIuMjUxYTEuMDA0IDEuMDA0IDAgMCAxIDIuMDEzIDB2Mi4yNTFjMCAuNTg2LjQ3NCAxLjA2IDEuMDYgMS4wNnYtMy4zMTFhMS4wMDQgMS4wMDQgMCAwIDEgMi4wMTIgMHYyLjI1MWMwIC41ODYuNDc1IDEuMDYgMS4wNiAxLjA2ek0xNi4yNjUgMTJhMi43MjggMi43MjggMCAxIDEtNS40NTcgMCAyLjcyOCAyLjcyOCAwIDAgMSA1LjQ1NyAwbS0xLjA2IDBhMS42NjkgMS42NjkgMCAxIDAtMy4zMzggMCAxLjY2OSAxLjY2OSAwIDAgMCAzLjMzOCAwbS00LjgyIDBhMi43MjggMi43MjggMCAxIDEtNS40NTggMCAyLjcyOCAyLjcyOCAwIDAgMSA1LjQ1NyAwem0tMS4wNiAwYTEuNjY5IDEuNjY5IDAgMSAwLTMuMzM4IDAgMS42NjkgMS42NjkgMCAwIDAgMy4zMzggMCIvPjwvZz48L3N2Zz4=", "iCloud+": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iIzM2OTNmMyIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0iTTEzLjc2MiA0LjI5YTYuNTEgNi41MSAwIDAgMC01LjY2OSAzLjMzMiAzLjYgMy42IDAgMCAwLTEuNTU4LS4zNiAzLjU3IDMuNTcgMCAwIDAtMy41MTYgM0E0LjkyIDQuOTIgMCAwIDAgMCAxNC43OTZhNC45MiA0LjkyIDAgMCAwIDQuOTIgNC45MTQgNSA1IDAgMCAwIC42MTctLjA0NWgxNC40MmMyLjMwNS0uMjcyIDQuMDQxLTIuMjU4IDQuMDQzLTQuNTg5di0uMDA5YTQuNTk0IDQuNTk0IDAgMCAwLTMuNzI3LTQuNTA4IDYuNTEgNi41MSAwIDAgMC02LjUxMS02LjI3eiIvPjwvZz48L3N2Zz4=", "iHeartRadio": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgZmlsbD0iI2M2MDAyYiIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDI1LjYgMjUuNikgc2NhbGUoMy4wNjY3KSIgZmlsbD0iI2ZmZmZmZiI+PHBhdGggZD0iTTQuNDAzIDIxLjk4M2MuNTk3IDAgMS4wMjMtLjMwNiAxLjAyMy0uODE3di0uMDEyYzAtLjQ4OS0uMzc1LS43ODQtMS4wMTctLjc4NEgzLjE4MnYxLjYxM3ptLTEuNjctMS44YzAtLjEyNS4xMDItLjIyOC4yMjEtLjIyOGgxLjQ4OWMuNDg4IDAgLjg4LjE0OCAxLjEzLjM5OGExLjEgMS4xIDAgMCAxIC4zMDcuNzg0di4wMTFjMCAuNjU0LS40NDMgMS4wMzQtMS4wNjIgMS4xNTRsLjk4OCAxLjI3MmMuMDQ2LjA1MS4wNzQuMTAyLjA3NC4xNjQgMCAuMTItLjExNC4yMjItLjIyNy4yMjItLjA5MSAwLS4xNi0uMDUtLjIxLS4xMmwtMS4xMi0xLjQ1M2gtMS4xNHYxLjM0NmEuMjMuMjMgMCAwIDEtLjIyOC4yMjcuMjI3LjIyNyAwIDAgMS0uMjIxLS4yMjd6bTYuNjc0IDIuMjktLjkxNC0yLjAzNS0uOTE1IDIuMDM0em0tMi44MTIgMS4xNjQgMS42MTQtMy41MjhjLjA1Ni0uMTI1LjE0Mi0uMi4yODQtLjJoLjAyMmMuMTM3IDAgLjIyOC4wNzUuMjc5LjJsMS42MTMgMy41MjJhLjMuMyAwIDAgMSAuMDI5LjExM2MwIC4xMi0uMDk3LjIxNi0uMjE2LjIxNi0uMTA4IDAtLjE4Mi0uMDc0LS4yMjItLjE2NWwtLjQxNS0uOTE0SDcuNDAybC0uNDE1LjkyNmMtLjA0LjA5Ny0uMTEzLjE1My0uMjE2LjE1M2EuMjA0LjIwNCAwIDAgMS0uMjA0LS4yMDQuMjYuMjYgMCAwIDEgLjAyOC0uMTJtNi4wNzgtLjExOGMxLjAwNSAwIDEuNjQ3LS42ODIgMS42NDctMS41NjN2LS4wMTFjMC0uODgtLjY0Mi0xLjU3NC0xLjY0Ny0xLjU3NGgtLjkzMnYzLjE0OHptLTEuMzgtMy4zMzVjMC0uMTI1LjEwMi0uMjI4LjIyMS0uMjI4aDEuMTZjMS4yNDkgMCAyLjExMi44NTggMi4xMTIgMS45Nzd2LjAxMmMwIDEuMTE5LS44NjMgMS45ODgtMi4xMTMgMS45ODhoLTEuMTU5YS4yMjYuMjI2IDAgMCAxLS4yMjEtLjIyN3ptNC40ODEtLjAyOWMwLS4xMjQuMTAzLS4yMjcuMjIyLS4yMjcuMTI1IDAgLjIyNy4xMDMuMjI3LjIyN3YzLjU3OWEuMjMuMjMgMCAwIDEtLjIyNy4yMjcuMjI3LjIyNyAwIDAgMS0uMjIyLS4yMjd6bTUuMDI3IDEuODAxdi0uMDExYzAtLjkwNC0uNjU5LTEuNjQyLTEuNTY4LTEuNjQycy0xLjU1Ni43MjctMS41NTYgMS42M3YuMDEyYzAgLjkwMy42NTkgMS42NDIgMS41NjcgMS42NDIuOTEgMCAxLjU1Ny0uNzI4IDEuNTU3LTEuNjMxbS0zLjU5IDB2LS4wMTFjMC0xLjA5Ny44MjQtMi4wNTcgMi4wMzMtMi4wNTdzMi4wMjMuOTQ5IDIuMDIzIDIuMDQ1di4wMTJjMCAxLjA5Ni0uODI0IDIuMDU2LTIuMDM0IDIuMDU2cy0yLjAyMi0uOTQ5LTIuMDIyLTIuMDQ1bTIuMDMtMTcuMTkyYzAgMS4zOTctLjc1NCAyLjc3My0yLjI0MiA0LjA5MmEuMzQ1LjM0NSAwIDAgMS0uNDU4LS41MTdjMS4zMzMtMS4xODIgMi4wMS0yLjM4NSAyLjAxLTMuNTc1di0uMDE2YzAtLjk2Ni0uNjA2LTIuMTAzLTEuMzgtMi41ODhhLjM0NS4zNDUgMCAxIDEgLjM2Ny0uNTg2Yy45Ny42MSAxLjcwMyAxLjk3NCAxLjcwMyAzLjE3NHpNMTQuNzYgNy42NzdhLjM0NS4zNDUgMCAxIDEtLjMzNy0uNjAyYy43OTktLjQ0OCAxLjMzNi0xLjMxOCAxLjMzOS0yLjE2N2EyLjEgMi4xIDAgMCAwLTEuMTI0LTEuODU1LjM0NS4zNDUgMCAxIDEgLjMyMS0uNjExIDIuNzkgMi43OSAwIDAgMSAxLjQ5MyAyLjQ2di4wMTFjLS4wMDQgMS4wOS0uNjgzIDIuMTk5LTEuNjkyIDIuNzY0bS0yLjc3Mi0xLjAxNWExLjQ5OCAxLjQ5OCAwIDEgMSAuMDAxLTIuOTk3IDEuNDk4IDEuNDk4IDAgMCAxLS4wMDEgMi45OTdtLTIuMzAzLjg4MmEuMzQ1LjM0NSAwIDAgMS0uNDcuMTMzYy0xLjAwOS0uNTY1LTEuNjg4LTEuNjc0LTEuNjkyLTIuNzY0di0uMDFhMi43OSAyLjc5IDAgMCAxIDEuNDkzLTIuNDYxLjM0Ni4zNDYgMCAwIDEgLjMyMS42MTEgMi4xIDIuMSAwIDAgMC0xLjEyNCAxLjg1NWMuMDAzLjg0OS41NCAxLjcxOSAxLjM0IDIuMTY2YS4zNDUuMzQ1IDAgMCAxIC4xMzIuNDdNNy40NjQgOC44MjVhLjM0NC4zNDQgMCAwIDEtLjQ4OC4wM0M1LjQ5IDcuNTM2IDQuNzM0IDYuMTYgNC43MzQgNC43NjN2LS4wMTZjMC0xLjIuNzMyLTIuNTY0IDEuNzAzLTMuMTc0YS4zNDYuMzQ2IDAgMCAxIC4zNjcuNTg2Yy0uNzc0LjQ4NS0xLjM4IDEuNjIyLTEuMzggMi41ODh2LjAxNmMwIDEuMTkuNjc3IDIuMzkzIDIuMDEgMy41NzVhLjM0NS4zNDUgMCAwIDEgLjAzLjQ4N00xNi4xNTIgMGMtMS43MjcgMC0zLjI3LjkxNS00LjE2NCAyLjI1MkMxMS4wOTQuOTE1IDkuNTUgMCA3LjgyMyAwQTQuOTggNC45OCAwIDAgMCAyLjg0IDQuOTgzYzAgMS43NDYgMS4xMDYgMy4wMDUgMi4yNjEgNC4xN2w0LjUxOCA0LjI3MmEuMzcxLjM3MSAwIDAgMCAuNjI2LS4yN1Y5LjgyN2MwLS45NjMuNzgtMS43NDMgMS43NDMtMS43NDVhMS43NDUgMS43NDUgMCAwIDEgMS43NDIgMS43NDV2My4zMjhjMCAuMzI2LjM5LjQ5My42MjYuMjdsNC41MTgtNC4yNzJjMS4xNTUtMS4xNjUgMi4yNjEtMi40MjQgMi4yNjEtNC4xN0E0Ljk4IDQuOTggMCAwIDAgMTYuMTUyIDBNNC41ODIgMTQuNzY2aDEuMTk0djEuNjEyaDEuNTMydi0xLjYxMkg4LjV2NC4zMDdINy4zMDh2LTEuNjM3SDUuNzc2djEuNjM3SDQuNTgyem02LjUyNyAyLjM1M2EuNTYzLjU2MyAwIDAgMC0uNTc4LS41ODdjLS4zMDggMC0uNTUuMjM4LS41NzguNTg3em0tMi4yNjQuMzA1di0uMDEyYzAtLjk3Mi42OTYtMS43NDEgMS42OC0xLjc0MSAxLjE1IDAgMS42OC44NDIgMS42OCAxLjgyIDAgLjA3NSAwIC4xNi0uMDA3LjI0SDkuOTcxYy4wOTMuMzY0LjM1Ny41NDkuNzIuNTQ5LjI3NyAwIC40OTgtLjEwNS43MzgtLjM0bC42NDcuNTM2Yy0uMzIuNDA2LS43ODIuNjc3LTEuNDQ3LjY3Ny0xLjA0NSAwLTEuNzg0LS42OTUtMS43ODQtMS43MjltNy4yOS0xLjY4aDEuMTd2LjY3Yy4xOS0uNDU0LjQ5OC0uNzUgMS4wNTEtLjcyNXYxLjIzaC0uMDk4Yy0uNjA5IDAtLjk1NC4zNTEtLjk1NCAxLjEydjEuMDM0aC0xLjE2OHptMi45NSAyLjI5NXYtMS4zNTNoLS4zOTN2LS45NDJoLjM5M3YtLjg0MmgxLjE3di44NDJoLjc3NXYuOTQyaC0uNzc1djEuMTI2YzAgLjIzNC4xMDUuMzMyLjMyLjMzMi4xNTMgMCAuMzAxLS4wNDMuNDQyLS4xMXYuOTE2Yy0uMjA5LjExNy0uNDg1LjE5LS44MTIuMTktLjcgMC0xLjEyLS4zMDctMS4xMi0xLjFtLTE1LjY1LTMuNTg0YS42Mi42MiAwIDEgMCAwIDEuMjQuNjIuNjIgMCAwIDAgMC0xLjI0bTEwLjUwMiAzLjk1MmMtLjMwMy4wMTMtLjQ4My0uMTYxLS40ODMtLjM3MSAwLS4yMDMuMTYtLjMwNy40NTQtLjMwN2guNjY3di4wMzZjLS4wMDQuMTM3LS4wNi42MTctLjYzOC42NDJtMS43NDYtMS4wMDhjMC0xLjAzMy0uNzM5LTEuNzI5LTEuNzg0LTEuNzI5LS42NjUgMC0xLjEyNi4yNzEtMS40NDcuNjc3bC42NDcuNTM2Yy4yNC0uMjM0LjQ2MS0uMzQuNzM4LS4zNC4zNTkgMCAuNjIxLjE4Mi43MTYuNTM3bC4wMDEuMDI1LS43Ny4wMDNjLS45NTYuMDEzLTEuNDU4LjM3LTEuNDU4IDEuMDQ1IDAgLjY1LjQ2NC45OTkgMS4yNjIuOTk5LjQzMiAwIC43NjQtLjE3Ljk4Ny0uNDAxdi4zMmgxLjEwNnYtMS42MjhsLjAwMi0uMDMyek0zLjQ1OCAxNS45OWgtLjA0M2EuNjEuNjEgMCAwIDAtLjYxLjYxdjIuNDc0aDEuMjYzVjE2LjZhLjYxLjYxIDAgMCAwLS42MS0uNjEiLz48L2c+PC9zdmc+"});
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
 $('#main').innerHTML=pageHtml;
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
  btn('Exportar respaldo','exportBackup','','','primary')+btn('Restaurar respaldo','restoreBackup')+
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
 show('Restaurar respaldo','<p class="wide">El respaldo reemplazará los datos actuales de este panel. Si deseas conservarlos, exporta antes una copia.</p>'+
  field('Archivo de respaldo',input('backupFile','','file','required accept=".json,application/json"'),true)+
  field('Contraseña de respaldo',input('password','','password','required autocomplete="current-password"'),true),'Verificar y restaurar',async(f,form,submitter)=>{
   if(!f.backupFile?.size||f.backupFile.size>backupLimit)throw Error('Selecciona un archivo de respaldo de hasta 16 MB.');
   submitter.disabled=true;
   try{
    const snapshot=await readBackup(await f.backupFile.text(),f.password);
    if(!form.isConnected||!$('#modal').open)return;
    const confirmed=confirm('¿Reemplazar los datos actuales con este respaldo? Se cargarán '+snapshot.accounts.length+' cuentas, '+snapshot.clients.length+' clientes y '+snapshot.sales.length+' registros de venta.');
    if(!confirmed)return;
    const restoredPrefs=snapshot.preferences;
    delete snapshot.preferences;
    db=sanitizeDatabase(snapshot);
    if(restoredPrefs&&typeof restoredPrefs==='object'&&!Array.isArray(restoredPrefs)){
     preferences=readPreferences(restoredPrefs);currency=preferences.currency;
     calendarDay=dateLocal(Date.now());calendarMonth=calendarDay.slice(0,7);updateHeaderClock();
    }
    await window.kenCloud?.persist();
    close();
    render();
    notify('Respaldo restaurado.');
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
  getLegacyBackup:()=>invalidLegacyDatabase,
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
});
document.addEventListener('visibilitychange',()=>{
 if(!document.hidden&&!window.kenAuth?.isLocked){updateHeaderClock();updateBackupReminder()}
});
if('serviceWorker' in navigator && (location.protocol==='https:'||location.protocol==='http:')){
 navigator.serviceWorker.register('sw.js').catch(()=>{});
}
