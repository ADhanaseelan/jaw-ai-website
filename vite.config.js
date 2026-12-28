import { execFileSync } from 'node:child_process';
import { defineConfig, loadEnv } from 'vite';
import preact from '@preact/preset-vite';
function revision() {
  try {return execFileSync('git',['rev-parse','--short=12','HEAD'],{cwd:import.meta.dirname,encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim();}
  catch{return 'unversioned';}
}
export default defineConfig(({command,mode})=>{
  const env=loadEnv(mode,process.cwd(),'VITE_');
  const raw=process.env.VITE_API_URL||env.VITE_API_URL;
  if(command==='build'&&raw){
    let u;try{u=new URL(raw);}catch{}
    if(!u||u.protocol!=='https:'||u.username||u.password||u.pathname!=='/'||u.search||u.hash)throw Error('VITE_API_URL must be an HTTPS origin, or leave it unset for same-origin hosting.');
  }
  // Media URLs in the authenticated snapshot are relative (/api/media/...).
  // They must reach the same backend as the browser's API/WebSocket client.
  // Only the local dev server uses this proxy; production hosting must route
  // /api and /ws with its HTTPS reverse proxy or use same-origin deployment.
  const target=raw?.trim() || 'http://127.0.0.1:8001';
  const backend=new URL(target);
  if(!['https:','http:'].includes(backend.protocol) || (backend.protocol==='http:'&&!['localhost','127.0.0.1','[::1]'].includes(backend.hostname))) {
    throw Error('Vite proxy must target HTTPS or a local HTTP backend.');
  }
  // Dev proxy accepts an IP-address HTTPS certificate. Production browsers
  // still require a trusted certificate for direct API and WebSocket calls.
  const proxyOptions={target,changeOrigin:true,secure:backend.protocol!=='https:'};
  const proxy={'/api':{...proxyOptions},'/ws':{...proxyOptions,ws:true},'/health':{...proxyOptions}};
  return {plugins:[preact()],base:'/',define:{__JAWAI_BUILD_REVISION__:JSON.stringify(revision())},server:{host:'127.0.0.1',port:5173,strictPort:true,proxy},preview:{host:'127.0.0.1',port:5173,strictPort:true,proxy}};
});
