import {live,brands,brand,shop,keyDD,getDD,paramsDD,previewDD,priceDD,post} from '/base.js'
const $=id=>document.getElementById(id)
let data=getDD(),filter='Todos',editing,picture,timeout,photoVersion=0
function notify(t){clearTimeout(timeout);$('msg').textContent=t;timeout=setTimeout(()=>$('msg').textContent='',3000)}
let saving=false
async function change(op,body={}){
 if(saving)return false
 saving=true
 try{
  const value=await post(op+'/'+shop,{version:brand.version,...body})
  Object.assign(brand,value);data=getDD();draw();releaseStatus();return true
 }catch(error){alert(error.message);return false}finally{saving=false}
}
async function store(catalog,label){
 const ok=await change('save',{catalog,label})
 if(ok)notify('Borrador guardado');return ok
}
function ask(q,why,action){$('question').textContent=q;$('explain').textContent=why;$('yes').onclick=()=>{$('confirm').close();action()};$('confirm').showModal()}
for(const b of document.querySelectorAll('.close'))b.onclick=()=>b.closest('dialog').close()
function img(s){return s.startsWith('data:image/')?s:'carta/'+s}
function draw(){
 const n=data.list.filter(x=>x.active).length
 $('stats').textContent=n+' disponibles · '+(data.list.length-n)+' en pausa'
 $('orders').textContent=data.open?'Pedidos abiertos':'Pedidos en pausa'
 $('orders').classList.toggle('off',!data.open)
 $('filters').replaceChildren()
 for(const f of ['Todos','Disponibles','En pausa']){
 const b=document.createElement('button');b.textContent=f;b.classList.toggle('on',f===filter);b.onclick=()=>{filter=f;draw()};$('filters').append(b)}
 $('groups').replaceChildren(...[...new Set(data.list.map(x=>x.group))].map(g=>new Option(g,g)))
 $('rows').replaceChildren()
 for(const x of data.list){
 if(filter!=='Todos'&&x.active!==(filter==='Disponibles'))continue
 if(!(x.group+' '+x.name).toLowerCase().includes($('q').value.trim().toLowerCase()))continue
 const r=document.createElement('div');r.className='row';r.innerHTML='<div class="info"><img alt=""><div><b></b><small></small></div></div><span class="price"></span><button class="switch" role="switch"></button><button class="edit">Editar</button>'
 r.querySelector('img').src=img(x.image);r.querySelector('b').textContent=x.group;r.querySelector('small').textContent=x.name
 r.querySelector('.price').textContent=priceDD(x.price)
 const sw=r.querySelector('.switch');sw.setAttribute('aria-checked',x.active);sw.setAttribute('aria-label','Disponibilidad de '+x.group+' '+x.name);sw.textContent=x.active?'Disponible':'En pausa'
 sw.onclick=()=>store({...data,list:data.list.map(y=>x===y?{...y,active:!y.active}:y)},x.group+' · '+x.name+(x.active?' en pausa':' disponible'))
 r.lastChild.onclick=()=>edit(x);$('rows').append(r)
 }
 if(!$('rows').children.length)$('rows').innerHTML='<div class="empty">No hay productos para mostrar.</div>'
}
function edit(x){
 editing=x;photoVersion++;$('save').disabled=false;$('file').value='';picture=x?.image||brand.icon;$('photo').src=img(picture)
 $('title').textContent=x?'Editar producto':'Nuevo producto'
 for(const a of ['group','price','desc','lead'])$(a).value=x?.[a]??(a==='lead'?(shop==='tokyo'?12:0):'')
 $('variant').value=x?.name||'';$('active').checked=x?.active??true;$('del').hidden=!x;$('edit').showModal()
}
$('file').onchange=async()=>{
 const file=$('file').files[0];if(!file)return
 const v=++photoVersion;$('save').disabled=true
 try{
 const im=new Image(),url=URL.createObjectURL(file);im.src=url
 try{await im.decode()}finally{URL.revokeObjectURL(url)}
 const c=document.createElement('canvas'),size=Math.min(im.naturalWidth,im.naturalHeight)
 c.width=c.height=520;c.getContext('2d').drawImage(im,(im.naturalWidth-size)/2,(im.naturalHeight-size)/2,size,size,0,0,520,520)
 if(v===photoVersion){picture=c.toDataURL('image/jpeg',.78);$('photo').src=picture}
 }catch{alert('No pudimos leer esa foto. Probá con JPG o PNG.')}finally{if(v===photoVersion)$('save').disabled=false}
}
$('editor').onsubmit=async e=>{
 e.preventDefault();if($('save').disabled)return
 const x={id:editing?.id||crypto.randomUUID(),group:$('group').value.trim(),name:$('variant').value.trim(),price:$('price').value?+$('price').value:null,desc:$('desc').value.trim(),active:$('active').checked,lead:+$('lead').value,image:picture}
 if(!x.group||!x.name)return alert('Completá producto y variante.')
 if(data.list.some(y=>y.id!==x.id&&(y.group+' · '+y.name).toLowerCase()===(x.group+' · '+x.name).toLowerCase()))return alert('Ya existe esa variante.')
 filter='Todos';$('q').value=''
 if(await store({...data,list:editing?data.list.map(y=>y.id===x.id?x:y):[...data.list,x]},(editing?'Edición de ':'Alta de ')+x.group+' · '+x.name+' · '+priceDD(x.price)))$('edit').close()
}
$('del').onclick=()=>ask('¿Eliminar esta variante?',editing.group+' · '+editing.name,async()=>{if(await store({...data,list:data.list.filter(x=>x.id!==editing.id)},'Se eliminó '+editing.group+' · '+editing.name))$('edit').close()})
$('q').oninput=draw;$('add').onclick=()=>edit()
$('orders').onclick=()=>ask(data.open?'¿Pausar los pedidos?':'¿Volver a tomar pedidos?','La selección quedará en el borrador hasta que publiques.',()=>store({...data,open:!data.open},data.open?'Pedidos en pausa':'Pedidos abiertos'))
function tab(hours){
 $('catalog').hidden=hours;$('hours').hidden=!hours;$('products').classList.toggle('on',!hours);$('times').classList.toggle('on',hours)
 $('start').value=data.from;$('end').value=data.to;$('days').replaceChildren()
 ;['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'].forEach((d,i)=>{const l=document.createElement('label'),b=document.createElement('input');b.type='checkbox';b.checked=data.days[i];l.append(b,d);$('days').append(l)})
}
$('times').onclick=()=>tab(true);$('products').onclick=()=>tab(false)
$('schedule').onsubmit=e=>{
 e.preventDefault();const days=[...$('days').querySelectorAll('input')].map(b=>b.checked),from=$('start').value,to=$('end').value
 if(!days.some(Boolean)||from>=to)return alert('Elegí al menos un día y una hora de cierre posterior a la apertura.')
 store({...data,days,from,to},'Horarios guardados')
}
draw()

