import {live,brands,brand,shop,keyDD,getDD,paramsDD,previewDD,priceDD,post} from '/base.js'
const $=s=>document.querySelector(s)
const icons={
 inicio:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
 negocios:'M4 11v10h16V11M3 4h18l1 5a3.3 3.3 0 0 1-6.7 0 3.3 3.3 0 0 1-6.6 0A3.3 3.3 0 0 1 2 9zM9 21v-6h6v6',
 productos:'M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10M7.5 4.5l9 5',
 actividad:'M2 12h5l3-9 4 18 3-9h5',guia:'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20M9 9a3 3 0 1 1 4.2 2.7Q12 12.4 12 14m0 3h.01',
 plus:'M5 12h14M12 5v14',pause:'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20M10 9v6m4-6v6',
 eye:'M2 12Q12 -3 22 12 12 27 2 12zM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 menu:'M3 6h18M3 12h18M3 18h18',edit:'M4 16L17 3l4 4L8 20l-5 1zM14 6l4 4',
 check:'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20M8 12l3 3 5-6',lab:'M9 3h6M10 3v6l-7 11q0 1 2 1h14q2 0 2-1L14 9V3M7 14h10'}
const icon=k=>'<svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[k]+'"/></svg>'
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
if(!live.owner){location.replace('negocio.html?shop='+shop);throw new Error('Abriendo negocio')}
const pages={inicio:'Resumen',negocios:'Negocios',productos:'Productos',actividad:'Actividad',guia:'Guía del panel'}
$('#toggle').innerHTML=icon('menu');$('#help').innerHTML=icon('guia');$('.badge').insertAdjacentHTML('afterbegin',icon('lab'))
$('#toggle').onclick=()=>document.body.classList.toggle('open')
$('#shade').onclick=()=>document.body.classList.remove('open')
$('aside').onclick=()=>document.body.classList.remove('open')
onkeydown=e=>{if(e.key==='Escape')document.body.classList.remove('open')}
function render(){
 const p=Object.hasOwn(pages,location.hash.slice(1))?location.hash.slice(1):'inicio'
 const shops=brands().map(b=>({...b,...getDD(b.id)})),all=shops.flatMap(b=>b.list.map(x=>({b,x}))),active=all.filter(a=>a.x.active).length
 const log=shops.flatMap(b=>b.activity).sort((a,b)=>b.time-a.time).slice(0,100)
 const acts=log
 const link=b=>'negocio.html?shop='+b.id
 $('#page').textContent=pages[p];document.title='DD Admin · '+pages[p]
 $('nav').innerHTML=Object.keys(pages).map(k=>'<a href="#'+k+'" '+(p===k?'aria-current="page"':'')+'>'+icon(k)+pages[k]+'</a>').join('')
 $('#short').innerHTML=shops.map(b=>'<a href="'+link(b)+'"><img src="carta/'+b.icon+'" alt="">'+esc(b.name)+'</a>').join('')
 const heading=(title,desc,add=false)=>'<div class="head line"><div><h1>'+title+'</h1><p>'+desc+'</p></div>'+(add?'<button id="add" class="primary">'+icon('plus')+'Nuevo negocio</button>':'')+'</div>'
 const stats=[['negocios','Negocios',shops.length,'negocios'],['productos','Variantes disponibles',active,'productos'],['pause','En pausa',all.length-active,'productos?pausa']]
 const cards=()=>'<div class="cards">'+shops.map(b=>'<article><div class="cover">'+(b.cover?'<img class="'+b.id+'" alt="" src="carta/'+b.cover+'">':icon('negocios'))+'<span class="state '+(!b.open?'off':'')+'">'+(b.open?'Pedidos abiertos':'Pedidos en pausa')+'</span></div><div class="inside"><div class="identity"><img src="carta/'+b.icon+'" alt=""><div><h3>'+esc(b.name)+'</h3><small>'+esc(b.type)+'</small></div></div><div class="counts">'+new Set(b.list.map(x=>x.group)).size+' productos <i></i> '+b.list.length+' variantes</div><div class="actions"><a class="manage" href="'+link(b)+'">Administrar</a><a href="'+previewDD(b.id)+'" target="_blank" rel="noopener">'+icon('eye')+'Ver carta</a></div></div></article>').join('')+'</div>'
 const activity=rows=>!rows.length?'<div class="box empty">Los cambios guardados aparecerán acá.</div>':'<div class="box">'+rows.map(a=>{const b=shops.find(b=>b.id===a.id);return '<div class="item"><span class="mini">'+icon(a.time?'edit':'check')+'</span><div><b>'+esc(a.label)+'</b><small>'+esc(b?.name||'Demo')+'</small></div><time>'+(a.time?new Date(a.time).toLocaleString('es-AR',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):'Inicio de la demo')+'</time></div>'}).join('')+'</div>'
 let html=''
 if(p==='inicio')html=heading('Resumen general','Gestioná tus negocios y sus cartas desde un solo lugar.',true)+'<div class="stats">'+stats.map(([i,l,n,t])=>'<a href="#'+t.split('?')[0]+'" class="stat '+i+'" '+(i==='pause'?'id="paused"':'')+'><span>'+icon(i)+'</span><div><small>'+l+'</small><strong>'+n+'</strong></div></a>').join('')+'</div><div class="line section"><h2>Mis negocios</h2><a href="#negocios">Ver todos</a></div>'+cards()+'<div class="line section"><h2>Actividad reciente</h2><a href="#actividad">Ver actividad</a></div>'+activity(acts.slice(0,3))
 if(p==='negocios')html=heading('Mis negocios','Entrá al panel de cada negocio o revisá su carta.',true)+cards()
 if(p==='actividad')html=heading('Actividad','Últimos cambios guardados por negocio.')+activity(acts)
 if(p==='guia')html=heading('Guía del panel','Administración, revisión y publicación.')+'<section class="box guide"><h2>1. Editá el borrador</h2><p>Entrá al negocio para actualizar precios, fotos, variantes y horarios. Cada cambio se guarda en la nube.</p><h2>2. Revisá y publicá</h2><p>Abrí Vista previa. Cuando estés conforme, elegí Publicar cambios. Las cartas conectadas consultan la versión publicada al abrirse.</p><h2>3. Recuperá una versión</h2><p>En Versiones y respaldos podés descargar una copia o restaurar un borrador anterior. Para llevarlo a la carta, publicalo.</p><h2>Conexión con Cloudflare Pages</h2><p>Para conectar por primera vez los dominios actuales, descargá la carpeta de publicación del negocio y publicá primero el borrador y subila a su proyecto existente en Cloudflare Pages. Si usás Git, incorporá el contenido al directorio que se publica.</p><div class="actions"><a href="/instalar-tokyo.zip" download>Descargar TokyoRolls</a><a href="/instalar-cheepa.zip" download>Descargar Cheepa</a></div></section>'
 if(p==='productos')html=heading('Productos','Buscá y editá las variantes de todas tus cartas.')+'<div class="tools"><input type="search" placeholder="Buscar producto o variante" aria-label="Buscar producto" id="search"><select id="business" aria-label="Negocio"><option value="">Todos los negocios</option>'+shops.map(b=>'<option value="'+b.id+'">'+esc(b.name)+'</option>').join('')+'</select><select id="status" aria-label="Estado"><option value="">Todos los estados</option><option value="yes">Disponibles</option><option value="no">En pausa</option></select></div><div id="list" class="box"></div>'
 $('main').innerHTML=html+'<footer>DD Admin · Administración de cartas</footer>'
 if($('#add'))$('#add').onclick=()=>$('dialog').showModal()
 if($('#paused'))$('#paused').onclick=()=>sessionStorage.setItem('dd-filter','no')
 if($('.productos'))$('.productos').onclick=()=>sessionStorage.setItem('dd-filter','yes')
 if(p==='productos'){
 $('#status').value=sessionStorage.getItem('dd-filter')||'';sessionStorage.removeItem('dd-filter')
 function list(){
 const norm=v=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
 $('#list').innerHTML=all.filter(({b,x})=>(!$('#business').value||$('#business').value===b.id)&&(!$('#status').value||x.active===($('#status').value==='yes'))&&norm(x.group+' '+x.name+' '+b.name).includes(norm($('#search').value.trim()))).map(({b,x})=>'<div class="item product"><img alt="" src="'+esc(x.image.startsWith('data:image/')?x.image:'carta/'+x.image)+'"><div><b>'+esc(x.group+' · '+x.name)+'</b><small>'+esc(b.name)+' · '+(x.active?'Disponible':'En pausa')+'</small></div><strong>'+priceDD(x.price)+'</strong><a href="'+link(b)+'&edit='+x.id+'">Editar</a></div>').join('')||'<p class="empty">No hay variantes con estos filtros.</p>'
 }
 $('.tools').oninput=list;list()
 }
}
$('#close').onclick=()=>$('dialog').close()
$('form').onsubmit=async e=>{
 e.preventDefault();const name=$('#name').value.trim(),type=$('#type').value.trim()
 if(!name||!type||brands().some(b=>b.name.toLowerCase()===name.toLowerCase()))return alert('Ingresá un nombre único y un rubro.')
 try{await post('business',{name,type});location.assign('index.html#negocios');location.reload()}catch(err){alert(err.message)}
}
onhashchange=()=>{render();scrollTo(0,0)}
window.addEventListener('pageshow',event=>{if(event.persisted)location.reload()});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&!document.querySelector('dialog[open]'))location.reload()});
render()
