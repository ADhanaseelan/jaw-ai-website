import { createContext } from 'preact';
import { useContext, useEffect, useRef, useState } from 'preact/hooks';
import { emptyPlantSelection, resolvePlantSelection, selectPlant, selectMachine, openSelectedCamera, backFromPlantSelection, filterAdminPlants } from './adminPlantNavigation.js';
import { Activity, Camera, ArrowLeft, Bell, ChevronRight, Factory, Gauge, HardDrive, LayoutGrid, ShieldCheck, Clock3, Settings2, Zap, TrendingUp, AlertTriangle, MapPin, SlidersHorizontal, Search, MapPinned } from 'lucide-preact';
import { useMachineCamera } from './liveApi.js';
import AdminPlantMap from './AdminPlantMap.jsx';
import TailwindDashboard from './TailwindDashboard.jsx';
import './admin-dashboard.css';

const FleetContext=createContext(null);
const useFleet=()=>useContext(FleetContext);
function fleetModel(data,canManage){
  const plants=data.plants;
  const allMachines=plants.flatMap(plant=>plant.machines.map(machine=>({...machine,plantId:plant.id,plantName:plant.name})));
  const count=state=>allMachines.filter(m=>m.state===state).length;
  return {data,plants,allMachines,total:allMachines.length,running:count('RUNNING'),stopped:count('STOPPED'),maintenance:count('MAINTENANCE'),unknown:count('UNKNOWN'),alerts:data.alerts,canManage,
    alertCount:data.connected?allMachines.reduce((sum,m)=>sum+(m.alertCount||0),0):null};
}
const value = (v,suffix='') => v === null || v === undefined || v === '' ? '—' : String(v)+suffix;
const stateTone = state => state === 'RUNNING' ? 'running' : state === 'STOPPED' ? 'stopped' : state === 'MAINTENANCE' ? 'maint' : 'unknown';
const stateLabel = state => state === 'RUNNING' ? 'Running' : state === 'STOPPED' ? 'Stopped' : state === 'MAINTENANCE' ? 'Maintenance' : 'Unknown';
const plantStatus=plant=>{
  if(!plant.machines.length)return 'No machines';
  if(plant.machines.every(m=>m.state==='UNKNOWN'))return 'Unknown / offline';
  if(plant.machines.every(m=>m.state==='RUNNING'))return 'All running';
  if(plant.machines.some(m=>m.state==='RUNNING'))return 'Partially active';
  if(plant.machines.some(m=>m.state==='UNKNOWN'))return 'Status incomplete';
  if(plant.machines.every(m=>m.state==='MAINTENANCE'))return 'Maintenance';
  return 'Not running';
};

