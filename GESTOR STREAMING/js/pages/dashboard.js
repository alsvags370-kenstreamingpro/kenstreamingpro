'use strict';
function salesRanking(){
 const services=new Map(db.accounts.map(a=>[a.id,a.service]));
 const counts=new Map();
 for(const sale of db.sales){
  const service=services.get(sale.account);
  if(service)counts.set(service,(counts.get(service)||0)+1);
 }
 return [...counts].sort(([nameA,countA],[nameB,countB])=>countB-countA||nameA.localeCompare(nameB,'es')).slice(0,6);
}
function dashboardPlatformLabel(name){
 return '<span class="dashboard-platform-label"><span class="dashboard-platform-logo" aria-hidden="true">'+platformIcon(name)+'</span>'+e(name)+'</span>';
}
function salesRankingCard(){
 const ranking=salesRanking();
 const rows=ranking.length?'<ol class="sales-ranking">'+ranking.map(([name,count])=>
  '<li class="sales-ranking-item"><span class="sales-ranking-label">'+dashboardPlatformLabel(name)+'</span>'+
  '<span class="sales-ranking-track" aria-hidden="true"><span class="sales-ranking-bar" style="--sales-share:'+
  (100*count/ranking[0][1]).toFixed(2)+'%"></span></span>'+
  '<strong class="sales-ranking-count" title="'+count+(count===1?' venta':' ventas')+'">'+count+'</strong></li>'
 ).join('')+'</ol>':'<p class="sales-ranking-empty">Aún no hay ventas registradas.</p>';
 return '<article class="card sales-ranking-card"><h2>Servicios más vendidos</h2><p>Ventas y renovaciones registradas</p>'+rows+'</article>';
}
function profitByPlatform(){
 const month=dateLocal(Date.now()).slice(0,7);
 const services=new Map(db.accounts.map(a=>[a.id,a.service]));
 const profit=new Map();
 for(const r of db.receipts){
  if(r.currency!==currency||!dateLocal(r.date).startsWith(month))continue;
  const v=sale(r.sale),service=v&&services.get(v.account);
  if(service)profit.set(service,(profit.get(service)||0)+r.amount);
 }
 for(const x of db.expenses){
  if(x.currency!==currency||!dateLocal(x.date).startsWith(month))continue;
  const service=services.get(x.account);
  if(service)profit.set(service,(profit.get(service)||0)-x.amount);
 }
 return [...profit].sort(([,a],[,b])=>b-a);
}
function profitRankingCard(){
 const ranking=profitByPlatform();
 const colors=preferences.theme==='dark'
  ?['#6d96f4','#5bbfa9','#edb86a','#ab91e6','#e982a0','#8297b8','#61b6d8','#c67db2']
  :['#2359d6','#1e9e83','#f2a638','#805bd7','#ed6b79','#647796','#34a4d0','#c2589b'];
 const masked=hideField('amount');
 const total=masked?ranking.length:ranking.reduce((sum,[,amount])=>sum+Math.abs(amount),0);
 const net=ranking.reduce((sum,[,amount])=>sum+amount,0);
 let position=-Math.PI/2;
 const segments=[];
 const legend=ranking.map(([name,amount],i)=>{
  const color=colors[i%colors.length];
  const size=masked?1:Math.abs(amount);
  if(size){
   const start=position;
   position+=2*Math.PI*size/total;
   segments.push([color,start,position]);
  }
  return '<span class="profit-legend-row"><span><i class="dot" aria-hidden="true" style="background:'+color+'"></i>'+dashboardPlatformLabel(name)+'</span><strong>'+displayMoney(amount,currency)+'</strong></span>';
 }).join('');
 if(!segments.length)segments.push(['#dbe5f2',-Math.PI/2,3*Math.PI/2]);
 const heading='<h2>Rentabilidad por plataforma</h2>';
 const chart=ranking.length?
  '<div class="donut-stage">'+'<canvas id="profitRing" class="profit-ring" aria-hidden="true" data-segments="'+e(JSON.stringify(segments))+'"></canvas>'+'<strong class="profit-ring-net" title="Neto del mes">'+displayMoney(net,currency)+'</strong></div><div class="legend">'+legend+'</div>':
  '<p class="sales-ranking-empty">Aún no hay movimientos este mes.</p>';
 return '<article class="card sales-ranking-card profit-donut-card">'+heading+chart+'</article>';
}
function drawProfitRing(){
 const canvas=$('#profitRing');
 if(!canvas)return;
 const ctx=canvas.getContext('2d');
 if(!ctx)return;
 const scale=window.devicePixelRatio||1;
 canvas.width=Math.round(150*scale);
 canvas.height=Math.round(118*scale);
 ctx.scale(scale,scale);
 const segments=JSON.parse(canvas.dataset.segments);
 const centerY=48, depth=16, turn=Math.PI*2;
 const xy=(angle,inner=false,offset=0)=>[
  75+(inner?42:69)*Math.cos(angle),
  centerY+(inner?26:43)*Math.sin(angle)+offset
 ];
 const arc=(start,end,inner,offset=0)=>{
  const count=Math.max(2,Math.ceil(Math.abs(end-start)*20));
  return Array.from({length:count+1},(_,i)=>xy(start+(end-start)*i/count,inner,offset));
 };
 const fill=(points,paint)=>{
  ctx.beginPath();
  points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
  ctx.closePath();
  ctx.fillStyle=paint;
  ctx.fill();
 };
 for(const inner of [true,false]){
  const startVisible=inner?-Math.PI:0,endVisible=inner?0:Math.PI;
  for(const [color,from,to] of segments){
   for(const shift of [-turn,0,turn]){
    const start=Math.max(startVisible,from+shift),end=Math.min(endVisible,to+shift);
    if(end<=start)continue;
    const shape=[...arc(start,end,inner),...arc(end,start,inner,depth)];
    fill(shape,color);
    const shade=ctx.createLinearGradient(0,centerY-35,0,centerY+59);
    shade.addColorStop(0,'#07152e25');
    shade.addColorStop(1,'#07152eba');
    fill(shape,shade);
   }
  }
 }
 for(const [color,start,end] of segments){
  const shape=[...arc(start,end,false),...arc(end,start,true)];
  fill(shape,color);
  const light=ctx.createLinearGradient(35,23,116,103);
  light.addColorStop(0,'#ffffff50');
  light.addColorStop(.48,'#ffffff00');
  light.addColorStop(1,'#0d234528');
  fill(shape,light);
 }
}
function dashboard(){
 const available=free();
 const count=available.length;
 const stockCounts=new Map();
 for(const [a] of available)stockCounts.set(a.service,(stockCounts.get(a.service)||0)+1);
 const stockRanking=[...stockCounts].sort(([a,x],[b,y])=>y-x||a.localeCompare(b,'es')).slice(0,6);
 const stockRows=stockRanking.length?'<ol class="sales-ranking">'+stockRanking.map(([name,total])=>
  '<li class="sales-ranking-item"><span class="sales-ranking-label" title="'+e(name)+'">'+dashboardPlatformLabel(name)+'</span>'+
  '<span class="sales-ranking-track" aria-hidden="true"><span class="sales-ranking-bar" style="--sales-share:'+
  (100*total/stockRanking[0][1]).toFixed(2)+'%"></span></span>'+
  '<strong class="sales-ranking-count">'+total+'</strong></li>'
 ).join('')+'</ol>':'<p class="sales-ranking-empty">No hay cupos libres.</p>';
 const pending=db.sales.filter(v=>v.currency===currency).reduce((n,v)=>n+due(v),0);
 const month=dateLocal(Date.now()).slice(0,7);
 const sold=db.sales.filter(v=>v.currency===currency&&dateLocal(v.created).startsWith(month)).reduce((n,v)=>n+v.price,0);
 const monthly=items=>items.filter(x=>x.currency===currency&&dateLocal(x.date).startsWith(month)).reduce((n,x)=>n+x.amount,0);
 const urgent=active().filter(v=>days(v.expires)<=preferences.clientWarning);
 const payable=db.accounts.filter(a=>!a.archived&&days(a.expires)<=preferences.providerWarning);
 const stat=(label,value,go)=>card('<small>'+label+'</small><div class="num">'+value+'</div>'+row(btn('Ver detalle','page',go)));
 const netProfit=monthly(db.receipts)-monthly(db.expenses);
 const empty=!db.accounts.length&&!db.clients.length;
 const demoBanner=empty?'<article class="card demo-banner"><div><h2>Tu panel está vacío</h2><p>Carga datos de ejemplo (clientes, cuentas y ventas ficticias) para ver cómo se ve el panel en uso.</p></div>'+btn('Cargar datos de ejemplo','loadDemo','','','primary')+'</article>':'';
 const isStockTab=dashboardRankingView==='Stock';
 const salesList=salesRanking();
 const salesRows=salesList.length?'<ol class="sales-ranking">'+salesList.map(([name,total])=>
  '<li class="sales-ranking-item"><span class="sales-ranking-label" title="'+e(name)+'">'+dashboardPlatformLabel(name)+'</span>'+
  '<span class="sales-ranking-track" aria-hidden="true"><span class="sales-ranking-bar" style="--sales-share:'+
  (100*total/salesList[0][1]).toFixed(2)+'%"></span></span>'+
  '<strong class="sales-ranking-count" title="'+total+(total===1?' venta':' ventas')+'">'+total+'</strong></li>'
 ).join('')+'</ol>':'<p class="sales-ranking-empty">Aún no hay ventas registradas.</p>';
 const rankingTabs='<div class="service-tabs" role="tablist" aria-label="Vista de ranking">'+
  ['Stock','Más vendidos'].map(v=>'<button type="button" role="tab" aria-selected="'+(dashboardRankingView===v)+'" data-action="dashboardRankingView" data-id="'+v+'"'+(dashboardRankingView===v?' class="primary"':'')+'>'+v+'</button>').join('')+
  '</div>';
 const rankingCard='<article class="card ranking-tabs-card"><div class="ranking-tabs-head"><h2>'+(isStockTab?'Stock por plataforma':'Servicios más vendidos')+'</h2>'+rankingTabs+'</div>'+(isStockTab?stockRows:salesRows)+'</article>';
 const cashChartControls='<div class="ranking-tabs-head ranking-tabs-card cash-chart-head"><h2>Cobros y pagos</h2><div class="service-tabs" role="group" aria-label="Periodo de cobros y pagos">'+
  Object.entries(cashChartPeriods).map(([key,{label}])=>'<button type="button" aria-pressed="'+(cashChartPeriod===key)+'" data-action="cashChartPeriod" data-id="'+key+'"'+(cashChartPeriod===key?' class="primary"':'')+'>'+label+'</button>').join('')+
  '</div></div>';
 return '<section class="dashboard-page">'+heading('Dashboard','Stock, vencimientos y movimientos de tu negocio.')+demoBanner+
 '<div class="dashboard-stats"><div class="grid stats">'+stat('Libres',count,'Stock')+stat('Vencimientos',urgent.length,'Clientes')+stat('Por cobrar',displayMoney(pending,currency),'Clientes')+stat('Pagos próximos',payable.length,'Pagos')+'</div>'+
 '<div class="grid stats">'+stat('Ventas del mes',displayMoney(sold,currency),'Clientes')+stat('Cobros del mes',displayMoney(monthly(db.receipts),currency),'Clientes')+stat('Pagos del mes',displayMoney(monthly(db.expenses),currency),'Pagos')+stat('Neto del mes',displayMoney(netProfit,currency),'Pagos')+'</div></div>'+
 '<div class="grid dashboard-charts">'+rankingCard+
 card(cashChartControls+'<div class="cash-chart-meta"><span>'+cashChartPeriods[cashChartPeriod].caption+'</span><div class="legend"><span><i class="dot" style="background:var(--chart-income,#2359d6)"></i>Cobros</span><span><i class="dot" style="background:var(--chart-expense,#d67222)"></i>Pagos</span></div></div>'+
 '<canvas class="chart" id="chart" role="img" aria-label="'+(hideField('amount')?'Gráfico ilustrativo de cobros y pagos. Importes ocultos.':'Gráfico de cobros y pagos. '+cashChartPeriods[cashChartPeriod].caption) +'"></canvas>')+
 profitRankingCard()+'</div></section>';
}
function cashChartBuckets(period,now){
 const {count,keyLength}=cashChartPeriods[period];
 const today=dateLocal(now);
 const currentMonth=dateUTC(today.slice(0,7)+'-01');
 return Array.from({length:count},(_,index)=>{
  const offset=index-count+1;
  if(period==='day')return dateAfter(now,offset);
  if(period==='year')return String(Number(today.slice(0,4))+offset);
  const month=new Date(currentMonth);
  month.setUTCMonth(month.getUTCMonth()+offset);
  return month.toISOString().slice(0,keyLength);
 });
}
function drawChart(){
 const canvas=$('#chart');
 if(!canvas||!canvas.clientWidth)return;
 const w=canvas.clientWidth,h=canvas.clientHeight||205,scale=window.devicePixelRatio||1;
 canvas.width=Math.round(w*scale);
 canvas.height=Math.round(h*scale);
 const ctx=canvas.getContext('2d');
 if(!ctx)return;
 ctx.scale(scale,scale);
 const now=Date.now();
 const {keyLength}=cashChartPeriods[cashChartPeriod];
 const dates=cashChartBuckets(cashChartPeriod,now);
 const today=dateLocal(now);
 const masked=hideField('amount');
 const series=masked
  ?[dates.map((_,i)=>5+2*Math.sin(i*.46)+Math.sin(i*.95)),dates.map((_,i)=>3.5+1.6*Math.cos(i*.46)+.8*Math.sin(i*.8))]
  :[db.receipts,db.expenses].map(items=>{
  const amounts=new Map();
  for(const item of items){
   if(item.currency!==currency)continue;
   const date=dateLocal(item.date);
   if(!date||date>today)continue;
   const key=date.slice(0,keyLength);
   amounts.set(key,(amounts.get(key)||0)+item.amount);
  }
  return dates.map(date=>amounts.get(date)||0);
 });
 const tickCount=h<120?3:4;
 const spread=Math.max(1,...series.flat());
 const unit=10**Math.floor(Math.log10(spread/tickCount));
 const step=Math.ceil(spread/tickCount/unit)*unit;
 const max=step*tickCount;
 const format=new Intl.NumberFormat('es-PE',{notation:'compact',maximumFractionDigits:1});
 ctx.font='10px system-ui';
 const left=Math.max(28,Math.ceil(ctx.measureText(format.format(max)).width)+9);
 const right=w-8,top=9,bottom=h-21;
 const point=(i,n)=>[left+(right-left)*i/(dates.length-1),bottom-(bottom-top)*n/max];
 ctx.font='10px system-ui';
 ctx.textBaseline='middle';
 ctx.fillStyle=preferences.theme==='dark'?'#b9c8e3':'#566680';
 for(let i=0;i<=tickCount;i++){
  const value=i*step,y=point(0,value)[1];
  ctx.strokeStyle=preferences.theme==='dark'?(i===0?'#566b94':'#344565'):(i===0?'#c5d1e0':'#e3ebf4');
  ctx.beginPath();
  ctx.moveTo(left,y);
  ctx.lineTo(right,y);
  ctx.stroke();
  if(!masked)ctx.fillText(format.format(value),1,y);
 }
 const trace=points=>points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
 const styles=preferences.theme==='dark'?[{line:'#8eafff',fill:'#8eafff32'},{line:'#ffb66f',fill:'#ffb66f28'}]:[{line:'#2359d6',fill:'#2359d62b'},{line:'#c36519',fill:'#d6722224'}];
 const paths=series.map(values=>values.map((value,i)=>point(i,value)));
 paths.forEach((points,i)=>{
  const gradient=ctx.createLinearGradient(0,top,0,bottom);
  gradient.addColorStop(0,styles[i].fill);
  gradient.addColorStop(1,'#ffffff00');
  ctx.beginPath();
  trace(points);
  ctx.lineTo(right,bottom);
  ctx.lineTo(left,bottom);
  ctx.closePath();
  ctx.fillStyle=gradient;
  ctx.fill();
 });
 paths.forEach((points,i)=>{
  ctx.fillStyle=i===0?'#2359d672':'#c365196d';
  ctx.beginPath();
  trace(points);
  for(let j=points.length-1;j>=0;j--)ctx.lineTo(points[j][0]+5,points[j][1]-6);
  ctx.closePath();
  ctx.fill();
 });
 ctx.lineWidth=2;
 ctx.lineJoin='round';
 ctx.lineCap='round';
 paths.forEach((points,i)=>{
  ctx.beginPath();
  trace(points);
  ctx.strokeStyle=styles[i].line;
  ctx.stroke();
 });
 ctx.fillStyle=preferences.theme==='dark'?'#b9c8e3':'#566680';
 const last=dates.length-1;
 [0,Math.floor(last/2),last].forEach((i,index)=>{
  ctx.textAlign=['left','center','right'][index];
  const date=dates[i];
  const label=cashChartPeriod==='day'?date.slice(8)+'/'+date.slice(5,7):
   cashChartPeriod==='month'?date.slice(5,7)+'/'+date.slice(0,4):date;
  ctx.fillText(label,point(i,0)[0],h-8);
 });
}
window.pageRenderers.Dashboard = dashboard;
window.afterPageRender = () => { drawChart(); drawProfitRing(); };
