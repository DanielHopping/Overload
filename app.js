'use strict';
const $=s=>document.querySelector(s), app=$('#app'), modal=$('#modal');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const id=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
let storageError='';
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){storageError='Stored data could not be read. Keep a backup and check your browser storage.';return d}};
const put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){storageError='Device storage failed. Export a backup now; changes may not survive closing the app.';updateStatus();return false}};
const dateKey=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const asDate=s=>new Date(s+'T12:00:00'), today=()=>dateKey(), fmt=(s,opts={month:'short',day:'numeric',year:'numeric'})=>asDate(s).toLocaleDateString('en-CA',opts), shift=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x};
const num=n=>Number(n).toLocaleString('en-CA',{maximumFractionDigits:2}), clone=x=>JSON.parse(JSON.stringify(x));
const groups={Chest:['Barbell Bench Press','Incline Barbell Bench Press','Decline Barbell Bench Press','Dumbbell Bench Press','Incline Dumbbell Press','Machine Chest Press','Pec Deck','Cable Fly','Dumbbell Fly','Push-Up','Chest Dip'],Back:['Barbell Row','Dumbbell Row','Seated Cable Row','Chest-Supported Row','T-Bar Row','Lat Pulldown','Close-Grip Lat Pulldown','Pull-Up','Chin-Up','Straight-Arm Pulldown','Deadlift','Rack Pull','Back Extension'],Shoulders:['Overhead Press','Dumbbell Shoulder Press','Machine Shoulder Press','Dumbbell Lateral Raise','Cable Lateral Raise','Front Raise','Reverse Pec Deck','Rear Delt Fly','Face Pull','Upright Row','Shrug'],Biceps:['Barbell Curl','EZ Bar Curl','Dumbbell Curl','Hammer Curl','Preacher Curl','Incline Dumbbell Curl','Cable Curl','Concentration Curl'],Triceps:['Triceps Pushdown','Rope Pushdown','Overhead Triceps Extension','Skull Crusher','Close-Grip Bench Press','Triceps Dip','Cable Overhead Extension'],Legs:['Barbell Back Squat','Front Squat','Goblet Squat','Hack Squat','Leg Press','Leg Extension','Seated Leg Curl','Lying Leg Curl','Romanian Deadlift','Bulgarian Split Squat','Walking Lunge','Hip Thrust','Glute Bridge','Cable Kickback','Hip Abduction','Hip Adduction','Standing Calf Raise','Seated Calf Raise','Step-Up','Smith Machine Squat'],Core:['Cable Crunch','Crunch','Hanging Leg Raise','Ab Wheel Rollout','Decline Sit-Up','Russian Twist','Pallof Press'],Other:['Wrist Curl','Reverse Wrist Curl','Farmer’s Carry','Power Clean','Kettlebell Swing']};
groups.Cardio=['Treadmill','Incline Walk','Walking','Running','Cycling','Stationary Bike','Air Bike','Elliptical','StairMaster','Rowing Machine','Jump Rope','Swimming','SkiErg'];
groups['Static holds']=['Dead Hang','Active Hang','Flexed Arm Hang','Plank','Side Plank','Wall Sit','Hollow Body Hold','L-Sit','Farmer’s Hold','Glute Bridge Hold','Isometric Squat Hold'];
const kinds={strength:'Strength',cardio:'Cardio',hold:'Static holds'};
const normalizeName=name=>name.trim().toLowerCase().replace(/[-_]/g,' ').replace(/\s+/g,' ');
function kindOf(e){
  if(e.kind)return e.kind;
  if(e.group===kinds.cardio)return 'cardio';
  if(e.group===kinds.hold)return 'hold';
  if(builtins.includes(e))return 'strength';
  // Recognize pre-existing custom movements without changing their ID or group.
  const name=normalizeName(e.name);
  if(/\b(dead ?hangs?|wall sits?|planks?|isometric holds?|static holds?|l sits?)$/.test(name))return 'hold';
  if(/\b(treadmill|stair ?master|stationary bike|air bike|elliptical|jogging|running|cycling|rowing machine|jump rope|ski ?erg|swimming)\b/.test(name))return 'cardio';
  for(const kind of ['cardio','hold']){
    if(groups[kinds[kind]].some(x=>normalizeName(x)===name))return kind;
  }
  return 'strength';
}
const builtins=Object.entries(groups).flatMap(([group,names])=>names.map(name=>({id:'lib-'+name.toLowerCase().replace(/[^a-z0-9]+/g,'-'),name,group})));
const blank=()=>({version:1,custom:[],routines:[],sessions:[]});
const KEY='ol-local-v2';
let storedText=null, locked=false;
try { storedText=localStorage.getItem(KEY); }
catch { locked=true; }
let existing=null;
try { existing=JSON.parse(storedText); }
catch { locked=true; }
let state=existing?.state??read('ol-data-guest',blank()), draft=existing?.draft??(existing?null:read('ol-draft-guest',null)), tab='workouts', mode=draft?'session':'home', editor=null, detail=null, selectedExercise=null, metric='weight', period='365', picker=null, toastTimer;
const exercises=()=>[...builtins,...state.custom];
const ex=eid=>builtins.find(e=>e.id===eid)||state.custom.find(e=>e.id===eid)||{name:'Unknown exercise',group:'Other'};
const timed=eid=>kindOf(ex(eid))!=='strength';
const sorted=()=>[...state.sessions].sort((a,b)=>b.date.localeCompare(a.date)||b.created.localeCompare(a.created));

