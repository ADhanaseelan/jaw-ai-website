import { useState } from 'preact/hooks';
import { Activity, AlertTriangle, ArrowRight, Bell, Clock3, Factory, Radio, WifiOff } from 'lucide-preact';

const dateLabel = value => String(value ?? '');
const show = value => value == null || value === '' ? '—' : String(value);
const imageFor = plant => {
  const custom = typeof plant.image === 'string' ? plant.image.trim() : '';
  if (custom && custom !== '/logo.png' && custom !== 'logo.png') return custom;
  const key = [plant.name, plant.client].filter(Boolean).join(' ').toLowerCase();
  if (key.includes('kannan')) return '/admin-client-kannan.svg';
  if (/\b(rmc|rms|rmx|readymix)\b/.test(key)) return '/admin-client-rmx.svg';
  if (key.includes('nesans')) return '/admin-client-nesans.svg';
  return custom || '/logo.png';
};
const findLast = list => [...(Array.isArray(list) ? list : [])].reverse().find(v => typeof v === 'number' && Number.isFinite(v));
const stateColor = { RUNNING: 'var(--jaw-good)', STOPPED: 'var(--jaw-danger)', MAINTENANCE: 'var(--jaw-warn)', UNKNOWN: 'var(--jaw-offline)' };
const surface = 'rounded-2xl border border-[var(--jaw-border)] bg-[var(--jaw-surface)]';
const focus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--jaw-accent)]';
const sectionTitle = 'text-[16px] font-semibold tracking-tight text-[var(--jaw-text)]';

function StatCard({ label, value, icon: Icon, meta, onClick, index }) {
  const contents = <>
    <div class="flex items-start justify-between gap-3">
      <div class="flex min-w-0 flex-col gap-3">
        <span class="text-xs font-medium text-[var(--jaw-muted)]">{label}</span>
        <strong class="text-[29px] leading-none tracking-tight text-[var(--jaw-text)]">{value}</strong>
      </div>
      <span class="grid size-11 shrink-0 place-items-center rounded-xl bg-[var(--jaw-accent-soft)] text-[var(--jaw-accent-ink)]"><Icon size={20} strokeWidth={1.8}/></span>
    </div>
    <div class="mt-5 flex items-center justify-between gap-3 border-t border-[var(--jaw-border)] pt-3">
      <span class="text-[11px] text-[var(--jaw-muted)]">{meta}</span>
      {onClick && <ArrowRight size={15} class="text-[var(--jaw-muted)]"/>}
    </div>
  </>;
  const cls = surface + ' jaw-tw-enter flex min-h-[144px] w-full flex-col justify-between p-5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--jaw-border-strong)] hover:shadow-[0_8px_24px_rgba(0,0,0,0.05)] ' + focus;
  return onClick
    ? <button type="button" class={cls} style={{'--jaw-delay': String(index * 65) + 'ms'}} onClick={onClick}>{contents}</button>
    : <article class={cls} style={{'--jaw-delay': String(index * 65) + 'ms'}}>{contents}</article>;
}

