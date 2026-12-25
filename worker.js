import {dotnet} from './_framework/dotnet.js'

// A dedicated worker keeps long sweeps off the rendering thread.
const runtime=async()=>{
 const app=await dotnet.create()
 return (await app.getAssemblyExports(app.getConfig().mainAssemblyName)).Browser
}
let ready
self.onmessage=async({data})=>{
 try{
  const browser=await (ready??=runtime())
  self.postMessage(browser.Run(...data))
 }catch(err){
  self.postMessage(JSON.stringify({error:{code:'WASM',message:err.message}}))
 }
}