// Avoid overwriting a newer workout saved in another tab or unreadable data.
function persist(restoring=false){
  if(locked&&!restoring)return false;
  try {
    if(localStorage.getItem(KEY)!==storedText){
      storageError='Data changed in another window. Export this copy, then reopen Overload to load the latest data.';
      updateStatus();
      return false;
    }
    const text=JSON.stringify({state,draft});
    localStorage.setItem(KEY,text);
    storedText=text;
    if(restoring)locked=false;
    if(storageError){storageError='';updateStatus();}
    return true;
  } catch {
    storageError='Device storage failed. Export a backup now. New entries may not survive closing the app.';
    updateStatus();
    return false;
  }
}
const saveDraft=()=>persist(), change=()=>persist();
const duration=t=>Math.floor(t/60)+':'+String(t%60).padStart(2,'0');
const timeParts=t=>t==null?['','']:[String(Math.floor(t/60)),String(t%60).padStart(2,'0')];
const hasTime=s=>s.t!=null||!!s.min||!!s.sec;
const showTime=x=>timed(x.eid)||x.sets.some(hasTime);
const noteLimit=500;
const toast=s=>{const el=$('#toast');el.textContent=s;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2900)};
const icon=(name)=>`<svg viewBox="0 0 24 24" aria-hidden="true">${({workouts:'<path d="M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12"/>',history:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18M7 14h2m3 0h2m3 0h1M7 17h2m3 0h2"/>',progress:'<path d="M3 3v18h18M6 16l5-5 4 3 6-8"/>',settings:'<circle cx="12" cy="12" r="3"/><path d="M10 3h4l1 3 3 1 3 3v4l-3 1-1 3-3 3h-4l-1-3-3-1-3-3v-4l3-1 1-3z"/>'})[name]}</svg>`;
const btn=(label,action,cls='',attrs='')=>`<button type="button" class="button ${cls}" data-action="${action}" ${attrs}>${label}</button>`;
const title=(k,h,sub='')=>`<div class="pagehead"><div class="eyebrow">${k}</div><h1>${esc(h)}</h1>${sub?`<p class="muted">${esc(sub)}</p>`:''}</div>`;
const empty=(h,sub,button='')=>`<div class="empty"><h3>${esc(h)}</h3><p>${esc(sub)}</p>${button}</div>`;
function updateStatus(){$('#syncIndicator').textContent=storageError?'Storage warning':'On device';const el=$('#storageWarning');el.hidden=!storageError;el.textContent=storageError;}
function render(){
if(locked){
  updateStatus();
  $('#nav').innerHTML='';
  app.innerHTML=title('Storage','Workout data protected','Overload paused saving because it could not read your data. Reopen the app or restore a verified backup.')+
    '<div class="stack">'+(storedText!==null?btn('Download original data','recover-raw','full'):'')+
    btn('Restore backup','import','ghost full')+'<input id="importFile" type="file" accept="application/json,.json" hidden></div>';
  return;
}
document.documentElement.dataset.theme=read('ol-theme','dark');$('#nav').innerHTML=Object.entries({workouts:'Workouts',history:'History',progress:'Progress',settings:'Settings'}).map(([k,v])=>`<button type="button" class="${tab===k?'active':''}" data-action="tab" data-tab="${k}" ${tab===k?'aria-current="page"':''}>${icon(k)}${v}</button>`).join('');updateStatus();if(tab==='workouts')app.innerHTML=mode==='session'&&draft?sessionHTML():mode==='editor'&&editor?editorHTML():homeHTML();else if(tab==='history')app.innerHTML=detail?detailHTML():historyHTML();else if(tab==='progress')app.innerHTML=progressHTML();else app.innerHTML=settingsHTML();}
function homeHTML(){return title('Train','Your workouts','Choose a routine or start an empty workout.')+(draft?`<div class="card stack"><div><div class="eyebrow">Unsaved workout</div><h2>${esc(draft.name)}</h2></div>${btn('Resume workout','resume','primary full')}</div>`:'')+`<div class="row between section"><h2>Routines</h2>${btn('+ New routine','new-routine','primary compact')}</div>`+(state.routines.length?`<div class="stack routines">${state.routines.map(r=>`<div class="card routine-card stack"><div><h2>${esc(r.name)}</h2><p class="muted small">${r.items.length} exercise${r.items.length===1?'':'s'} · ${r.items.reduce((s,x)=>s+x.sets,0)} planned sets</p></div><p class="small muted">${r.items.map(x=>esc(ex(x.eid).name)).join(' · ')||'No exercises'}</p><div class="row">${btn('Start','start','primary',`data-id="${r.id}"`)}${btn('Edit','edit-routine','ghost',`data-id="${r.id}"`)}</div></div>`).join('')}</div>`:empty('Create your first routine','Build any split you want, with your own exercises and sets.',btn('+ Create routine','new-routine','primary')))+`<div class="section">${btn('Start empty workout','start-empty','ghost full')}</div>`;}
function editorHTML(){return title('Routine builder',editor.isNew?'New routine':'Edit routine','Choose exercises and default set counts.')+`<div class="stack"><label class="field">Routine name<input id="routineName" maxlength="100" placeholder="e.g. Push day" value="${esc(editor.name)}"></label><div class="stack">${editor.items.map((x,i)=>`<div class="card flat"><div class="template-row"><h3>${esc(ex(x.eid).name)}</h3><label class="field">Sets<input type="number" min="1" step="1" inputmode="numeric" data-field="planned" data-i="${i}" value="${esc(x.sets)}"></label></div><div class="row template-controls">${btn('↑','move-routine','compact ghost',`data-i="${i}" data-dir="-1" ${i===0?'disabled':''}`)}${btn('↓','move-routine','compact ghost',`data-i="${i}" data-dir="1" ${i===editor.items.length-1?'disabled':''}`)}<div class="grow"></div>${btn('Remove','remove-routine-item','compact danger ghost',`data-i="${i}"`)}</div></div>`).join('')}</div>${btn('+ Add exercise','pick-routine','full')}${btn('Save routine','save-routine','primary full')}${btn('Cancel','cancel-routine','ghost full')}${editor.isNew?'':`<div class="row">${btn('Duplicate','duplicate-routine','ghost grow')}${btn('Delete routine','delete-routine','danger ghost grow')}</div>`}</div>`;}
function prior(eid,date,exclude,created){return sorted().find(s=>s.id!==exclude&&(s.date<date||(s.date===date&&(!created||s.created<created)))&&s.items.some(x=>x.eid===eid));}
function previous(eid){const p=prior(eid,draft.date,draft.id,draft.created);return {session:p,sets:p?.items.find(x=>x.eid===eid)?.sets||[]};}
function priorNote(item){
  if(item.note!==undefined)return item.note;
  if(draft.editing)return '';
  const p=previous(item.eid);
  return p.session?.items.find(x=>x.eid===item.eid)?.note??'';
}
function updateNoteButton(i){
  const el=$('#note-'+i), note=priorNote(draft.items[i]).trim();
  el.querySelector('span').textContent=note||'Add note';
  el.classList.toggle('filled',!!note);
}
function noteButton(item,i){
  const note=priorNote(item).trim();
  return `<button type="button" id="note-${i}" class="note-button${note?' filled':''}" data-action="note" data-i="${i}" aria-label="Notes for ${esc(ex(item.eid).name)}" aria-describedby="note-text-${i}">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 5l5 5 M4 20l5-1 12-12a2 2 0 0 0 0-3l-1-1a2 2 0 0 0-3 0L5 15z"/></svg>
    <span id="note-text-${i}">${esc(note||'Add note')}</span></button>`;
}
function noteDialog(i){
  const item=draft.items[i], name=ex(item.eid).name;
  openModal(`${mhead('Exercise note')}<div class="stack">
    <label class="field">${esc(name)}
      <textarea id="exerciseNote" data-field="note" data-i="${i}" rows="4" maxlength="${noteLimit}" placeholder="Grip, seat height, form cues…">${esc(priorNote(item))}</textarea>
    </label>
    <p class="muted small">This note carries over when you log this exercise. Clear it to stop showing it.</p>
    ${btn('Done','close-modal','primary full')}</div>`);
  const input=$('#exerciseNote');
  input.focus();
  input.setSelectionRange(input.value.length,input.value.length);
}
function timeFields(set,prev,attrs,label){
  const [min,sec]=timeParts(prev?.t);
  const typed=hasTime(set);
  return `<div class="timebox">
    <input aria-label="${label} minutes" inputmode="numeric" type="text" maxlength="4" data-field="min" ${attrs} data-last="${min||'mm'}" placeholder="${typed?'0':min||'mm'}" value="${esc(set.min)}">
    <span aria-hidden="true">:</span>
    <input aria-label="${label} seconds" inputmode="numeric" type="text" maxlength="2" data-field="sec" ${attrs} data-last="${sec||'ss'}" placeholder="${typed?'00':sec||'ss'}" value="${esc(set.sec)}">
  </div>`;
}
function updateTimeHints(field,set){
  for(const input of field.closest('.timebox').querySelectorAll('input')){
    input.placeholder=hasTime(set)?(input.dataset.field==='min'?'0':'00'):input.dataset.last;
  }
}
function setRow(set,prev,name,i,j,withTime){
  const label=`${esc(name)} set ${j+1}`,attrs=`data-i="${i}" data-j="${j}"`;
  return `<div class="setgrid">
    <span class="setno">${j+1}</span>
    <input aria-label="${label} weight" type="number" inputmode="decimal" min="0" step="any" data-field="weight" ${attrs} placeholder="${esc(prev?.w??'')}" value="${esc(set.w)}">
    <input aria-label="${label} reps" type="number" inputmode="numeric" min="0" step="1" data-field="reps" ${attrs} placeholder="${esc(prev?.r??'')}" value="${esc(set.r)}">
    ${withTime?timeFields(set,prev,attrs,label):''}
    <button class="iconbtn" aria-label="Remove set ${j+1}" data-action="remove-set" ${attrs}>×</button>
  </div>`;
}
function exerciseCard(item,i){
  const e=ex(item.eid), p=previous(e.id), withTime=showTime(item);
  const custom=state.custom.some(x=>x.id===e.id);
  return `<section class="card movement${withTime?' timed':''}" aria-label="${esc(e.name)}">
    <div class="exercisehead">
      <div class="row between">
        <div class="grow"><h2>${esc(e.name)}</h2><p class="muted small">${p.session?'Last: '+fmt(p.session.date):'No previous sets'}</p></div>
        <button class="textbtn" data-action="exercise-progress" data-id="${esc(e.id)}">Progress ↗</button>
      </div>
      <div class="note-row">${noteButton(item,i)}
        ${custom?`<button class="kind-link" data-action="kind" data-i="${i}" aria-label="Change exercise type for ${esc(e.name)}">${kinds[kindOf(e)]} ▾</button>`:''}
      </div>
    </div>
    <div class="setgrid head"><span>Set</span><span>${withTime?'Weight':'Weight · lb'}</span><span>Reps</span>${withTime?'<span>Time <small>m:ss</small></span>':''}<span></span></div>
    ${item.sets.map((s,j)=>setRow(s,p.sets[j],e.name,i,j,withTime)).join('')}
    <div class="row between" style="margin-top:10px">
      ${btn('+ Add set','add-set','compact ghost',`data-i="${i}"`)}
      <button class="textbtn small muted" data-action="remove-exercise" data-i="${i}">Remove exercise</button>
    </div>
  </section>`;
}
function sessionHTML(){
  const withTime=draft.items.some(showTime);
  return title(draft.editing?'Edit logged workout':'Workout log',draft.name,'Grey values show your previous sets.')+`<div class="stack">
    <div class="row">
      <label class="field grow">Workout name<input id="sessionName" maxlength="100" value="${esc(draft.name)}"></label>
      <label class="field grow">Date<input id="sessionDate" type="date" max="${today()}" value="${esc(draft.date)}"></label>
    </div>
    ${draft.items.map(exerciseCard).join('')}
    ${btn('+ Add exercise','pick-session','full')}
    <p class="small muted">${withTime?'Enter minutes and seconds. Weight (lb) and reps are optional with time. ':''}For untimed sets, enter weight and reps. Use 0 lb for bodyweight.</p>
    <div class="sessionfooter row">${btn(draft.editing?'Save changes':'Finish workout','finish','primary')}</div>
    ${btn(draft.editing?'Discard changes':'Discard workout','discard','danger ghost full')}
  </div>`;
}
function emptySets(n){
  return Array.from({length:n},()=>({w:'',r:''}));
}
function start(r,date=today(),editing=null){
  if(draft&&!confirm('Replace your unsaved workout?'))return;
  if(editing){
    draft={...clone(editing),editing:true};
    for(const item of draft.items)for(const s of item.sets){
      if(s.t!=null){
        [s.min,s.sec]=timeParts(s.t);
        s.w??='';s.r??='';
        delete s.t;
      }
    }
  }else{
    draft={id:id(),name:r?.name||'Workout',date,created:new Date().toISOString(),items:(r?.items||[]).map(x=>{
      const last=prior(x.eid,date)?.items.find(y=>y.eid===x.eid);
      return {eid:x.eid,sets:emptySets(Math.max(x.sets,last?.sets.length||0))};
    })};
  }
  saveDraft();tab='workouts';mode='session';render();window.scrollTo(0,0);
}
function finish(){
  if(!draft.name.trim()||!draft.date||draft.date>today()){toast('Enter a name and a valid date.');return}
  const items=[];
  for(const x of draft.items){
    const sets=[];
    for(const [j,s] of x.sets.entries()){
      const hasW=s.w!==''&&s.w!=null, hasR=s.r!==''&&s.r!=null;
      const label=`${ex(x.eid).name}, set ${j+1}`;
      const seconds=Number(s.min||0)*60+Number(s.sec||0);
      if(hasTime(s)&&(!Number.isSafeInteger(seconds)||seconds<1||Number(s.sec||0)>59)){
        toast(`${label}: use a positive time with seconds from 00 to 59.`);return;
      }
      if(!hasW&&!hasR&&!hasTime(s))continue;
      const set={w:hasW?Number(s.w):null,r:hasR?Number(s.r):null};
      if(hasTime(s))set.t=seconds;
      if(!validLoggedSet(set)){
        toast(`${label}: ${showTime(x)?'enter time or both weight and reps.':'complete weight and reps.'}`);return;
      }
      sets.push(set);
    }
    if(sets.length){
      const note=priorNote(x).trim();
      items.push({eid:x.eid,sets,...(note?{note}:{})});
    }
  }
  if(!items.length){toast('Log at least one complete set.');return}
  const record={id:draft.id,name:draft.name.trim(),date:draft.date,created:draft.created,items};
  const oldSessions=state.sessions,oldDraft=draft;
  state.sessions=state.sessions.filter(s=>s.id!==record.id);
  state.sessions.push(record);draft=null;
  if(!persist()){
    state.sessions=oldSessions;draft=oldDraft;
    toast('Workout not saved. Export a backup or free device storage and try again.');return;
  }
  tab='history';detail=record.id;mode='home';render();window.scrollTo(0,0);toast('Workout saved');
}
function stats(s){
  const sets=s.items.flatMap(x=>x.sets);
  return {sets:sets.length,reps:sets.reduce((n,y)=>n+(y.r??0),0),
    volume:sets.reduce((n,y)=>n+(y.w??0)*(y.r??0),0),time:sets.reduce((n,y)=>n+(y.t??0),0)};
}
function attendance(){const now=asDate(today()), from=shift(now,-364), recent=state.sessions.filter(s=>s.date>=dateKey(from)&&s.date<=today()), count={};for(const s of recent)count[s.date]=(count[s.date]||0)+1;const aligned=shift(from,-((from.getDay()+6)%7));const total=Math.round((now-aligned)/86400000)+1;const days=Array.from({length:total},(_,i)=>{const d=shift(aligned,i),k=dateKey(d),n=count[k]||0;return `<button class="day ${d<from?'future':n>1?'multi':n?'one':''}" title="${fmt(k)}: ${n} workout${n===1?'':'s'}" aria-label="${fmt(k)}: ${n} workouts" data-action="day-info" data-date="${k}"></button>`}).join('');const months=Array.from({length:12},(_,i)=>{const d=new Date(now.getFullYear(),now.getMonth()-11+i,1,12), key=dateKey(d).slice(0,7);return {key,label:d.toLocaleDateString('en-CA',{month:'short',year:'2-digit'}),n:state.sessions.filter(s=>s.date.startsWith(key)&&s.date<=today()).length}});const max=Math.max(1,...months.map(m=>m.n));return `<div class="statgrid"><div class="stat"><b>${recent.length}</b><span>Sessions · 365d</span></div><div class="stat"><b>${Object.keys(count).length}</b><span>Gym days · 365d</span></div><div class="stat"><b>${months[11].n}</b><span>This month</span></div></div><div class="card flat stack"><div class="row between"><h2>Last 365 days</h2><span class="pill">${fmt(dateKey(from),{month:'short',day:'numeric'})} – ${fmt(today(),{month:'short',day:'numeric'})}</span></div><div class="calendar" id="heatCalendar"><div class="heatmap">${days}</div></div><p class="muted small">Each square is a day. Tap for details. Brighter = more sessions.</p></div><div class="card flat stack"><h2>Monthly sessions</h2><div class="monthrows">${months.map(m=>`<div class="monthrow"><span class="muted">${m.label}</span><div class="bartrack"><div class="barfill" style="width:${100*m.n/max}%"></div></div><b>${m.n}</b></div>`).join('')}</div></div>`;}
function historyHTML(){return title('Attendance','Training history','Every workout, all in one place.')+`<div class="stack">${attendance()}<div class="row between section"><h2>All workouts</h2>${btn('+ Log past workout','log-past','primary compact')}</div>${state.sessions.length?sorted().map(s=>`<button class="historyitem" data-action="open-history" data-id="${s.id}"><span><b>${esc(s.name)}</b><small>${fmt(s.date)} · ${s.items.length} exercises · ${stats(s).sets} sets</small></span><span class="arrow">›</span></button>`).join(''):empty('No workouts logged','Finish a workout or add a past session.')}</div>`;}
function setLabel(s){
  const parts=[];
  if(s.w!=null)parts.push(`${num(s.w)} lb`);
  if(s.r!=null)parts.push(s.w!=null?`× ${s.r}`:`${s.r} ${s.r===1?'rep':'reps'}`);
  if(s.t!=null)parts.push((parts.length?'· ':'')+duration(s.t));
  return parts.join(' ');
}
function detailHTML(){
  const s=state.sessions.find(s=>s.id===detail);
  if(!s){detail=null;return historyHTML()}
  const t=stats(s);
  return `${btn('‹ History','back-history','ghost compact')}<div style="height:17px"></div>
    ${title('Workout record',s.name,fmt(s.date))}
    <div class="stack">
      <div class="statgrid">
        <div class="stat"><b>${t.sets}</b><span>Sets</span></div>
        <div class="stat"><b>${t.reps}</b><span>Reps</span></div>
        <div class="stat"><b>${num(t.volume)}</b><span>Volume · lb</span></div>
      </div>
      ${t.time?`<p class="small muted">Time logged · ${duration(t.time)} (min:sec)</p>`:''}
      ${s.items.map(x=>`<div class="card flat">
        <div class="row between">
          <h2 class="grow">${esc(ex(x.eid).name)}</h2>
          <button class="textbtn small" data-action="exercise-progress" data-id="${esc(x.eid)}">Progress ↗</button>
        </div>
        ${x.note?`<p class="record-note">${esc(x.note)}</p>`:''}
        <div class="historysets">${x.sets.map((y,i)=>`<span>${i+1}. ${setLabel(y)}</span>`).join('')}</div>
      </div>`).join('')}
      ${btn('Edit workout','edit-history','primary full',`data-id="${s.id}"`)}
      ${btn('Delete workout','delete-history','danger ghost full',`data-id="${s.id}"`)}
    </div>`;
}
const hasWeight=x=>x.w!=null,hasReps=x=>x.r!=null,hasBoth=x=>hasWeight(x)&&hasReps(x);
const metrics={
  weight:{label:'Heaviest weight',unit:'lb',accept:hasWeight,fn:s=>Math.max(...s.map(x=>x.w))},
  volume:{label:'Total volume',unit:'lb',accept:hasBoth,fn:s=>s.reduce((n,x)=>n+x.w*x.r,0)},
  reps:{label:'Total reps',unit:'reps',accept:hasReps,fn:s=>s.reduce((n,x)=>n+x.r,0)},
  maxreps:{label:'Max reps per set',unit:'reps',accept:hasReps,fn:s=>Math.max(...s.map(x=>x.r))},
  e1rm:{label:'Estimated 1RM',unit:'lb',accept:hasBoth,fn:s=>Math.max(...s.map(x=>x.r===0?0:x.r===1?x.w:x.w*(1+x.r/30)))},
  time:{label:'Total time',unit:'min:sec',accept:hasTime,fn:s=>s.reduce((n,x)=>n+x.t,0),clock:true},
  longest:{label:'Longest set',unit:'min:sec',accept:hasTime,fn:s=>Math.max(...s.map(x=>x.t)),clock:true}
};
function measure(sets,m){
  const values=sets.filter(m.accept);
  return values.length?m.fn(values):null;
}
function metricText(value,m){
  if(value==null)return '–';
  return m.clock?(value<0?'−':'')+duration(Math.round(Math.abs(value))):num(value);
}
function exerciseRecords(eid){
  return sorted().filter(s=>s.items.some(x=>x.eid===eid)).map(s=>({
    id:s.id,date:s.date,name:s.name,sets:s.items.filter(x=>x.eid===eid).flatMap(x=>x.sets)
  }));
}
function defaultMetric(eid){
  const records=exerciseRecords(eid);
  if(records.length?!records.some(r=>r.sets.some(hasTime)):!timed(eid))return 'weight';
  return kindOf(ex(eid))==='hold'?'longest':'time';
}
function chart(points,m){
  if(!points.length)return empty('No data in this period','Choose another metric or a wider time range.');
  const w=340,h=190,L=m.clock?53:48,R=12,T=13,B=30;
  const vals=points.map(p=>p.v),min0=Math.min(...vals),max0=Math.max(...vals);
  const pad=Math.max((max0-min0)*.13,max0*.06,m.clock?2:1);
  const lo=Math.max(0,min0-pad),hi=Math.max(max0+pad,lo+(m.clock?4:1));
  const dates=points.map(p=>asDate(p.date).getTime()),tmin=dates[0],tmax=dates.at(-1);
  const x=i=>dates.length===1?(w+L-R)/2:L+(w-L-R)*(tmax===tmin?i/(dates.length-1):(dates[i]-tmin)/(tmax-tmin));
  const y=v=>T+(h-T-B)*(hi-v)/(hi-lo);
  const ticks=Array.from({length:5},(_,i)=>{
    const v=hi-(hi-lo)*i/4,py=y(v);
    return `<line class="gridline" x1="${L}" x2="${w-R}" y1="${py}" y2="${py}"/><text x="${L-5}" y="${py+3}" text-anchor="end">${metricText(v,m)}</text>`;
  }).join('');
  return `<svg class="chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(m.label)} by date">
    ${ticks}<polyline class="plotline" points="${points.map((p,i)=>`${x(i)},${y(p.v)}`).join(' ')}"/>
    ${points.map((p,i)=>`<circle cx="${x(i)}" cy="${y(p.v)}" r="${points.length>80?2:3}"><title>${fmt(p.date)}: ${metricText(p.v,m)} ${m.unit}</title></circle>`).join('')}
    <text x="${L}" y="${h-8}">${fmt(points[0].date,{month:'short',day:'numeric'})}</text>
    ${tmax!==tmin?`<text x="${w-R}" y="${h-8}" text-anchor="end">${fmt(points.at(-1).date,{month:'short',day:'numeric'})}</text>`:''}
  </svg>`;
}
function progressList(){
  const used=exercises().filter(e=>state.sessions.some(s=>s.items.some(x=>x.eid===e.id))).sort((a,b)=>a.name.localeCompare(b.name));
  return title('Analytics','Exercise progress','Choose an exercise to see your progress.')+(used.length?`<div class="stack">
    <input id="progressSearch" placeholder="Search your exercises" aria-label="Search your exercises">
    <div class="stack" id="progressList">${used.map(e=>{
      const r=exerciseRecords(e.id), sets=r[0].sets;
      const k=sets.some(hasTime)?(kindOf(e)==='hold'?'longest':'time'):'weight', m=metrics[k];
      const summary=metricText(measure(sets,m),m)+(m.clock?(k==='longest'?' longest':' total'):' lb');
      return `<button class="historyitem" data-action="exercise-progress" data-id="${e.id}" data-search="${esc(e.name.toLowerCase())}">
        <span><b>${esc(e.name)}</b><small>${r.length} ${r.length===1?'session':'sessions'} · Last ${summary}</small></span><span class="arrow">›</span>
      </button>`;
    }).join('')}</div>
  </div>`:empty('No exercise history yet','Your progression charts will appear after your first workout.'));
}
function progressHTML(){
  if(!selectedExercise)return progressList();
  const records=exerciseRecords(selectedExercise),e=ex(selectedExercise);
  const allowTime=timed(selectedExercise)||records.some(r=>r.sets.some(hasTime));
  const options=Object.entries(metrics).filter(([k,v])=>!v.clock||allowTime);
  const m=metrics[metric], startDate=period==='all'?'0000-00-00':dateKey(shift(asDate(today()),-Number(period)+1));
  const filtered=records.filter(r=>r.date>=startDate);
  const points=[...filtered].reverse().map(r=>({date:r.date,v:measure(r.sets,m)})).filter(p=>p.v!=null);
  const last=points.at(-1)?.v,first=points[0]?.v,best=points.length?Math.max(...points.map(p=>p.v)):null;
  const stat=(key,value)=>`<div class="stat"><b>${value}</b><span>${key} · ${m.unit}</span></div>`;
  return `${btn('‹ Exercises','back-progress','ghost compact')}<div style="height:17px"></div>
    ${title(esc(e.group),e.name)}
    <div class="stack">
      <div class="card flat">
        <div class="chartcontrols">
          <label class="field">Metric<select id="metric">${options.map(([k,v])=>`<option value="${k}" ${metric===k?'selected':''}>${v.label}</option>`).join('')}</select></label>
          <label class="field">Period<select id="period">${[['30','30 days'],['90','90 days'],['365','1 year'],['all','All time']].map(([k,v])=>`<option value="${k}" ${period===k?'selected':''}>${v}</option>`).join('')}</select></label>
        </div>
        <div class="statgrid${m.clock?' clock-stats':''}">
          ${stat('Latest',metricText(last,m))}
          ${stat('Best',metricText(best,m))}
          ${stat('Change',last==null?'–':(last-first>0?'+':'')+metricText(last-first,m))}
        </div>
        <div class="chartscroll">${chart(points,m)}</div>
        ${metric==='e1rm'?'<p class="small muted">Epley estimate. Less reliable at high repetitions.</p>':''}
      </div>
      <h2 class="section">Session history</h2>
      ${filtered.length?filtered.map(r=>{
        const v=measure(r.sets,m);
        return `<button class="historyitem" data-action="open-history" data-id="${r.id}">
          <span class="grow"><b>${fmt(r.date)}</b><small>${esc(r.name)}${v==null?'':' · '+metricText(v,m)+' '+m.unit}</small>
          <span class="historysets">${r.sets.map(s=>`<span>${setLabel(s)}</span>`).join('')}</span></span><span class="arrow">›</span>
        </button>`;
      }).join(''):empty('Nothing in this period','Try all time.')}
    </div>`;
}
function settingsHTML(){return title('Preferences','Settings','Overload Local 2.1 · Saved on this device.')+`<div class="stack"><div class="card flat stack"><h2>Appearance</h2><div class="row">${btn('Dark','theme',read('ol-theme','dark')==='dark'?'primary grow':'ghost grow','data-value="dark"')}${btn('Light','theme',read('ol-theme','dark')==='light'?'primary grow':'ghost grow','data-value="light"')}</div><p class="muted small">Weight unit: pounds (lb).</p></div><div class="card flat stack"><h2>Privacy & storage</h2><p class="small muted">Workouts are saved in this device's app storage. No accounts, analytics, ads or workout uploads. Clearing website data or removing the app may erase your history.</p>${btn('Request persistent storage','protect-storage','ghost full')}<p class="small muted" id="storageInfo">Your browser controls storage protection. Keep regular backups.</p></div><div class="card flat stack"><h2>Data & backups</h2><p class="muted small">${state.sessions.length} workouts · ${state.routines.length} routines · ${state.custom.length} custom exercises</p>${btn('Export full backup (JSON)','export-json','full')}${btn('Export workout sets (CSV)','export-csv','full')}${btn('Restore backup','import','ghost full')}<input id="importFile" type="file" accept="application/json,.json" hidden style="display:none"><p class="small muted">JSON includes workouts, notes, times, routines, custom exercises and any in-progress workout. Save a copy in Files, ideally somewhere separate from this device. Backup files are not encrypted.</p></div><div class="card flat stack"><h2>Install on iPhone</h2><p class="small muted">Open the hosted app in Safari, tap Share, then Add to Home Screen. Open the Home Screen app once online before using offline.</p></div></div>`;}
function openModal(html){if(modal.open)modal.close();modal.innerHTML=html;modal.showModal();}
function closeModal(){if(modal.open)modal.close();picker=null;}
const mhead=h=>`<div class="modalhead row between"><h2>${esc(h)}</h2><button type="button" class="iconbtn" data-action="close-modal" aria-label="Close">×</button></div>`;
let category='all';
function libraryHTML(q=''){
  const words=q.trim().toLowerCase().split(/\s+/);
  // Prefer an existing custom exercise if a new library entry has the same name.
  const names=new Set(state.custom.map(e=>normalizeName(e.name)));
  const used=new Set([...state.routines,...state.sessions,...(draft?[draft]:[])].flatMap(w=>w.items.map(x=>x.eid)));
  const entries=[...state.custom,...builtins.filter(e=>!names.has(normalizeName(e.name))||used.has(e.id))];
  return entries.filter(e=>{
    const custom=state.custom.includes(e), kind=kindOf(e);
    if(category==='custom'&&!custom)return false;
    if(category!=='all'&&category!=='custom'&&category!==kind)return false;
    const search=normalizeName([e.name,e.group,kinds[kind],kind==='hold'?'static isometric timed':'',kind==='cardio'?'timed':''].join(' '));
    return words.every(w=>search.includes(w)||w.length>3&&w.endsWith('s')&&search.includes(w.slice(0,-1)));
  }).sort((a,b)=>a.name.localeCompare(b.name)).map(e=>{
    const kind=kindOf(e), group=kind==='strength'?e.group:kinds[kind]+' · Time';
    return `<button type="button" class="libitem" data-action="choose-exercise" data-id="${esc(e.id)}"><span><b>${esc(e.name)}</b><small>${esc(group)}${state.custom.includes(e)?' · Custom':''}</small></span><span>+</span></button>`;
  }).join('')||'<p class="muted small">No matches. Create a custom exercise below.</p>';
}
function refreshLibrary(){
  const list=$('#libraryList');
  list.innerHTML=libraryHTML($('#librarySearch').value);
  list.scrollTop=0;
}
function pick(where){
  category='all';picker=where;
  openModal(`${mhead('Add exercise')}<div class="stack">
    <input id="librarySearch" placeholder="Search exercises or muscles" aria-label="Search exercises">
    <div class="filters" role="group" aria-label="Exercise filters">
      ${Object.entries({all:'All',cardio:'Cardio',hold:'Static holds',custom:'Custom'}).map(([key,label])=>`<button type="button" data-action="filter" data-category="${key}" aria-pressed="${key===category}">${label}</button>`).join('')}
    </div>
    <div class="librarylist" id="libraryList">${libraryHTML()}</div>
    <hr>
    <label class="field">Create custom exercise<input id="customName" maxlength="100" placeholder="Exercise name"></label>
    <label class="field">Exercise group<select id="customGroup">
      ${['Cardio','Static holds',...Object.keys(groups).filter(g=>!['Cardio','Static holds'].includes(g))].map(g=>`<option value="${g}" ${g==='Other'?'selected':''}>${g}${['Cardio','Static holds'].includes(g)?' · Time':''}</option>`).join('')}
    </select></label>
    ${btn('+ Create and add','create-exercise','primary full')}
  </div>`);
}
function choose(eid){
  if(!exercises().some(e=>e.id===eid))return;
  const list=picker==='routine'?editor.items:draft.items;
  if(list.some(x=>x.eid===eid)){toast('Exercise already in this workout');return}
  const count=kindOf(ex(eid))==='cardio'?1:3;
  if(picker==='routine')editor.items.push({eid,sets:count});
  else {
    draft.items.push({eid,sets:emptySets(previous(eid).sets.length||count)});
    saveDraft();
  }
  closeModal();render();
}
function changeKind(i){
  const item=draft.items[i],e=state.custom.find(c=>c.id===item.eid);
  if(!e)return;
  openModal(`${mhead('Exercise type')}<div class="stack">
    <p>${esc(e.name)}</p>
    <p class="small muted">Cardio and static holds include time. Changing this setting keeps your previous sets.</p>
    ${Object.entries(kinds).map(([key,label])=>btn(label,'set-kind',(key===kindOf(e)?'primary ':'')+'full',`data-i="${i}" data-kind="${key}"`)).join('')}
  </div>`);
}
function pastModal(){openModal(`${mhead('Log a past workout')}<div class="stack"><label class="field">Date<input id="pastDate" type="date" max="${today()}" value="${today()}"></label><label class="field">Routine<select id="pastRoutine"><option value="">Empty workout</option>${state.routines.map(r=>`<option value="${r.id}">${esc(r.name)}</option>`).join('')}</select></label>${btn('Continue','past-continue','primary full')}</div>`);}
function switchTab(t){if(!['workouts','history','progress','settings'].includes(t))return;tab=t;if(t==='history')detail=null;if(t==='progress')selectedExercise=null;render();window.scrollTo(0,0);if(t==='history'){const el=$('#heatCalendar');if(el)el.scrollLeft=el.scrollWidth;}}
const goodId=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(x);
const goodName=x=>typeof x==='string'&&x.trim().length>0&&x.length<=100;
const goodDate=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(asDate(x).getTime())&&dateKey(asDate(x))===x&&x<=today();
const goodNote=x=>x===undefined||(typeof x==='string'&&x.length<=noteLimit);
const goodCreated=x=>typeof x==='string'&&Number.isFinite(Date.parse(x));
function validLoggedSet(s){
  if(!s)return false;
  const time=s.t!==undefined;
  if(time&&(!Number.isSafeInteger(s.t)||s.t<1||s.t>599999))return false;
  if(!(time&&s.w===null)&&(!Number.isFinite(s.w)||s.w<0))return false;
  if(!(time&&s.r===null)&&(!Number.isSafeInteger(s.r)||s.r<0))return false;
  return Number.isFinite(s.w*s.r);
}
function validData(d){
  if(!d||d.version!==1||!Array.isArray(d.custom)||!Array.isArray(d.routines)||!Array.isArray(d.sessions))return false;
  const ids=new Set(builtins.map(e=>e.id));
  for(const e of d.custom){
    if(!e||!goodId(e.id)||ids.has(e.id)||!goodName(e.name)||!goodName(e.group)||
       (e.kind!==undefined&&(typeof e.kind!=='string'||!Object.hasOwn(kinds,e.kind))))return false;
    ids.add(e.id);
  }
  const rid=new Set(),sid=new Set();
  for(const r of d.routines){
    if(!r||!goodId(r.id)||rid.has(r.id)||!goodName(r.name)||!Array.isArray(r.items)||!r.items.length||
       r.items.some(x=>!x||!ids.has(x.eid)||!Number.isSafeInteger(x.sets)||x.sets<1||x.sets>10000))return false;
    rid.add(r.id);
  }
  for(const s of d.sessions){
    if(!s||!goodId(s.id)||sid.has(s.id)||!goodName(s.name)||!goodDate(s.date)||!goodCreated(s.created)||
       !Array.isArray(s.items)||!s.items.length||s.items.some(x=>!x||!ids.has(x.eid)||!goodNote(x.note)||
         !Array.isArray(x.sets)||!x.sets.length||!x.sets.every(validLoggedSet)))return false;
    sid.add(s.id);
  }
  return true;
}
function validDraft(d,db){
  if(d===null)return true;
  const ids=new Set([...builtins,...db.custom].map(e=>e.id));
  const val=x=>typeof x==='string'&&x.length<=100||typeof x==='number'&&Number.isFinite(x);
  const part=(v,n)=>v===undefined||(typeof v==='string'&&v.length<=n&&/^\d*$/.test(v));
  return !!d&&goodId(d.id)&&typeof d.name==='string'&&d.name.length<=100&&goodDate(d.date)&&goodCreated(d.created)&&
    (d.editing===undefined||typeof d.editing==='boolean')&&Array.isArray(d.items)&&
    d.items.every(x=>x&&ids.has(x.eid)&&goodNote(x.note)&&Array.isArray(x.sets)&&
      x.sets.every(y=>y&&val(y.w)&&val(y.r)&&part(y.min,4)&&part(y.sec,2)&&y.t===undefined));
}
function backup(){return {...state,draft:clone(draft)};}
async function protectStorage(){const el=$('#storageInfo');try{if(!navigator.storage?.persist){el.textContent='Persistent storage is not supported here. Export backups regularly.';return}const granted=await navigator.storage.persist();el.textContent=granted?'Persistent storage granted. Still keep backups.':'Not granted by this browser. Keep regular backups.';}catch{el.textContent='Could not request storage protection. Keep regular backups.';}}
function download(name,body,type){const url=URL.createObjectURL(new Blob([body],{type})),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);}
function csv(){const quote=x=>'"'+String(x).replace(/^(?:[\s]*[=+\-@]|[\t\r\n])/,"'$&").replace(/"/g,'""')+'"';const rows=[['Date','Workout','Exercise','Set','Weight (lb)','Reps','Volume (lb)','Time (seconds)','Exercise note']];for(const s of sorted().reverse())for(const x of s.items)x.sets.forEach((y,i)=>rows.push([s.date,s.name,ex(x.eid).name,i+1,y.w??'',y.r??'',y.w!=null&&y.r!=null?y.w*y.r:'',y.t??'',x.note??'']));download('overload-workouts-'+today()+'.csv',rows.map(r=>r.map(quote).join(',')).join('\r\n'),'text/csv;charset=utf-8');}
function captureEditor(){if(editor&&$('#routineName'))editor.name=$('#routineName').value;}
function saveRoutine(){captureEditor();if(!editor.name.trim()||!editor.items.length){toast('Enter a name and add at least one exercise.');return}if(editor.items.some(x=>!Number.isSafeInteger(+x.sets)||+x.sets<1||+x.sets>10000)){toast('Enter a positive whole number of sets.');return}const r={id:editor.id,name:editor.name.trim(),items:editor.items.map(x=>({eid:x.eid,sets:+x.sets}))};state.routines=state.routines.filter(x=>x.id!==r.id);state.routines.push(r);editor=null;mode='home';if(!change()){render();toast('Routine is in memory only. Export a backup.');return}render();toast('Routine saved');}
async function handle(action,b){const i=Number(b.dataset.i),j=Number(b.dataset.j),eid=b.dataset.id;switch(action){
case 'tab':switchTab(b.dataset.tab);break;
case 'new-routine':editor={id:id(),name:'',items:[],isNew:true};mode='editor';render();break;
case 'edit-routine':{const r=state.routines.find(x=>x.id===eid);if(r){editor={...clone(r),isNew:false};mode='editor';render();}break}
case 'cancel-routine':editor=null;mode='home';render();break;
case 'save-routine':saveRoutine();break;
case 'move-routine':{captureEditor();const n=i+Number(b.dataset.dir);if(n>=0&&n<editor.items.length)[editor.items[i],editor.items[n]]=[editor.items[n],editor.items[i]];render();break}
case 'remove-routine-item':captureEditor();editor.items.splice(i,1);render();break;
case 'duplicate-routine':captureEditor();editor={...clone(editor),id:id(),name:editor.name+' copy',isNew:true};render();break;
case 'delete-routine':if(confirm('Delete this routine? Past workouts will remain.')){state.routines=state.routines.filter(r=>r.id!==editor.id);editor=null;mode='home';change();render();}break;
case 'pick-routine':captureEditor();pick('routine');break;
case 'pick-session':pick('session');break;
case 'choose-exercise':choose(eid);break;
case 'filter':{
  category=b.dataset.category;
  for(const el of modal.querySelectorAll('[data-category]'))el.setAttribute('aria-pressed',String(el===b));
  $('#customGroup').value=['cardio','hold'].includes(category)?kinds[category]:'Other';
  refreshLibrary();break;
}
case 'create-exercise':{
  const name=$('#customName').value.trim(),group=$('#customGroup').value;
  if(!name){toast('Enter an exercise name');break}
  const existing=[...state.custom,...builtins].find(e=>normalizeName(e.name)===normalizeName(name));
  if(existing){choose(existing.id);break}
  const e={id:id(),name,group};
  state.custom.push(e);change();choose(e.id);break;
}
case 'note':noteDialog(i);break;
case 'kind':changeKind(i);break;
case 'set-kind':{
  const x=draft.items[i], e=state.custom.find(c=>c.id===x.eid);
  if(!e||!Object.hasOwn(kinds,b.dataset.kind))break;
  e.kind=b.dataset.kind;
  if(e.kind==='strength'&&[kinds.cardio,kinds.hold].includes(e.group))e.group='Other';
  saveDraft();closeModal();render();break;
}
case 'close-modal':closeModal();break;
case 'start':{const r=state.routines.find(x=>x.id===eid);if(r)start(r);break}
case 'start-empty':start(null);break;
case 'resume':mode='session';render();break;
case 'add-set':draft.items[i].sets.push({w:'',r:''});saveDraft();render();break;
case 'remove-set':draft.items[i].sets.splice(j,1);saveDraft();render();break;
case 'remove-exercise':if(confirm('Remove this exercise and its entered sets?')){draft.items.splice(i,1);saveDraft();render();}break;
case 'finish':finish();break;
case 'discard':if(confirm('Discard this unsaved workout?')){draft=null;saveDraft();mode='home';render();}break;
case 'open-history':detail=eid;tab='history';render();window.scrollTo(0,0);break;
case 'back-history':switchTab('history');break;
case 'edit-history':{const s=state.sessions.find(x=>x.id===eid);if(s)start(null,s.date,s);break}
case 'delete-history':if(confirm('Permanently delete this logged workout?')){state.sessions=state.sessions.filter(s=>s.id!==eid);const saved=change();detail=null;render();toast(saved?'Workout deleted':'Storage failed. Deletion not saved.');}break;
case 'log-past':pastModal();break;
case 'past-continue':{const d=$('#pastDate').value,r=state.routines.find(x=>x.id===$('#pastRoutine').value);if(!d||d>today()){toast('Choose a valid past date');break}closeModal();start(r,d);break}
case 'day-info':{const d=b.dataset.date,ss=sorted().filter(s=>s.date===d);openModal(`${mhead(fmt(d))}<div class="stack">${ss.length?ss.map(s=>`<button class="historyitem" data-action="day-open" data-id="${s.id}"><b>${esc(s.name)}</b><span>${stats(s).sets} sets ›</span></button>`).join(''):'<p class="muted">No workouts logged.</p>'}${btn('Log workout on this date','day-log','ghost full',`data-date="${d}"`)}</div>`);break}
case 'day-open':closeModal();detail=eid;tab='history';render();break;
case 'day-log':{const d=b.dataset.date;pastModal();$('#pastDate').value=d;break}
case 'exercise-progress':selectedExercise=eid;tab='progress';metric=defaultMetric(eid);period='365';render();window.scrollTo(0,0);break;
case 'back-progress':switchTab('progress');break;
case 'theme':put('ol-theme',b.dataset.value);render();break;
case 'recover-raw':if(storedText!==null)download('overload-original-'+today()+'.json',storedText,'application/json');break;
case 'export-json':download('overload-backup-'+today()+'.json',JSON.stringify(backup(),null,2),'application/json');break;
case 'export-csv':csv();break;
case 'import':$('#importFile').click();break;
case 'protect-storage':await protectStorage();break;}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-action]');if(!b||b.disabled)return;e.preventDefault();Promise.resolve(handle(b.dataset.action,b)).catch(err=>{console.error(err);toast(err.message||'Something went wrong')})});
document.addEventListener('input',e=>{const t=e.target,i=Number(t.dataset.i),j=Number(t.dataset.j);if(t.id==='librarySearch')refreshLibrary();
else if(t.dataset.field==='note'&&draft){
  draft.items[i].note=t.value;
  saveDraft();
  updateNoteButton(i);
}
else if((t.dataset.field==='min'||t.dataset.field==='sec')&&draft){
  const v=t.value.replace(/[^0-9]/g,'');
  t.value=v;
  const set=draft.items[i].sets[j];
  set[t.dataset.field]=v;
  updateTimeHints(t,set);
  saveDraft();
}
else if(t.id==='progressSearch')document.querySelectorAll('#progressList [data-search]').forEach(el=>el.hidden=!el.dataset.search.includes(t.value.toLowerCase()));else if(t.id==='routineName'&&editor)editor.name=t.value;else if(t.dataset.field==='planned'&&editor)editor.items[i].sets=t.value;else if(t.id==='sessionName'&&draft){draft.name=t.value;saveDraft()}else if(t.dataset.field==='weight'&&draft){draft.items[i].sets[j].w=t.value;saveDraft()}else if(t.dataset.field==='reps'&&draft){draft.items[i].sets[j].r=t.value;saveDraft()}});
document.addEventListener('focusout',e=>{
  const t=e.target;
  if(draft?.items[Number(t.dataset.i)]?.sets[Number(t.dataset.j)]&&t.dataset.field==='sec'&&t.value.length===1){
    t.value=t.value.padStart(2,'0');
    draft.items[Number(t.dataset.i)].sets[Number(t.dataset.j)].sec=t.value;
    saveDraft();
  }
});
document.addEventListener('change',async e=>{const t=e.target;if(t.id==='sessionDate'&&draft){if(!t.value||t.value>today()){t.value=draft.date;toast('Choose a valid date');return}draft.date=t.value;saveDraft();render()}else if(t.id==='metric'){metric=t.value;render()}else if(t.id==='period'){period=t.value;render()}else if(t.id==='importFile'&&t.files[0]){try{if(t.files[0].size>20*1024*1024)throw new Error('Backup exceeds the 20 MB import limit');const d=JSON.parse(await t.files[0].text()), importedDraft=d?.draft??null;if(!validData(d)||!validDraft(importedDraft,d))throw new Error('Invalid or incompatible backup');if(!confirm('Replace all local data, including any in-progress workout, with this backup? Export your current data first if you want to keep it.'))return;const oldState=state,oldDraft=draft;state={version:1,custom:d.custom,routines:d.routines,sessions:d.sessions};draft=importedDraft;if(!persist(true)){state=oldState;draft=oldDraft;throw new Error('Restore failed: device storage unavailable')}storageError='';editor=null;detail=null;selectedExercise=null;mode=draft?'session':'home';render();toast('Backup restored');}catch(err){toast(err.message)}finally{t.value=''}}});
modal.addEventListener('cancel',()=>{picker=null});
// No remote API calls. Only app assets are served by the static host.
// Opening a new release must never replace existing records, even on a read error.
if(locked || storageError || (storedText!==null && !existing?.state) ||
   !validData(state) || !validDraft(draft,state)){
  locked=true;
  storageError='Could not load local data. Your stored copy has been left untouched.';
}
render();
if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>{const el=$('#offlineWarning');el.hidden=false;});