function MachineStatusRing({ machines, onStatusClick, onNavigate }) {
  const total = machines.length;
  const segments = ['RUNNING', 'STOPPED', 'MAINTENANCE', 'UNKNOWN'];
  const counts = segments.map(state => machines.filter(m => m.state === state).length);
  const labels = ['Running', 'Stopped', 'Maintenance', 'Unknown / offline'];
  let offset = 0;
  const gradient = [];
  for (let i = 0; i < segments.length; i++) {
    const count = counts[i];
    for (let j = 0; j < count; j++) {
      const begin = (offset / Math.max(1,total)) * 100;
      const finish = ((offset+1) / Math.max(1,total)) * 100;
      gradient.push(stateColor[segments[i]] + ' ' + begin + '% ' + Math.max(begin,finish-0.6) + '%');
      gradient.push('transparent ' + Math.max(begin,finish-0.6) + '% ' + finish + '%');
      offset++;
    }
  }
  const allUnknown = total > 0 && counts[3] === total;
  return <section class={surface + ' jaw-tw-enter flex min-w-0 flex-col gap-5 p-5 sm:p-6'} style={{'--jaw-delay':'220ms'}}>
    <div class="flex items-center justify-between">
      <h2 class={sectionTitle}>Machine operating status</h2>
      <Activity size={17} class="text-[var(--jaw-muted)]"/>
    </div>
    <div class="grid flex-1 grid-cols-1 items-center gap-7 sm:grid-cols-[minmax(130px,190px)_1fr]">
      <div class="relative mx-auto grid aspect-square w-full max-w-[176px] place-items-center">
        <div class="absolute inset-0 rounded-full" style={{background: gradient.length ? 'conic-gradient(' + gradient.join(',') + ')' : 'var(--jaw-border)'}}/>
        <div class="absolute inset-[15%] grid place-items-center rounded-full bg-[var(--jaw-surface)] text-center">
          <div class="flex flex-col"><strong class="text-4xl leading-none text-[var(--jaw-text)]">{total}</strong><span class="mt-1 text-xs text-[var(--jaw-muted)]">Machines</span></div>
        </div>
      </div>
      <div class="min-w-0">
        {segments.map((state,i) => <button type="button" key={state} onClick={() => onStatusClick(state)}
          class={'flex w-full items-center gap-3 border-b border-[var(--jaw-border)] py-3 text-left last:border-0 hover:opacity-70 ' + focus}>
          <span class="size-2.5 shrink-0 rounded-full" style={{background:stateColor[state]}}/>
          <span class="min-w-0 flex-1 text-xs text-[var(--jaw-text)]">{labels[i]}</span>
          <strong class="text-sm text-[var(--jaw-text)]">{counts[i]}</strong>
          <span class="w-11 text-right text-xs text-[var(--jaw-muted)]">{total ? Math.round(counts[i]/total*100) : 0}%</span>
        </button>)}
      </div>
    </div>
    {allUnknown && <div class="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[var(--jaw-subtle)] p-3">
      <p class="text-xs text-[var(--jaw-muted)]">No machine is sending its status.</p>
      <button type="button" onClick={()=>onNavigate('plants')} class={'rounded-lg bg-[var(--jaw-accent)] px-4 py-2.5 text-xs font-semibold text-[var(--jaw-accent-text)] transition-transform hover:scale-[1.03] ' + focus}>Check machines</button>
    </div>}
    {!total && <p class="text-sm text-[var(--jaw-muted)]">No registered machines yet.</p>}
  </section>;
}

