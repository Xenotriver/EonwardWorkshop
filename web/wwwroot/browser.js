// Store a project and its predecessor atomically. No request contains project
// data outside this browser. Scope data by path for multiple Pages repositories.
const db=new Promise((resolve,reject)=>{
 const request=indexedDB.open('Workshop:'+new URL('.',location.href).pathname,1)
 request.onupgradeneeded=()=>request.result.createObjectStore('workspace')
 request.onsuccess=()=>resolve(request.result)
 request.onerror=()=>reject(request.error)
})

async function read(key){
 const connection=await db
 return new Promise((resolve,reject)=>{
  const op=connection.transaction('workspace').objectStore('workspace').get(key)
  op.onsuccess=()=>resolve(op.result)
  op.onerror=()=>reject(op.error)
 })
}
async function commit(key,value,expected){
 const connection=await db
 return new Promise((resolve,reject)=>{
  const tx=connection.transaction('workspace','readwrite')
  tx.oncomplete=()=>resolve()
  tx.onabort=()=>reject(tx.error||new Error('STALE · Projekt zmieniono w innej karcie. Odśwież stronę.'))
  const store=tx.objectStore('workspace')
  if(key!=='project'){store.put(value,key);return}
  const op=store.get(key)
  op.onsuccess=()=>{
   if(op.result!==expected){tx.abort();return}
   if(expected)store.put(expected,'backup')
   store.put(value,key)
  }
 })
}

let worker
function calculate(args,signal){
 return new Promise((resolve,reject)=>{
  signal?.throwIfAborted()
  worker??=new Worker(new URL('./worker.js',import.meta.url),{type:'module'})
  const stop=reason=>{worker.terminate();worker=null;reject(reason)}
  const abort=()=>stop(signal.reason)
  signal?.addEventListener('abort',abort,{once:true})
  worker.onerror=()=>{
   signal?.removeEventListener('abort',abort)
   stop(new Error('Nie udało się uruchomić .NET w przeglądarce. Odśwież stronę.'))
  }
  worker.onmessage=({data})=>{
   signal?.removeEventListener('abort',abort)
   resolve(data)
  }
  worker.postMessage(args)
 })
}

async function execute(action,data,signal){
 if(action==='scale'){
  if(!Number.isInteger(data.scale)||data.scale<75||data.scale>160)throw Error('Skala od 75 do 160%.')
  await commit('scale',data.scale)
  return {value:data.scale}
 }
 const current=await read('project')
 if(action==='download-project')return {value:current}
 let replacement=''
 if(action==='restore')replacement=await read('backup')||''
 if(action==='open-project'){
  replacement=data.raw
  data={version:data.version}
 }
 const raw=await calculate([JSON.stringify({action,...data}),current||'',replacement],signal)
 const {result,error,save,...response}=JSON.parse(raw)
 if(error)throw Error([error.code,error.field,error.message].filter(Boolean).join(' · '))
 signal?.throwIfAborted()
 if(save)await commit('project',save,current)
 if(action==='catalog'){
  response.folder='Pamięć tej przeglądarki · IndexedDB'
  response.scale=await read('scale')||100
 }
 return result??response
}

// Commands, including direct requests made outside the editor queue, run in order.
let queue=Promise.resolve()
export function request(...args){
 const pending=queue.then(()=>execute(...args))
 queue=pending.catch(()=>{})
 return pending
}
