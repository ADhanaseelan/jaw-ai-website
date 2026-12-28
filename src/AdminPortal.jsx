import { Component } from 'preact';
import { useEffect,useState } from 'preact/hooks';
import { LayoutDashboard, Factory, ChartColumn, Settings2, UsersRound, ShieldCheck, LogOut, ChevronRight, CircleUserRound, Pencil, MoreVertical, Trash2, ClipboardCheck, Plus, RefreshCw, Sun, Moon, X, AlertCircle, HardDrive, Search, Copy, Bell, Wifi, WifiOff, LogIn } from 'lucide-preact';
import {allowedPage} from './webConfig.js';
import AdminDashboard from './AdminDashboard.jsx';
import AdminReports from './AdminReports.jsx';
import {useLiveFleet,adminListUsers,adminRequestUser,adminListApprovals,adminDecideApproval,adminDeleteUser,adminListActivity,getMyProfile,updateMyProfile,adminSetUserActive,createPlant,createMachine,rotateMachineKey} from './liveApi.js';

class DashboardRecovery extends Component {
  constructor(props){super(props);this.state={error:null};}
  static getDerivedStateFromError(error){return {error};}
  componentDidCatch(error){console.error('Dashboard render error',error);}
  render({children},{error}){
    return error?<section class="admin-panel" role="alert"><h3>Dashboard couldn't load</h3><button type="button" class="admin-action" onClick={()=>this.setState({error:null})}>Try again</button></section>:children;
  }
}
const MENU=[
{id:'dashboard',label:'Dashboard',icon:LayoutDashboard},
{id:'plants',label:'Plants',icon:Factory},
{id:'reports',label:'Reports',icon:ChartColumn},
{id:'settings',label:'Settings',icon:Settings2},
];
const EXTRA=[{id:'alerts',label:'Alerts',icon:Bell},{id:'registry',label:'Plants & machines',icon:Factory},{id:'users',label:'Users',icon:UsersRound}];
const PAGE_TITLES=Object.fromEntries([...MENU,...EXTRA].map(x=>[x.id,x.label]));
const forms={plant:{id:'',name:'',client:'',district:'',logo:'default'},machine:{plantId:'',id:'',name:'',type:'',camera_id:'',source:'plc'}};
const changeField=(set,key)=>e=>set(s=>({...s,[key]:e.currentTarget.value}));