function PerformanceChart({ performance }) {
  const [period,setPeriod] = useState('day');
  const [enabled,setEnabled] = useState({production:true,runtime:true});
  const source = performance?.[period] || {labels:[],production:[],runtime:[]};
  const labels = Array.isArray(source.labels) ? source.labels : [];
  const active = ['production','runtime'].filter(key=>enabled[key]);
  const plotted = active.map(key=>{
    const values = Array.isArray(source[key]) ? source[key] : [];
    const valid = values.filter(v=>typeof v==='number'&&Number.isFinite(v));
    const top = Math.max(1, ...valid);
    const points = values.map((v,i)=>typeof v==='number'&&Number.isFinite(v)?{x:38+i*362/Math.max(1,labels.length-1),y:167-(v/top)*130,i}:null);
    const chunks = [];
    let current=[];
    for(const p of points){if(p)current.push(p);else if(current.length){chunks.push(current);current=[];}}
    if(current.length)chunks.push(current);
    return {key,values,chunks,latest:findLast(values)};
  });
  const hasData = plotted.some(s=>s.chunks.length>0);
  return <section class={surface + ' jaw-tw-enter flex min-w-0 flex-col gap-5 p-5 sm:p-6'} style={{'--jaw-delay':'280ms'}}>
    <div class="flex flex-wrap items-center justify-between gap-3">
      <h2 class={sectionTitle}>Performance overview</h2>
      <div class="inline-flex rounded-lg bg-[var(--jaw-subtle)] p-1" role="group" aria-label="Performance period">
        {[['day','Today'],['week','Week']].map(([id,label])=><button key={id} type="button" aria-pressed={period===id} onClick={()=>setPeriod(id)}
          class={'rounded-md px-3 py-1.5 text-xs font-medium transition-colors ' + focus + (period===id?' bg-[var(--jaw-accent)] text-[var(--jaw-accent-text)]':' text-[var(--jaw-muted)] hover:text-[var(--jaw-text)]')}>{label}</button>)}
        <button type="button" disabled title="Monthly data is not currently available from the API" class="cursor-not-allowed rounded-md px-3 py-1.5 text-xs text-[var(--jaw-muted)] opacity-50">Month</button>
      </div>
    </div>
    <div class="flex flex-wrap items-center gap-5">
      {['production','runtime'].map(key=><label key={key} class="inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--jaw-text)]">
        <input class={'size-4 accent-[var(--jaw-accent)] ' + focus} type="checkbox" checked={enabled[key]} onChange={()=>setEnabled(old=>({...old,[key]:!old[key]}))}/>
        <span>{key==='production'?'Production':'Runtime'}</span>
        <span class="text-[var(--jaw-muted)]">{show(findLast(source[key]))}{key==='production'?' t':' h'}</span>
      </label>)}
    </div>
    <div class="min-h-[190px] flex-1">
      {!hasData ? <div class="grid h-[215px] place-items-center rounded-xl border border-dashed border-[var(--jaw-border)] text-sm text-[var(--jaw-muted)]">No data yet for the selected period.</div>:
      <svg role="img" aria-label="Actual measured production and runtime readings" viewBox="0 0 430 210" preserveAspectRatio="none" class="h-[215px] w-full overflow-visible text-[var(--jaw-muted)]">
        {[37,69.5,102,134.5,167].map((y,i)=><g key={i}><line x1="38" y1={y} x2="412" y2={y} stroke="var(--jaw-border)" strokeWidth="1"/><text x="0" y={y+4} fill="currentColor" fontSize="10">{100-i*25}%</text></g>)}
        {plotted.map(({key,chunks})=><g key={key}>
          {key==='production'
            ? chunks.flatMap(chunk=>chunk.map(p=><rect key={'bar'+p.i} x={p.x-10} y={p.y} width="20" height={Math.max(1,167-p.y)} rx="4" fill="var(--jaw-accent)" />))
            : chunks.map((chunk,i)=><g key={'line'+i}>
              {chunk.length>1&&<path d={'M'+chunk[0].x+' 167 L'+chunk.map(p=>p.x+' '+p.y).join(' L')+' L'+chunk[chunk.length-1].x+' 167 Z'} fill="var(--jaw-accent-line)" fillOpacity=".08"/>}
              <path d={'M'+chunk.map(p=>p.x+' '+p.y).join(' L')} fill="none" stroke="var(--jaw-accent-line)" strokeWidth="2.7" strokeLinecap="round" strokeLinejoin="round"/>
              {chunk.map(p=><circle key={p.i} cx={p.x} cy={p.y} r="3.5" fill="var(--jaw-accent-line)" stroke="var(--jaw-surface)" strokeWidth="1.7"/>)}
            </g>)
          }
        </g>)}
        {labels.map((label,i)=>(i===0||i===labels.length-1||i%Math.max(1,Math.ceil(labels.length/6))===0)&&<text key={i} x={38+i*362/Math.max(1,labels.length-1)} y="195" textAnchor="middle" fill="currentColor" fontSize="10">{dateLabel(label)}</text>)}
      </svg>}
    </div>
    <p class="text-[11px] leading-5 text-[var(--jaw-muted)]">Only measured readings are shown. Gaps indicate missing data; chart values are scaled within each series.</p>
  </section>;
}