document.title=brand.name+' · DD Admin'
document.body.className=shop==='tokyo'?'tokyo':shop==='cheepa'?'yellow':'blue'
document.querySelector('.shop b').textContent=brand.name
document.querySelector('.shop img').src='carta/'+brand.icon
document.querySelector('link[rel=icon]').href='carta/'+brand.icon
document.querySelector('header a:last-child').href=previewDD(shop)
if(shop!=='tokyo'){
 $('price').required=false
 $('price').placeholder='Consultar'
 $('group').placeholder=shop==='cheepa'?'Tres quesos':'Producto'
 $('variant').placeholder=shop==='cheepa'?'XL · 6 unidades':'Presentación'
}
const chosen=data.list.find(x=>x.id===paramsDD.get('edit'))
if(chosen){history.replaceState(null,'','negocio.html?shop='+shop);edit(chosen)}

function releaseStatus(){
 $('publishStatus').textContent=brand.version===0?'Carta inicial · Pendiente de publicación':brand.version===brand.published?'Versión '+brand.published+' publicada':'Borrador '+brand.version+' · Cambios pendientes de publicar'
 $('versions').replaceChildren(new Option('Elegí un respaldo',''),...brand.history.map(h=>new Option('Versión '+h.version+' · '+new Date(h.time).toLocaleString('es-AR'),h.key)))
 $('restore').disabled=!brand.history.length
}
$('publish').onclick=()=>ask('¿Publicar esta carta?', 'Los productos disponibles y los horarios quedarán listos para la carta conectada.',async()=>{
 if(!brand.version&&!await store(data,'Carta inicial guardada'))return
 if(await change('publish'))notify('Versión '+brand.published+' publicada')
})
$('restore').onclick=()=>{if($('versions').value)ask('¿Recuperar esta versión?', 'Se recuperará como borrador y podrás revisarla antes de publicar.',async()=>{if(await change('restore',{key:$('versions').value})){tab(false);notify('Borrador restaurado')}})}
$('download').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=brand.id+'-v'+brand.version+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
if(live.owner){
 $('access').hidden=false
 $('member').value=live.members[shop]||''
 $('permissions').onsubmit=async e=>{e.preventDefault();try{await post('member/'+shop,{email:$('member').value});notify('Permiso guardado')}catch(err){alert(err.message)}}
}
releaseStatus()
