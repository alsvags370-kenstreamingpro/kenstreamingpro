'use strict';
function platformsPage(){
 const tiles=catalogPlatforms().map(name=>{
  const count=db.accounts.filter(a=>a.service===name).length;
  const title=e(name);
  return '<article class="card platform-tile" style="--c:'+platformColor(name)+'">'+
   '<button type="button" class="platform-tile-head platform-open-accounts" data-action="openPlatformAccounts" data-id="'+title+'" aria-label="Ver cuentas de '+title+'">'+
   platformIcon(name)+'<span class="platform-tile-info"><strong>'+title+'</strong><span>'+count+(count===1?' cuenta registrada':' cuentas registradas')+'</span></span></button>'+
   cardActionMenu(name,btn('Editar','editPlatform',name)+btn('Eliminar','removePlatform',name,'','danger'))+'</article>';
 });
 return heading('Plataforma','Administra las plataformas disponibles para registrar cuentas.',btn('Agregar plataforma','editPlatform','','','primary'))+
 (tiles.length?'<div class="platform-grid">'+tiles.join('')+'</div>':grid([]));
}
window.pageRenderers.Plataforma = platformsPage;