function PlantCard({plant,onOpen}){
  const machines=Array.isArray(plant.machines)?plant.machines:[];
  const running=machines.filter(m=>m.state==='RUNNING').length;
  const unknown=machines.filter(m=>m.state==='UNKNOWN').length;
  const status=machines.length===0?'No machines':running?'Live':unknown===machines.length?'Offline':'Needs attention';
  const totalProduction=machines.reduce((sum,m)=>sum+(typeof m.production==='number'&&Number.isFinite(m.production)?m.production:0),0);
  const hasProduction=machines.some(m=>typeof m.production==='number'&&Number.isFinite(m.production));
  return <button type="button" onClick={()=>onOpen(plant.id)}
    class={surface+' jaw-reference-plant jaw-tw-enter group flex w-full min-w-0 flex-col gap-3 p-5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--jaw-border-strong)] '+focus}>
    <div class="flex items-center gap-3">
      <div class="grid size-12 shrink-0 place-items-center overflow-hidden rounded-xl bg-[var(--jaw-accent)] p-1">
        <img src={imageFor(plant)} alt={plant.client+' logo'} loading="lazy" class="max-h-10 w-full object-contain" onError={e=>{if(e.currentTarget.dataset.fallback)return;e.currentTarget.dataset.fallback='1';e.currentTarget.src='/logo.png';}}/>
      </div>
      <div class="min-w-0 flex-1"><h3 class="truncate text-[17px] font-semibold text-[var(--jaw-text)]">{plant.name}</h3>
      <p class="truncate text-xs text-[var(--jaw-muted)]">{plant.client}{plant.district?' · '+plant.district+', TN':''}</p></div>
      <span class={'rounded-full px-2.5 py-1 text-[10px] font-semibold '+(running?'bg-[var(--jaw-good-soft)] text-[var(--jaw-good)]':'bg-[var(--jaw-alert-soft)] text-[var(--jaw-danger)]')}>{status}</span>
    </div>
    <div class="flex min-h-16 flex-1 flex-col divide-y divide-[var(--jaw-border)] border-t border-[var(--jaw-border)]">
      {machines.length ? machines.slice(0,3).map(machine=>{
        const isRunning=machine.state==='RUNNING';
        return <div key={machine.id} class="flex min-w-0 items-center gap-2 py-2.5">
          <span class="size-2 shrink-0 rounded-full" style={{background:stateColor[machine.state]||stateColor.UNKNOWN}}/>
          <span class="min-w-0 flex-1 truncate text-xs font-medium text-[var(--jaw-text)]">{machine.name}</span>
          <span class={'rounded-md px-2 py-1 text-[10px] '+(isRunning?'bg-[var(--jaw-good-soft)] text-[var(--jaw-good)]':'bg-[var(--jaw-subtle)] text-[var(--jaw-muted)]')}>{machine.state==='UNKNOWN'?'Offline':machine.state==='MAINTENANCE'?'Maintenance':isRunning?'Running':'Stopped'}</span>
          <span class="hidden text-[10px] text-[var(--jaw-muted)] sm:block">{isRunning&&typeof machine.hz==='number'?machine.hz+' Hz':'—'}</span>
        </div>;
      }):<p class="py-3 text-xs text-[var(--jaw-muted)]">No registered machines.</p>}
      {machines.length>3&&<p class="py-2 text-[11px] text-[var(--jaw-muted)]">+{machines.length-3} more machines</p>}
    </div>
    <div class="flex items-center justify-between gap-2 border-t border-[var(--jaw-border)] pt-3 text-xs">
      <span class="text-[var(--jaw-muted)]">Reported production</span>
      <strong class="font-semibold text-[var(--jaw-text)]">{hasProduction?totalProduction.toLocaleString('en-IN',{maximumFractionDigits:2})+' t':'No data'}</strong>
      <ArrowRight size={16} class="shrink-0 text-[var(--jaw-muted)]"/>
    </div>
  </button>;
}