// Preserve explicitly configured plant assets. For legacy default-logo records,
// resolve known client logos already bundled with this website.
const plantImageSrc=plant=>{
  const configured=typeof plant.image==='string'?plant.image.trim():'';
  if(configured&&configured!=='/logo.png'&&configured!=='logo.png')return configured;
  const key=[plant.name,plant.client].filter(Boolean).join(' ').toLowerCase();
  if(/kannan/.test(key))return '/admin-client-kannan.svg';
  if(/\b(rmc|rms|rmx|readymix)\b/.test(key))return '/admin-client-rmx.svg';
  if(/nesans/.test(key))return '/admin-client-nesans.svg';
  if(/pithal/.test(key))return '/admin-client-pithal.svg';
  return configured||'/logo.png';
};
function PlantArt({plant}) {
  return <div class="dash-site-art">
    <img class="dash-plant-image" src={plantImageSrc(plant)} alt={plant.client + ' logo'} loading="lazy"/>
  </div>;
}
function StateBadge({ state }) {
  return <span class={'dash-state-pill '+stateTone(state)}><i/>{stateLabel(state)}</span>;
}
function SectionHeading({title,sub,icon:Icon,extra}) {
  return <div class="dash-heading"><div><h2>{title}</h2><p>{sub}</p></div>{extra || (Icon && <Icon size={19}/>)}</div>;
}
function Back({children,onClick}) {
  return <button class="dash-back" type="button" onClick={onClick}><ArrowLeft size={17}/>{children}</button>;
}
function Metric({label,v,note,icon:Icon}) {
  return <article class="dash-metric">{Icon && <span class="dash-metric-icon"><Icon size={17}/></span>}<span class="dash-metric-caption">{label}</span><strong>{v}</strong>{note && <small>{note}</small>}</article>;
}
function PlantCards({openPlant,compact=false,items}) {
  const {plants,data}=useFleet();
  items=items||plants;
  return <section class={'dash-section dash-section-plants'+(compact?' dash-home-plant-section':'')}>
    <div class="fl-plants-head"><h2>Client Plants <span>{items.length} sites</span></h2><button type="button" onClick={()=>{window.location.hash='#plants';}}>View all</button></div>
    <div class={'dash-plant-grid dash-client-grid'+(compact?' dash-home-plant-grid':'')}>
      {items.map((plant,index)=>{
        const assigned=plant.assignedUsers;
        const active=plant.machines.filter(m=>m.state==='RUNNING').length;
        const offline=plant.machines.filter(m=>m.state==='UNKNOWN').length;
        const plantAlerts=data.connected?plant.machines.reduce((n,m)=>n+(m.alertCount||0),0):null;
        return <button type="button" class="dash-plant-tile dash-client-plant-tile" key={plant.id} onClick={()=>openPlant(plant.id)} aria-label={'View '+plant.name+' for '+plant.client}>
          {compact?<div class="fl-plant-visual"><img src={plantImageSrc(plant)} alt={plant.name+" registered plant image"} loading="lazy" onError={e=>{if(e.currentTarget.dataset.fallback)return;e.currentTarget.dataset.fallback="true";e.currentTarget.src="/quarry-header.svg";}}/><span class={'fl-plant-connection '+(active?'is-active':'is-offline')}><i/>{active?'Active':offline===plant.machines.length?'Offline':'Not running'}</span></div>:<PlantArt plant={plant}/>} 
          <div class="dash-plant-content">
            <span class="dash-client-label">{plant.client}</span>
            <h3>{plant.name}</h3>
            <p class="dash-client-location">{plant.district ? plant.district+", TN" : "District not assigned"}</p>
            <div class="dash-client-metrics">
              <span class="fl-plant-metric"><small>Machines</small><b>{offline} offline</b></span>
              {compact?<><span class="fl-plant-metric"><small>Production</small><b>No data</b></span><span class="fl-plant-metric"><small>Power</small><b>No data</b></span></>:assigned!=null&&<span><ShieldCheck size={12}/>{assigned} users</span>}
            </div>
            <div class="dash-client-footer">
              <span class={'dash-plant-state '+(plantStatus(plant)==='All running'?'running':plantStatus(plant)==='Partially active'?'partial':plantStatus(plant)==='Not running'?'stopped':'unknown')}><span class="dash-plant-status-dot"/>{plantStatus(plant)}</span>
              <span class="dash-client-alerts"><Bell size={12}/>{value(plantAlerts)} alerts</span>
            </div>
          </div>
          </button>;
      })}
    </div>
    {items.length===0 && <p class="dash-filter-empty">{plants.length?"No plants match your filters.":"No registered plants. Ask an administrator to add a plant."}</p>}
  </section>;
}
function PlantsDirectory({openPlant,districtFilter,setDistrictFilter,machineFilter,setMachineFilter,plantSearch,setPlantSearch,mapInfoOpen,setMapInfoOpen}) {
  const {plants,canManage}=useFleet();
  const [filtersOpen,setFiltersOpen]=useState(false);
  const districts=[...new Set(plants.map(p=>p.district).filter(Boolean))].sort();
  const types=[...new Set(plants.flatMap(p=>p.machines.map(m=>m.type)))].sort();
  const filtered=filterAdminPlants(plants,{district:districtFilter,machineType:machineFilter,search:plantSearch});
  const activeCount=Number(districtFilter!=='all')+Number(machineFilter!=='all')+Number(Boolean(plantSearch.trim()));
  const reset=()=>{setDistrictFilter('all');setMachineFilter('all');setPlantSearch('');};
  return <>
    <div class="dash-directory-top">
      <div class="dash-directory-heading"><span>CLIENT DIRECTORY</span><h1>Client plants</h1></div>
      <button type="button" class="dash-filter-toggle" aria-label="Toggle plant filters"
        aria-expanded={filtersOpen} aria-controls="plant-filter-controls" onClick={()=>{if(filtersOpen)setMapInfoOpen(false);setFiltersOpen(open=>!open);}}>
        <SlidersHorizontal size={17}/> Filters{activeCount>0&&<span class="dash-filter-count">{activeCount}</span>}
      </button>
    </div>
    {filtersOpen && <section id="plant-filter-controls" class="dash-section dash-plant-filters" aria-label="Plant filters">
      <div class="dash-plant-filter-head">
        <h2><SlidersHorizontal size={18}/> Filter plants</h2>
        <button type="button" onClick={reset}>Reset</button>
      </div>
      <div class="dash-plant-search-row">
        <label class="dash-plant-search">
          <Search size={17}/><input type="search" value={plantSearch} onInput={e=>setPlantSearch(e.currentTarget.value)}
            placeholder="Search plants" aria-label="Search plants"/>
        </label>
        <button type="button" class="dash-plant-map-toggle" onClick={()=>setMapInfoOpen(!mapInfoOpen)}
          aria-label="GPS map" title="GPS map" aria-expanded={mapInfoOpen} aria-controls="plant-map-info">
          <MapPinned size={17}/> GPS map
        </button>
      </div>
      <div class="dash-plant-filter-fields">
        <label><span><MapPin size={14}/> Location / District</span>
          <select aria-label="Location / District" value={districtFilter} onChange={e=>setDistrictFilter(e.currentTarget.value)}>
            <option value="all">All districts</option>
            {districts.map(d=><option key={d} value={d}>{d}</option>)}
          </select>
        </label>
        <label><span><Gauge size={14}/> Machine type</span>
          <select aria-label="Machine type" value={machineFilter} onChange={e=>setMachineFilter(e.currentTarget.value)}>
            <option value="all">All machine types</option>
            {types.map(t=><option key={t} value={t}>{t}</option>)}
          </select>
        </label>
      </div>
      <div class="dash-plant-filter-bottom">
        <span>{filtered.length} of {plants.length} plants</span>
      </div>
      {mapInfoOpen && <AdminPlantMap plants={filtered} allPlants={plants} openPlant={openPlant} canManage={canManage}/>}
    </section>}
    {!filtersOpen&&activeCount>0&&<div class="dash-filter-summary" role="status"><span>{filtered.length} of {plants.length} plants match</span><button type="button" onClick={reset}>Clear filters</button></div>}
    <PlantCards openPlant={openPlant} compact items={filtered}/>
  </>;
}
function Overview({openMachine}) {
  const {plants,allMachines}=useFleet();
  return <section class="dash-section dash-machines-catalog">
    <SectionHeading title="Machine overview" icon={Activity} extra={<span class="dash-count">{allMachines.length} MACHINES</span>}/>
    <div class="dash-machine-card-grid">
      {plants.flatMap(plant=>plant.machines.map(machine=><button
        type="button"
        class="dash-machine-feature-card"
        key={plant.id+"/"+machine.id}
        onClick={()=>openMachine(plant.id,machine.id)}
        aria-label={'Open '+machine.name+' at '+plant.name}
      >
        <div class="dash-machine-feature-media">
          <img src={plantImageSrc(plant)} alt={plant.client+' logo'} loading="lazy"/>
          <span class={'dash-machine-feature-status '+stateTone(machine.state)}><span/>{stateLabel(machine.state)}</span>
        </div>
        <div class="dash-machine-feature-body">
          <span class="dash-machine-feature-eyebrow"><Factory size={13}/>{plant.name} · {plant.client}</span>
          <h3>{machine.name}</h3>
          <p>{machine.type}</p>
          <div class="dash-machine-feature-foot">
            <span><Clock3 size={14}/> Runtime {value(machine.runtime)}</span>
            <span class="dash-machine-feature-view">Details <ChevronRight size={16}/></span>
          </div>
        </div>
      </button>))}
    </div>
  </section>;
}
function Alerts({openMachine,limit=6,plantId=null,machineId=null}) {
  const {plants,alerts,data}=useFleet();
  const filtered=alerts.filter(a=>(!plantId || a.plantId===plantId)&&(!machineId || a.machineId===machineId)).slice(0,limit);
  return <section class="dash-section">
    <SectionHeading title={machineId ? 'Machine alerts' : 'Latest alerts'} sub={machineId ? 'Events for selected machine' : 'Today’s recent reported alerts'} icon={Bell}/>
    {filtered.length ? <div class="dash-alert-list">{filtered.map(a=>{const plant=plants.find(p=>p.id===a.plantId);return <button class="dash-alert-entry" type="button" key={a.id} onClick={()=>openMachine(a.plantId,a.machineId)}>
      <span class={'dash-alert-icon '+a.severity.toLowerCase()}><AlertTriangle size={17}/></span>
      <span class="dash-alert-content"><strong>{a.text}</strong><small>{plant?.name} · {plant?.machines.find(m=>m.id===a.machineId)?.name || 'Machine'} · {a.severity}</small></span><time>{a.time}</time><ChevronRight size={15}/>
    </button>})}</div> : <div class="dash-empty">{data.connected?"No reported alerts.":"Alerts unavailable while offline."}</div>}
  </section>;
}
function PerformanceGraph() {
  const {data}=useFleet();
  const [period,setPeriod]=useState('day');
  const [visible,setVisible]=useState({production:true,runtime:true});
  const periodData=data.performance?.[period]||{labels:[],production:[],runtime:[]};
  const last=key=>[...(periodData[key]||[])].reverse().find(Number.isFinite);
  const seriesKeys=['production','runtime'].filter(key=>visible[key]);
  const max=key=>Math.max(1,...(periodData[key]||[]).filter(Number.isFinite));
  const xAt=i=>41+i*380/Math.max(1,(periodData.labels||[]).length-1);
  const plot=key=>{
    const points=(periodData[key]||[]).map((v,i)=>Number.isFinite(v)?{x:xAt(i),y:177-v/max(key)*140,v,i}:null);
    let line='',areaSegments=[],segment=[];
    for(const p of points){
      if(p){line+=(line&&!line.endsWith('Z')&&segment.length?' L':' M')+p.x.toFixed(1)+' '+p.y.toFixed(1);segment.push(p);}
      else if(segment.length){areaSegments.push(segment);segment=[];}
    }
    if(segment.length)areaSegments.push(segment);
    return {key,points:points.filter(Boolean),line,areas:areaSegments.filter(seg=>seg.length>1).map(seg=>'M'+seg[0].x.toFixed(1)+' 177 L'+seg.map(p=>p.x.toFixed(1)+' '+p.y.toFixed(1)).join(' L')+' L'+seg[seg.length-1].x.toFixed(1)+' 177 Z')};
  };
  const series=seriesKeys.map(plot);
  const hasData=series.some(item=>item.points.length>0);
  const toggle=key=>setVisible(v=>({...v,[key]:!v[key]}));
  return <section class="dash-section dash-performance">
    <div class="dash-performance-heading">
      <SectionHeading title="Performance Overview"/>
      <div class="dash-chart-period" role="group" aria-label="Graph date range">
        <button type="button" class={period==='day'?'active':''} aria-pressed={period==='day'} onClick={()=>setPeriod('day')}>Today</button>
        <button type="button" class={period==='week'?'active':''} aria-pressed={period==='week'} onClick={()=>setPeriod('week')}>Week</button>
        <button type="button" disabled title="Monthly history is not supplied by the live API">Month</button>
      </div>
    </div>
    <div class="fl-series-controls">
      {['production','runtime'].map(key=><label key={key} class={'fl-series-option '+key}>
        <input type="checkbox" checked={visible[key]} onChange={()=>toggle(key)}/>
        <span>{key==='production'?'Production':'Runtime'}</span>
        <strong>{value(last(key)==null?null:Math.round(last(key)*100)/100,key==='production'?' t':' h')}</strong>
      </label>)}
    </div>
    <div class="dash-graph-frame" key={period}>
      {!hasData?<div class="dash-empty">{seriesKeys.length?'No data yet for the selected period.':'Select Production or Runtime to view the chart.'}</div>:<svg class="dash-graph-svg" viewBox="0 0 455 216" role="img" aria-label={'Measured '+seriesKeys.join(' and ')+' values over '+period} preserveAspectRatio="none">
        <defs>
          <linearGradient id="fl-line" x1="0%" y1="100%" x2="100%" y2="0%"><stop offset="0%" stop-color="var(--fl-chart-start)"/><stop offset="100%" stop-color="var(--fl-chart-end)"/></linearGradient>
          <linearGradient id="fl-area" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="var(--fl-chart-end)" stop-opacity=".34"/><stop offset="100%" stop-color="var(--fl-chart-start)" stop-opacity=".015"/></linearGradient>
        </defs>
        {[37,72,107,142,177].map((y,i)=><g key={i}><line x1="41" x2="425" y1={y} y2={y} class="fl-chart-grid"/><text x="3" y={y+4} fill="currentColor" fontSize="12" opacity=".68">{100-i*25}%</text></g>)}
        {series.map(({key,line,areas,points})=><g key={key}>
          {areas.map((path,i)=><path key={i} d={path} fill={key==='runtime'?'var(--fl-chart-end)':'var(--fl-warning)'} opacity={key==='runtime'?.16:.12}/>)}
          <path d={line} stroke={key==='runtime'?'var(--fl-chart-end)':'var(--fl-warning)'} strokeWidth="3.7" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
          {points.map(p=><circle key={p.i} cx={p.x} cy={p.y} r="4" fill={key==='runtime'?'var(--fl-chart-end)':'var(--fl-warning)'} stroke="var(--fl-surface)" strokeWidth="2.6"/>)}
        </g>)}
        {(periodData.labels||[]).map((v,i)=>(period==='week'||i%3===0||i===periodData.labels.length-1)&&<text key={i} x={xAt(i)} y="206" fill="currentColor" textAnchor="middle" fontSize="11" opacity=".75">{v}</text>)}
      </svg>}
    </div>
    <small class="dash-performance-caption">{period==='day'?'Hourly cumulative measurements':'Daily totals for the last 7 days'} · Only measured data is shown; missing readings are not interpolated.</small>
  </section>;
}
function Home({openPlant,onNavigate,onStatusClick}) {
  const {plants,total,running,stopped,maintenance,unknown,alertCount,data}=useFleet();
  const runtimeSeries=data.performance?.day?.runtime||[];
  const lastRuntime=[...runtimeSeries].reverse().find(v=>Number.isFinite(Number(v))&&v!==null&&v!=='');
  const runtimeToday=lastRuntime===undefined?'—':(Math.round(Number(lastRuntime)*100)/100).toFixed(2)+' h';
  const denominator=Math.max(1,total);
  const groups=[
    {name:'Running',state:'RUNNING',count:running,color:'running'},
    {name:'Stopped',state:'STOPPED',count:stopped,color:'stopped'},
    {name:'Maintenance',state:'MAINTENANCE',count:maintenance,color:'maintenance'},
    {name:'Unknown / offline',state:'UNKNOWN',count:unknown,color:'unknown'}
  ];
  return <>
    <div class="jaw-workspace-intro"><div><span class="jaw-eyebrow">FACTORY LIVE / OVERVIEW</span><h1>Welcome back <span aria-hidden="true">👋</span></h1><p>Here is what is happening across your plants today.</p></div><button type="button" class="jaw-intro-action" onClick={()=>onNavigate("plants")}><Factory size={17}/> View plants</button></div>
    <div class="dash-kpis dash-kpis-refined">
      <button type="button" class="dash-kpi-action" onClick={()=>onNavigate('plants')} aria-label="View all plant details">
        <span class="dash-kpi-icon violet"><Factory size={23}/></span><span class="dash-kpi-head"><span>Total Plants</span></span><b>{plants.length}</b>
      </button>
      <button type="button" class="dash-kpi-action" onClick={()=>onNavigate('running')} aria-label="View running machines">
        <span class="dash-kpi-icon mint"><Activity size={23}/></span><span class="dash-kpi-head"><span>Running Machines</span></span><b>{running}<em> / {total}</em></b>
      </button>
      <button type="button" class="dash-kpi-action" onClick={()=>onNavigate('alerts')} aria-label="View recent alerts">
        <span class="dash-kpi-icon amber"><AlertTriangle size={23}/></span><span class="dash-kpi-head"><span>Active Alerts</span></span><b>{value(alertCount)}</b>
      </button>
      <div class="dash-kpi-action dash-kpi-runtime" aria-label="Today measured machine runtime"><span class="dash-kpi-icon blue"><Clock3 size={23}/></span><span class="dash-kpi-head"><span>Runtime (Today)</span></span><b>{runtimeToday}</b></div>
    </div>
    <section class="dash-section dash-chart-card">
      <SectionHeading title="Machine Operating Status"/>
      <div class="dash-status-chart">
        <div class="dash-chart-ring dash-chart-ring-animated" role="img" aria-label={running+' running, '+stopped+' stopped, '+maintenance+' maintenance, '+unknown+' unknown out of '+total+' machines'}
          style={{background:`conic-gradient(${Array.from({length:total},(_,i)=>{const state=[...Array(running).fill('var(--fl-success)'),...Array(stopped).fill('var(--fl-danger)'),...Array(maintenance).fill('var(--fl-warning)'),...Array(unknown).fill('var(--fl-offline)')][i];return `${state} ${i/denominator*100}% ${(i+1)/denominator*100-.45}%, transparent ${(i+1)/denominator*100-.45}% ${(i+1)/denominator*100}%`}).join(',')||'var(--fl-offline) 0% 100%'})`}}>
          <div class="dash-chart-center"><strong>{total}</strong><span>Machines</span></div>
        </div>
        <div class="dash-chart-stats">
          {groups.map(group=><button type="button" class="dash-chart-stat dash-status-trigger" key={group.state}
            onClick={()=>onStatusClick(group.state)} aria-label={'Show '+group.name.toLowerCase()+' machines'}>
            <span class={'dash-chart-dot '+group.color}/>
            <span>{group.name}</span><strong>{group.count}</strong><small>{Math.round(group.count/denominator*100)}%</small>
          </button>)}
        </div>
      </div>
      {total>0&&unknown===total&&<div class="fl-offline-banner"><span>No machine is sending its status.</span><button type="button" onClick={()=>onNavigate('plants')}>Check machines</button></div>}
    </section>
    <PerformanceGraph/>
    <PlantCards openPlant={openPlant} compact/>
  </>;
}
function RunningMachines({openMachine,onBack}) {
  const {running,allMachines}=useFleet();
  return <>
    <Back onClick={onBack}>Dashboard</Back>
    <div class="dash-directory-heading"><span>MACHINE STATUS</span><h1>Running machines</h1></div>
    <section class="dash-section">
      <SectionHeading title="Running equipment" icon={Activity} extra={<span class="dash-count">{running} MACHINES</span>}/>
      <div class="dash-machine-list">
        {allMachines.filter(m=>m.state==='RUNNING').map(m=><button class="dash-machine-entry" type="button" key={m.plantId+"/"+m.id} onClick={()=>openMachine(m.plantId,m.id)}>
          <span class="dash-machine-symbol"><Activity size={20}/></span>
          <span class="dash-machine-copy"><strong>{m.name}</strong><small>{m.plantName} · {m.type}</small></span>
          <StateBadge state={m.state}/><ChevronRight size={18}/>
        </button>)}
      </div>
    </section>
  </>;
}
function StatusDialog({state,onClose,openMachine}) {
  const {allMachines}=useFleet();
  const entries=allMachines.filter(m=>m.state===state);
  return <div class="dash-status-overlay" onClick={onClose}>
    <section class="dash-status-dialog" role="dialog" aria-modal="true" aria-label={stateLabel(state)+' machines'} onClick={e=>e.stopPropagation()}>
      <div class="dash-status-dialog-head">
        <div><span class="dash-eyebrow">MACHINE STATUS</span><h2>{stateLabel(state)} machines</h2><small>{entries.length} machines</small></div>
        <button type="button" class="dash-status-close" onClick={onClose} aria-label="Close status popup">×</button>
      </div>
      <div class="dash-status-machine-list">
        {entries.length ? entries.map(m=><button class="dash-status-machine" type="button" key={m.plantId+"/"+m.id} onClick={()=>openMachine(m.plantId,m.id)}>
          <div><strong>{m.name}</strong><small>{m.plantName} · {m.type}</small></div>
          <StateBadge state={m.state}/><ChevronRight size={17}/>
        </button>) : <p>No machines in this status.</p>}
      </div>
      <small class="dash-status-note">Reported telemetry; verify critical operating conditions on site.</small>
    </section>
  </div>;
}
function PlantPage({plant,onBack,openMachine,backLabel='All plants'}) {
  return <>
    <Back onClick={onBack}>{backLabel}</Back>
    <div class="dash-page-title"><h1>{plant.name}</h1></div>
    <div class="dash-plant-detail-hero"><PlantArt plant={plant}/><div><b>{plantStatus(plant)}</b><span class="dash-mini-tag">{plant.machines.some(m=>m.online)?'Receiving telemetry':'Offline / unregistered gateway'}</span></div></div>
    <section class="dash-section"><SectionHeading title="Machine list" icon={HardDrive}/>
      <div class="dash-machine-list">{plant.machines.map(m=><button class="dash-machine-entry" type="button" key={m.id} onClick={()=>openMachine(plant.id,m.id)}>
        <span class="dash-machine-symbol"><Activity size={20}/></span>
        <span class="dash-machine-copy"><strong>{m.name}</strong><small>{m.type}</small></span><StateBadge state={m.state}/><ChevronRight size={18}/>
      </button>)}</div>
    </section>
  </>;
}
function DetailRow({label,v}) {
  return <div class="dash-detail-row"><span>{label}</span><b>{v}</b></div>;
}
function MachinePage({plant,machine,onBack,onOpenCamera,openMachine}) {
  const state = stateLabel(machine.state);
  return <>
    <Back onClick={onBack}>{plant.name} / Machines</Back>
    <div class="dash-machine-booking">
      <div class="dash-machine-booking-top">
        <button type="button" class="dash-machine-logo-action" onClick={onOpenCamera} aria-label={"View "+machine.name+" camera"} title="Tap logo to view this machine camera"><img src={plantImageSrc(plant)} alt={plant.client+' logo'}/><span class="dash-camera-logo-cue" aria-hidden="true"><Camera size={13}/></span></button>
        <div class="dash-machine-booking-heading"><span>MACHINE DETAILS</span><h1>{machine.name}</h1><p>{plant.client} · {plant.name} · {machine.type}</p></div>
        <StateBadge state={machine.state}/>
      </div>
      <div class="dash-machine-booking-info">
        <DetailRow label="Operating status" v={state}/>
        <DetailRow label="Runtime" v={value(machine.runtime)}/>
        <DetailRow label="Downtime" v={value(machine.downtime)}/>
        <DetailRow label="Production today" v={value(machine.production,' tonnes')}/>
        <DetailRow label="Control mode" v={value(machine.mode)}/>
        <DetailRow label="Output frequency" v={value(machine.hz,' Hz')}/>
        <DetailRow label="Requested frequency" v={value(machine.targetHz,' Hz')}/>
        <DetailRow label="Motor current" v={value(machine.amps,' A')}/>
        <DetailRow label="Feeder state" v={value(machine.feeder)}/>
        <DetailRow label="AI confidence" v={value(machine.aiConfidence,'%')}/>
      </div>
      <div class="dash-machine-booking-foot"><span>{machine.online?"Live reported readings · Read-only":machine.lastSeen?"Offline · Last report "+new Date(machine.lastSeen).toLocaleString():"Awaiting first reading"}</span><ShieldCheck size={17}/></div>
    </div>
    <section class="dash-section">
      <SectionHeading title="Machine reports" sub="Today’s operating summary" icon={LayoutGrid}/>
      <div class="dash-report-summaries">
        <Metric label="Runtime" v={value(machine.runtime)} icon={Clock3}/>
        <Metric label="Downtime" v={value(machine.downtime)} icon={Clock3}/>
        <Metric label="Production" v={value(machine.production,' t')} icon={TrendingUp}/>
      </div>
    </section>
    <Alerts openMachine={openMachine} plantId={plant.id} machineId={machine.id}/>
  </>;
}
function MachineCameraPage({plant,machine,onBack}) {
  const frame=useMachineCamera(plant.id,machine.id);
  return <>
    <Back onClick={onBack}>{machine.name} / Details</Back>
    <section class="dash-section dash-machine-camera-page" aria-label={machine.name+' camera'}>
      <div class="dash-machine-camera-heading">
        <img src={plantImageSrc(plant)} alt={plant.client+' logo'}/>
        <div><span class="dash-eyebrow">{plant.client} · {plant.name}</span>
          <h1>{machine.name}</h1>
          <p>Machine camera</p>
        </div>
      </div>
      <div class="dash-machine-camera-identity">
        <span><Camera size={15}/> {machine.cameraId || machine.id}</span>
        <span>{plant.name} · {machine.name}</span>
      </div>
      <div class="dash-machine-camera-preview">
        {frame?<img src={frame} alt={machine.name+' live camera'}/>:<><Camera size={34}/><strong>{machine.name} — No camera signal</strong><span>Offline</span></>}
      </div>
      <p class="dash-machine-camera-note">Only this machine's authenticated camera feed is shown.</p>
    </section>
  </>;
}
export default function AdminDashboard({view='dashboard',onRootBack,data,canManage}) {
  const context=fleetModel(data,canManage);
  const {plants,alerts}=context;
  const [selection,setSelection]=useState(emptyPlantSelection);
  const [districtFilter,setDistrictFilter]=useState('all');
  const [machineFilter,setMachineFilter]=useState('all');
  const [plantSearch,setPlantSearch]=useState('');
  const [mapInfoOpen,setMapInfoOpen]=useState(false);
  const [homePanel,setHomePanel]=useState('home');
  const [statusFilter,setStatusFilter]=useState(null);
  const {plant,machine,cameraVisible}=resolvePlantSelection(plants,selection);

  // Both entry points use the same directory and preserve its filters on Back.
  const openPlant=id=>{
    setMapInfoOpen(false);
    setStatusFilter(null);
    if (view==='dashboard') setHomePanel('plants');
    setSelection(selectPlant(plants,id));
  };
  const openMachine=(pid,mid)=>{
    setMapInfoOpen(false);
    setStatusFilter(null);
    if (view==='dashboard') setHomePanel('plants');
    setSelection(selectMachine(plants,pid,mid));
  };
  const backSelection=()=>setSelection(current=>backFromPlantSelection(current));
  const navigateHome=key=>{
    setMapInfoOpen(false);
    setSelection(emptyPlantSelection());
    setStatusFilter(null);
    setHomePanel(key);
  };
  const backToHome=()=>navigateHome('home');

  const directory=()=> <PlantsDirectory openPlant={openPlant}
    districtFilter={districtFilter} setDistrictFilter={setDistrictFilter}
    machineFilter={machineFilter} setMachineFilter={setMachineFilter}
    plantSearch={plantSearch} setPlantSearch={setPlantSearch}
    mapInfoOpen={mapInfoOpen} setMapInfoOpen={setMapInfoOpen}/>;
  const directoryVisible=view==='plants'||(view==='dashboard'&&homePanel==='plants');
  const isHome=view==='dashboard'&&homePanel==='home'&&!plant;
  return <FleetContext.Provider value={context}><div class={isHome?'jaw-tw-root':'dash-root dash-v3 '+(directoryVisible?'dash-plant-directory':'')}>
    {plant && machine && cameraVisible ? <MachineCameraPage plant={plant} machine={machine} onBack={backSelection}/>
      : plant && machine ? <MachinePage plant={plant} machine={machine} onBack={backSelection} onOpenCamera={()=>setSelection(current=>openSelectedCamera(plants,current))} openMachine={openMachine}/>
      : plant ? <PlantPage plant={plant} onBack={backSelection} openMachine={openMachine} backLabel={view==='alerts'?'All alerts':'All plants'}/>
      : view==='plants' ? directory()
      : view==='alerts' ? <><div class="dash-directory-heading"><span>ALERT CENTER</span><h1>Latest alerts</h1></div><Alerts openMachine={openMachine} limit={alerts.length}/></>
      : homePanel==='plants' ? <><Back onClick={backToHome}>Dashboard</Back>{directory()}</>
      : homePanel==='running' ? <RunningMachines openMachine={openMachine} onBack={backToHome}/>
      : homePanel==='alerts' ? <><Back onClick={backToHome}>Dashboard</Back><Alerts openMachine={openMachine} limit={alerts.length}/></>
      : <TailwindDashboard data={data} plants={context.plants} allMachines={context.allMachines} running={context.running} alertCount={context.alertCount} openPlant={openPlant} onNavigate={navigateHome} onStatusClick={setStatusFilter}/>}
    {statusFilter && <StatusDialog state={statusFilter} onClose={()=>setStatusFilter(null)} openMachine={openMachine}/>}
  </div></FleetContext.Provider>;
}
