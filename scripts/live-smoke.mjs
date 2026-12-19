// Run ONLY against an isolated, empty local test backend on port 8001.
// This registers test records; never run against production.
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import {randomUUID} from 'node:crypto';
const password=process.env.SMOKE_ADMIN_PASSWORD;
const username=process.env.SMOKE_ADMIN_USER;
if(!password||!username||process.env.SMOKE_ISOLATED_DB!=='yes')throw Error('Set SMOKE_ISOLATED_DB=yes and disposable backend admin credentials.');
delete process.env.VITE_API_URL;
const server=await createServer({server:{host:'127.0.0.1',port:5173,strictPort:true},mode:'test'});
await server.listen();
globalThis.location=new URL('http://127.0.0.1:5173');
const origin=location.origin;
const suffix=randomUUID().slice(0,8);
const p1='p-'+suffix,p2='q-'+suffix,operator='user'+suffix;
let api;
try{
  api=await server.ssrLoadModule('/src/liveApi.js');
  assert.equal(api.API_URL,origin);
  assert.equal((await fetch(origin+'/health')).status,200);
  assert.equal((await api.signIn(username,password)).role,'admin');
  await api.createPlant({id:p1,name:'Smoke test plant',client:'Isolated test'});
  await api.createPlant({id:p2,name:'Second test plant',client:'Isolated test'});
  const m1=await api.createMachine(p1,{id:'m1',name:'Crusher',type:'Crusher',source:'plc',camera_id:'cam1'});
  const m2=await api.createMachine(p2,{id:'m2',name:'Screen',type:'Screen',source:'api',camera_id:'cam2'});
  assert.ok(m1.ingest_key&&m2.ingest_key&&m1.ingest_key!==m2.ingest_key);
  const rotated=await api.rotateMachineKey(p1,'m1');
  assert.notEqual(rotated.ingest_key,m1.ingest_key);
  await api.savePlantLocation(p1,{latitude:1,longitude:2,source:'manual',label:'Isolated test pin'});
  await api.adminCreateUser({username:operator,password,role:'operator',plant_id:p1});
  assert.ok((await api.adminListUsers()).users.some(u=>u.username===operator&&u.active));
  const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  const adminReport=await api.fetchReport(today,today);
  assert.ok(adminReport.plants.some(p=>p.id===p1));
  assert.ok(adminReport.plants.some(p=>p.id===p2));
  await api.signOut();
  assert.equal((await api.signIn(operator,password)).role,'operator');
  const report=await api.fetchReport(today,today);
  assert.deepEqual(report.plants.map(p=>p.id),[p1]);
  await assert.rejects(api.adminListUsers);
  await assert.rejects(()=>api.createPlant({id:'no',name:'Forbidden',client:'Test'}));
  // Test the same browser-origin WebSocket route through Vite's proxy.
  const r=await fetch(origin+'/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:operator,password})});
  const {token}=await r.json();assert.ok(token);
  const snapshot=await new Promise((resolve,reject)=>{
    const ws=new WebSocket(origin.replace('http','ws')+'/ws/app');
    const timeout=setTimeout(()=>{ws.close();reject(Error('WebSocket timeout'));},5000);
    ws.onopen=()=>ws.send(JSON.stringify({token}));
    ws.onmessage=e=>{clearTimeout(timeout);ws.close();resolve(JSON.parse(e.data));};
    ws.onerror=()=>{clearTimeout(timeout);reject(Error('WebSocket failed'));};
  });
  assert.deepEqual(snapshot.data.plants.map(p=>p.id),[p1]);
  assert.equal(snapshot.data.plants[0].location.latitude,1);
  assert.equal(snapshot.data.plants[0].machines[0].state,'UNKNOWN');
  await api.signOut();
  await api.signIn(username,password);
  await api.adminSetUserActive(operator,false);
  await api.signOut();
  await assert.rejects(()=>api.signIn(operator,password));
  console.log('PASS: shared API login, both machine modes, plant registration, location, gateway key rotation, user registration, report isolation, WebSocket snapshot, role authorization, account disable.');
}finally{await api?.signOut();await server.close();}
