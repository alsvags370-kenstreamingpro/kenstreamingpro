'use strict';
function stockCounts(){const c={};for(const [a] of free())c[a.service]=(c[a.service]||0)+1;return c}
function stockMatches(a,s,query){return !query||normText([a.service,s.name,a.mode,accountModeLabel(a.mode,a.kindCustom||a.kind),a.email,a.obs].filter(Boolean).join(' ')).includes(query)}
function stockResults(text){
 const query=normText(text.trim());
 return grid(free().filter(([a])=>!platform||a.service===platform).filter(([a,s])=>stockMatches(a,s,query)).map(([a,s])=>'<article class="card" style="--c:'+platformColor(a.service)+'">'+'<div class="row stock-platform-line">'+platformIcon(a.service)+'<div class="stock-platform-info">'+platformBadge(a.service)+'<small>'+e(accountModeLabel(a.mode,a.kindCustom||a.kind))+'</small></div></div>'+'<h3 class="stock-profile-heading">'+e(privateValue('profile',s.name))+(s.pin?' <span class="stock-profile-pin">PIN '+e(privateValue('pin',s.pin))+'</span>':'')+'</h3>'+('<div class="stock-access">'+(a.mode==='Por invitación'?'':credentials(a))+'</div>')+'<p>Vigente hasta '+displayDate(a.expires)+'</p>'+row(btn('Quitar stock','toggleSlotStock',a.id,s.id)+btn('Vender','sell',a.id,s.id,'primary'))+'</article>'));
}
function refreshStockResults(){$('#stockResults').innerHTML=stockResults(term);tick()}
function stockPage(){
 const search=input('search',term,'search','id="stockSearch" placeholder="Buscar por plataforma, perfil, correo u obs" aria-label="Buscar en stock"');
 return '<section class="stock-page">'+heading('Stock','Perfiles y cupos disponibles para vender.',btn('Vender combo','sellCombo','','','primary'))+filters(stockCounts())+'<div class="toolbar" style="margin-top:12px">'+search+'</div>'+'<div id="stockResults">'+stockResults(term)+'</div>'+'</section>';
}
window.pageRenderers.Stock = stockPage;
