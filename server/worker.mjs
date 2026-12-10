const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}})
function fail(status,message){throw Object.assign(new Error(message),{status})}
async function read(bucket,key,fallback){
 const object=await bucket.get(key)
 return {value:object?await object.json():fallback,etag:object?.etag}
}
async function write(bucket,key,value,etag){
 const result=await bucket.put(key,JSON.stringify(value),{onlyIf:etag?{etagMatches:etag}:{etagDoesNotMatch:'*'}})
 if(!result)fail(409,'Hubo otro cambio. Recargá la pantalla antes de continuar.')
}
const meta=({catalog,...brand})=>brand
const newCatalog=()=>({list:[],open:false,days:Array(7).fill(true),from:'09:00',to:'18:00'})
function validate(d,shop){
 if(!Array.isArray(d?.list)||d.list.length>250||typeof d.open!=='boolean'||!Array.isArray(d.days)||d.days.length!==7||!d.days.some(Boolean)||d.days.some(v=>typeof v!=='boolean'))fail(400,'Revisá los productos y días de atención.')
 const clock=/^([01]\d|2[0-3]):[0-5]\d$/
 if(!clock.test(d.from)||!clock.test(d.to)||d.from>=d.to)fail(400,'Revisá la franja horaria.')
 const ids=new Set(),variants=new Set()
 const list=d.list.map(x=>{
  const label=s=>typeof s==='string'&&s.trim().length>0&&s.length<=60
  if(!/^[a-zA-Z0-9-]{1,48}$/.test(x.id)||ids.has(x.id)||!label(x.group)||!label(x.name)||typeof x.desc!=='string'||x.desc.length>300||typeof x.active!=='boolean'||!Number.isInteger(x.lead)||x.lead<0||x.lead>720)fail(400,'Revisá los datos de la variante.')
  if(!(x.price===null&&shop!=='tokyo')&&(!Number.isInteger(x.price)||x.price<1||x.price>99999999))fail(400,'El precio debe ser un número entero positivo.')
  if(typeof x.image!=='string'||!(Object.hasOwn(ASSETS,'/carta/'+x.image)&&/^[\w-]+\.(webp|png|svg)$/.test(x.image)||x.image.length<600000&&/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(x.image)))fail(400,'Elegí una imagen válida.')
  const variant=[x.group.trim().toLowerCase(),x.name.trim().toLowerCase()].join('|')
  if(variants.has(variant))fail(400,'Ya existe esa variante.')
  variants.add(variant);ids.add(x.id)
  return {id:x.id,group:x.group.trim(),name:x.name.trim(),desc:x.desc,active:x.active,price:x.price,image:x.image,lead:x.lead}
 })
 return {list,open:d.open,days:d.days,from:d.from,to:d.to}
}
async function api(req,env,url){
 const uid=req.headers.get('oai-authenticated-user-id')
 const email=req.headers.get('oai-authenticated-user-email')?.toLowerCase()
 if(!uid||!email)fail(401,'Iniciá sesión para entrar a DD Admin.')
 const owner=email===env.OWNER_EMAIL?.toLowerCase()
 const bucket=env.BUCKET
 if(!bucket)fail(503,'Almacenamiento temporalmente indisponible.')
 const {value:registry,etag:registryTag}=await read(bucket,'registry',{extra:[],members:{}})
 const allowed=owner?[...SEEDS.map(meta),...registry.extra]:[...SEEDS.map(meta),...registry.extra].filter(b=>registry.members[b.id]===email)
 if(!owner&&!allowed.length)fail(403,'Tu cuenta todavía no tiene un negocio asignado.')
 if(req.method==='POST'&&req.headers.get('Origin')!==url.origin)fail(403,'Origen de solicitud inválido.')
 const stateFor=id=>read(bucket,'shops/'+id,{version:0,published:0,catalog:SEEDS.find(b=>b.id===id)?.catalog||newCatalog(),history:[],activity:[]})
 if(req.method==='GET'&&url.pathname==='/api/session'){
  const shops=await Promise.all(allowed.map(async b=>({...b,...(await stateFor(b.id)).value})))
  return reply({owner,shops,members:owner?registry.members:{}})
 }
 if(req.method!=='POST')fail(404,'Recurso inexistente.')
 if(Number(req.headers.get('content-length'))>6500000)fail(413,'La carta supera el tamaño disponible.')
 const raw=await req.text()
 if(raw.length>6500000)fail(413,'La carta supera el tamaño disponible.')
 let input
 try{input=JSON.parse(raw)}catch{fail(400,'Formato inválido.')}
 if(url.pathname==='/api/business'){
  if(!owner)fail(403,'Solo la administradora puede crear negocios.')
  const name=String(input.name||'').trim(),type=String(input.type||'').trim()
  if(!name||!type||name.length>40||type.length>40||allowed.some(b=>b.name.toLowerCase()===name.toLowerCase()))fail(400,'Revisá el nombre y rubro.')
  const brand={id:crypto.randomUUID(),name,type,icon:'dd.svg'}
  registry.extra.push(brand);await write(bucket,'registry',registry,registryTag);return reply(brand,201)
 }
 const [, ,op,id]=url.pathname.split('/')
 if(!allowed.some(b=>b.id===id))fail(403,'Sin acceso a este negocio.')
 if(op==='member'){
  if(!owner)fail(403,'Solo la administradora puede asignar accesos.')
  const member=String(input.email||'').trim().toLowerCase()
  if(member&&!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(member))fail(400,'Revisá el correo.')
  registry.members[id]=member;await write(bucket,'registry',registry,registryTag);return reply({ok:true})
 }
 const {value:state,etag}=await stateFor(id)
 if(input.version!==state.version)fail(409,'Hay una versión más reciente. Recargá antes de guardar.')
 if(op==='backup')return reply(state.catalog)
 if(op==='publish'){
  if(state.version===0)fail(400,'Guardá el borrador antes de publicar.')
  if(state.published===state.version)return reply(state)
  const catalog={...state.catalog,list:state.catalog.list.filter(x=>x.active)}
  const response=await fetch(env.CATALOG_URL+'/cartas/'+id,{method:'PUT',headers:{Authorization:'Bearer '+env.PUBLISH_KEY,'Content-Type':'application/json'},body:JSON.stringify({version:state.version,catalog})})
  if(!response.ok||!(response.headers.get('content-type')||'').includes('application/json'))fail(503,'La distribución de la carta no pudo confirmarse. Tu borrador sigue guardado.')
  const receipt=await response.json()
  if(receipt.version!==state.version)fail(503,'Falta confirmar la versión publicada.')
  state.published=state.version
 }else if(op==='save'||op==='restore'){
  let next=input.catalog
  if(op==='restore'){
   const revision=state.history.find(h=>h.key===input.key)
   if(!revision)fail(404,'Respaldo inexistente.')
   const copy=await bucket.get(revision.key)
   if(!copy)fail(404,'Respaldo indisponible.')
   next=await copy.json()
  }
  const catalog=validate(next,id),key='backups/'+id+'/'+crypto.randomUUID(),time=Date.now()
  await bucket.put(key,JSON.stringify(state.catalog))
  state.history=[{key,version:state.version,time},...state.history].slice(0,20)
  state.catalog=catalog;state.version++
 }else fail(404,'Acción inexistente.')
 const label=op==='publish'?'Carta publicada':op==='restore'?'Borrador restaurado':String(input.label||'Borrador guardado').slice(0,140)
 state.activity=[{id,label,time:Date.now()},...state.activity].slice(0,100)
 await write(bucket,'shops/'+id,state,etag)
 return reply(state)
}
const mime={html:'text/html; charset=utf-8',js:'text/javascript',css:'text/css',svg:'image/svg+xml',png:'image/png',webp:'image/webp',ico:'image/x-icon',zip:'application/zip'}
export default {async fetch(request,env){
 const url=new URL(request.url)
 try{
  if(url.pathname.startsWith('/api/'))return await api(request,env,url)
  let path=url.pathname==='/'?'/index.html':url.pathname
  if(!Object.hasOwn(ASSETS,path))return new Response('Página inexistente',{status:404})
  const binary=Uint8Array.from(atob(ASSETS[path]),c=>c.charCodeAt(0))
  return new Response(binary,{headers:{'Content-Type':mime[path.split('.').pop()]||'application/octet-stream','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}})
 }catch(error){return reply({error:error.status?error.message:'No se pudo completar la operación. Intentá nuevamente.'},error.status||500)}
}}
