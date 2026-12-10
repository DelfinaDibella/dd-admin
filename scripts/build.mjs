import { readdir, readFile, writeFile, mkdir, copyFile } from 'node:fs/promises'
import path from 'node:path'
async function collect(folder, prefix=''){
 const assets={}
 for(const entry of await readdir(folder,{withFileTypes:true})){
  const file=path.join(folder,entry.name),url=prefix+'/'+entry.name
  if(entry.isDirectory()) Object.assign(assets,await collect(file,url))
  else assets[url]=(await readFile(file)).toString('base64')
 }
 return assets
}
await mkdir('dist/server',{recursive:true})
await mkdir('dist/.openai',{recursive:true})
await copyFile('.openai/hosting.json','dist/.openai/hosting.json')
const source=await readFile('server/worker.mjs','utf8')
const seeds=await readFile('server/seeds.json','utf8')
await writeFile('dist/server/index.js','const ASSETS='+JSON.stringify(await collect('ui'))+';\nconst SEEDS='+seeds+';\n'+source)
