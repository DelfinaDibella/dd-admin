const form=document.getElementById('pedido-form'),packs=document.getElementById('paquetes'),wa=document.getElementById('wa'),sum=document.getElementById('sumar')
const status=document.querySelector('#pedido > p')
wa.removeAttribute('href');sum.disabled=true;form.hidden=true;document.querySelector('.summary').hidden=true
const price=n=>n==null?'A consultar':'$'+n.toLocaleString('es-AR')
async function loadCatalog(){
 const response=await fetch('https://dd-cartas-publicadas.delfina72449.chatgpt.site/cartas/cheepa',{cache:'no-store'})
 if(!response.ok)throw Error()
 const {catalog}=await response.json(),items=catalog.list.filter(x=>x.active)
 if(!catalog.open||!items.length){status.textContent='Por ahora los pedidos están en pausa.';return}
 status.textContent='Retiro o punto de encuentro a coordinar. Horario de referencia · '+['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'].filter((_,i)=>catalog.days[i]).join(', ')+' de '+catalog.from+' a '+catalog.to+'.'
 packs.replaceChildren();form.hidden=false;document.querySelector('.summary').hidden=false;sum.disabled=false
 function update(){
  const selections=[...packs.children].map(pack=>({x:items.find(x=>x.id===pack.querySelector('select').value),diet:pack.querySelector('input').checked}))
  const lines=selections.map(({x,diet})=>x.group+' · '+x.name+' · '+price(x.price)+(diet?' · Consultar opción sin TACC':''))
  document.getElementById('resumen').replaceChildren(...lines.map(t=>{const li=document.createElement('li');li.textContent=t;return li}))
  const intention=form.elements.modo.value
  document.getElementById('intencion').textContent=intention
  document.getElementById('precio').textContent=selections.some(({x})=>x.price===null)?'Precio a confirmar':'Total · '+price(selections.reduce((n,{x})=>n+x.price,0))
  const link=new URL('https://wa.me/5492645826711');link.searchParams.set('text',['¡Hola, Cheepa! Quisiera consultar por',...lines,intention,'¿Me confirmás disponibilidad y retiro?'].join('\n'));wa.href=link
 }
 function add(){
  const pack=document.createElement('section');pack.className='paquete'
  pack.innerHTML='<label>Elegí tu paquete<select></select></label><img width="72" height="72" alt="" style="object-fit:cover;border-radius:10px"><p class="hint"></p><label><input type="checkbox"> Consultar opción sin TACC</label><small>Solo algunas variedades están disponibles sin TACC.</small> <button type="button" class="quitar">Quitar paquete</button>'
  const select=pack.querySelector('select')
  items.forEach(x=>select.add(new Option(x.group+' · '+x.name+' · '+price(x.price),x.id)))
  function describe(){const x=items.find(x=>x.id===select.value);pack.querySelector('img').src=x.image;pack.querySelector('.hint').textContent=x.desc+(x.lead?' · Anticipación mínima de '+x.lead+' h':'')}
  select.onchange=describe;describe()
  pack.querySelector('button').onclick=()=>{if(packs.children.length>1){pack.remove();updateButtons();update()}}
  packs.append(pack);updateButtons();update()
 }
 function updateButtons(){for(const b of packs.querySelectorAll('button'))b.hidden=packs.children.length===1}
 form.onchange=update;form.onsubmit=e=>e.preventDefault();sum.onclick=add;add()
}
loadCatalog().catch(()=>{status.textContent='La carta está temporalmente indisponible. Consultá por Instagram.'})
