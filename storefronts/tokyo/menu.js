const $=id=>document.getElementById(id)
const money=n=>'$'+n.toLocaleString('es-AR')
const response=await fetch("https://dd-cartas-publicadas.delfina72449.chatgpt.site/cartas/tokyo",{cache:"no-store"}).catch(()=>null)
if(!response?.ok){document.querySelector(".section-head p").textContent="La carta está temporalmente indisponible. Consultá por Instagram.";$("pedido").hidden=true;throw Error("Carta indisponible")}
const {catalog:data}=await response.json(),groups=new Map()
for(const x of data.list.filter(x=>x.active)){
 if(!groups.has(x.group))groups.set(x.group,[])
 groups.get(x.group).push(x)
}
const days=['dom','lun','mar','mié','jue','vie','sáb'].filter((d,i)=>data.days[i])
const schedule=(days.length===7?'Todos los días':days.join(', '))+' · '+data.from+' a '+data.to
document.querySelector('.section-head p').textContent=data.open&&groups.size?schedule:'Pedidos en pausa'
$('schedule-note').textContent=schedule+' · Hora de San Juan. Agus confirma por mensaje.'
const basket=new Map()
let timer
function notice(text){$('status').textContent=text;clearTimeout(timer);timer=setTimeout(()=>$('status').textContent='',2300)}
function render(){
 let total=0,count=0
 $('items').replaceChildren()
 for(const [key,row] of basket){
  const el=document.createElement('div');el.className='line'
  el.innerHTML='<span></span><button>Quitar uno</button>'
  el.firstChild.textContent=row.qty+' × '+key+' · '+money(row.qty*row.price)
  el.lastChild.onclick=()=>{if(--row.qty===0)basket.delete(key);render()}
  $('items').append(el);total+=row.price*row.qty;count+=row.qty
 }
 if(!count)$('items').textContent='Tu pedido está vacío.'
 $('count').textContent=count;$('details').hidden=!count;$('total').textContent='Total de productos · '+money(total);$('fallback').hidden=true
}
if(data.open)for(const [name,options] of groups){
 const box=document.createElement('article');box.className='card'
 box.innerHTML='<img alt="" style="width:100%;height:150px;object-fit:cover;border-radius:12px"><h3></h3><select></select><p></p><small></small><strong></strong><button>Agregar al pedido</button>'
 const [photo,heading,select,desc,lead,price,add]=box.children
 heading.textContent=name;select.setAttribute('aria-label','Elegir opción de '+name)
 options.forEach((x,i)=>select.add(new Option(x.name,i)))
 function update(){const x=options[select.value];photo.src=x.image;desc.textContent=x.desc;price.textContent=money(x.price);lead.textContent=x.lead?'Anticipación mínima · '+x.lead+' h':'Disponibilidad a confirmar'}
 select.onchange=update;update()
 add.onclick=()=>{const x=options[select.value],key=name+' · '+x.name,row=basket.get(key)||{qty:0,price:x.price,lead:x.lead};row.qty++;basket.set(key,row);render();notice('Agregaste '+key)}
 $('cards').append(box)
}
if(!data.open||!groups.size){$('cards').textContent='Por ahora no estamos tomando pedidos.';$('pedido').hidden=true}
const flavors=[['NY','NY','Salmón, palta, queso crema y sésamo.'],['Merken','Merken Roll','Rúcula, queso, salmón y merkén.'],['Asian','Asian Roll','Langostino, queso Finlandia y pasta de palta.'],['Futurama','Futurama','Langostino frito, queso, ciboulette y salsa de mostaza y miel.'],['California','California','Kanikama, palta y queso crema.'],['Maki','Maki Roll','Queso crema, palta y salmón o langostino, con alga por fuera.']]
for(const [img,name,desc] of flavors){const el=document.createElement('div');el.innerHTML='<img loading="lazy" alt="" src="'+img+'.webp"><b>'+name+'</b><small>'+desc+'</small>';$('rolls').append(el)}
const destination = $('destination')
const address = $('address')
function updateDelivery() {
 const shipping = $('shipping').checked
 $('schedule-label').textContent = shipping ? '¿Qué día y a qué hora preferís recibirlo?' : '¿Qué día y a qué hora preferís retirar?'
 destination.hidden = !shipping
 address.required = shipping
 $('pickup-note').hidden = shipping
 $('fallback').hidden = true
 address.setCustomValidity('')
}
$('pickup').onchange = updateDelivery
$('shipping').onchange = updateDelivery
address.oninput = () => address.setCustomValidity('')
updateDelivery()

function orderMessage(){
 const shipping = $('shipping').checked
 if (shipping) {
  address.setCustomValidity(address.value.trim() ? '' : 'Ingresá la dirección de entrega.')
  if (!address.reportValidity()) return ''
 }
 const delivery = shipping ? 'Envío a domicilio: ' + address.value.trim() + ' (costo a confirmar)' : 'Retiro en punto a coordinar'

 const field = $('preferred')
 const time = Date.parse(field.value + '-03:00')
 const lead = Math.max(0,...Array.from(basket.values(),row=>row.lead))
 field.setCustomValidity('')
 if (!Number.isFinite(time)) field.setCustomValidity('Elegí el día y la hora que preferís.')
 else if (time <= Date.now()) field.setCustomValidity('Elegí un horario futuro.')
 else if (time < Date.now() + lead * 3600000) field.setCustomValidity('Tu pedido requiere al menos '+lead+' h de anticipación.')
 else if(!data.days[new Date(field.value.slice(0,10)+'T12:00:00Z').getUTCDay()]||field.value.slice(11,16)<data.from||field.value.slice(11,16)>data.to) field.setCustomValidity('Elegí un horario disponible. '+schedule)
 if (!field.reportValidity()) return ''
 const formatted = new Intl.DateTimeFormat('es-AR', {dateStyle:'full', timeStyle:'short', hourCycle:'h23', timeZone:'America/Argentina/San_Juan'}).format(time)
 const preference = (shipping ? 'Entrega' : 'Retiro') + ' de preferencia: ' + formatted
 return ['¡Hola, Agus! Quisiera pedir en TokyoRolls:',...Array.from(basket,([key,r])=>r.qty+' × '+key),$('total').textContent,delivery,preference,'¿Me confirmás disponibilidad para ese horario?'].join('\n')
}
$('preferred').oninput = () => $('preferred').setCustomValidity('')
$('whatsapp').onclick=event=>{
 const msg=orderMessage()
 if(!msg){event.preventDefault();return}
 const link=new URL('https://wa.me/5492644808647');link.searchParams.set('text',msg);event.currentTarget.href=link.href
}
$('preferred').addEventListener('input',()=>{$('fallback').hidden=true})
address.addEventListener('input',()=>{$('fallback').hidden=true})
$('copy').onclick=async()=>{
 const msg=orderMessage()
 if(!msg)return
 try{await navigator.clipboard.writeText(msg);notice('Pedido copiado')}catch{const t=$('fallback');t.hidden=false;t.value=msg;t.select();notice('Seleccioná y copiá el resumen')}
}
render()