function Registry({plants,connected,createRequest,preview=false}){
  const [mode,setMode]=useState(createRequest?.mode||'');
  const [query,setQuery]=useState('');
  const [copied,setCopied]=useState(false);
  const [plant,setPlant]=useState(forms.plant);
  const [machine,setMachine]=useState({...forms.machine,plantId:plants[0]?.id||''});
  const [secret,setSecret]=useState(null);
  const [notice,setNotice]=useState(null);
  const [busy,setBusy]=useState(false);
  useEffect(()=>{if(createRequest?.mode){setMode(createRequest.mode);setSecret(null);if(createRequest.mode==='machine')setMachine(s=>({...s,plantId:s.plantId||plants[0]?.id||''}));}},[createRequest]);
  useEffect(()=>{if(mode==='machine'&&!plants.some(p=>p.id===machine.plantId))setMachine(s=>({...s,plantId:plants[0]?.id||''}));},[mode,plants.map(p=>p.id).join('|')]);
  useEffect(()=>setCopied(false),[secret]);
  const config=secret?'PLANT_ID='+secret.plant_id+'\nMACHINE_ID='+secret.machine_id+'\nMACHINE_INGEST_KEY='+secret.ingest_key:'';
  const filtered=plants.filter(p=>[p.name,p.client,p.id,p.district,...p.machines.flatMap(m=>[m.name,m.id,m.type])].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
  const task=async fn=>{
    if(preview||!connected||busy)return;setBusy(true);setNotice(null);
    try{await fn();}catch(e){setNotice({ok:false,message:e.message});}finally{setBusy(false);}
  };
  const addPlant=e=>{e.preventDefault();task(async()=>{await createPlant(plant);setPlant(forms.plant);setMode('');setNotice({ok:true,message:'Plant registered. Add its actual machines next.'});});};
  const addMachine=e=>{e.preventDefault();task(async()=>{
    const {plantId,camera_id,...body}=machine;
    const r=await createMachine(plantId,{...body,camera_id:camera_id||null});
    setSecret(r);setMachine(forms.machine);setMode('');setNotice({ok:true,message:'Machine registered. Copy its gateway configuration now.'});
  });};
  const rotate=(pid,mid)=>{if(!window.confirm('Rotate this gateway key? The previous key will stop working.'))return;
    task(async()=>{setSecret(await rotateMachineKey(pid,mid));setNotice({ok:true,message:'Gateway key rotated.'});});
  };
  const input=(obj,set,key,label,placeholder,required=true)=><label>{label}<input required={required} value={obj[key]} placeholder={placeholder} maxLength={key==='id'||key==='camera_id'?64:100} pattern={key==='id'||key==='camera_id'?'[A-Za-z0-9][A-Za-z0-9_\\-]*':undefined} onInput={changeField(set,key)}/></label>;
  return <section class="admin-panel">
    <div class="admin-panel-heading"><h3>Register plants & machines</h3><Factory size={20}/></div>
    <div class="admin-form-actions"><button type="button" class="admin-action" disabled={(!connected&&!preview)||busy} onClick={()=>{setMode(mode==='plant'?'':'plant');setSecret(null);}}><Plus size={16}/> Add plant</button><button type="button" class="admin-outline" disabled={(!connected&&!preview)||busy||(!plants.length&&!preview)} onClick={()=>{setMode(mode==='machine'?'':'machine');setSecret(null);setMachine({...forms.machine,plantId:plants[0]?.id||''});}}><Plus size={16}/> Add machine</button></div>
    {mode==='plant'&&<form class="admin-user-form" onSubmit={addPlant}>
      {input(plant,setPlant,'id','Plant ID','plant-001')}{input(plant,setPlant,'name','Plant name','Registered plant')}{input(plant,setPlant,'client','Client / company','Company name')}{input(plant,setPlant,'district','District','District',false)}
      <label>Company logo<select value={plant.logo} onChange={changeField(setPlant,'logo')}><option value="default">Nithil / default</option><option value="kannan">Kannan Blue Metals</option><option value="nesans">NESANS</option><option value="pithal">PITHAL</option><option value="rmx">RMX</option></select></label>
      <div class="admin-form-actions"><button type="button" class="admin-outline" onClick={()=>setMode('')}>Cancel</button><button class="admin-action" disabled={busy||!connected}>Save plant</button></div>
    </form>}
    {mode==='machine'&&<form class="admin-user-form" onSubmit={addMachine}>
      <label>Plant<select required value={machine.plantId} onChange={changeField(setMachine,'plantId')}><option value="">Choose a registered plant</option>{plants.map(p=><option key={p.id} value={p.id}>{p.name} · {p.client}</option>)}</select></label>
      {input(machine,setMachine,'id','Machine ID','crusher-01')}{input(machine,setMachine,'name','Machine name','Jaw Crusher 01')}{input(machine,setMachine,'type','Machine type','Primary crusher')}{input(machine,setMachine,'camera_id','Camera ID (optional)','CAM-01',false)}
      <label>Gateway source<select value={machine.source} onChange={changeField(setMachine,'source')}><option value="plc">Direct Modbus PLC / AI</option><option value="api">Existing factory software API</option></select></label>
      <div class="admin-form-actions"><button type="button" class="admin-outline" onClick={()=>setMode('')}>Cancel</button><button class="admin-action" disabled={busy||!connected||!machine.plantId}>Save machine</button></div>
    </form>}
    {notice&&<p class={notice.ok?'admin-success':'admin-error'} role="status">{notice.message}</p>}
    {secret&&<div class="admin-gateway-secret"><strong>Gateway key — shown once</strong><p>Copy privately to this machine's plant PC .env. Do not share or commit it.</p>
      <textarea aria-label="Gateway configuration" readOnly rows="4" value={config}/>
      <div class="admin-form-actions"><button class="admin-outline" type="button" onClick={async()=>{try{await navigator.clipboard.writeText(config);setCopied(true);}catch{setNotice({ok:false,message:"Copy the key manually from the text box."});}}}><Copy size={15}/>{copied?"Copied":"Copy configuration"}</button><button class="admin-outline" type="button" onClick={()=>setSecret(null)}>Hide key</button></div>
    </div>}
    <div class="web-list-heading"><h3>Registered plants <small>({plants.length})</small></h3><label class="web-search"><Search size={17}/><input aria-label="Search registered plants" placeholder="Search plants or machines" value={query} onInput={e=>setQuery(e.currentTarget.value)}/></label></div>
    {!filtered.length&&<p class="web-empty">{plants.length?"No matching plants.":"No plants loaded. Sign in to view or register live plants."}</p>}
    {filtered.map(p=><div key={p.id} class="admin-registry-row"><strong>{p.name} · {p.client}</strong><small>{p.id} · {p.district||'District not set'}</small>
      {p.machines.map(m=><div key={m.id} class="admin-registry-machine"><HardDrive size={17}/><div><b>{m.name}</b><small>{m.id} · {m.source} · {m.online?'Receiving data':'Offline'}</small></div><button type="button" class="admin-small-btn" disabled={busy||!connected} onClick={()=>rotate(p.id,m.id)}>Rotate key</button></div>)}
      {!p.machines.length&&<small>No registered machines</small>}
    </div>)}
  </section>;
}
function UsersPanel({account,fleet,createRequest,preview=false}){
  const [expanded,setExpanded]=useState(Boolean(createRequest));
  const [name,setName]=useState('');
  const [password,setPassword]=useState('');
  const [role,setRole]=useState('operator');
  const [staffPlant,setStaffPlant]=useState('');
  const [users,setUsers]=useState([]);
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState(null);
  const [loading,setLoading]=useState(false);
  const [query,setQuery]=useState('');
  const [roleFilter,setRoleFilter]=useState('all');
  const [activeFilter,setActiveFilter]=useState('all');
  const [menuUser,setMenuUser]=useState('');
  const [deleteConfirm,setDeleteConfirm]=useState('');
  const [approvalsOpen,setApprovalsOpen]=useState(false);
  const [approvals,setApprovals]=useState([]);
  const [approvalsError,setApprovalsError]=useState('');
  const [approvalBusy,setApprovalBusy]=useState('');
  const [activityOpen,setActivityOpen]=useState(false);
  const [activity,setActivity]=useState([]);
  const [activityError,setActivityError]=useState('');
  const filtered=users.filter(u=>u.username.toLowerCase().includes(query.trim().toLowerCase())&&(roleFilter==='all'||u.role===roleFilter)&&(activeFilter==='all'||u.active===(activeFilter==='active')));
  const loadUsers=async()=>{if(preview)return;setLoading(true);
    try{const r=await adminListUsers();setUsers(r.users||[]);}catch(e){setNotice({ok:false,message:e.message});}finally{setLoading(false);}};
  useEffect(()=>{if(fleet.connected)loadUsers();},[fleet.connected]);
  useEffect(()=>{if(createRequest)setExpanded(true);},[createRequest]);
  const create=async e=>{e.preventDefault();if(preview||!fleet.connected||busy)return;setBusy(true);setNotice(null);
    try{await adminRequestUser({username:name.trim(),password,role,plant_id:role==='operator'?staffPlant:null});
      setName('');setPassword('');setExpanded(false);setNotice({ok:true,message:'Account submitted for approval.'});await loadUsers();await loadApprovals();
    }catch(e){setNotice({ok:false,message:e.message});}finally{setBusy(false);}
  };
  const toggle=async u=>{if(preview||!fleet.connected||busy)return;if(!window.confirm((u.active?"Disable ":"Enable ")+u.username+"?"))return;setBusy(true);setNotice(null);
    try{await adminSetUserActive(u.username,!u.active);await loadUsers();}catch(e){setNotice({ok:false,message:e.message});}finally{setBusy(false);}
  };
  const remove=async()=>{if(preview||!fleet.connected||busy||!deleteConfirm)return;setBusy(true);setNotice(null);
    try{await adminDeleteUser(deleteConfirm);setDeleteConfirm('');setMenuUser('');setNotice({ok:true,message:'Account permanently deleted.'});await loadUsers();await loadActivity();}
    catch(e){setNotice({ok:false,message:e.message});}
    finally{setBusy(false);}
  };
  const loadApprovals=async()=>{if(preview)return;setApprovalsError('');try{const result=await adminListApprovals();setApprovals(result.approvals||[]);}catch(e){setApprovalsError(e.message);}};
  const decide=async(username,decision)=>{if(preview||!fleet.connected||approvalBusy)return;setApprovalBusy(username);setApprovalsError('');
    try{await adminDecideApproval(username,decision);await loadApprovals();await loadUsers();await loadActivity();}
    catch(e){setApprovalsError(e.message);}finally{setApprovalBusy('');}
  };
  const loadActivity=async()=>{if(preview)return;setActivityError('');try{const result=await adminListActivity();setActivity(result.events||[]);}catch(e){setActivityError(e.message);}};
  return <> <div class="admin-section-heading"><h2>User management</h2></div>
    <section class="admin-panel">
      <div class="admin-panel-heading"><h3>Employee & admin accounts</h3><button class="admin-action" type="button" disabled={!fleet.connected&&!preview} onClick={()=>{setExpanded(!expanded);setPassword('');}}><Plus size={17}/> Add user</button></div>
      {expanded&&<form class="admin-user-form" onSubmit={create}>
        <label>Username<input required minLength={3} maxLength={40} pattern="[A-Za-z][A-Za-z0-9_.\-]{2,39}" value={name} onInput={e=>setName(e.currentTarget.value)} autoComplete="off"/></label>
        <label>Password<input required type="password" minLength={12} maxLength={128} value={password} onInput={e=>setPassword(e.currentTarget.value)} autoComplete="new-password"/></label>
        <label>Access role<select value={role} onChange={e=>setRole(e.currentTarget.value)}><option value="operator">Employee / User</option><option value="admin">Administrator</option></select></label>
        {role==='operator'&&<label>Assigned plant<select required value={staffPlant} onChange={e=>setStaffPlant(e.currentTarget.value)}><option value="">Choose registered plant</option>{fleet.plants.map(p=><option value={p.id} key={p.id}>{p.name} · {p.client}</option>)}</select></label>}
        <div class="admin-form-actions"><button type="button" class="admin-outline" onClick={()=>{setExpanded(false);setPassword('');}}>Cancel</button><button class="admin-action" disabled={busy||!fleet.connected}>Create account</button></div>
      </form>}
      {notice&&<p class={notice.ok?'admin-success':'admin-error'} role="status">{notice.message}</p>}
      <div class="admin-users-header"><span>Accounts ({users.length})</span><button type="button" class="admin-link" onClick={loadUsers} disabled={loading||busy||!fleet.connected}><RefreshCw size={15}/> Refresh</button></div>
      <div class="web-user-filters"><label class="web-search"><Search size={17}/><input aria-label="Search users" placeholder="Search username" value={query} onInput={e=>setQuery(e.currentTarget.value)}/></label><select aria-label="Filter by access role" value={roleFilter} onChange={e=>setRoleFilter(e.currentTarget.value)}><option value="all">All roles</option><option value="admin">Administrators</option><option value="operator">Employees</option></select><select aria-label="Filter by status" value={activeFilter} onChange={e=>setActiveFilter(e.currentTarget.value)}><option value="all">All statuses</option><option value="active">Active</option><option value="disabled">Disabled</option></select></div>
      {loading?<p class="admin-muted">Loading accounts…</p>:!fleet.connected?<p class="admin-muted">Account list requires a server connection.</p>:filtered.length?<div class="admin-users-list">{filtered.map(u=><div class="admin-user-row" key={u.username}>
        <div class="admin-user-avatar"><UsersRound size={18}/></div><div class="admin-user-meta"><b>{u.username}</b><span>{u.role==='admin'?'Administrator · All plants':'Employee · '+(fleet.plants.find(p=>p.id===u.plant_id)?.name||u.plant_id)}</span></div><span class={'admin-user-status '+(u.active?'on':'off')}>{u.active?'Active':'Disabled'}</span>
        {u.managed&&u.username!==account.username?<div class="web-admin-user-actions">
          <button type="button" class="admin-small-btn" disabled={busy||!fleet.connected} onClick={()=>toggle(u)}>{u.active?'Disable':'Enable'}</button>
          <button type="button" class="admin-outline web-user-more" disabled={busy||!fleet.connected} aria-label={'More actions for '+u.username} aria-expanded={menuUser===u.username} onClick={()=>setMenuUser(current=>current===u.username?'':u.username)}><MoreVertical size={17}/></button>
          {menuUser===u.username&&<button type="button" class="web-danger-action" onClick={()=>{setDeleteConfirm(u.username);setMenuUser('');}}><Trash2 size={15}/> Delete permanently</button>}
        </div>:<small>{u.username===account.username?'You':'System'}</small>}
      </div>)}</div>:<p class="admin-muted">No matching accounts.</p>}
    </section>
    {deleteConfirm&&!preview&&<div class="web-confirm-backdrop" onClick={()=>setDeleteConfirm('')}><section class="admin-panel web-confirm-dialog" role="alertdialog" aria-modal="true" aria-label="Confirm permanent deletion" onClick={e=>e.stopPropagation()}><h3>Delete {deleteConfirm} permanently?</h3><p>This action revokes the account and cannot be undone.</p><div class="admin-form-actions"><button type="button" class="admin-outline" onClick={()=>setDeleteConfirm('')}>Cancel</button><button type="button" class="web-danger-action" disabled={busy} onClick={remove}>Delete account</button></div></section></div>}
    <section class="admin-panel"><div class="admin-panel-heading"><h3>Approvals</h3><button type="button" class="admin-outline" disabled={preview||!fleet.connected} aria-expanded={approvalsOpen} onClick={()=>{setApprovalsOpen(v=>!v);if(!approvalsOpen)loadApprovals();}}><ClipboardCheck size={16}/> {approvalsOpen?'Hide':'View'} requests</button></div>
    {approvalsOpen&&<>{approvalsError&&<p class="admin-error" role="alert">{approvalsError}</p>}<div class="web-admin-records">{approvals.length?approvals.map(req=><div key={req.username} class="web-admin-record"><div><strong>{req.username}</strong><span>Pending · {req.role} · Requested by {req.requested_by||'admin'}</span></div><div class="web-admin-user-actions"><button type="button" class="admin-small-btn" disabled={!!approvalBusy||preview} onClick={()=>decide(req.username,'approved')}>Approve</button><button type="button" class="admin-outline" disabled={!!approvalBusy||preview} onClick={()=>decide(req.username,'rejected')}>Reject</button></div></div>):!approvalsError&&<p class="admin-muted">No pending requests.</p>}</div></>}
    </section>
    <section class="admin-panel"><div class="admin-panel-heading"><h3>Approval & admin history</h3><button type="button" class="admin-outline" disabled={preview||!fleet.connected} aria-expanded={activityOpen} onClick={()=>{setActivityOpen(v=>!v);if(!activityOpen)loadActivity();}}>{activityOpen?'Hide':'View'} history</button></div>
    {activityOpen&&<>{activityError&&<p class="admin-error" role="alert">{activityError}</p>}<div class="web-admin-records">{activity.length?activity.map(event=><div class="web-admin-record" key={event.id}><div><strong>{event.action}</strong><span>{event.target} · {event.actor} · {event.timestamp?new Date(event.timestamp).toLocaleString('en-IN'):'Time unavailable'}</span></div></div>):!activityError&&<p class="admin-muted">No recorded activity.</p>}</div></>}
    </section>
  </>;
}
function SettingsPanel({account,preview=false}){
  const [theme,setTheme]=useState(()=>document.documentElement.dataset.theme==='dark'?'dark':'light');
  const chooseTheme=value=>{setTheme(value);document.documentElement.dataset.theme=value;try{localStorage.setItem('theme',value);}catch{}};
  return <><div class="admin-section-heading"><h2>Settings</h2></div>
    <section class="admin-panel"><div class="admin-panel-heading"><h3>Account</h3><ShieldCheck size={20}/></div><div class="admin-detail-list"><div><span>Username</span><b>{preview?'Not signed in':account.username}</b></div><div><span>Access role</span><b>{preview?'UI preview':account.role==='admin'?'Administrator':'Operator'}</b></div>{account?.plant_id&&<div><span>Assigned plant ID</span><b>{account.plant_id}</b></div>}</div></section>
    <section class="admin-panel admin-appearance-panel"><div class="admin-panel-heading"><h3>Appearance</h3><Sun size={19}/></div>
      <div class="admin-theme-options" role="group" aria-label="Application appearance">
      <button type="button" class={theme==='light'?'selected':''} aria-pressed={theme==='light'} onClick={()=>chooseTheme('light')}><Sun size={19}/> Light mode</button>
      <button type="button" class={theme==='dark'?'selected':''} aria-pressed={theme==='dark'} onClick={()=>chooseTheme('dark')}><Moon size={19}/> Dark mode</button></div></section>
    <section class="admin-panel"><div class="admin-panel-heading"><h3>Website build</h3></div><p class="admin-muted">{__JAWAI_BUILD_REVISION__}</p></section>
  </>;
}
export default function AdminPortal({account,onLogout,onSignIn,preview=false}){
  const {fleet,error}=useLiveFleet(!preview);
  // Preview exposes the management layout, not an authenticated role.
  const navigationRole=preview?'admin':account.role;
  const canManage=navigationRole==='admin';
  const [active,setActive]=useState(()=>allowedPage(location.hash.slice(1),navigationRole));
  const [quickOpen,setQuickOpen]=useState(false);
  const [profile,setProfile]=useState(false);
  const [profileEdit,setProfileEdit]=useState(false);
  const [profileData,setProfileData]=useState({name:'',email:'',phone:'',designation:''});
  const [profileBusy,setProfileBusy]=useState(false);
  const [profileError,setProfileError]=useState('');
  const openProfile=async()=>{if(profile){setProfile(false);setProfileEdit(false);return;}setProfile(true);setProfileError('');
    if(preview)return;
    try{const info=await getMyProfile();setProfileData({name:info.name||'',email:info.email||'',phone:info.phone||'',designation:info.designation||''});}
    catch(e){setProfileError(e.message);}
  };
  const saveProfile=async e=>{e.preventDefault();if(preview)return;setProfileBusy(true);setProfileError('');
    try{const info=await updateMyProfile(profileData);setProfileData(info.user||info);setProfileEdit(false);}
    catch(e){setProfileError(e.message);}finally{setProfileBusy(false);}
  };
  const [createRequest,setCreateRequest]=useState(null);
  const [registryRequest,setRegistryRequest]=useState(null);
  const changePage=id=>{const next=allowedPage(id,navigationRole);if(location.hash!=='#'+next)location.hash=next;setActive(next);setQuickOpen(false);setProfile(false);};
  useEffect(()=>{const change=()=>{setActive(allowedPage(location.hash.slice(1),navigationRole));setQuickOpen(false);setProfile(false);};window.addEventListener('hashchange',change);return()=>window.removeEventListener('hashchange',change);},[navigationRole]);
  const navButton=item=>{const Icon=item.icon;return <button key={item.id} type="button" class={active===item.id?'selected':''} aria-current={active===item.id?'page':undefined} onClick={()=>changePage(item.id)}><Icon size={19}/><span>{item.label}</span>{active===item.id&&<ChevronRight size={15}/>}</button>;};
  const startRegistry=mode=>{if(canManage){setRegistryRequest({mode});changePage('registry');}};

  const startAddUser=()=>{if(canManage){setCreateRequest({});changePage('users');}};
  useEffect(()=>{
    const dismiss=event=>{
      if(event.key==='Escape'){setQuickOpen(false);setProfile(false);}
    };
    window.addEventListener('keydown',dismiss);
    return ()=>window.removeEventListener('keydown',dismiss);
  },[]);
  return <div class="admin-root web-portal" data-app="jaw-ai-admin-web">
    <aside class="admin-sidebar">
      <div class="admin-brand"><img src="./logo-light.png" alt="Nithil Innovations"/><strong class="web-brand-name">Factory Live</strong></div>
      <nav class="admin-menu web-sidebar-menu" aria-label="Admin navigation"><p class="admin-menu-label">MONITORING</p>{[...MENU.slice(0,3),EXTRA[0]].map(navButton)}
      {canManage&&<><p class="admin-menu-label">ADMINISTRATION</p>{EXTRA.slice(1).map(navButton)}</>}
      <p class="admin-menu-label">PREFERENCES</p>{navButton(MENU[3])}</nav>
      <div class="admin-sidebar-bottom"><span class="admin-role"><ShieldCheck size={16}/> {preview?"UI preview":canManage?"Administrator":"Operator"}</span></div>
    </aside>
    <div class="admin-body">
      <header class="admin-topbar"><div class="web-page-title"><small>Factory Live</small><strong>{PAGE_TITLES[active]}</strong></div><div class="admin-top-title admin-logo-title web-mobile-brand"><img class="admin-header-logo on-light" src="./logo.png" alt="Nithil Innovations"/><img class="admin-header-logo on-dark" src="./logo-light.png" alt="Nithil Innovations"/></div><div class="admin-identity"><span class={"admin-online-indicator "+(fleet.connected?"":"web-disconnected")}>{fleet.connected?<Wifi size={14}/>:<WifiOff size={14}/>} {preview?"UI preview":fleet.connected?"Server connected":"Disconnected"}</span><span class="admin-identity-name">{preview?"Guest":account.username}</span><button type="button" class="admin-profile-button web-editable-avatar" aria-label="Open account profile" aria-expanded={profile} onClick={openProfile}><CircleUserRound size={28}/><span class="web-avatar-pencil" aria-hidden="true"><Pencil size={11}/></span></button></div></header>
      <main class="admin-main" id="main-content">
        {profile&&<section class="admin-panel web-account-profile"><div class="admin-panel-heading"><h3>My profile</h3><button type="button" class="admin-outline" aria-label="Close profile" onClick={()=>{setProfile(false);setProfileEdit(false);}}><X size={17}/></button></div>
          <p><strong>{preview?'Guest preview':account.username}</strong> · {preview?'UI preview':canManage?'Administrator':'Operator'}</p>
          {profileError&&<p class="admin-error" role="alert">{profileError}</p>}
          {!preview&&(profileEdit?<form class="admin-user-form" onSubmit={saveProfile}>
            <label>Full name<input maxLength={80} value={profileData.name||''} onInput={e=>setProfileData(x=>({...x,name:e.currentTarget.value}))}/></label>
            <label>Email<input type="email" maxLength={100} value={profileData.email||''} onInput={e=>setProfileData(x=>({...x,email:e.currentTarget.value}))}/></label>
            <label>Phone<input maxLength={25} value={profileData.phone||''} onInput={e=>setProfileData(x=>({...x,phone:e.currentTarget.value}))}/></label>
            <div class="admin-form-actions"><button type="button" class="admin-outline" onClick={()=>setProfileEdit(false)}>Cancel</button><button class="admin-action" disabled={profileBusy}>{profileBusy?'Saving…':'Save changes'}</button></div>
          </form>:<><p>{profileData.name||account.username}</p><p class="admin-muted">{profileData.email||'No email'} · {profileData.phone||'No phone'}</p><button type="button" class="admin-outline" onClick={()=>setProfileEdit(true)}><Pencil size={15}/> Edit profile</button></>)}
          <button type="button" class="admin-outline web-profile-logout" onClick={preview?onSignIn:onLogout}>{preview?<LogIn size={16}/>:<LogOut size={16}/>} {preview?'Sign in':'Sign out'}</button>
        </section>}
        {preview&&<div class="web-preview-notice" role="status"><span><strong>Temporary UI preview</strong> · No live data. Sign in to save plants, machines or users.</span><button type="button" class="admin-outline" onClick={onSignIn}><LogIn size={16}/> Sign in</button></div>}
        {error&&<p class="admin-error" role="status">{error}</p>}
        {active==='dashboard'&&<DashboardRecovery><AdminDashboard key="dashboard" data={fleet} canManage={canManage&&!preview}/></DashboardRecovery>}
        {canManage&&active==='plants'&&<div class="web-page-actions"><button class="admin-outline" onClick={()=>{setRegistryRequest(null);changePage('registry');}}>Manage plants</button><button class="admin-action" disabled={!fleet.connected&&!preview} onClick={()=>startRegistry('plant')}><Plus size={16}/> Add plant</button></div>}
        {active==='plants'&&<DashboardRecovery><AdminDashboard key="plants" view="plants" data={fleet} canManage={canManage&&!preview} onRootBack={()=>changePage('dashboard')}/></DashboardRecovery>}
        {active==='reports'&&<DashboardRecovery><AdminReports fleet={fleet} preview={preview}/></DashboardRecovery>}
        {active==='alerts'&&<DashboardRecovery><AdminDashboard key="alerts" view="alerts" data={fleet} canManage={canManage&&!preview} onRootBack={()=>changePage('dashboard')}/></DashboardRecovery>}
        {active==='settings'&&<DashboardRecovery><SettingsPanel account={account} preview={preview}/></DashboardRecovery>}
        {canManage&&active==='registry'&&<DashboardRecovery><div class="admin-section-heading"><h2>Plant management</h2></div><Registry plants={fleet.plants} connected={fleet.connected} createRequest={registryRequest} preview={preview}/></DashboardRecovery>}
        {canManage&&active==='users'&&<DashboardRecovery><UsersPanel account={account} fleet={fleet} createRequest={createRequest} preview={preview}/></DashboardRecovery>}
      </main>
    </div>
    <div class="admin-mobile-dock">
      {quickOpen && <div class="admin-quick-actions" role="group" aria-label="Quick admin actions">
        {canManage&&<button type="button" onClick={startAddUser}><UsersRound size={17}/> Create user</button>}
        {canManage&&<><button type="button" onClick={()=>startRegistry('plant')}><Plus size={17}/> Add plant</button><button type="button" onClick={()=>startRegistry('machine')}><HardDrive size={17}/> Add machine</button><button type="button" onClick={()=>{setCreateRequest(null);changePage('users');}}><UsersRound size={17}/> Manage users</button><button type="button" onClick={()=>{setRegistryRequest(null);changePage('registry');}}><Factory size={17}/> Plant management</button></>}
        <button type="button" onClick={()=>changePage('plants')}><Factory size={17}/> View plants</button>
        <button type="button" onClick={()=>changePage('reports')}><ChartColumn size={17}/> View reports</button>
        <button type="button" onClick={()=>changePage('alerts')}><AlertCircle size={17}/> View alerts</button>
      </div>}
      <nav class="admin-mobile-nav admin-floating-nav" aria-label="Admin mobile navigation" style={{'--active-slot':active==='dashboard'?0:active==='plants'?1:active==='reports'?3:4,'--nav-indicator-opacity':['alerts','registry','users'].includes(active)?0:1}}>
        <span class="admin-nav-indicator" aria-hidden="true"/>
        {MENU.slice(0,2).map(item=>{const Icon=item.icon;return <button key={item.id} type="button" class={active===item.id?'selected':''} aria-current={active===item.id?'page':undefined} onClick={()=>changePage(item.id)}><Icon size={20}/><span>{item.label}</span></button>;})}
        <button type="button" class={'admin-fab '+(quickOpen?'opened':'')} aria-expanded={quickOpen} aria-label={quickOpen?'Close quick actions':'Open admin quick actions'} onClick={()=>setQuickOpen(value=>!value)}>{quickOpen?<X size={25}/>:<Plus size={27}/>}</button>
        {MENU.slice(2).map(item=>{const Icon=item.icon;return <button key={item.id} type="button" class={active===item.id?'selected':''} aria-current={active===item.id?'page':undefined} onClick={()=>changePage(item.id)}><Icon size={20}/><span>{item.label}</span></button>;})}
      </nav>
    </div>
  </div>;
}
