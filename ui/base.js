const paramsDD=new URLSearchParams(location.search)
const live=await (async()=>{const res=await fetch('/api/session',{cache:'no-store'});const body=await res.json();if(!res.ok){document.body.replaceChildren();const main=document.createElement('main');main.style.cssText='max-width:560px;margin:12vh auto;padding:30px;font:18px system-ui';main.textContent=body.error||'No se pudo abrir el panel.';document.body.append(main);throw Error(main.textContent)}return body})()
const brands=()=>live.shops
const brand=live.shops.find(b=>b.id===paramsDD.get('shop'))||live.shops[0]
const shop=brand.id,keyDD=shop
const getDD=(id=shop)=>structuredClone(brands().find(b=>b.id===id).catalog)
const previewDD=id=>id==='tokyo'?'/carta/index.html?shop=tokyo':'/vista.html?shop='+id
const priceDD=n=>n==null?'Consultar':'$'+n.toLocaleString('es-AR')
async function post(path,body){
 const r=await fetch('/api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
 const result=await r.json()
 if(!r.ok)throw Error(result.error||'No se pudo guardar.')
 return result
}
export {live,brands,brand,shop,keyDD,getDD,paramsDD,previewDD,priceDD,post}
