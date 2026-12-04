'use strict';
function paymentsPage(){
 const list=db.accounts.filter(a=>!a.archived).sort((a,b)=>a.expires-b.expires);
 const upcoming=list.map(a=>{
  const p=provider(a.provider);
  return '<article class="card payment-card"><div class="client-status payment-status"><span class="badge">'+e(a.service)+'</span>'+timer(a.expires,preferences.providerWarning)+'</div>'+
   '<h3>'+e(privateValue('name',p?.name||'Sin proveedor'))+'</h3><p class="payment-email" title="'+e(privateValue('email',a.email))+'">'+e(privateValue('email',a.email||'Sin correo'))+'</p>'+
   '<div class="payment-amount"><strong>'+displayMoney(a.cost,a.currency)+'</strong><small>Vence '+displayDate(a.expires)+'</small></div>'+
   '<div class="payment-actions">'+btn('Registrar pago','pay',a.id,'','primary')+(p?.qr?btn('Ver QR','qr',p.id):'')+'</div>'+renewalTracker(a)+'</article>';
 });
 const history=[...db.expenses].reverse().map(x=>card('<h3>'+e(account(x.account)?.service)+'</h3><p>'+e(privateValue('name',provider(x.provider)?.name))+' · '+displayDate(x.date)+'</p><div class="payment-amount"><strong>'+displayMoney(x.amount,x.currency)+'</strong><small>Hasta '+displayDate(x.expires)+'</small></div><small class="renewal-history-status">Pago registrado</small>'));
 return '<section class="payments-page">'+heading('Pagos','Obligaciones y renovaciones de proveedores.')+'<h2>Próximas obligaciones</h2>'+grid(upcoming)+
  '<h2 class="payment-history">Historial de pagos a proveedores</h2>'+grid(history)+'</section>';
}
window.pageRenderers.Pagos = paymentsPage;
