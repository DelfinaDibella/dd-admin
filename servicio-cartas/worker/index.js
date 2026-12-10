const json = (data, status=200) => Response.json(data,{status,headers:{'Cache-Control':'no-store','Access-Control-Allow-Origin':'*','X-Content-Type-Options':'nosniff'}})
export default {
 async fetch(request, env) {
  const path = new URL(request.url).pathname
  if (path === '/') return new Response('DD · Cartas publicadas', {headers:{'Content-Type':'text/plain; charset=utf-8'}})
  if (!/^\/cartas\/(tokyo|cheepa|[a-f0-9-]{36})$/.test(path)) return json({error:'Carta inexistente'},404)
  const key = path.slice(1)
  if (request.method === 'GET') {
   const card = await env.BUCKET.get(key)
   return card ? json(await card.json()) : json({error:'Aún sin publicar'},404)
  }
  if (request.method !== 'PUT') return json({error:'Método no permitido'},405)
  if (!env.PUBLISH_KEY || request.headers.get('Authorization')!=='Bearer '+env.PUBLISH_KEY) return json({error:'Acceso denegado'},403)
  const next = await request.json()
  if (!Number.isSafeInteger(next.version)||next.version<1||!Array.isArray(next.catalog?.list)) return json({error:'Formato inválido'},400)
  const previous = await env.BUCKET.get(key)
  if(previous){
   const current=await previous.json()
   if(current.version===next.version)return json({version:current.version})
   if(current.version>next.version)return json({error:'Ya existe una versión posterior'},409)
  }
  const result=await env.BUCKET.put(key,JSON.stringify(next),{onlyIf:previous?{etagMatches:previous.etag}:{etagDoesNotMatch:'*'}})
  return result?json({version:next.version}):json({error:'Reintentá la publicación'},409)
 }
}
