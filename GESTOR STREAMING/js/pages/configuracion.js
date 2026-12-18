'use strict';
function dateZoneOptions(country,active){
 const zones=supportedCountryZones(country);
 return zones.length?zones.map(([zone,label])=>opt(zone,label,active)).join(''):opt('','Hora del dispositivo','');
}
function settingsPage(){
 const backupReminder=backupReminderText();
 const templates=Object.entries(messageTemplates).map(([key,template])=>{
  const tokens=Object.keys(template.sample).map(name=>'{'+name+'}').join(', ');
  return '<details class="settings-template"><summary>'+e(template.label)+'</summary>'+
   '<label>Mensaje<textarea name="'+key+'" data-template="'+key+'" rows="6" maxlength="2000" required>'+e(preferences.templates[key])+'</textarea></label>'+
   (key==='charge'?'<fieldset class="charge-payment-settings"><legend>Datos de pago</legend><div class="charge-payment-fields">'+
    field('Método de pago',input('chargePaymentMethod',preferences.chargePaymentMethod,'text','maxlength="80"'))+
    field('Número o cuenta de pago',input('chargePaymentDetail',preferences.chargePaymentDetail,'text','maxlength="160"'))+
    field('Titular',input('chargePaymentHolder',preferences.chargePaymentHolder,'text','maxlength="120"'))+'</div></fieldset>':'')+
   '<small class="template-fields-help">Campos disponibles: '+e(tokens)+'</small>'+
   '<div class="row template-test-actions"><button type="button" data-action="testWhatsAppTemplate" data-id="'+key+'" aria-controls="template-sample-'+key+'" aria-expanded="false">Probar mensaje</button></div>'+
   '<pre id="template-sample-'+key+'" data-template-preview="'+key+'" hidden aria-label="Mensaje de ejemplo"></pre></details>';
 }).join('');
 const privacy=privacyFields.map(([key,title,description])=>
  '<label class="privacy-option"><input type="checkbox" name="privacy-'+key+'"'+(preferences.hiddenFields.includes(key)?' checked':'')+
  '><span><strong>'+e(title)+'</strong><small>'+e(description)+'</small></span></label>').join('');
 return '<section class="settings-page">'+heading('Configuración','')+'<form id="settingsForm" class="settings-form">'+
  '<div class="card settings-options"><h2>Controles rápidos</h2>'+
  '<details class="settings-currency"><summary><span>Moneda</span><strong>'+e(currency)+'</strong></summary>'+currencyPicker('appCurrency',currency)+'</details>'+
  '<div class="settings-quick-actions settings-appearance-action">'+
  '<button type="button" data-action="toggleTheme" aria-pressed="'+(preferences.theme==='dark')+'">'+(preferences.theme==='dark'?'Modo claro':'Modo oscuro')+'</button></div></div>'+
  '<div class="card settings-options pwa-install-card"><h2>Instalar StreamDesk</h2><p>Instala la aplicación en este dispositivo para abrirla desde tu pantalla de inicio o escritorio.</p><div class="pwa-install-actions">'+
  '<button type="button" data-action="installApp" data-id="desktop">Instalar en PC</button><button type="button" data-action="installApp" data-id="mobile">Instalar en móvil</button></div></div>'+
  '<details class="card settings-section"><summary>Datos por defecto</summary><div class="settings-options">'+
  field('Nombre de tu marca (opcional)',input('brand',preferences.brand,'text','maxlength="80"'))+
  field('País para fecha y hora',select('dateCountry',[opt('','Usar zona del dispositivo',preferences.dateCountry),
   ...Object.entries(countryZones).sort(([,a],[,b])=>a[0].localeCompare(b[0],'es')).map(([code,[name]])=>opt(code,name,preferences.dateCountry))]))+
  field('Zona horaria',select('dateTimeZone',[dateZoneOptions(preferences.dateCountry,preferences.timeZone)]))+
  field('Código de país de WhatsApp',input('country',preferences.country,'tel','pattern="[+][1-9][0-9]{0,2}" maxlength="4" required'))+
  field('Duración de nuevas membresías (días)',input('membershipDays',preferences.membershipDays,'number','min="1" max="365" step="1" required'))+'</div></details>'+
  '<details class="card settings-section"><summary>Avisos de vencimiento</summary><div class="settings-options">'+
  field('Clientes (días de anticipación)',input('clientWarning',preferences.clientWarning,'number','min="0" max="365" step="1" required'))+
  field('Proveedores (días de anticipación)',input('providerWarning',preferences.providerWarning,'number','min="0" max="365" step="1" required'))+'</div></details>'+
  '<details class="card settings-section"><summary>Plantillas de WhatsApp</summary><div class="settings-options">'+templates+'</div></details>'+
  '<details class="card settings-section"><summary>Privacidad</summary><div class="settings-options">'+
  '<p>Elige qué datos ocultar al activar la privacidad.</p>'+privacy+'</div></details>'+
  '<details class="card settings-section"><summary>Seguridad y datos <span class="badge warn" id="backupReminderBadge"'+(backupReminder?'':' hidden')+'>Respaldo pendiente</span></summary><div class="settings-options">'+
  '<p class="backup-export-status"><strong>Último respaldo exportado</strong><span id="lastBackupExport">'+e(lastBackupExportText())+'</span></p>'+
  '<p id="backupReminderNotice" class="backup-reminder-notice" role="status"'+(backupReminder?'':' hidden')+'>'+e(backupReminder)+'</p>'+
  field('Avisar después de (días)',input('backupReminderDays',preferences.backupReminderDays,'number','min="1" max="365" step="1" required'))+
  '<dl class="saved-data-counts"><div><dt>Clientes</dt><dd>'+db.clients.length+'</dd></div><div><dt>Cuentas</dt><dd>'+db.accounts.length+'</dd></div><div><dt>Ventas</dt><dd>'+db.sales.length+'</dd></div></dl>'+
  '<p>'+(readResetKey()?'Clave de restablecimiento configurada.':'Aún no tienes clave de restablecimiento. Créala para poder borrar los datos de forma protegida.')+'</p><div class="settings-quick-actions"><button type="button" data-action="setResetKey">'+(readResetKey()?'Cambiar clave':'Crear clave')+'</button><button type="button" class="danger" data-action="resetData">Borrar todos los datos</button></div></div></details>'+
  '<div class="row"><button class="primary" type="submit">Guardar configuración</button>'+
  '<button type="button" data-action="backupMenu">Respaldo</button></div></form>'+
  '<details class="card settings-section settings-about"><summary>Acerca de</summary><div class="settings-options">'+
  '<div class="about-heading"><h3>StreamDesk</h3><span class="about-version" aria-label="Versión 1.2.5">v1.2.5</span>'+
  '<span class="about-support">'+whatsappContactIcon('+51922055086').replaceAll('Abrir chat en WhatsApp','Soporte por WhatsApp')+'</span></div>'+
  '<p class="about-description">Panel para administrar membresías, clientes, cuentas, stock, proveedores y pagos.</p>'+
  '<dl><div><dt>Almacenamiento</dt><dd>Tus registros se guardan localmente. Para trasladarlos a otro equipo, exporta un respaldo.</dd></div>'+
  '<div><dt>Novedades</dt><dd>Control de stock por perfil, métodos de pago con logo y acceso rápido a privacidad.</dd></div></dl>'+
  '</div></details></section>';
}
function updateTemplatePreview(editor){
 const key=editor.dataset.template;
 const brand=editor.form.elements.brand.value;
 const values={...messageTemplates[key].sample};
 if(key==='charge'){
  values.datos_pago=chargePaymentText(Object.fromEntries(new FormData(editor.form)));
  values.correo_invitacion=values.correo;
  if(!values.datos_pago)values.datos_pago='';
 }
 editor.closest('.settings-template').querySelector('[data-template-preview]').textContent=
  signedMessage(formatTemplate(editor.value,values).replace(/\n[\t ]*\n(?:[\t ]*\n)+/g,'\n\n'),brand);
}
function fitTemplateEditor(editor){
 editor.style.height='auto';
 editor.style.height=(editor.scrollHeight+editor.offsetHeight-editor.clientHeight)+'px';
}
window.pageRenderers['Configuración'] = settingsPage;
