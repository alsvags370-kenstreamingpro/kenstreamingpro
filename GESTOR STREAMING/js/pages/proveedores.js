'use strict';
function providersMatches(p,query){
 const paymentSearch=providerPaymentEntries(p).flatMap(entry=>{const {method,detail}=providerPayment(entry);return [method,detail]});
 return !query||normText([p.name,p.phone,p.platforms,p.note,...paymentSearch].filter(Boolean).join(' ')).includes(query);
}
function providersResults(text){
 const query=normText(text.trim());
 return grid(db.providers.filter(p=>!p.archived&&providersMatches(p,query)).map(p=>{
  const name=privateValue('name',p.name);
  const phone=whatsappPhone(p.phone);
  const methods=providerPaymentBadges(p);
  return card('<div class="provider-card-heading"><h3>'+e(name)+'</h3>'+
   '<div class="provider-card-tools"><div class="row provider-contact-actions">'+(phone?whatsappContactIcon(phone):'')+methods+'</div>'+
   cardActionMenu(name,btn('Editar','editProvider',p.id)+btn('Archivar','archiveProvider',p.id,'','danger'))+'</div></div>'+
   '<p>'+e(p.platforms||'Sin plataformas')+'</p>'+
   (phone?'':'<p>WhatsApp sin registrar</p>')+'<p>'+e(privateValue('note',p.note))+'</p>'+
   (methods?'':'<p>Método de pago sin registrar</p>')+
   (p.qr?(hideField('contact')?'<div class="qr private-qr" aria-label="QR oculto">******</div>':'<img class="qr" src="'+e(p.qr)+'" alt="QR del proveedor">'):''));

 }));
}
function refreshProvidersResults(){$('#providersResults').innerHTML=providersResults(term)}
function providersPage(){
 const search=input('search',term,'search','id="providersSearch" placeholder="Buscar por nombre, teléfono, plataformas o nota" aria-label="Buscar proveedores"');
 return '<section class="providers-page">'+heading('Proveedores','Contactos, plataformas y datos de pago.',btn('Agregar proveedor','editProvider','','','primary'))+'<div class="toolbar" style="margin-top:12px">'+search+'</div>'+'<div id="providersResults">'+providersResults(term)+'</div></section>';
}
window.pageRenderers.Proveedores = providersPage;
