import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const source=await readFile('dist/server/index.js')
const {default:worker}=await import('data:text/javascript;base64,'+source.toString('base64'))
class Bucket{
 records=new Map()
 async get(key){const stored=this.records.get(key);return stored&&{etag:stored.etag,json:async()=>JSON.parse(stored.text)}}
 async put(key,text,options={}){
  const old=this.records.get(key),guard=options.onlyIf
  if(guard&&(guard.etagMatches&&guard.etagMatches!==old?.etag||guard.etagDoesNotMatch==='*'&&old))return null
  const row={text,etag:crypto.randomUUID()};this.records.set(key,row);return row
 }
}
const env={OWNER_EMAIL:'owner@example.test',BUCKET:new Bucket(),CATALOG_URL:'https://reader.example',PUBLISH_KEY:'local-test'}
const address='https://admin.example',owner=env.OWNER_EMAIL,editor='editor@example.test'
let published
globalThis.fetch=async(url,init)=>{assert.equal(init.headers.Authorization,'Bearer local-test');published=JSON.parse(init.body);return Response.json({version:published.version})}
async function call(path,email,body,origin=address){
 const headers=email?{'oai-authenticated-user-id':email,'oai-authenticated-user-email':email}:{}
 if(body)headers.Origin=origin
 const res=await worker.fetch(new Request(address+'/api/'+path,{method:body?'POST':'GET',headers,body:body?JSON.stringify(body):undefined}),env)
 return [res.status,await res.json()]
}
assert.equal((await call('session'))[0],401)
assert.equal((await call('session',editor))[0],403)
const home=(await call('session',owner))[1]
assert.equal(home.shops.length,2)
assert.equal((await call('member/tokyo',owner,{email:editor}))[0],200)
assert.deepEqual((await call('session',editor))[1].shops.map(s=>s.id),['tokyo'])
assert.equal((await call('save/cheepa',editor,{version:0}))[0],403)
assert.equal((await call('member/tokyo',editor,{email:owner}))[0],403)
const catalog=home.shops[0].catalog
catalog.list[0].price=16000;catalog.list[1].active=false
assert.equal((await call('save/tokyo',editor,{version:0,catalog},'https://other.example'))[0],403)
assert.equal((await call('save/tokyo',editor,{version:0,catalog}))[0],200)
assert.equal((await call('save/tokyo',owner,{version:0,catalog}))[0],409)
assert.equal(published,undefined)
const state=(await call('publish/tokyo',editor,{version:1}))[1]
assert.equal(state.published,1);assert.equal(published.catalog.list.length,catalog.list.length-1)
const restored=(await call('restore/tokyo',editor,{version:1,key:state.history[0].key}))[1]
assert.equal(restored.version,2);assert.notEqual(restored.catalog.list[0].price,16000);assert.equal(restored.published,1)
assert.equal((await call('member/tokyo',owner,{email:''}))[0],200)
assert.equal((await call('session',editor))[0],403)
console.log('OK · identidad, permisos por negocio, revocación, borradores, edición simultánea, publicación y restauración.')
