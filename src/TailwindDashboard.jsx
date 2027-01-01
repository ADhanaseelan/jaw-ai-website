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
          {chunks.filter(chunk=>chunk.length>1).map((chunk,i)=><path key={'area'+i} d={'M'+chunk[0].x+' 167 L'+chunk.map(p=>p.x+' '+p.y).join(' L')+' L'+chunk[chunk.length-1].x+' 167 Z'} fill={key==='runtime'?'var(--jaw-accent)':'var(--jaw-warn)'} fillOpacity=".12"/>)}
          {chunks.map((chunk,i)=><g key={'line'+i}><path d={'M'+chunk.map(p=>p.x+' '+p.y).join(' L')} fill="none" stroke={key==='runtime'?'var(--jaw-accent-line)':'var(--jaw-warn)'} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"/>
          {chunk.map(p=><circle key={p.i} cx={p.x} cy={p.y} r="3.6" fill={key==='runtime'?'var(--jaw-accent-line)':'var(--jaw-warn)'} stroke="var(--jaw-surface)" strokeWidth="1.8"/>)}</g>)}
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
  const status=machines.length===0?'No machines':running?'Active':unknown===machines.length?'Offline':'Not running';
  return <button type="button" onClick={()=>onOpen(plant.id)}
    class={surface + ' group flex min-h-[144px] min-w-0 overflow-hidden text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--jaw-border-strong)] ' + focus}>
    <div class="relative grid w-[35%] max-w-48 shrink-0 place-items-center overflow-hidden border-r border-[var(--jaw-border)] bg-[var(--jaw-subtle)] p-3">
      <img src={imageFor(plant)} alt={plant.client+' logo'} loading="lazy" class="max-h-28 w-full object-contain transition-transform duration-300 group-hover:scale-[1.04]"
        onError={e=>{if(e.currentTarget.dataset.fallback)return;e.currentTarget.dataset.fallback='1';e.currentTarget.src='/logo.png';}}/>
    </div>
    <div class="flex min-w-0 flex-1 flex-col justify-center gap-2 p-4">
      <div class="flex items-center justify-between gap-2"><h3 class="truncate text-[15px] font-semibold text-[var(--jaw-text)]">{plant.name}</h3><ArrowRight size={16} class="shrink-0 text-[var(--jaw-muted)]"/></div>
      <p class="truncate text-[11px] text-[var(--jaw-muted)]">{plant.client}{plant.district?' · '+plant.district+', TN':''}</p>
      <div class="mt-1 flex flex-wrap items-center gap-2">
        <span class="rounded-md bg-[var(--jaw-subtle)] px-2 py-1 text-[11px] text-[var(--jaw-muted)]">{machines.length} machines</span>
        <span class="rounded-md bg-[var(--jaw-subtle)] px-2 py-1 text-[11px] text-[var(--jaw-muted)]">{running} running</span>
        <span class="rounded-md bg-[var(--jaw-subtle)] px-2 py-1 text-[11px] text-[var(--jaw-muted)]">{status}</span>
      </div>
    </div>
  </button>;
}

export default function TailwindDashboard({data,plants,allMachines,running,alertCount,onNavigate,onStatusClick,openPlant}){
  const measuredRuntime=findLast(data.performance?.day?.runtime);
  return <div class="jaw-tw-page min-w-0 space-y-5 text-[var(--jaw-text)]">
    <div class="jaw-tw-enter flex flex-wrap items-center justify-between gap-4" style={{'--jaw-delay':'0ms'}}>
      <div><p class="mb-1 text-[10px] font-bold tracking-[0.16em] text-[var(--jaw-muted)]">FACTORY LIVE / OVERVIEW</p>
        <h1 class="text-[clamp(22px,2.2vw,30px)] font-semibold tracking-tight">Operations overview</h1>
        <p class="mt-1 text-xs text-[var(--jaw-muted)]">Monitor your plants and machines in one workspace.</p></div>
      <button type="button" onClick={()=>onNavigate('plants')} class={'inline-flex items-center gap-2 rounded-lg border border-[var(--jaw-border)] bg-[var(--jaw-surface)] px-4 py-2.5 text-xs font-medium transition-colors hover:bg-[var(--jaw-subtle)] '+focus}><Factory size={16}/> View plants <ArrowRight size={14}/></button>
    </div>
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