export default function TailwindDashboard({data,plants,allMachines,running,alertCount,onNavigate,onStatusClick,openPlant}){
  const measuredRuntime=findLast(data.performance?.day?.runtime);
  const productionReadings=allMachines.map(m=>m.production).filter(v=>typeof v==='number'&&Number.isFinite(v));
  const measuredProduction=productionReadings.length?productionReadings.reduce((a,b)=>a+b,0):null;
  const dashboardProduction=measuredProduction===null?'No production data':measuredProduction.toLocaleString('en-IN',{maximumFractionDigits:2})+' t';
  return <div class="jaw-tw-page min-w-0 space-y-4 text-[var(--jaw-text)]">
    <section class="jaw-reference-hero jaw-tw-enter relative isolate flex min-h-[196px] flex-col justify-between gap-5 overflow-hidden rounded-3xl bg-[var(--jaw-accent)] p-6 text-[#241d0a] sm:min-h-[205px] sm:p-7" style={{'--jaw-delay':'0ms'}}>
      <div class="relative z-10 max-w-2xl">
        <p class="text-[11px] font-bold tracking-[0.18em]">FACTORY LIVE / OVERVIEW</p>
        <h1 class="mt-2 text-[clamp(26px,2.7vw,38px)] font-bold leading-tight tracking-tight">Operations overview</h1>
        <p class="mt-1 text-sm">Monitor your plants and machines in one workspace.</p>
        <div class="mt-4 flex flex-wrap items-baseline gap-2">
          <strong class="text-[clamp(25px,3vw,42px)] font-bold leading-none">{dashboardProduction}</strong>
          <span class="text-sm font-medium">{measuredProduction===null?'Awaiting readings':'latest reported production'}</span>
        </div>
      </div>
      <div class="relative z-10 flex items-end justify-between gap-3">
        <p class="max-w-[55%] text-xs text-[#58491d]">{data.connected?'Based on current AWS telemetry':'Backend disconnected — readings unavailable'}</p>
        <button type="button" onClick={()=>onNavigate('plants')} class={'inline-flex items-center gap-2 rounded-xl bg-[#241d0a] px-5 py-3 text-xs font-semibold text-[#ffe36f] transition-transform hover:-translate-y-0.5 '+focus}>
          View plants <ArrowRight size={16}/>
        </button>
      </div>
      <div aria-hidden="true" class="jaw-hero-art pointer-events-none absolute -right-5 -top-5 size-56 opacity-35 sm:right-5 sm:size-64">
        <div class="absolute right-6 top-6 size-36 rotate-45 bg-white/50"/>
        <div class="absolute right-2 top-24 size-44 rotate-[18deg] bg-[#f7b90a]/40"/>
      </div>
    </section>
    <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard index={0} icon={Factory} label="Total plants" value={plants.length} meta="Registered sites" onClick={()=>onNavigate('plants')}/>
      <StatCard index={1} icon={Activity} label="Running machines" value={running + ' / ' + allMachines.length} meta="Reported operating status" onClick={()=>onNavigate('running')}/>
      <StatCard index={2} icon={AlertTriangle} label="Active alerts" value={data.connected?alertCount:'—'} meta={data.connected?'Reported machine alerts':'Backend disconnected'} onClick={()=>onNavigate('alerts')}/>
      <StatCard index={3} icon={Clock3} label="Runtime today" value={measuredRuntime==null?'—':Math.round(measuredRuntime*100)/100+' h'} meta="Latest available measurement"/>
    </div>
    <div class="grid grid-cols-1 gap-4 xl:grid-cols-2">
      <MachineStatusRing machines={allMachines} onStatusClick={onStatusClick} onNavigate={onNavigate}/>
      <PerformanceChart performance={data.performance}/>
    </div>
    <section class="space-y-3">
      <div class="flex items-center justify-between gap-4"><h2 class={sectionTitle}>Client plants <span class="ml-1 text-xs font-normal text-[var(--jaw-muted)]">{plants.length} sites</span></h2>
        <button type="button" onClick={()=>onNavigate('plants')} class={'inline-flex items-center gap-1.5 text-xs font-medium text-[var(--jaw-text)] hover:underline '+focus}>View all <ArrowRight size={15}/></button></div>
      {plants.length ? <div class="grid grid-cols-1 gap-3 lg:grid-cols-2">{plants.map(plant=><PlantCard key={plant.id} plant={plant} onOpen={openPlant}/>)}</div>
        : <div class={surface+' p-7 text-sm text-[var(--jaw-muted)]'}>No registered plants.</div>}
    </section>
  </div>;
}