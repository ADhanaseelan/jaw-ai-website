import { render } from 'preact';
import { useState } from 'preact/hooks';
import { User, Lock, Eye, EyeOff } from 'lucide-preact';
import AdminPortal from './AdminPortal.jsx';
import {previewEnabled} from './webConfig.js';
const allowPreview=previewEnabled(import.meta.env.VITE_UI_PREVIEW);
import { API_URL,signIn,signOut,clearSession,setExpiredHandler } from './liveApi.js';
import './style.css';
import './responsive.css';
import './color-theme.css';
import './admin.css';
import './web.css';
import './factory-premium.css';
import './tailwind-dashboard.css';

// The inline bootstrap in index.html sets theme before CSS loads; preserve it.

function Login({onLogin,onPreview}){
  const [username,setUsername]=useState('');
  const [password,setPassword]=useState('');
  const [show,setShow]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const submit=async e=>{
    e.preventDefault();setBusy(true);setError('');
    try{const account=await signIn(username.trim(),password);setPassword('');onLogin(account);}
    catch(e){setError(e.message);}finally{setBusy(false);}
  };
  return <div class="shell login web-login"><aside class="web-login-brand"><img src="./logo-light.png" alt="Nithil Innovations"/><div><span class="web-login-kicker">INDUSTRIAL MONITORING</span><h1>Factory Live</h1><p>Monitor your plants, machines and production from one workspace.</p></div></aside><form onSubmit={submit}>
    <img class="login-logo on-light" src="./logo.png" alt="Nithil Innovations"/>
    <img class="login-logo on-dark" src="./logo-light.png" alt="Nithil Innovations"/>
    <h1>Sign in</h1><p class="lead">Use your Factory Live account.</p>
    <div class="field"><User size={18}/><input aria-label="Username" autoComplete="username" autoCapitalize="none" placeholder="Username" required value={username} onInput={e=>setUsername(e.currentTarget.value)}/></div>
    <div class="field"><Lock size={18}/><input aria-label="Password" type={show?'text':'password'} autoComplete="current-password" required placeholder="Password" value={password} onInput={e=>setPassword(e.currentTarget.value)}/><button type="button" class="eye" aria-label={show?'Hide password':'Show password'} onClick={()=>setShow(v=>!v)}>{show?<Eye size={18}/>:<EyeOff size={18}/>}</button></div>
    {!API_URL&&<p class="bad" role="alert">Secure API connection required. Use HTTPS or localhost and configure the live backend.</p>}
    {error&&<p class="bad" role="alert">{error}</p>}
    <button class="signin" disabled={busy||!API_URL}>{busy?'Signing in…':'Sign In'}</button>
    {onPreview&&<button type="button" class="web-preview-back" disabled={busy} onClick={onPreview}>Back to UI preview</button>}
  </form></div>;
}
function App(){
  const [account,setAccount]=useState(null);
  const [loginOpen,setLoginOpen]=useState(!allowPreview);
  setExpiredHandler(()=>{clearSession();setAccount(null);setLoginOpen(true);});
  const logout=()=>{const pending=signOut();setAccount(null);setLoginOpen(!allowPreview);pending.catch(()=>{});};
  if(account)return <AdminPortal key={'live:'+account.username} account={account} onLogout={logout}/>;
  if(allowPreview&&!loginOpen)return <AdminPortal key="ui-preview" preview onSignIn={()=>setLoginOpen(true)}/>;
  return <Login onLogin={setAccount} onPreview={allowPreview?()=>setLoginOpen(false):undefined}/>;
}
render(<App/>,document.getElementById('app'));
