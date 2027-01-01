import { execFileSync } from 'node:child_process';
import { defineConfig, loadEnv } from 'vite';
import preact from '@preact/preset-vite';
import tailwindcss from '@tailwindcss/vite';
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
  const target='http://127.0.0.1:8001';
  const proxy={'/api':{target},'/ws':{target,ws:true},'/health':{target}};
  return {plugins:[preact(),tailwindcss()],base:'/',define:{__JAWAI_BUILD_REVISION__:JSON.stringify(revision())},server:{host:'127.0.0.1',port:5173,strictPort:true,proxy},preview:{host:'127.0.0.1',port:5173,strictPort:true,proxy}};
});
