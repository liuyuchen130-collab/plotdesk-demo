'use strict';
const $=id=>document.getElementById(id);
const icons={
  plot:'<circle cx="12" cy="12" r="7.3"/><circle cx="12" cy="12" r="1.7"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4"/>',
  edit:'<path d="m14 5 5 5M4 20l5-1L21 7a2 2 0 0 0 0-3l-1-1a2 2 0 0 0-3 0L5 15z"/>',
  curve:'<path d="M3 18C8 18 6 6 12 6s4 12 9 12"/><rect x="1" y="16" width="4" height="4" rx="1" fill="white"/><rect x="10" y="4" width="4" height="4" rx="1" fill="white"/><rect x="19" y="16" width="4" height="4" rx="1" fill="white"/>',
  ruler:'<path d="M3 15 15 3a1.5 1.5 0 0 1 2 0l4 4a1.5 1.5 0 0 1 0 2L9 21a1.5 1.5 0 0 1-2 0l-4-4a1.5 1.5 0 0 1 0-2ZM6 12l2 2m1-5 3 3m0-6 2 2"/>',
  up:'<path d="M12 20V4m-7 7 7-7 7 7"/>',right:'<path d="M4 12h16m-7-7 7 7-7 7"/>',
  left:'<path d="M20 12H4m7 7-7-7 7-7"/>',down:'<path d="M12 4v16m-7-7 7 7 7-7"/>',
  prev:'<path d="m15 6-6 6 6 6"/>',next:'<path d="m9 6 6 6-6 6"/>',chev:'<path d="m6 9 6 6 6-6"/>',
  reset:'<path d="M4 9a8.7 8.7 0 1 1 0 7m0-13v6h6"/>',
  undo:'<path d="M4 10h10a6 6 0 0 1 0 12h-4M9 5l-5 5 5 5" transform="translate(0 -1.5)"/>',
  redo:'<path d="M20 10H10a6 6 0 0 0 0 12h4m1-17 5 5-5 5" transform="translate(0 -1.5)"/>',
  plus:'<path d="M12 5v14m-7-7h14"/>',minus:'<path d="M5 12h14"/>',
  close:'<path d="m6 6 12 12M6 18 18 6"/>',yes:'<path d="m5 12 4 4L19 6"/>',
  keyboard:'<rect x="1.5" y="5" width="21" height="14" rx="3"/><path d="M5 9h.2m3.3 0h.2m3.2 0h.2m3.2 0h.2m3.2 0h.2M5 12h.2m3.3 0h.2m3.2 0h.2m3.2 0h.2m3.2 0h.2M8.5 15h7"/>',
  help:'<circle cx="12" cy="12" r="9.3"/><path d="M9.6 9a2.5 2.5 0 1 1 3.5 2.3c-.9.4-1.1.9-1.1 1.8m0 3h.01"/>',
  save:'<circle cx="12" cy="12" r="9"/><path d="m8 12 2.6 2.6L16 9"/>',
  trash:'<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15m-8 4v7m4-7v7"/>',
  grid:'<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 12h18M12 3v18"/>',
  point:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3" fill="currentColor" stroke="none"/>',
  download:'<path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/>',
  print:'<path d="M6 8V3h12v5M6 17H3V8h18v9h-3"/><path d="M6 14h12v7H6zM17 11h.5"/>',
  two:'<rect x="1.4" y="7" width="9" height="10" rx="2"/><rect x="13.6" y="7" width="9" height="10" rx="2"/>',
  one:'<rect x="5" y="5" width="14" height="14" rx="3"/><circle cx="12" cy="12" r="3"/>',
  book:'<path d="M4 19V5q0-2 2-2h14v18H6q-2 0-2-2t2-2h14M8 7h8"/>'
};
const ic=(name,size=0)=>`<svg aria-hidden="true" viewBox="0 0 24 24" class="ico"${size?` style="width:${size}px;height:${size}px"`:''}>${icons[name]||''}</svg>`;
const clamp=(a,l,h)=>Math.max(l,Math.min(h,a)), round=x=>Math.round(x*1e5)/1e5;
const fmt=x=>String(+x.toFixed(2)).replace('-','−');
const cp=x=>JSON.parse(JSON.stringify(x));
const same=(a,b)=>Math.abs(a.x-b.x)<1e-9&&Math.abs(a.y-b.y)<1e-9;
const coord=a=>custom?`(${asTick(a.x,'x')}, ${asTick(a.y,'y')})`:`(${fmt(a.x)}, ${fmt(a.y)})`;
const tools={plot:'Plot',edit:'Edit',curve:'Curve',ruler:'Ruler'};
const modes={keyboard:'Keyboard & mouse',two:'2 switches',one:'1 switch'};
// Only the coordinate domain differs between exercises. Keep it consistent across
// keyboard nudges, pointer hits, scanning, zoom, undo, and printed graphs.
const args=new URLSearchParams(location.search);
const bridge=args.get('book')==='1'&&parent!==window?parent.paperBridge:null;
if(bridge)window.addEventListener('keydown',bridge.key,true);
// Assessment is fixed for a launch. The paper and the blank grid support both modes.
const assessment=args.get('assessment')==='1';
const exam=args.get('task')==='paper', guided=!assessment&&!exam&&args.get('task')==='practice';
const startKind=exam?'paper':assessment||args.get('task')==='blank'?'blank':'warm';
const manualTable=assessment&&exam;
const inputMode=guided?'two':['two','one','manual'].includes(args.get('mode'))?args.get('mode'):'keyboard';
// Blank workbooks share one axis definition across rendering, movement and export.
const custom=!!bridge?.clean;
const defaults={xmin:'0',xmax:'6',xstep:'1',xlabel:'x',ymin:'-1',ymax:'6',ystep:'1',ylabel:'y',precision:'0.1'};
let minX=0,maxX=exam?5:6,minY=exam?0:-1,maxY=exam?7:6;
let gridDraft,fieldKey,fieldValue,upperPad=false,replaceField=true,lineIndex=-1;
const escapeGrid=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
function parseUnit(str){
 const t=String(str).trim().replace(/pi/ig,'π').replaceAll('−','-');
 const pi=t.match(/^(-?)(\d*\.?\d*)π(?:\/(\d+))?$/)
 if(pi)return (pi[1]?-1:1)*Number(pi[2]||1)*Math.PI/Number(pi[3]||1)
 return /^-?(?:\d+\.?\d*|\.\d+)$/.test(t)?Number(t):NaN
}
const gridValue=k=>parseUnit((G.grid||defaults)[k]);
function asTick(v,axis){
 if(Math.abs(v)<1e-9)return '0'
 if(G.grid&&['min','max','step'].some(k=>/π|pi/i.test(G.grid[axis+k]))){
  for(let d=1;d<=24;d++){
   const n=v*d/Math.PI
   if(Math.abs(Math.round(n)-n)<1e-6)return (n<0?'−':'')+(Math.abs(Math.round(n))===1?'':Math.abs(Math.round(n)))+'π'+(d===1?'':'/'+d)
  }
 }
 return String(+v.toFixed(5)).replace('-','−')
}
function syncAxes(){
 if(!custom)return
 minX=gridValue('xmin');maxX=gridValue('xmax')
 minY=gridValue('ymin');maxY=gridValue('ymax')
 step=graphSteps()[0];view=null;zoom=0
 cur={x:clamp(cur.x,minX,maxX),y:clamp(cur.y,minY,maxY)}
}
function graphSteps(){
 if(!G.grid)return [.1,.5,1]
 const delta=gridValue('precision')
 return [1,5,10].map(n=>Number((delta*n).toPrecision(11)))
}
// Taps and scanning include both bounds and every multiple of the step.
function stops(axis){
 const lo=axis==='x'?minX:minY,hi=axis==='x'?maxX:maxY
 const delta=G.grid?gridValue('precision'):.1
 const start=Math.floor((lo+1e-9)/delta)+1,end=Math.ceil((hi-1e-9)/delta)-1
 const size=Math.max(0,end-start+1)+1
 const value=i=>i<=0?lo:i>=size?hi:+((start+i-1)*delta).toFixed(10)
 return {size,value,nearest:v=>{
  const i=clamp(Math.round(v/delta)-start+1,1,Math.max(1,size-1))
  return [value(i),lo,hi].reduce((a,b)=>Math.abs(v-a)<=Math.abs(v-b)?a:b)
 }}
}
function snapAxis(v,axis){return stops(axis).nearest(v)}
function moveAxis(v,axis,amount){
 if(!amount)return v
 const low=axis==='x'?minX:minY,high=axis==='x'?maxX:maxY
 const x=clamp(v+amount,low,high)
 if(Math.abs(x-high)<1e-9)return high
 if(Math.abs(x-low)<1e-9)return low
 return +x.toFixed(10)
}
function drawTicks(a,axis,pixel,edge1,edge2,cross,font){
 const horizontal=axis==='x'
 const span=horizontal?maxX-minX:maxY-minY
 const lo=horizontal?minX:minY,hi=lo+span
 const interval=gridValue(axis+'step'),first=Math.ceil(lo/interval-1e-8)
 const size=Math.abs(pixel(lo+interval)-pixel(lo))
 const widest=Math.max(asTick(hi,axis).length,asTick(lo,axis).length,asTick(lo+interval,axis).length)
 const space=horizontal?Math.max(30,widest*font*.58+9):font+9
 const skip=Math.max(1,Math.ceil(space/size))
 const minor=size>=55?10:size>=25?5:1
 for(let j=Math.ceil(lo/interval*minor-1e-8);j<=Math.floor(hi/interval*minor+1e-8);j++){
  const v=j*interval/minor,p=pixel(v)
  if(p<edge1-.1||p>edge2+.1)continue
  const major=j%minor===0
  a.paths[major?2:minor===10&&j%5===0?1:0]+=horizontal?`M${p} ${a.top}V${a.bottom}`:`M${a.left} ${p}H${a.right}`
  if(!major)continue
  a.ticks+=horizontal?`M${p} ${cross}v5`:`M${cross} ${p}h-5`
  if((j/minor-first)%skip!==0)continue
  const x=horizontal?p:a.left-8,y=horizontal?a.bottom+font+6:p+font*.33
  a.labels+=svgText(x,y,asTick(v,axis),`text-anchor="${horizontal?'middle':'end'}"`)
 }
}
const allLines=()=>[...(G.lines||[]),...(G.line?[G.line]:[])];
function setLine(i,line){
 if(!custom){G.line=line;return}
 const list=allLines()
 if(i<0)list.push(line)
 else if(line)list[i]=line
 else list.splice(i,1)
 G.line=list.pop()||null;G.lines=list
}
const layer=()=>G.layer||1;
const allSets=()=>[...(G.sets||[]),{id:layer(),points:G.points,bends:G.bends}].sort((a,b)=>a.id-b.id)
const inkFor=id=>['#2453ce','#9d3490','#a14907','#5840ad','#006d7c'][(id-1)%5]
function selectSet(id,remove=false){
 const list=allSets()
 let selected=list.find(v=>v.id===id)
 if(!selected)selected={id:list.at(-1).id+1,points:[],bends:null}
 const others=list.filter(v=>v.id!==selected.id)
 if(remove)selected=others.shift()||{id:1,points:[],bends:null}
 G.sets=others;G.layer=selected.id;G.points=selected.points;G.bends=selected.bends
}
const gridFieldNames={xlabel:'Horizontal label',ylabel:'Vertical label',xmin:'X minimum',xmax:'X maximum',xstep:'X tick spacing',ymin:'Y minimum',ymax:'Y maximum',ystep:'Y tick spacing',precision:'Smallest step',x:'Horizontal value',y:'Vertical value'}
function gridGroup(id,label,html){
 return `<div id="gRow${id}" class="gridRow" aria-label="${label}">${html}</div>`
}
function settingsFields(keys){
 return keys.map(k=>{
  const label=gridFieldNames[k],v=escapeGrid(gridDraft[k])
  if(mode!=='keyboard')return btn('field-'+k,`<small>${label}</small><strong>${v||'Blank'}</strong>`,'','gridField')
  return `<label><small>${label}</small><input id="field-${k}" value="${v}" maxlength="18" autocomplete="off" spellcheck="false"></label>`
 }).join('')
}
function gridPanel(kind){
 const done=btn('applyGrid',kind==='axes'?'Apply axes':'Move cursor','','primary')
 if(kind==='axes'||kind==='position'){
  let body=kind==='axes'?gridGroup('X','Horizontal axis',settingsFields(['xlabel','xmin','xmax','xstep']))+
   gridGroup('Y','Vertical axis',settingsFields(['ylabel','ymin','ymax','ystep']))+
   gridGroup('Size','Movement',settingsFields(['precision'])+'<p>Step controls cursor movement and tap precision. Shift + arrow moves one tick.</p>'):
   gridGroup('XY','Coordinates',settingsFields(['x','y']))
  body+=`<p class="gridHelp">${kind==='axes'?'Use up to 100 major intervals per axis. ':''}You can also enter π, 2π or π/2.</p>`
  return [kind==='axes'?'Axes & precision':'Move to a position',body+'<div role="alert" id="gridError"></div>'+pair(btn('dismiss','Cancel'),done)]
 }
 if(kind==='field'){
  const type=fieldKey.endsWith('label')
  const rows=type?['abcdef','ghijkl','mnopqr','stuvwx','yz ()/','123450','6789−.']:['12345','67890','-.π/']
  const keys=rows.map((r,i)=>{
   const text=upperPad?r.toUpperCase():r
   return gridGroup(i,[...text].join(' '),[...text].map(c=>btn('gkey'+c.codePointAt(0),c===' '?'␣':c,c===' '?'Space':c)).join(''))
  }).join('')
  return [gridFieldNames[fieldKey],`<output id="gValue" aria-live="polite">${escapeGrid(fieldValue)}</output>`+keys+gridGroup('Edit','Edit field',btn('gDelete','Delete')+btn('gClear','Clear')+(type?btn('gCase',upperPad?'abc':'ABC'):''))+btn('gKeep','Keep field','','primary foot')]
 }
 if(kind==='layers'){
  const sets=allSets()
  const items=sets.map(v=>btn('layer-'+v.id,`<i style="background:${inkFor(v.id)}"></i> Set ${v.id} · ${v.points.length} points${v.bends?' · Curve':''}${v.id===layer()?' · Active':''}`,'','setChoice')).join('')
  return ['Points & curves',`<p class="lead">Each set has its own points and curve. Choose a set to work on it.</p>`+
   btn('layer-new','+ New point set','','primary',sets.some(v=>!v.points.length)?'disabled':'')+items+
   (G.points.length?btn('layer-remove','Remove set '+layer(),'','danger'):'')+btn('dismiss','Back to graph')]
 }
 if(kind==='lines'){
  return ['Ruler lines','<p class="lead">Draw another line or adjust a saved line. Each line has its own pivot.</p>'+btn('line-new','+ New line','','primary')+
   allLines().map((l,i)=>btn('line-'+i,`Edit line ${i+1}`+(prefs.read?' · pivot '+coord(l):''))).join('')+btn('dismiss','Back to graph')]
 }
}
function openSettings(kind){
 if(kind==='axes')gridDraft=cp(G.grid||defaults)
 if(kind==='position')gridDraft={x:'',y:''}
 showDialog(kind)
 if(mode==='keyboard'&&['axes','position'].includes(kind))D.querySelector('input').select()
}
function gridAction(id){
 if(activeDialog==='field'){
  if(id==='gKeep'){
   gridDraft[fieldKey]=fieldValue
   return showDialog('precision' in gridDraft?'axes':'position')
  }
  if(id==='gCase'){upperPad=!upperPad;return showDialog('field')}
  if(id==='gDelete')fieldValue=fieldValue.slice(0,-1)
  if(id==='gClear')fieldValue=''
  if(id.startsWith('gkey'))fieldValue=((replaceField?'':fieldValue)+String.fromCodePoint(+id.slice(4))).slice(0,18)
  replaceField=false;$('gValue').textContent=fieldValue;resetScanner();return
 }
 if(id.startsWith('field-')){
  fieldKey=id.slice(6);fieldValue=gridDraft[fieldKey];upperPad=false;replaceField=true
  return showDialog('field')
 }
 if(id==='applyGrid'){
  for(const el of D.querySelectorAll('input'))gridDraft[el.id.slice(6)]=el.value.trim()
  const d=gridDraft,value=k=>parseUnit(d[k])
  const warn=s=>{$('gridError').textContent=s;say(s)}
  if(activeDialog==='position'){
   if(![value('x'),value('y')].every(Number.isFinite))return warn('Enter both coordinates.')
   if(value('x')<minX||value('x')>maxX||value('y')<minY||value('y')>maxY)return warn('Choose a position inside the axes.')
   cur={x:value('x'),y:value('y')};closeDialog();$('surface').focus();return
  }
  for(const a of ['x','y']){
   const lo=value(a+'min'),hi=value(a+'max'),major=value(a+'step')
   if(![lo,hi,major].every(n=>Number.isFinite(n)&&Math.abs(n)<=1e6)||hi-lo<.00001)return warn('Enter increasing bounds between −1,000,000 and 1,000,000.')
   if(!(major>0&&major<=hi-lo+1e-9&&(hi-lo)/major<=100.000001))return warn('Use a positive tick spacing that gives 1 to 100 intervals.')
   const objects=[...allSets().flatMap(s=>s.points),...allLines()]
   if(objects.some(p=>p[a]<lo-1e-9||p[a]>hi+1e-9))return warn('A point or pivot would be outside this range. Widen it or move the mark first.')
  }
  if(!(value('precision')>=.00001&&value('precision')<=Math.min(value('xmax')-value('xmin'),value('ymax')-value('ymin'))))return warn('Choose a step of at least 0.00001 that fits both axes.')
  commit(()=>{G.grid=cp(d);syncAxes()})
  changeTool('plot',true);closeDialog();$('surface').focus();return
 }
 if(id.startsWith('layer-')){
  if(id==='layer-remove'&&activeDialog!=='removeSet')return showDialog('removeSet')
  commit(()=>selectSet(id==='layer-remove'?layer():Number(id.slice(6)),id==='layer-remove'))
  closeDialog();changeTool('plot',true);$('surface').focus();return
 }
 if(id.startsWith('line-')){
  const i=id==='line-new'?-1:+id.slice(5)
  closeDialog();changeTool('ruler',true)
  lineIndex=i
  if(i>=0){
   const l=allLines()[i];cur=position(l);angle=l.a;turn=true;rulerOriginal=cp(l)
  }
  render();$('surface').focus();return
 }
}
const source='https://www.cambridgeinternational.org/Images/526143-june-2024-question-paper-21.pdf#page=12';
const initial=kind=>({kind,points:(kind==='warm'?[[1,5],[1.5,2],[2,1],[2.5,.8],[6,5]]:[]).map(([x,y],id)=>({id:id+1,x,y})),uid:6,bends:null,line:null});
let G=initial(startKind),past=[],future=[],tool='plot',cur=startKind==='warm'?{x:3,y:2}:{x:0,y:0},picked=null,step=.1,index=0,view,zoom=0;
let bend={},bundo=[],bredo=[],turn=false,angle=0,rulerOriginal=null,activeDialog='',modalFocus=null;
const levels=[1,1.5,2,3,4], STORE=(assessment?'plotdesk:assessment:v1:':'plotdesk:v1:')+(guided?'practice':startKind)+':'+inputMode;
let glide=null, glideTimer=0, glideEnabled=true;
let prefs={read:true,contrast:false,repeat:false,speed:1600},mode='keyboard',scanTimer,scanPos=0,scanGroup='',scanName='',toastTimer,liveTimer;
let saved=true;
try{
 const loaded=bridge?bridge.data:JSON.parse(localStorage.getItem(STORE));
 if(loaded&&loaded.G&&Array.isArray(loaded.G.points)&&loaded.G.points.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y))){
   G=loaded.G;cur=loaded.cur||cur;past=loaded.past||[];future=loaded.future||[];
   Object.assign(prefs,loaded.prefs);
 }
}catch(e){saved=false}
if(bridge){
 prefs.speed=bridge.pref.interval;prefs.contrast=bridge.pref.contrast;prefs.repeat=bridge.pref.guard;
 if(!bridge.example)document.querySelector('.question').hidden=true;
}
syncAxes();
if(assessment)Object.defineProperty(prefs,'read',{value:false,writable:false,configurable:false});
function persist(){
 if(bridge){
  const img=G.grid||G.points.length||G.line||G.sets?.some(v=>v.points.length)?'data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="1068" height="650"><rect width="100%" height="100%" fill="white"/>'+graph(1068,650,true)+'</svg>'):'';
  bridge.update({G,cur:custom?position(cur):onGrid(cur),past:past.slice(-35),future:future.slice(-35),prefs},img);
  $('save').textContent='In your booklet';return
 }
 try{localStorage.setItem(STORE,JSON.stringify({G,cur:onGrid(cur),past:past.slice(-35),future:future.slice(-35),prefs}));saved=true}
 catch(e){saved=false}
 const msg=saved?'Saved locally':'Session only';
 if($('save').textContent!==msg)$('save').innerHTML=(saved?ic('save'):ic('help'))+`<span>${msg}</span>`;
 $('save').title=saved?'Confirmed work is kept in this browser.':'Browser storage is unavailable. Save your graph before closing.';
}
function say(s){clearTimeout(liveTimer);liveTimer=setTimeout(()=>$('live').textContent=s,70)}
function toast(s){
 clearTimeout(toastTimer);$('message').textContent=s;$('message').hidden=false;say(s);
 toastTimer=setTimeout(()=>$('message').hidden=true,2450);
}
const points=()=>G.points.slice().sort((a,b)=>a.x-b.x||a.y-b.y);
const key=(a,b)=>a.id+'_'+b.id;
const find=()=>G.points.find(p=>p.id===picked);
const position=p=>({x:p.x,y:p.y});
function nearest(q){
 return points().sort((a,b)=>(a.x-q.x)**2+(a.y-q.y)**2-(b.x-q.x)**2-(b.y-q.y)**2)[0]
}
function resetDraft(){
 lineIndex=-1;bend=cp(G.bends||{});index=0;bundo=[];bredo=[];turn=false;picked=null;angle=0;rulerOriginal=null;
}
function commit(change){
 past.push(cp(G));if(past.length>125)past.shift();future=[];change();persist();
}
function changeTool(t,force=false){
 justPlaced=false;
 if(mode==='two'&&(t==='edit'||tool==='edit')){scanGroup='';scanName='';scanPos=0;editDir=''} 
 if(t===tool&&!force)return;
 resetDraft();tool=t;
 if(t==='edit'&&G.points.length){const last=G.points[G.points.length-1],p=last.id>=6?last:nearest(cur);picked=p.id;cur=position(p)}
 if(t==='ruler'&&G.line&&!custom){cur=position(G.line);angle=G.line.a;turn=true;rulerOriginal=cp(G.line)}
 if(t==='curve'&&G.points.length>1)centerSegment();
 render(true);say($('toolTitle').textContent+'. '+$('how').textContent)
}
function centerSegment(){
 const pp=points();index=clamp(index,0,pp.length-2);
 const a=pp[index],b=pp[index+1];if(!a||!b)return;
 cur={x:(a.x+b.x)/2,y:(a.y+b.y)/2+(bend[key(a,b)]||0)};
}
function onGrid(p){if(custom)return {x:snapAxis(p.x,'x'),y:snapAxis(p.y,'y')};return {x:clamp(Math.round(p.x*10)/10,0,maxX),y:clamp(Math.round(p.y*10)/10,minY,maxY)}}
function undo(redo=false){
 let f=redo?future:past,t=redo?past:future;
 if(tool==='curve'&&(redo?bredo:bundo).length){
  (redo?bundo:bredo).push({bend:cp(bend),index});
  const rec=(redo?bredo:bundo).pop();index=rec.index;bend=rec.bend;centerSegment();render();toast(redo?'Bend restored':'Bend undone');return;
 }
 if(!f.length){toast(redo?'Nothing to redo':'Nothing to undo');return}
 const old=G;t.push(cp(G));G=f.pop();syncAxes();
 const moved=G.points.find(p=>old.points.some(o=>o.id===p.id&&!same(o,p)));
 const formerlyMissing=G.points.find(p=>!old.points.some(o=>o.id===p.id));
 const disappeared=old.points.find(p=>!G.points.some(o=>o.id===p.id));
 cur=onGrid(moved||formerlyMissing||disappeared||cur);
 changeTool('plot',true);persist();toast(redo?'Redone':'Undone')
}
let justPlaced=false,editDir='';
function add(){
 if(G.points.some(p=>same(p,cur)))return toast('A point is already here.');
 const p=position(cur);commit(()=>G.points.push({...p,id:G.uid++}));
 justPlaced=mode==='two';render();
 if(justPlaced)say(bridge?.clean?'Point placed. Edit is highlighted. Space advances, Enter selects.':'Point placed. Space to edit. Enter to continue plotting.');
 else toast('Point placed'+(prefs.read?' at '+coord(p):'')+(mode==='keyboard'?' · E to edit':''))
}
function pick(d){
 const a=points();if(!a.length)return toast('Place a point first.');
 let i=tool==='edit'?a.findIndex(p=>p.id===picked):a.findIndex(p=>same(p,cur));
 if(i<0&&d<0)i=0;
 const p=a[(i+d+a.length)%a.length];cur=position(p);if(tool==='edit')picked=p.id;
 render();say('Point '+(a.indexOf(p)+1)+(prefs.read?' '+coord(p):''))
}
function movePoint(){
 const p=find();if(!p)return changeTool('plot');
 if(G.points.some(q=>q.id!==picked&&same(q,cur)))return toast('Choose an empty position.');
 if(!same(p,cur))commit(()=>{
  if(!custom&&G.line&&same(G.line,p))Object.assign(G.line,cur);
  Object.assign(p,cur)
 });
 else return changeTool('plot',true);
 changeTool('plot',true);toast('Point moved'+(prefs.read?' to '+coord(cur):''))
}
function removePoint(){
 let p=find();if(!p)return;
 commit(()=>{G.points=G.points.filter(q=>q.id!==p.id);if(G.points.length<2)G.bends=null});
 changeTool(G.points.length?'edit':'plot',true);
 toast('Point deleted. Undo to restore.')
}
function bendTo(v){
 let pp=points();if(pp.length<2)return;
 const a=pp[index],b=pp[index+1],k=key(a,b);
 bundo.push({index,bend:cp(bend)});bredo=[];if(bundo.length>120)bundo.shift();
 const y=(a.y+b.y)/2;
 bend[k]=round(clamp(round(v),minY-y,maxY-y));centerSegment();render();say(assessment?'Curve adjusted':'Bend '+fmt(bend[k]))
}
function nudge(dir,big=false){
 const dx=(dir==='right')-(dir==='left'),dy=(dir==='up')-(dir==='down');
 if(tool==='curve'){
  if(G.points.length<2)return;
  const pp=points(),len=pp.length-1;
  if(dx){index=(index+dx+len)%len;centerSegment();render();say('Section '+(index+1)+' of '+len);return}
  const k=key(pp[index],pp[index+1]);bendTo((bend[k]||0)+dy*(big?.25:.05)*(custom?gridValue('ystep'):1));return
 }
 if(tool==='ruler'&&turn){
  rotate((dy*10-dx)*(big?5:1));return;
 }
 if(tool==='edit'&&!find())return;
 const by=big?(custom?gridValue(dx?'xstep':'ystep'):1):step;
 const next=custom?{x:moveAxis(cur.x,'x',dx*by),y:moveAxis(cur.y,'y',dy*by)}:onGrid({x:cur.x+dx*by,y:cur.y+dy*by});
 if(same(next,cur)){toast('Edge of the grid');return}
 if(mode==='two'&&tool==='edit'&&!scanGroup){editDir=dir;scanName=dir}
 cur=next;render();say(prefs.read?'Cursor '+coord(cur):dir)
}
const angleWrap=t=>round(((t+90)%180+180)%180-90);
function rotate(deg){
 let r=view.sx/view.sy,rad=Math.PI/180;
 let a=Math.atan2(Math.sin(angle*rad),r*Math.cos(angle*rad))+deg*rad;
 angle=angleWrap(Math.atan2(Math.sin(a)*r,Math.cos(a))/rad);
 render();say(Math.abs(deg)+' degrees '+(deg>0?'anticlockwise':'clockwise'))
}
function confirm(){
 if(tool==='plot')return add();
 if(tool==='edit')return movePoint();
 if(tool==='curve'){
  if(G.points.length<2)return changeTool('plot');
  commit(()=>G.bends=cp(bend));cur=onGrid(cur);changeTool('plot');toast('Curve saved. Choose Curve to edit it.');return
 }
 if(!turn){
  turn=true;render();say('Pivot set. Rotate the ruler, then draw the line.');return
 }
 commit(()=>setLine(lineIndex,{...cur,a:angle}));changeTool('plot');toast('Line drawn. Choose Ruler to edit it.')
}
function discard(){
 if(tool==='edit'&&find()&&!same(cur,find())){cur=position(find());render();return}
 if(tool==='ruler'&&turn){turn=false;render();return}
 if(tool!=='plot'){cur=onGrid(cur);changeTool('plot');return}
 $('surface').focus({preventScroll:true})
}


const svgText=(x,y,txt,opts='')=>`<text x="${x}" y="${y}" ${opts}>${txt}</text>`;
function graph(w,h,exporting=false){
 const z=exporting?1:levels[zoom],tiny=w<540;
 const ml=custom?Math.min(w*.25,Math.max(tiny?40:52,Math.max(...[minY,maxY,gridValue('ystep')].map(n=>asTick(n,'y').length))*(tiny?7:9)+12)):tiny?31:50,mt=tiny?26:35,mr=tiny?26:40,mb=custom?(tiny?46:55):tiny?28:33;
 const gw=w-ml-mr,gh=h-mt-mb,r=ml+gw,b=mt+gh;
 const sx=gw*z/(maxX-minX),sy=gh*z/(maxY-minY);
 let x0=minX,y0=minY;
 if(z!==1){
  const ow=(maxX-minX)/z,oh=(maxY-minY)/z;
  const left=clamp(cur.x-ow*.85,minX,maxX-ow),right=clamp(cur.x-ow*.15,minX,maxX-ow);
  const bottom=clamp(cur.y-oh*.85,minY,maxY-oh),top=clamp(cur.y-oh*.15,minY,maxY-oh);
  x0=clamp(view&&view.z===z?view.x0:cur.x-ow*.5,left,right);
  y0=clamp(view&&view.z===z?view.y0:cur.y-oh*.5,bottom,top);
 }
 const X=x=>ml+(x-x0)*sx,Y=y=>b-(y-y0)*sy;
 if(!exporting)view={x0,y0,sx,sy,X,Y,l:ml,r,t:mt,b,z};
 const dark=prefs.contrast&&!exporting;
 const blue=custom?inkFor(layer()):dark?'#001eab':'#2856d7',navy='#182b49',amber=dark?'#aa3601':'#e75a0a',teal='#007763',font=tiny?12:15;
 const xy=p=>`${X(p.x)} ${Y(p.y)}`;
 const line=(x1,y1,x2,y2,attrs='')=>`<path d="M${x1} ${y1}L${x2} ${y2}" ${attrs}/>`;
 const circle=(x,y,rad,attrs)=>`<circle cx="${x}" cy="${y}" r="${rad}" ${attrs}/>`;
 let s=`<defs><clipPath id="paperClip"><rect x="${ml-.75}" y="${mt-.75}" width="${gw+1.5}" height="${gh+1.5}"/></clipPath></defs><g font-family="Segoe UI,Arial,sans-serif" font-size="${font}" font-weight="530" fill="${navy}">`;
 let paths=['','',''],ticks='',labels='';
 const axis=clamp(Y(0),mt,b),verticalAxis=clamp(X(0),ml,r);
 if(custom){
  const a={paths,labels:'',ticks:'',left:ml,right:r,top:mt,bottom:b}
  drawTicks(a,'x',X,ml,r,axis,font)
  drawTicks(a,'y',Y,mt,b,verticalAxis,font)
  ticks=a.ticks;labels=a.labels
 }else{
 for(let i=0;i<=maxX*10;i++){
  let x=X(i/10);if(x<ml-.1||x>r+.1)continue;
  const major=i%10===0;paths[major?2:i%5===0?1:0]+=`M${x} ${mt}V${b}`;
  if(major||z>=2&&i%5===0){
   ticks+=`M${x} ${axis}v5`;
   labels+=svgText(x-(i?0:9),axis+font+8,fmt(i/10),`text-anchor="${i?'middle':'end'}" stroke="white" stroke-width="3" paint-order="stroke"`)
  }
 }
 for(let i=minY*10;i<=maxY*10;i++){
  let y=Y(i/10);if(y<mt-.1||y>b+.1)continue;
  const major=i%10===0;paths[major?2:i%5===0?1:0]+=`M${ml} ${y}H${r}`;
  if(i!==0&&(major||z>=2&&i%5===0)){
   ticks+=`M${ml} ${y}h-5`;
   labels+=svgText(ml-10,y+font*.35,fmt(i/10),'text-anchor="end"')
  }
 }
 }
 const colors=dark?['#c9d6eb','#9db5ce','#617ca5']:['#e0e8f5','#c7d6eb','#a7bfdf'];
 s+=`<rect x="${ml}" y="${mt}" width="${gw}" height="${gh}" fill="${dark?'#fff':'#fcfdff'}"/>`;
 paths.forEach((p,i)=>s+=`<path d="${p}" stroke="${colors[i]}" stroke-width="${i===2?1.15:.85}" fill="none"/>`);
 s+=`<rect x="${ml}" y="${mt}" width="${gw}" height="${gh}" stroke="${colors[2]}" fill="none"/>
 <path d="M${verticalAxis} ${b}V${mt-10}M${ml} ${axis}H${r+11}${ticks}" fill="none" stroke="${navy}" stroke-width="1.7"/>
 <path d="M${verticalAxis} ${mt-14}l-4 9h8zM${r+14} ${axis}l-9 -4v8z"/>${labels}`;
 if(custom){
  const axisLabel='text-anchor="middle" font-size="'+(font+2)+'" font-weight="650"'
  const yName=(G.grid||defaults).ylabel,half=yName.length*(font+2)*.34+12
  const labelX=verticalAxis+half*2<r?verticalAxis+half:verticalAxis-half
  s+=svgText(clamp(labelX,half,w-half),mt-10,escapeGrid(yName),axisLabel)
  s+=svgText((ml+r)/2,h-7,escapeGrid((G.grid||defaults).xlabel),axisLabel)
 }else s+=`${svgText(ml+(tiny?9:12),mt-10,'y','font-family="Cambria,serif" font-size="'+(font+5)+'" font-style="italic" text-anchor="middle"')}
 ${svgText(r+(tiny?18:23),axis+5,'x','font-family="Cambria,serif" font-size="'+(font+5)+'" font-style="italic" text-anchor="middle"')}`;
 const pp=points(),editing=!exporting&&tool==='edit',shaping=!exporting&&tool==='curve'&&pp.length>=2,rotating=!exporting&&tool==='ruler'&&turn;
 const cc=shaping?bend:G.bends;
 const active=editing&&find()&&!same(cur,find());
 const px=X(cur.x),py=Y(cur.y);
 s+='<g clip-path="url(#paperClip)">';
 for(const set of G.sets||[]){
  const pts=set.points.slice().sort((a,b)=>a.x-b.x||a.y-b.y)
  const tint=inkFor(set.id)
  pts.forEach((p,i)=>{
   const a=pts[i-1]
   if(a&&set.bends){
    const ctrl={x:(p.x+a.x)/2,y:(p.y+a.y)/2+2*(set.bends[key(a,p)]||0)}
    s+='<path d="M'+xy(a)+'Q'+xy(ctrl)+' '+xy(p)+'" fill="none" stroke="'+tint+'" stroke-width="2.7"/>'
   }
   s+=circle(X(p.x),Y(p.y),tiny?4:5,'fill="'+tint+'" stroke="white" stroke-width="1.4"')
  })
 }
 if(cc){
  for(let i=0;i<pp.length-1;i++){
   const a=pp[i],o=pp[i+1],d=cc[key(a,o)]||0,ctrl={x:(a.x+o.x)/2,y:(a.y+o.y)/2+2*d};
   const sel=shaping&&i===index;
   s+=`<path d="M${xy(a)}Q${xy(ctrl)} ${xy(o)}" stroke="${sel?amber:blue}" stroke-width="${sel?4:2.7}" fill="none" stroke-linecap="round" ${shaping&&!sel?'opacity=".74"':''}/>`;
  }
 }
 function rule(p,preview,i=0){
  let rad=p.a*Math.PI/180,deg=-Math.atan2(Math.sin(rad)*sy,Math.cos(rad)*sx)*180/Math.PI;
  const dist=Math.ceil(Math.hypot(w,h)*z);
  let html=`<g data-mark="${preview?'preview':'line'}" transform="translate(${X(p.x)},${Y(p.y)}) rotate(${deg})">`;
  if(preview){
   html+=`<rect x="${-dist}" width="${dist*2}" y="-32" height="32" fill="#ffc355" fill-opacity=".28" stroke="#995818" stroke-opacity=".55"/>`;
   let marks='';for(let j=-Math.ceil(dist/7);j<=dist/7;j++)marks+=`M${j*7} -32v${j%10===0?17:j%5===0?12:6}`;
   html+=`<path d="${marks}" stroke="#893f10" stroke-width="1" opacity=".75"/>`;
  }
  return html+line(-dist,0,dist,0,`stroke="${preview?'#ad4a09':i%2?'#783d96':teal}" stroke-width="2.5" ${preview?'stroke-dasharray="9 4"':''}`)+'</g>'
 }
 allLines().forEach((l,i)=>{
  if(exporting||tool!=='ruler'||custom&&i!==lineIndex)s+=rule(l,false,i)
 })
 if(rotating)s+=rule({...cur,a:angle},true);
 if(glide&&!exporting&&glide.phase<4){
 const vertical=glide.phase<2;
 s+=line(vertical?px:ml,vertical?mt:py,vertical?px:r,vertical?b:py,'stroke="#dd5909" stroke-width="2.4" opacity=".85"');
 }else if(!exporting&&!shaping&&!rotating){
  const attrs=`stroke="${amber}" stroke-width="1.7" stroke-dasharray="6 4" opacity=".95"`;
  s+=line(verticalAxis,py,px,py,attrs)+line(px,axis,px,py,attrs);
  if(active)s+=line(X(find().x),Y(find().y),px,py,`stroke="${blue}" stroke-width="2" stroke-dasharray="3 4"`);
 }
 s+='</g>';
 for(const p of pp){
  let x=X(p.x),y=Y(p.y);
  if(x<ml-.01||x>r+.01||y<mt-.01||y>b+.01)continue;
  if((editing&&picked===p.id)||(shaping&&[index,index+1].includes(pp.indexOf(p)))){
   s+=circle(x,y,11,`fill="white" stroke="${blue}" stroke-width="2"`)
  }
  s+=circle(x,y,tiny?5.3:6.4,`fill="${editing&&picked===p.id&&active?'#93afea':blue}" stroke="white" stroke-width="1.7"`);
 }
 if(!exporting&&(!shaping||(py>=mt&&py<=b))){
  const ring=tiny?8:10;
  s+=circle(px,py,ring+4,`fill="${amber}" opacity=".11"`)+circle(px,py,ring,`fill="#fff" fill-opacity=".83" stroke="${amber}" stroke-width="2.4"`)+circle(px,py,!shaping&&pp.some(p=>same(p,cur))?5.3:3.1,`fill="${!shaping&&pp.some(p=>same(p,cur))?blue:amber}"`);
  s+=`<path d="M${px-16} ${py}h10m12 0h10M${px} ${py-16}v10m0 12v10" stroke="${amber}" stroke-width="2.2" stroke-linecap="round"/>`;
  if(prefs.read&&!shaping&&!rotating){
   const txt=coord(cur),cw=txt.length*(tiny?7:8.3)+18,ch=tiny?25:29;
   let lx=clamp(px+cw+21>w?px-cw-13:px+14,2,w-cw-2);
   let ly=py-ch-9<2?py+10:py-ch-10;
   s+=`<rect x="${lx}" y="${ly}" width="${cw}" height="${ch}" rx="7" fill="${navy}"/>${svgText(lx+cw/2,ly+ch/2+5,txt,`fill="white" text-anchor="middle" font-size="${tiny?13:15}" font-weight="600"`)}`;
  }
 }
 return s+'</g>';
}
function draw(){
 let el=$('surface'),w=el.clientWidth,h=el.clientHeight;
 if(!w||!h)return;
 $('graph').setAttribute('viewBox',`0 0 ${w} ${h}`);
 $('graph').innerHTML=graph(w,h)
}
function aim(e){
 if(justPlaced){justPlaced=false;resetScanner()}
 if(glide)return;
 const rect=$('surface').getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top,v=view;
 if(x<v.l-12||x>v.r+12||y<v.t-12||y>v.b+12)return;
 const q={x:(x-v.l)/v.sx+v.x0,y:(v.b-y)/v.sy+v.y0};
 const near=points().map(p=>({p,d:Math.hypot(v.X(p.x)-x,v.Y(p.y)-y)})).sort((a,b)=>a.d-b.d)[0];
 if(tool==='curve'&&G.points.length>1){
  let ps=points();let j=ps.findIndex(p=>p.x>=q.x);index=clamp(j<0?ps.length-2:j-1,0,ps.length-2);centerSegment();
 }else if(tool==='ruler'&&turn){
  if(Math.hypot(v.X(cur.x)-x,v.Y(cur.y)-y)>10)angle=angleWrap(Math.atan2(q.y-cur.y,q.x-cur.x)*180/Math.PI);
 }else if((tool==='edit'||tool==='ruler')&&near&&near.d<=14&&!(tool==='edit'&&near.p.id===picked)){
  cur=position(near.p);if(tool==='edit')picked=near.p.id
 }else cur=onGrid(q);
 render();$('surface').focus({preventScroll:true});
 if(prefs.read)say('Cursor '+coord(cur))
}


const btn=(id,html,label='',cls='',attr='')=>`<button id="${id}" class="${cls}" ${label?`title="${label}" aria-label="${label}"`:''} ${attr}>${html}</button>`;
const direction=(d,l,c)=>btn(d,ic(d),l,c);
const pair=(a,b)=>`<div class="pair">${a}${b}</div>`;
function panel(){
 const ee=tool==='edit',cc=tool==='curve',rr=tool==='ruler',rot=rr&&turn,placing=!cc&&!rot,none=ee&&!G.points.length||cc&&G.points.length<2;
 let title='Move cursor',how='Move with WASD or the arrows. Tap for one step, or hold to travel. Space places a point.',act='Place point',ico='plus',extra='',small='';
 let d=['Move up','Move left','Move right','Move down'];
 const remove=btn('remove',ic('trash',18)+'Remove','','danger');
 if(ee){
  title='Move point';how='Use the arrows or WASD to move. Press E again to save. Tap another dot or press Q to switch.';act='Save move';ico='yes';
  small=`<div class="smallBtn">${btn('previous',ic('prev'),'Previous point')}<span>Point ${points().findIndex(p=>p.id===picked)+1} of ${G.points.length}</span>${btn('next',ic('next'),'Next point')}</div>`;
  extra=btn('remove',ic('trash',18),'Delete selected point','danger icon');
 }
 if(cc){
  title='Shape curve';how='A / D selects a section. W / S bends it. Repeat, then press Space to save.';act='Save curve';ico='yes';
  d=['Bend up','Previous section','Next section','Bend down'];
  small=pair(btn('flat','Straighten','Straighten this section'),G.bends?remove:btn('cancel','Cancel'));
 }
 if(rr&&!turn){
  title='Set pivot';how='Move with WASD or press Q to jump to a dot. Press Space to set the pivot.';act='Set pivot';ico='plot';
  small=pair(btn('next',ic('next',18)+'Next point','','',G.points.length?'':'disabled'),(custom?lineIndex>=0:G.line)?remove:btn('cancel','Cancel'));
 }
 if(rot){
  title='Turn ruler';how='A / D turns 1° and W / S turns 10°. Press Space to draw along the ruler.';act='Draw line';ico='ruler';
  d=['Turn left 10 degrees','Turn left 1 degree','Turn right 1 degree','Turn right 10 degrees'];
  small=pair(btn('pivot','Move pivot'),(custom?lineIndex>=0:G.line)?remove:btn('cancel','Cancel'));
 }
 if(none){title=ee?'No points yet':'Add more points';how=ee?'You can edit a point after placing it on the grid.':'Place at least two points before shaping a curve.';act='Go to Plot';ico='plot';extra='';small=''}
 if(mode!=='keyboard'&&!none){
  how=cc?'Left and right select a section. Up and down bend it. Save when ready.':rot?'Left and right turn the ruler 1°. Up and down turn it 10°.':ee?'Select a point, then adjust it before saving the move.':rr?'Choose a point for the pivot, then set it and turn the ruler.':'Choose a direction, move the cursor, then place the point.';
  if(mode==='two'&&glideEnabled&&placing)how=ee?'Use the arrows to move the dot. Choose Save move when done.':rr?'Use Next point or Glide to aim, then set the pivot.':'Select Glide for automatic aiming. Lock the column, then the row. No holding needed.';
 }
 $('toolTitle').textContent=title;
 $('how').textContent=how;
 $('read').innerHTML=none?'':cc?`Section ${index+1} of ${G.points.length-1}`:prefs.read&&custom?`<span><b>${escapeGrid((G.grid||defaults).xlabel)}</b> ${asTick(cur.x,'x')}</span><span><b>${escapeGrid((G.grid||defaults).ylabel)}</b> ${asTick(cur.y,'y')}</span>`:prefs.read?`<span><b>x</b> ${cur.x.toFixed(1)}</span> <span><b>y</b> ${cur.y.toFixed(1).replace('-','−')}</span>`:'';
 let mid=none?'':`<div class="pad">${direction('up',d[0],'n')}${direction('left',d[1],'w')}<div class="c">${ic(cc?'curve':rr?'ruler':'plot')}</div>${direction('right',d[2],'e')}${direction('down',d[3],'s')}</div>`;
 let stepper=placing&&!none?`<div class="stepLine"><span>Step size</span><div class="seg" aria-label="Step size" role="group">${graphSteps().map((n,i)=>btn('step'+i,n,'Step by '+n,'',`aria-pressed="${step===n}"`)).join('')}</div></div>`:'';
 if(ee||rr)stepper=stepper.replace('Step size','Step');
 const glideBtn=mode==='two'&&glideEnabled&&placing&&!none?btn('glideStart',ic('plot')+'Glide','Glide','glideBtn'):'';
 const action=btn('action',ic(ico)+act+(ee?'':'<kbd>Space</kbd>'),act,'primary');
 for(const [id,html] of [['mid',mid],['middle',small+stepper],['bottom',extra||glideBtn?pair(glideBtn+action,extra):action]]){
  const el=$(id);
  if(el._html!==html){el.innerHTML=html;el._html=html}
 }
 $('short').innerHTML=cc?'<span><kbd>A D</kbd> Section</span><span><kbd>W S</kbd> Bend</span><span><kbd>Esc</kbd> Cancel</span>':rot?'<span><kbd>A D</kbd> Turn 1°</span><span><kbd>W S</kbd> Turn 10°</span><span><kbd>Esc</kbd> Back</span>':`<span><kbd>W A S D</kbd> Move</span><span><kbd>Shift</kbd> + move ${custom?'one tick':'1 unit'}</span><span><kbd>${ee||rr?'Q':'Space'}</kbd> ${ee||rr?'Next point':'Place point'}</span>`;
}
if(exam){
 document.title='O Level 4024/21 · Q8(a) · Plotdesk';
 $('qNumber').textContent='Q8(a)';
 $('title').innerHTML='Exponential curve'+(assessment?'':' <a class="source" href="'+source+'" target="_blank" rel="noopener noreferrer">June 2024 paper</a>');
 $('prompt').innerHTML='For <i>y</i> = 2<sup><i>x</i></sup> / 5, work out <i>y</i> at <i>x</i> = 5. Plot all six points and shape the curve.';
 document.querySelector('.ref tbody').innerHTML='<tr><th scope="row">x</th><td>0</td><td>1</td><td>2</td><td>3</td><td>4</td><td>5</td></tr><tr><th scope="row">y</th><td>0.2</td><td>0.4</td><td>0.8</td><td>1.6</td><td>3.2</td><td id="missing">?</td></tr>';
 if(manualTable){
  $('missing').innerHTML=btn('answer','?','','','aria-haspopup="dialog" aria-keyshortcuts="T"');
  $('prompt').innerHTML='For <i>y</i> = 2<sup><i>x</i></sup> / 5, enter your value in the last cell. Plot all six points and shape the curve.';
 }else $('missing').title='Plot a point at x = 5 to fill in your value';
}
if(assessment){
 document.body.classList.add('assessment');
 document.title='Assessment · '+document.title;
}
// Count inputs without recording their content. A held key counts once.
const session={keys:0,clicks:0};
document.addEventListener('keydown',e=>{
 if(!e.repeat&&!activeDialog&&!['Alt','Control','Meta','Shift','Tab'].includes(e.key))session.keys++
},true);
document.addEventListener('click',e=>{
 if(e.detail&&!activeDialog&&e.target.closest('button,#surface'))session.clicks++
},true);
function reviewText(){
 const input=mode==='keyboard'?'Keyboard & mouse':mode==='one'?'One switch':glideEnabled?'Two switches · Glide':'Two switches · Step';
 const task=exam?'4024/21 Q8(a)':G.kind==='warm'?'Q6 warm-up':'Q6 blank';
 return ['Plotdesk · '+task,'Current input · '+input,'Since page opened · '+session.keys+' key presses, '+session.clicks+' clicks or taps','Graph · '+G.points.length+' points, curve '+(G.bends?'saved':'absent')+', line '+(G.line?'saved':'absent'),'Where I got stuck — ','Help needed — ','What I would change — '].join('\n')
}
function render(rebuild=false){
 $('edit').classList.toggle('canEdit',G.points.length>0);
 $('edit').setAttribute('aria-keyshortcuts','E');
 $('edit').title='Edit point (E)';
 const focused=document.activeElement.id;
 document.body.classList.toggle('contrast',prefs.contrast);
 $('activity').innerHTML=(assessment?'Assessment':exam?'O Level':G.kind==='warm'?'Warm-up':'Blank start')+ic('chev',17);
 $('activity').setAttribute('aria-label',assessment?'Assessment, restart or leave':'Exercise and restart');
 $('inputs').innerHTML=ic(mode)+`<span>${mode==='two'?(glideEnabled?'2 switches · Glide':'2 switches · Step'):modes[mode]}</span>`+ic('chev',16);
 $('inputs').setAttribute('aria-label','Input settings, '+modes[mode]);
 $('guide').innerHTML=ic('help')+'<span>Guide</span>';
 $('finish').textContent=bridge?'Keep & return':'Finish';
 if(bridge){$('activity').textContent=bridge.clean?'All tools':'Paper';$('activity').setAttribute('aria-label',bridge.clean?'All tools':'Return to paper')}
 if(manualTable){
  const value=tableValue();
  $('answer').textContent=value||'?';
  $('answer').setAttribute('aria-label',value?'Edit table value '+value:'Enter table value at x = 5');
 }else if(exam){
  const answers=G.points.filter(p=>p.x===5);
  $('missing').textContent=answers.length===1?fmt(answers[0].y):'?';
  $('missing').setAttribute('aria-label',answers.length===1?'Your value '+fmt(answers[0].y):'Place one point at x = 5');
 }else $('prompt').innerHTML=(G.kind==='warm'?'Add the missing points.':'Plot the eight points.')+' Shape the curve and draw a tangent at <span style="white-space:nowrap"><span class="math">x</span> = 4.</span>';
 const total=custom?allSets().reduce((n,s)=>n+s.points.length,0):G.points.length
 $('count').textContent=total+(total===1?' point':' points');
 $('fit').textContent=levels[zoom]*100+'%';
 $('out').disabled=zoom===0;$('in').disabled=zoom===levels.length-1;
 $('undo').disabled=!past.length&&!bundo.length;$('redo').disabled=!future.length&&!bredo.length;
 for(let t of Object.keys(tools))$(t).setAttribute('aria-pressed',t===tool);
 if(custom){
  $('layers').textContent='Set '+layer()+' · Curves'
  $('lines').textContent='Lines ('+allLines().length+')'
  if($('position'))$('position').disabled=tool==='curve'||tool==='ruler'&&turn||tool==='edit'&&!find()
 }
 panel();draw();
 if(focused&&$(focused)&&!$(focused).disabled&&focused!==document.activeElement.id&&!activeDialog)$(focused).focus({preventScroll:true});
 updateScan();
}
const mathsButton=document.createElement('button');
mathsButton.id='writeMaths';mathsButton.textContent='Write maths';
if(!assessment&&!bridge)$('activity').after(mathsButton);
function openDemo(id){
 if(hasDraft()){pending=id;return showDialog('pending')}
 if(assessment)return showDialog('leave');
 if(id==='goHome'){location.href='index.html?task='+startKind+(mode==='one'?'&scan=one':'');return}
 const page=['writing','blank','practice','matrix','powers'].includes(args.get('mathPage'))?args.get('mathPage'):'writing';
 const params=new URLSearchParams({page,mode,graph:guided?'practice':startKind,graphMode:inputMode});
 if(args.has('mathPage'))params.set('resume','1');
 location.href='mathdesk/index.html?'+params;
}
$('backHome').addEventListener('click',e=>{
 if(bridge){e.preventDefault();if(glide)stopGlide();route('finish');return}
 if(assessment){e.preventDefault();if(glide)stopGlide();route('goHome');return}
 if(!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&hasDraft()){e.preventDefault();openDemo('goHome')}
});
function route(id){
 if(justPlaced){justPlaced=false;resetScanner()}
 if(id==="glideStart")return startGlide();
 if(activeDialog)return dialogAction(id);
 if(custom&&['axes','layers','lines','position'].includes(id)){
  if(id==='position'&&assessment)return
  if(id!=='position'&&hasDraft()){pending=id;return showDialog('pending')}
  return openSettings(id)
 }
 if(bridge&&['finish','activity','goHome'].includes(id)){
  if(hasDraft()){pending='finish';return showDialog('pending')}
  persist();bridge.close();return
 }
 if(id==='goMaths'||id==='writeMaths'||id==='goHome')return openDemo(id);
 if(['up','down','left','right'].includes(id))return nudge(id);
 if(Object.keys(tools).includes(id)){
  if(tool==='curve'&&id!=='curve'&&!bundo.length)cur=onGrid(cur);
  if((tool==='curve'&&bundo.length||tool==='edit'&&hasDraft()||tool==='ruler'&&hasDraft())&&id!==tool){pending=id;return showDialog('pending')}
  if(custom&&id==='ruler'&&G.line&&tool!=='ruler')return openSettings('lines')
  return changeTool(id)
 }
 if(id.startsWith('step')){step=graphSteps()[+id.slice(-1)];render();say('Step '+step);return}
 switch(id){
  case 'answer':if(manualTable)showDialog('answer');return;
  case 'activity':case 'inputs':case 'guide':return showDialog(id);
  case 'finish':
   if(hasDraft()){pending='finish';return showDialog('pending')}
   return showDialog('review');
  case 'previous':return pick(-1);
  case 'next':return pick(1);
  case 'action':return confirm();
  case 'undo':case 'redo':return undo(id==='redo');
  case 'pivot':turn=false;render();return;
  case 'flat':return bendTo(0);
  case 'remove':
   if(tool==='edit')return removePoint();
   commit(()=>{if(tool==='curve')G.bends=null;else if(custom)setLine(lineIndex,null);else G.line=null});
   cur=onGrid(cur);changeTool('plot');toast('Removed. Undo to restore.');return;
  case 'cancel':cur=onGrid(cur);return changeTool('plot');
  case 'out':case 'in':case 'fit':zoom=id==='fit'?0:clamp(zoom+(id==='out'?-1:1),0,levels.length-1);render();return
 }
}
const hasDraft=()=>tool==='edit'&&find()&&!same(cur,find())||tool==='curve'&&G.points.length>1&&(!G.bends||bundo.length)||tool==='ruler'&&turn&&(!rulerOriginal||!same(cur,rulerOriginal)||angle!==rulerOriginal.a);
let pending='';
$('tabs').innerHTML=Object.entries(tools).map(([t,label])=>btn(t,ic(t)+label,label,'',`aria-keyshortcuts="${t[0].toUpperCase()}"`)).join('');
for(let [i,k] of Object.entries({undo:'undo',redo:'redo',out:'minus',in:'plus'}))$(i).innerHTML=ic(k);
$('surface').addEventListener('click',aim);
new ResizeObserver(draw).observe($('surface'));


const D=$('modal');
if(custom){
 const group=document.createElement('div')
 group.id='graphOptions';group.className='group'
 group.setAttribute('aria-label','Axes and drawings')
 group.innerHTML=btn('axes','Axes & step')+btn('layers','Points & curves')+btn('lines','Lines')+(!assessment?btn('position','Move to…'):'')
 $('surface').before(group)
 document.body.classList.add('blankGraph')
}
// The table is a separate response. Never infer its contents from a point.
let answerDraft='';
const numberPattern=/^-?(?:\d+\.?\d*|\.\d+)$/;
function tableValue(){
 return typeof G.answer==='string'&&G.answer.length<=10&&numberPattern.test(G.answer)?G.answer:''
}
function numberPad(){
 const rows=[['1','2','3','4'],['5','6','7','8'],['9','0','.','-']];
 const grid=rows.map((row,i)=>`<div id="digits${i}" class="digitRow" role="group" aria-label="${row.join(' ')}">`+
  row.map(n=>btn(n==='.'?'decimal':n==='-'?'sign':'digit'+n,n==='-'?'−':n,n==='.'?'Decimal point':n==='-'?'Change sign':'')).join('')+'</div>').join('');
 const help=mode==='keyboard'?'Type or choose digits. Press Enter to save.':mode==='one'?'Press Space to select a row, then a key.':'Space moves. Enter selects a row, then a key.';
 return `<p class="lead">${help} Your entry stays separate from the graph.</p>
  <output id="answerDraft" aria-label="Your entry" aria-live="polite">${answerDraft||'?'}</output>
  <div id="numberPad">${grid}</div><p id="entryNote" role="status"></p>`+
  pair(btn('erase','Delete digit'),btn('saveValue','Save value','','primary'))+btn('dismiss','Cancel','','foot')
}
function enterValue(id){
 const note=$('entryNote');
 note.textContent='';
 if(id==='saveValue'){
  if(answerDraft&&!numberPattern.test(answerDraft)){note.textContent='Enter a number or delete the entry to leave it blank.';return}
  if(answerDraft!==tableValue())commit(()=>G.answer=answerDraft);
  closeDialog();toast(answerDraft?'Table value saved':'Table value cleared');return
 }
 let next=answerDraft;
 if(/^digit\d$/.test(id))next+=id.slice(-1);
 else if(id==='decimal'&&!next.includes('.'))next+='.';
 else if(id==='sign')next=next.startsWith('-')?next.slice(1):'-'+next;
 else if(id==='erase')next=next.slice(0,-1);
 if(next.length>10)note.textContent='The table holds up to 10 characters.';
 else answerDraft=next;
 $('answerDraft').textContent=answerDraft||'?';
 if(mode!=='keyboard')resetScanner()
}
const option=(id,icon,name,desc,sel)=>btn(id,ic(icon)+`<div>${name}<p>${desc}</p></div>`,'','option',sel==null?'':`aria-pressed="${sel}"`);
function showDialog(type){
 const focus=document.activeElement.id;
 if(!D.open)modalFocus=document.activeElement;
 activeDialog=type;
 let title='',html='';
 const end=btn('dismiss','Done','','primary foot');
 if(custom&&['axes','layers','lines','position','field'].includes(type)){
  ;[title,html]=gridPanel(type)
 }
 if(type==='removeSet'){
  title='Remove set '+layer()+'?'
  html='<p class="lead">This removes the points and curve from this set.</p>'+pair(btn('dismiss','Cancel'),btn('layer-remove','Remove','', 'danger'))
 }
 if(type==='answer'){
  title='Table value at x = 5';
  answerDraft=tableValue();html=numberPad()
 }
 if(type==='leave'){
  title='Leave assessment?';
  html='<p class="lead">'+(saved?'Your confirmed work stays in this browser, separate from Practice.':'Save an image first. This browser cannot store your work.')+'</p>'+
   pair(btn('dismiss','Keep working','','primary'),btn('leaveNow','Leave'))
 }
 if(type==='activity'&&assessment){
  title='Assessment mode';
  html='<p class="lead">Cursor coordinates and lesson hints are off. This demo has no exam approval. You can undo a restart.</p>'+
   (manualTable?option('enterTable','grid','Enter table value','Edit your answer independently of the graph.'):'')+
   option(startKind,'reset','Restart assessment',exam?'June 2024 · 4024/21 · Q8(a)':'Q6 · Curve and tangent')+
   option('goHome','book','Leave assessment','Return to the activity menu.')+btn('dismiss','Keep working','','foot')
 }
 if(type==='activity'&&!assessment){
  title='Exercise';
  html='<p class="lead">Restart this graph or return to the other exercises. You can undo a restart.</p>'+
   (exam?option('paper','grid','Restart O Level','June 2024 · 4024/21 · Q8(a)'):option(startKind,'grid','Restart graph',startKind==='warm'?'Five points are provided.':'Start with an empty grid.'))+
   option('goMaths','keyboard','Write maths','Open Mathdesk for fractions and algebra.')+
   option('goHome','book','All exercises','Choose another question or input mode.')+btn('dismiss','Keep working','','foot')
 }
 if(type==='inputs'){
  title='Input settings';
  html=`<p class="lead">Use these modes with a keyboard or switches mapped to the same keys. Press Esc to leave switch mode.</p>`+
   option('keyboard','keyboard',modes.keyboard,'Tap or hold WASD or arrow keys. Space or Enter confirms.',mode==='keyboard')+
   option('two','two','Two switches · Glide','Press Enter to start. Lock each moving guide with Enter. Space skips ahead.',mode==='two'&&glideEnabled)+
   option('manual','two','Two switches · Step','No timing needed. Space advances, Enter selects. Hold Space to scan faster.',mode==='two'&&!glideEnabled)+
   option('one','one','One switch','The highlight advances automatically. Press Space to select.',mode==='one')+
   `<div class="opts">Auto-scan interval${btn('speed',(prefs.speed/1000)+' s '+ic('chev',16),'Cycle scan interval, '+prefs.speed/1000+' seconds')}</div>`+
   [['repeat','Ignore held keys'],['read','Show cursor coordinates'],['contrast','Stronger grid contrast']].filter(([id])=>!assessment||id!=='read').map(([id,t])=>`<div class="opts">${t}${btn('opt'+id,prefs[id]?'On':'Off',t,'',`aria-pressed="${prefs[id]}"`)}</div>`).join('')+end
 }
 if(type==='guide'&&assessment){
  title='Assessment controls';
  html='<p class="lead">Cursor coordinates are hidden throughout this assessment. Zoom and grid contrast remain available.</p>'+
   (manualTable?'<h3>Table</h3><p>Choose the last cell or press T. Enter a value, then choose Save value. Moving a point does not change your entry.</p>':'')+
   '<h3>Graph</h3><p>Use WASD or the arrows to move. Space confirms. E edits a point, Q selects another point and E saves the move. Use + and − to zoom and 0 to reset.</p>'+
   '<h3>Switches</h3><p>With two switches, Space advances and Enter selects. With one switch, wait for the highlight and press Space. Choose Finish to review and save a copy.</p>'+end
 }
 if(type==='guide'&&!assessment){
  title='Try the graph';
  html=`<p class="lead">This is a drawing exercise. The table gives the values for <i>y</i> = 2<i>x</i> + 12/<i>x</i> − 9. You decide where the points, curve and tangent go.</p>
  <h3>1. Plot and correct</h3><p>${G.kind==='warm'?'Five points are supplied. Add (3, 1), (4, 2) and (5, 3.4).':'Plot the eight points in the table.'} Use WASD, the arrows or a tap on the grid. Press Space to place a point. Try placing one a square too high. In Edit, select it with Q or a tap, adjust it and save.</p>
  <h3>2. Shape your curve</h3><p>Curve previews the points joined from left to right. Each section starts straight. Use ← → to select an interval, then ↑ ↓ to bend its orange midpoint. Save when you’re happy. Press Esc to discard the preview.</p>
  <h3>3. Draw the tangent</h3><p>In Ruler, use Next point or tap a dot to choose a pivot at x = 4. Set the pivot and rotate the ruler until the angle looks right to you. Draw the line. You can revisit Ruler to adjust it.</p>
  <h3>4. Finish</h3><p>Review your graph and save it as an image. Nothing is graded or sent. Only confirmed changes are saved in this browser.</p>
  <h3>Keyboard shortcuts</h3><div class="keys">${[['P E C R','Plot, Edit, Curve, Ruler'],['W A S D / arrows','Tap to nudge, hold to travel'],['Shift + move','Move 1 unit or bend faster'],['Q / Shift + Q','Next / previous point'],['Space / Enter','Confirm current action'],['Esc','Cancel or go back'],['Ctrl + Z / Y','Undo / redo'],['+  −  0','Zoom in, out, reset'],['F','Finish and review'],['H','Guide'],['2 / 3','Glide / step scanning'],['1','One switch scanning']].map(([a,b])=>`<span><kbd>${a}</kbd></span><span>${b}</span>`).join('')}</div>
  <h3>Correct a point</h3><p>Choose Edit or press E to select the last point you placed. Move it with the arrows and press E again to save. To select another point, tap it or press Q.</p><p>With two switches, press Space immediately after placing a point to edit it. Press Enter instead to continue plotting. While editing, Space changes the highlighted control and Enter uses it. After moving, press Space once to highlight Save move, then press Enter.</p><h3>Two switches with Glide</h3><p>Press 2, then Enter. The orange guide sweeps across the columns, then the rows. For each axis, press Enter for the whole number and again for tenths. At the end of either axis, Glide skips the tenths. Space jumps to the next choice. On review, Enter confirms and Space offers corrections. The review waits for you. To slow the sweep, change the auto-scan interval in Input settings.</p><h3>Other switch controls</h3><p>In two-switch mode use Space for next and Enter to select. In one-switch mode press Space as the highlight cycles. First select a group, then a button. Select the whole group again to go back. For a new start, open the exercise menu next to Plotdesk.</p>`+end
 }
 if(type==='guide'&&exam&&!assessment){
  title='Cambridge O Level · Q8(a)';
  html=`<p class="lead">Adapted from June 2024 Mathematics 4024/21, page 12, parts (i) and (ii). Open the original paper using the link above the graph.</p>
   <h3>Complete the table</h3><p>Find the missing value of <i>y</i> yourself. When you place one point at <i>x</i> = 5, its height appears in the last cell. Edit that point to change the entry.</p>
   <h3>Draw the curve</h3><p>Plot the six positions from <i>x</i> = 0 through 5. Select Curve to shape each section. The original paper continues with a separate line problem on page 13.</p>`+
   html.slice(html.indexOf('<h3>1.')).replace('Plot the eight points in the table.','').replace(/<h3>3\. Draw the tangent[\s\S]*?<h3>4\. Finish/,'<h3>3. Finish')
 }
 if(type==='guide'&&bridge){
  title='Graph controls';
  html='<p class="lead">Move with arrows or WASD. Space places a point. Edit moves a point. Curve bends each section. Ruler places a straight line. Choose Keep &amp; return to add the graph to your answer.</p>'+end;
 }
 if(type==='guide'&&custom){
  const controls=mode==='keyboard'?'Move with arrows or WASD. Hold Shift to move by one tick. Press Space to confirm.':mode==='two'?'Space goes to the next option. Enter selects. After placing a point, Enter edits it and Space continues plotting.':'Wait for the highlight and press Space to select. Choose the highlighted row first, then a key.'
  html='<p class="lead">'+controls+'</p>'+
   '<h3>Axes &amp; step</h3><p>Name each axis, set the range and tick spacing, then choose the smallest movement. Use π or pi for multiples of π.</p>'+
   '<h3>Points and curves</h3><p>Choose Plot to place points. Edit moves a point. Curve bends one section at a time. Open the set menu to start a separate curve or return to an earlier one.</p>'+
   '<h3>Ruler lines</h3><p>Set a pivot, turn the ruler and draw. Lines lets you add another line or edit one you drew. Each line keeps its own pivot.</p>'+
   '<p>Choose Keep &amp; return to add the graph to your answer.</p>'+end
 }
 if(type==='pending'){
  title='Keep your change?';
  const name=tool==='curve'?'curve':tool==='edit'?'move':'line';
  html=`<p class="lead">Your ${name} is still a preview. Choose what to do before continuing.</p>`+pair(btn('discardDraft','Discard preview'),btn('keepDraft','Save '+name,'','primary'))+btn('dismiss','Keep editing','','foot')
 }
 if(type==='review'){
  title='Review your graph';
  html=`<p class="lead">${G.points.length} point${G.points.length===1?'':'s'} · ${G.bends?'Curve saved':'No curve'} · ${G.line?'Line drawn':'No ruler line'}. The full grid will be saved without the cursor.</p>
  <img id="preview" alt="Preview of your graph with confirmed points, curve and ruler line">
  <p id="exportMessage">Keep a copy on this device. Nothing is sent.</p>
  ${pair(btn('print',ic('print')+'Print / PDF'),btn('download',ic('download')+'Save image','','primary'))}${btn('dismiss','Back to graph','','foot')}`
  if(assessment)html+=btn('goHome','Leave assessment','','foot')
  else html+=`
  <section class="review-note"><h3>Team test notes</h3><p>Counts include practice and graph controls since this page opened. Dialogs are excluded. A held key counts once. No notes are sent.</p>
  <pre id="report"></pre>${pair(btn('copyReport','Copy notes'),btn('goHome','All exercises'))}<div id="copied" role="status"></div></section>`
 }
 D.className=type;
 D.innerHTML=`<div class="between"><h2 id="dialogTitle">${title}</h2>${btn('xclose',ic('close'),'Close','icon')}</div>`+html;
 if(!D.open)D.showModal();
 if(type==='review'){$('preview').src=svgURL();if(!assessment)$('report').textContent=reviewText()}
 if(focus&&D.contains($(focus)))$(focus).focus({preventScroll:true});
 else {D.scrollTop=0;$('xclose').focus({preventScroll:true})}
 resetScanner();
}
function closeDialog(){
 activeDialog='';D.close();
 if(modalFocus&&modalFocus.isConnected)modalFocus.focus({preventScroll:true});
 else $('surface').focus({preventScroll:true});
 resetScanner();render();
}
function dialogAction(id){
 if(id==='xclose'||id==='dismiss')return closeDialog();
 if(custom&&['axes','layers','lines','position','field','removeSet'].includes(activeDialog))return gridAction(id)
 if(activeDialog==='answer')return enterValue(id);
 if(id==='enterTable'&&manualTable)return showDialog('answer');
 if(id==='leaveNow'&&activeDialog==='leave'){
  location.href='index.html?task='+startKind+'&assessment=1'+(mode==='one'?'&scan=one':'');return
 }
 if(id==='copyReport'){
  (async()=>{try{await navigator.clipboard.writeText(reviewText());$('copied').textContent='Copied. Add your comments before sharing.'}
  catch{const range=document.createRange();range.selectNodeContents($('report'));window.getSelection().removeAllRanges();window.getSelection().addRange(range);$('copied').textContent='Select and copy the notes above.'}})();return
 }
 if(id==='goHome'||id==='goMaths')return openDemo(id);
 if(id==='paper'||id==='warm'||id==='blank'){
  cur=id==='warm'?{x:3,y:2}:{x:0,y:0};step=.1;zoom=0;commit(()=>G=initial(id));closeDialog();changeTool('plot',true);return
 }
 if(id in modes||id==='manual'){closeDialog();setMode(id);return}
 if(id==='speed'){
  let times=[900,1200,1600,2000,2500,3200];prefs.speed=times[(times.indexOf(prefs.speed)+1)%times.length];
 }else if(id.startsWith('opt')){
  let k=id.slice(3);if(assessment&&k==='read')return;
  prefs[k]=!prefs[k]
 }else if(id==='discardDraft'||id==='keepDraft'){
  const dest=pending;
  closeDialog();
  if(id==='keepDraft'){if(tool==='edit'&&G.points.some(p=>p.id!==picked&&same(cur,p)))return toast('Move to an empty position first.');confirm()}
  cur=onGrid(cur);changeTool('plot',true);route(dest);return
 }else if(id==='download')return savePNG();
 else if(id==='print')return printGraph();
 else return;
 persist();render();showDialog('inputs')
}
function svgURL(){
 // Preserve equal axis units on the paper export, regardless of screen shape.
 const height=exam?1558:770;
 const response=manualTable?tableValue()||'?':exam?$('missing').textContent:'';
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="1100" height="${height}" viewBox="0 0 1100 ${height}"><rect width="1100" height="${height}" fill="white"/><g font-family="Segoe UI,Arial,sans-serif" fill="#192942"><text x="38" y="49" font-size="25" font-weight="650">${exam?'Cambridge O Level   ·   4024/21   ·   June 2024   ·   Q8(a)':'Q6   ·   Curve and tangent'}</text><text x="1062" text-anchor="end" y="49" font-size="18">Plotdesk   /   ${assessment?'Assessment':exam?'Graph drawing':G.kind==='warm'?'Warm-up · 5 points provided':'Blank start'}</text><text x="38" y="82" font-size="18">${exam?'y = 2ˣ / 5     ·     0 ≤ x ≤ 5     ·     My value at x = 5 is '+response:'Plot the points, shape the curve and draw a tangent at x = 4.'}</text><g transform="translate(16,90)">${graph(1068,exam?1437.2:650,true)}</g></g></svg>`;
 return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)
}
async function savePNG(){
 const msg=$('exportMessage');
 try{
  const image=new Image();image.src=svgURL();await image.decode();
  const c=document.createElement('canvas');c.width=image.naturalWidth*2;c.height=image.naturalHeight*2;
  c.getContext('2d').drawImage(image,0,0,c.width,c.height);
  const blob=await new Promise(resolve=>c.toBlob(resolve,'image/png'));
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=(exam?'Plotdesk-4024-Q8a-':'Plotdesk-Q6-')+new Date().toISOString().replace(/[:.]/g,'-')+'.png';
  D.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  msg.textContent='Image prepared. Check your browser’s downloads.'
 }catch(e){msg.textContent='Image export unavailable here. Use Print / PDF to keep your graph.'}
}
function printGraph(){
 let reopen=D.open&&activeDialog==='review';if(reopen)D.close();
 $('printPage').innerHTML=`<img alt="Your graph" src="${svgURL()}">`;
 let img=$('printPage').firstChild;
 img.decode().then(()=>window.print()).finally(()=>{if(reopen&&!D.open)D.showModal()});
}
D.addEventListener('cancel',e=>{e.preventDefault();closeDialog()});
window.addEventListener('beforeprint',()=>{$('printPage').innerHTML=`<img alt="Your graph" src="${svgURL()}">`});


const glideBox=document.createElement('div');
glideBox.id='glideBox';glideBox.hidden=true;
$('toolsBody').parentNode.append(glideBox);
function startGlide(){
 if(glide||activeDialog||!$('glideStart'))return;
 clearTimeout(scanTimer);$('message').hidden=true;
 document.querySelectorAll('.scanning').forEach(e=>e.classList.remove('scanning'));
 glide={start:position(cur),phase:0,j:0,back:[],seq:[]};
 $('surface').focus({preventScroll:true});
 $('toolsBody').inert=true;$('tabs').inert=true;
 glideBox.hidden=false;glideStage(0)
}
function stopGlide(restore=true){
 clearTimeout(glideTimer);
 if(!glide)return;
 if(restore)cur=glide.start;
 glide=null;glideBox.hidden=true;glideBox.replaceChildren();
 $('toolsBody').inert=false;$('tabs').inert=false;
 scanName='';scanGroup='';scanPos=0;render()
}
// Narrow a large grid by at most ten bands per scan, without enumerating every grid point.
function scanRange(axis,range){
 const g=glide,{size,value}=stops(axis)
 const [start,end]=range||[0,size]
 const stride=Math.ceil((end-start+1)/10)
 g.phase=(axis==='x'?0:2)+(stride===1?1:0)
 g.j=0;g.span=[start,end];g.stride=stride;g.origin=position(cur)
 g.seq=[];const captions=[]
 for(let j=start;j<=end;j+=stride){
  const last=Math.min(j+stride-1,end)
  g.seq.push(value(j))
  captions.push(prefs.read?asTick(value(j),axis)+(last===j?'':' … '+asTick(value(last),axis)):'•')
 }
 const back=g.back.length?'Back':'Cancel'
 g.seq.push(back);captions.push(back)
 const title=(axis==='x'?'Column':'Row')+(stride===1?' · Choose a position':' · Choose a band')
 glideBox.innerHTML='<div class="between"><h2>'+title+'</h2><strong id="glideRead"></strong></div>'+
  '<p class="sub">Enter locks the highlight. Space advances.</p><div class="choices ranges">'+
  captions.map((c,i)=>btn('glideChoice'+i,c,'','','data-option="'+i+'"')).join('')+'</div>'+
  pair(btn('glideNext','Space · Next'),btn('glideLock','Enter · Lock'),'')
 updateGlide()
}
function glideStage(phase,range){
 if(custom&&G.grid&&phase<4)return scanRange(phase<2?'x':'y',range)
 const a=phase<2?'x':'y',base=Math.floor(cur[a]);
 if(phase%2&&base===(a==='x'?maxX:maxY))phase++;
 glide.phase=phase;glide.j=0;
 const final=phase===4,axis=phase<2?'x':'y',fine=phase%2===1;
 const name=tool==='plot'?'Place point':tool==='edit'?'Save move':'Set pivot';
 const title=final?'Review position':(fine?'Fine tune ':'Choose ')+(axis==='x'?'column':'row');
 const desc=final?'Enter confirms. Use Space to change an axis or cancel. Take as long as you need.':`Press Enter at the ${fine?'tenth':'whole number'} you want. Space advances faster.`;
 if(final)glide.seq=[name,'Change x','Change y','Cancel'];
 else{
  glide.seq=fine?Array.from({length:10},(_,i)=>round(base+i/10)):axis==='x'?Array.from({length:maxX+1},(_,i)=>i):[0,1,2,3,4,5,6,exam?7:-1];
  if(fine&&base===-1)glide.seq.reverse();
  glide.seq.push(phase===0?'Cancel':'Back');
 }
 glide.origin=position(cur);
 const tags=custom&&G.grid?['X','Column','Y','Row','Check']:['X','X · 0.1','Y','Y · 0.1','Check'];
 glideBox.innerHTML=`<div class="progression">${tags.map((t,i)=>`<span class="${i===phase?'current':i<phase?'locked':''}">${i<phase?'✓ ':''}${t}</span>`).join('')}</div>
 <div><div class="between"><h2>${title}</h2><strong id="glideRead"></strong></div><p class="sub">${desc}</p></div>
 <div class="choices ${final?'checkStep':''}">${glide.seq.map((v,i)=>btn('glideChoice'+i,typeof v==='number'?(prefs.read?(fine?v.toFixed(1):fmt(v)):'•'):v,'',typeof v==='string'&&!final?'backGlide':'',`data-option="${i}"`)).join('')}</div>
 <div class="pair">${btn('glideNext','Space · Next')}${btn('glideLock','Enter · '+(final?'Select':'Lock'),'','primary')}</div>`;
 updateGlide()
}
function updateGlide(){
 clearTimeout(glideTimer);
 if(!glide)return;
 const g=glide,v=g.seq[g.j],final=g.phase===4;
 cur=position(g.origin);
 if(typeof v==='number')cur[g.phase<2?'x':'y']=v;
 const active=$('glideChoice'+g.j);
 glideBox.querySelectorAll('[data-option]').forEach(b=>b.classList.toggle('chosen',b===active));
 $('glideRead').textContent=prefs.read?coord(cur):'';
 const choice=typeof v==='number'?prefs.read?custom&&G.grid?asTick(v,g.phase<2?'x':'y'):v.toFixed(g.phase%2):'Lock here':v;
 $('scanbar').innerHTML=`<span><kbd>Space</kbd> Next</span><span><kbd>Enter</kbd> ${choice}</span><b>${final?'Waiting for you':'Glide · '+prefs.speed/1000+' s'}</b><span class="compact">Esc to cancel</span>`;
 draw();
 say((final?'Review':g.phase<2?'Column':'Row')+' '+choice);
 if(!final&&!document.hidden)glideTimer=setTimeout(()=>glideNext(),prefs.speed)
}
function glideNext(){
 if(!glide)return;
 glide.j=(glide.j+1)%glide.seq.length;updateGlide()
}
function glideLock(){
 if(!glide)return;
 const g=glide,v=g.seq[g.j];
 if(v==='Cancel'){stopGlide();return}
 if(v==='Back'){
  const prev=g.back.pop();cur=prev.cur;glideStage(prev.phase,prev.span);return
 }
 if(g.phase===4){
  if(v==='Change x'||v==='Change y'){g.back=[{phase:4,cur:position(cur)}];glideStage(v==='Change x'?0:2);return}
  if(tool!=='ruler'&&G.points.some(p=>same(p,cur)&&!(tool==='edit'&&p.id===picked))){
   toast('That position is occupied. Choose Change x or Change y.');glide.j=1;updateGlide();return
  }
  stopGlide(false);confirm();resetScanner();return
 }
 if(custom&&G.grid){
  g.back.push({phase:g.phase,cur:g.origin,span:g.span})
  const start=g.span[0]+g.j*g.stride,end=Math.min(start+g.stride-1,g.span[1])
  if(end>start)return glideStage(g.phase,[start,end])
  return glideStage(g.phase<2&&g.back[0].phase!==4?2:4)
 }
 g.back.push({phase:g.phase,cur:g.origin});
 const phase=g.phase;
 if(g.back[0].phase===4&&phase<2&&(phase===1||cur.x===maxX))glideStage(4);
 else if(phase===0&&cur.x===maxX)glideStage(2);
 else glideStage(phase+1)
}
function glideClick(el){
 if(el.id==='glideNext')glideNext();
 else if(el.id==='glideLock')glideLock();
 else if(el.hasAttribute('data-option')){glide.j=+el.dataset.option;updateGlide();glideLock()}
 else {stopGlide();route(el.id)}
}
let holdDelay=0,holdTimer=0,holdKey='';
function stopHold(){
 clearTimeout(holdDelay);clearInterval(holdTimer);holdKey=''
}
function hold(key,fn,ms=135){
 stopHold();fn();
 if(prefs.repeat)return;
 holdKey=key;
 holdDelay=setTimeout(()=>{fn();holdTimer=setInterval(fn,ms)},420)
}
window.addEventListener('keyup',e=>{if(e.key.toLowerCase()===holdKey)stopHold()});
window.addEventListener('blur',()=>{stopHold();clearTimeout(glideTimer)});
window.addEventListener('focus',()=>{if(glide)updateGlide()});


const groups=()=>[['toolsBody','Controls'],['tabs','Tools'],...(custom?[['graphOptions','Axes and drawings']]:[]),...(manualTable?[['answer','Table value']]:[]),['history','History & zoom'],['session','Settings & finish'],['activity','Exercise']];
function scanItems(){
 if(custom&&['field','axes','position'].includes(activeDialog)){
  if(scanGroup&&$(scanGroup))return [...$(scanGroup).querySelectorAll('button'),$(scanGroup)]
  const options=[...D.querySelectorAll('.gridRow,button:not(.gridRow button)')].filter(el=>el.id!=='xclose'&&(!el.classList.contains('gridRow')||el.querySelector('button')))
  return options.concat($('xclose'))
 }
 if(activeDialog==='answer'){
  if(scanGroup)return [...$(scanGroup).querySelectorAll('button'),$(scanGroup)];
  return [...D.querySelectorAll('.digitRow'),$('saveValue'),$('erase'),$('dismiss')]
 }
 if(activeDialog)return Array.from(D.querySelectorAll('button:not(:disabled)'));
 if(!scanGroup&&mode==='two'&&tool==='edit'&&find()){
  const dirs=['up','right','down','left'],i=dirs.indexOf(editDir);
  const first=i<0?[...dirs,'action']:[editDir,'action',...dirs.slice(i+1),...dirs.slice(0,i)];
  return [...first,'next','glideStart','toolsBody','tabs',...(custom?['graphOptions']:[]),'history','session','activity'].map($).filter(el=>el&&!el.disabled)
 }
 if(!scanGroup&&mode==='two'&&glideEnabled){
  let list=tool==='plot'?['glideStart','tabs','action','toolsBody']:tool==='edit'?['next','glideStart','toolsBody','action','tabs']:tool==='ruler'&&!turn?['next','action','glideStart','toolsBody','tabs']:['toolsBody','action','tabs'];
  return [...list,...(custom?['graphOptions']:[]),'answer','history','session','activity'].map($).filter(el=>el&&!el.disabled)
 }
 if(!scanGroup)return groups().map(([i])=>$(i));
 return [...$(scanGroup).querySelectorAll('button:not(:disabled)'),$(scanGroup)]
}
function updateScan(){
 if(glide)return;
 clearTimeout(scanTimer);
 const on=mode!=='keyboard';
 document.body.classList.toggle('scan',on);
 $('scanbar').hidden=!on;
 document.querySelectorAll('.scanning').forEach(el=>el.classList.remove('scanning'));
 if(!on)return;
 if(justPlaced&&bridge?.clean){
  $('edit').classList.add('scanning')
  $('scanbar').innerHTML='<span><kbd>Space</kbd> Next</span><span><kbd>Enter</kbd> Select</span><b> Edit last point </b>';return
 }
 if(justPlaced){
  $('scanbar').innerHTML='<span><kbd>Space</kbd> Edit last point</span><span><kbd>Enter</kbd> Continue plotting</span>';return
 }
 const list=scanItems();
 if(scanName&&list.some(el=>el.id===scanName))scanPos=list.findIndex(el=>el.id===scanName);
 scanPos=(scanPos+list.length)%list.length;
 const el=list[scanPos];scanName=el.id;el.classList.add('scanning');
 let txt=el.id===scanGroup?'Back to groups':el.tagName==='BUTTON'?(el.getAttribute('aria-label')||el.textContent):el.getAttribute('aria-label')||groups().find(([i])=>el.id===i)?.[1];
 $('scanbar').innerHTML=(mode==='two'?'<span><kbd>Space</kbd> Next</span><span><kbd>Enter</kbd> Select</span>':'<span><kbd>Space</kbd> Select</span>')+`<b> ${escapeGrid(txt)} </b><span class="compact">Esc for keyboard</span>`;
 el.scrollIntoView({block:'nearest',inline:'nearest'});
 if(mode==='one'&&!document.hidden)scanTimer=setTimeout(()=>scanNext(1),prefs.speed)
}
function scanNext(d){scanName='';scanPos+=d;updateScan()}
function resetScanner(){scanGroup='';scanPos=0;scanName='';updateScan()}
function scanSelect(){
 let el=scanItems()[scanPos];if(!el)return resetScanner();
 if(el.tagName!=='BUTTON'){
  scanGroup=scanGroup?'':el.id;scanName='';scanPos=0;updateScan();return
 }
 const was=tool,id=el.id,before=activeDialog;
 route(id);
 if(mode==='keyboard')return;
 if(!activeDialog&&before===activeDialog&&id==='action'&&(was==='curve'||was==='ruler'&&tool==='plot'||was==='edit'&&find()&&same(cur,find())||was==='plot')){
  resetScanner();return
 }
 if(!activeDialog&&before===activeDialog&&(tool!==was||id==='action'&&tool==='ruler')){
  scanGroup=mode==='two'&&(glideEnabled||tool==='edit')?'':'toolsBody';scanName='';scanPos=0
 }
 updateScan()
}
function setMode(m){
 justPlaced=false;editDir='';
 glideEnabled=m!=='manual';mode=m==='manual'?'two':m;
 $('backHome').href='index.html?task='+startKind+(mode==='one'?'&scan=one':'');
 $('surface').focus({preventScroll:true});
 scanName='';scanGroup='';scanPos=0;render();
 if(m==='keyboard')say('Keyboard and mouse active')
}
document.addEventListener('visibilitychange',()=>{stopHold();if(glide)updateGlide();else updateScan()});
document.addEventListener('click',e=>{
 const el=e.target.closest('button');if(!el||el.disabled)return;
 stopHold();if(glide)return glideClick(el);
 const id=el.id;
 if(!activeDialog&&(e.detail>0||id in tools||id==='action'))$('surface').focus({preventScroll:true});
 route(id)
});
document.addEventListener('keydown',e=>{
 const k=e.key.toLowerCase(),key=e.key,mod=e.metaKey||e.ctrlKey;
 if(e.altKey||e.target.closest?.('a'))return;
 if(activeDialog&&e.target.tagName==='INPUT'){
  if(key==='Enter'){e.preventDefault();gridAction('applyGrid')}
  else if(key==='Escape'){e.preventDefault();closeDialog()}
  return
 }
 if(!e.repeat&&key!=='Shift')stopHold();
 if(glide){
  if(mod)return;
  e.preventDefault();if(e.repeat)return;
  if(key==='Escape')stopGlide();
  else if(key===' ')glideNext();
  else if(key==='Enter')glideLock();
  return
 }
 if(key==='Escape'){
  e.preventDefault();
  if(activeDialog)closeDialog();else if(mode!=='keyboard')setMode('keyboard');else discard();return
 }
 if((mode!=='keyboard'||prefs.repeat)&&e.repeat){e.preventDefault();return}
 if(justPlaced&&!mod&&(key===' '||key==='Enter')){
  e.preventDefault();justPlaced=false;
  if(bridge?.clean){if(key==='Enter')route('edit');resetScanner();return}
  if(key===' '){route('edit');resetScanner()}
  else{resetScanner();if(glideEnabled)startGlide();else scanSelect()}
  return
 }
 if(justPlaced&&!['Shift','Control','Alt','Meta'].includes(key)){justPlaced=false;resetScanner()}
 if(!activeDialog&&!mod&&k==='e'&&tool==='edit'&&find()){e.preventDefault();if(!e.repeat)movePoint();return}
 if(!activeDialog&&!mod&&manualTable&&k==='t'){e.preventDefault();if(!e.repeat)route('answer');return}
 if(activeDialog==='answer'&&mode==='keyboard'&&!mod){
  const action=/^\d$/.test(key)?'digit'+key:({'.':'decimal',',':'decimal','-':'sign',Backspace:'erase'})[key];
  if(action){e.preventDefault();if(!e.repeat)enterValue(action);$('saveValue').focus({preventScroll:true});return}
 }
 if(mode!=='keyboard'&&!mod&&(key===' '||key==='Enter'||key==='Backspace')){
  e.preventDefault();
  if(key==='Backspace')scanNext(-1);
  else if(key===' '&&mode==='two')hold(k,()=>scanNext(1),400);
  else scanSelect();
  return
 }
 if(activeDialog)return;
 if(mod){
  if(k==='z'||k==='y'){e.preventDefault();if(!e.repeat)undo(k==='y'||e.shiftKey)}
  return
 }
 if((key==='Enter'||key===' ')&&e.target.tagName==='BUTTON')return;
 const wasd={w:'up',a:'left',s:'down',d:'right'};
 if(key.startsWith('Arrow')||wasd[k]){
  e.preventDefault();$('surface').focus({preventScroll:true});
  if(e.repeat)return;
  const d=wasd[k]||key.slice(5).toLowerCase();
  hold(k,()=>{
   nudge(d,e.shiftKey);
   const b=$(d);if(b){b.classList.add('pressed');setTimeout(()=>b.classList.remove('pressed'),115)}
  },e.shiftKey?235:125);
  return
 }
 if(['Shift','Tab','Control','Meta'].includes(key))return;
 const id=({p:'plot',e:'edit',c:'curve',r:'ruler',h:'guide',f:'finish',i:'inputs',enter:'action',' ':'action','+':'in','=':'in','-':'out','0':'fit',delete:'remove',backspace:'remove'})[k];
 if(!id&&!['q','n','1','2','3'].includes(k))return;
 e.preventDefault();if(e.repeat)return;
 $('surface').focus({preventScroll:true});
 if((k==='n'||k==='q')&&(tool==='plot'||tool==='edit'||tool==='ruler'&&!turn))return pick(e.shiftKey?-1:1);
 if(k==='3')return setMode('manual');
 if(k==='2'||k==='1')return setMode(k==='2'?'two':'one');
 if(id&&$(id)&&!$(id).disabled)route(id)
});
resetDraft();render();persist();setMode(inputMode);

;(function boot(){
 if(assessment){$('lesson').remove();return}
 function diagram(q,s,n){
 const v=s===3?q:goals[n],X=x=>56+x*87,Y=y=>435-78*y,ink='#1b2b48',blue='#2555df',orange='#b74904',green='#00785b',end=s===3;
 let out=`<defs><pattern id="tinygrid" x="56" y="45" width="8.7" height="7.8" patternUnits="userSpaceOnUse"><path d="M0 7.8V0H8.7" fill="none" stroke="#cdddef" stroke-width="1.3"/></pattern></defs><rect x="56" y="45" width="522" height="390" fill="url(#tinygrid)"/>`;
 const line=(x1,y1,x2,y2,c,w=1,dash='')=>`<path d="M${x1} ${y1}L${x2} ${y2}" fill="none" stroke="${c}" stroke-width="${w}" stroke-dasharray="${dash||'none'}"/>`;
 const txt=(x,y,word,fill=ink,size=21)=>`<text x="${x}" y="${y}" fill="${fill}" font-size="${size}" font-weight="620" text-anchor="middle" dominant-baseline="central">${word}</text>`;
 const dot=(x,y,r,c,stroke='none',width=0)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${stroke}" stroke-width="${width}"/>`;
 for(let j=1;j<=6;j++){
  out+=line(X(j),45,X(j),435,'#b5c9e5',1.6);
  if(j<=5)out+=line(56,Y(j),578,Y(j),'#b5c9e5',1.6)
 }
 out+=line(56,435,56,22,ink,2.4)+line(56,435,597,435,ink,2.4)+`<path d="M56 18l-6 13h12zM604 435l-13-6v12z" fill="${ink}"/>`+txt(81,22,'y')+txt(598,461,'x');
 const cx=X(v.x),cy=Y(v.y),px=X(q.x),py=Y(q.y),accent=end?green:blue;
 if(s===0)out+=line(px,45,px,435,'#dae6ff',15)+line(px,45,px,435,blue,4);
 else {
  out+=line(px,py,px,435,accent,2.4,'7 6');
  if(end)out+=line(56,py,px,py,green,2.4,'7 6');
  else out+=line(56,py,578,py,'#dce7ff',12)+line(56,py,578,py,blue,4)
 }
 for(let x=0;x<=6;x++){
  if(q.x===x)out+=dot(X(x),463,19,accent);
  out+=txt(X(x),463,x,q.x===x?'white':ink)
 }
 for(let y=0;y<=5;y++){
  if(s===0&&!y||s>0&&Math.abs(Y(y)-py)<34)continue;
  out+=txt(27,Y(y),y)
 }
 if(s>0)out+=`<rect x="3" y="${py-18}" width="48" height="36" rx="12" fill="${accent}"/>`+txt(27,py,s===2?q.y.toFixed(1):q.y,'white',20);
 for(const p of placed.slice(0,n))out+=dot(X(p.x),Y(p.y),8,blue,'white',2);
 if(!end){
  out+=dot(cx,cy,22,'#fff0da','white',2)+dot(cx,cy,16,'white',orange,4);
  if(s===0&&q.x!==v.x)out+=line(px+12,cy,cx-30,cy,blue,3.4)+`<path d="M${cx-39} ${cy-8}l9 8-9 8" fill="none" stroke="${blue}" stroke-linecap="round" stroke-width="3.4"/>`;
  if(s>0&&py>cy+55)out+=line(cx,py-13,cx,cy+30,blue,3.4)+`<path d="M${cx-8} ${cy+39}l8 -9 8 9" fill="none" stroke="${blue}" stroke-linecap="round" stroke-width="3.4"/>`;
  if(s>0)out+=dot(px,py,9,blue,'white',2)
 }else out+=dot(cx,cy,23,'#c3f4e7')+dot(cx,cy,11,green,'white',2.5);
 const xx=cx+(v.x>4.9?-65:62);
 out+=`<rect x="${xx-42}" y="${cy-54}" width="84" height="35" rx="11" fill="${end?green:orange}"/>`+txt(xx,cy-37,coord(v),'white',19);
 $('learnGraph').innerHTML=out;
 $('learnGraph').setAttribute('aria-label',`Target ${coord(v)}. ${s===0?'Column '+q.x:'Position '+coord(q)}.`)
}
const practice=$('lesson'),goals=[{x:3,y:1},{x:4,y:2},{x:5,y:3.4}];
 const placed=[];
 const freshGraph=()=>JSON.stringify(G)===JSON.stringify(initial('warm'));
 let n=0,s=0,q,tabbing=false,tuning=null,prior=null;
 const editButton=$('editDot'),tuneBox=$('tune');
 editButton.innerHTML=ic('edit',21)+'Edit <kbd>E</kbd>';
 $('undoLesson').innerHTML=ic('undo',17)+' Undo move';
 function begin(i){
  tuning=null;prior=null;placed.length=i;n=i;s=0;
  q=i===0?{x:2,y:0}:position(goals[i-1]);
  paint()
 }
 function paint(){
  const last=n===2,v=goals[n],end=s===3,ready=s===0?q.x===v.x:s===1?q.y===Math.floor(v.y):q.y===v.y;
  const canEdit=placed.length>0;
  $('lcount').textContent=`Point ${n+1} of 3`;
  editButton.disabled=!canEdit;
  editButton.title=tuning?'Save move (E)':canEdit?'Edit the last dot (E)':'Place your first dot to edit it';
  editButton.setAttribute('aria-label',tuning?'Save':'Edit');
  editButton.classList.toggle('editing',!!tuning);
  editButton.innerHTML=tuning?ic('yes',21)+'Save <kbd>E</kbd>':ic('edit',21)+'Edit <kbd>E</kbd>';
  $('steps').classList.toggle('tuning',!!tuning);
  $('steps').classList.toggle('success',end&&!tuning);
  $('undoLesson').hidden=!end||!prior;
  tuneBox.hidden=!tuning;
  if(tuning){paintMove();return}
  $('lgoal').textContent=(end?'Plotted ':'Plot ')+coord(end?q:v);
  $('rails').innerHTML=(last?['Column x','Row y','Tenths']:['Column x','Row y']).map((a,i)=>`<span class="${s===i?'now':s>i?'ok':''}">${s>i?'✓ ':''}${a}</span>`).join('');
  $('nextkey').textContent=end?(prior?'Point moved':last?'All three plotted!':'Point placed!'):ready?'Press Enter':'Press Space';
  $('notice').textContent=end?
    (last?(freshGraph()?'Press Enter to take these points into the full graph.':'Press Enter to return to your saved graph.'):`Press Enter to plot ${coord(goals[n+1])}.`):
    ready?(s===0?`You’re on x = ${v.x}. Lock this column to move up.`:s===1&&last?'Row 3 is selected. Next, move by tenths.':`You’re at ${coord(v)}. Place your dot here.`):
    s===0?`Move the blue line one step right to the orange ring at x = ${v.x}.`:
    s===1?`Move the blue dot up one row to y = ${Math.floor(v.y)}.`:
    `Move up by 0.1 until you reach 3.4. You’re at ${q.y.toFixed(1)}.`;
  $('ltap').textContent=s===0?'Move right':s===1?'Move up':'Move up 0.1';
  $('lconfirm').textContent=end?(last?(freshGraph()?'Use these points':'Full graph'):'Next point'):s===0?'Lock x':s===1&&last?'Lock row':'Place point';
  $('lspace').hidden=end;$('lspace').disabled=ready||end;
  $('lenter').disabled=!end&&!ready;
  $('lessonHint').innerHTML=end?'<kbd>Space</kbd> Edit this dot':'Take your time. No timer.';
  diagram(q,s,n);
  if(end&&document.activeElement===$('lspace'))$('lspace').blur();
 }
 function full(withDots){
  if(withDots&&freshGraph()&&n===2&&s===3){
   cur=position(placed[2]);commit(()=>{for(const p of placed)G.points.push({...p,id:G.uid++})})
  }
  tuning=null;practice.hidden=true;document.body.classList.remove('learning');
  resetDraft();tool='plot';setMode('two');draw()
 }
 function tap(enter){
  if(s===3){
   if(!enter)return startMove();
   if(n===2)return full(true);
   return begin(n+1)
  }
  if(enter?$('lenter').disabled:$('lspace').disabled)return;
  if(enter)s=s===0?1:s===1&&n===2?2:3;
  else if(s===0)q.x++;
  else q.y=round(q.y+(s===1?1:.1));
  if(s===3)placed[n]=position(q);
  paint()
 }
 const deltas={up:[0,.1],down:[0,-.1],left:[-.1,0],right:[.1,0]};
 const pointerKeys={arrowup:'up',arrowdown:'down',arrowleft:'left',arrowright:'right',w:'up',a:'left',s:'down',d:'right'};
 const scanDirs=['up','right','down','left'];
 const labels={up:'Up',right:'Right',down:'Down',left:'Left',save:'Save move',cancel:'Cancel',remove:'Delete',keep:'Keep point',erase:'Confirm delete'};
 const moveBtn=(id,contents,cls='')=>`<button type="button" class="${cls}" data-do="${id}" aria-label="${labels[id]}" title="${labels[id]}">${contents}</button>`;
 function startMove(){
  if(!placed.length)return;
  const i=placed.length-1;
  tuning={i,dot:position(placed[i]),choice:'up',order:[...scanDirs,'save','cancel','remove'],error:''};
  paint()
 }
 function paintMove(){
  const t=tuning,old=placed[t.i],dirty=!same(old,t.dot);
  editButton.disabled=!!t.ask;
  $('lgoal').textContent='Editing '+coord(t.dot);
  $('lcount').textContent=`Point ${t.i+1} of 3`;
  $('nextkey').textContent=t.ask?'Delete this point?':'Move the dot';
  $('notice').textContent=t.ask?'You can plot this point again.':'Each arrow moves the dot by 0.1.';
  diagram(t.dot,3,t.i);
  if(tuneBox.dataset.view!==(t.ask?'ask':'move')){
   tuneBox.dataset.view=t.ask?'ask':'move';
   tuneBox.innerHTML=(t.ask?
    `<div class="actions">${moveBtn('keep','Keep point')}${moveBtn('erase','Delete','danger')}</div>`:
    `<div class="pad">${moveBtn('up',ic('up'),'n')}${moveBtn('left',ic('left'),'w')}<div class="c">0.1</div>${moveBtn('right',ic('right'),'e')}${moveBtn('down',ic('down'),'s')}</div>
     <div class="actions">${moveBtn('save','Save move','primary')}${moveBtn('cancel','Cancel')}${moveBtn('remove',ic('trash'),'danger')}</div>`)+
    `<div class="keysHelp" role="status"></div>`;
  }
  for(const b of tuneBox.querySelectorAll('[data-do]')){
   const selected=b.dataset.do===t.choice;
   b.classList.toggle('pick',selected);b.setAttribute('aria-current',String(selected))
  }
  if(t.error)$('notice').textContent=t.error;
  tuneBox.querySelector('.keysHelp').innerHTML=`<span><kbd>Space</kbd> Next</span><span><kbd>Enter</kbd> ${labels[t.choice]}</span>`;
  if(dirty&&!t.error&&!t.ask)$('notice').textContent=`${coord(old)} → ${coord(t.dot)}`
 }
 function moveAction(id){
  const t=tuning;if(!t)return;
  t.error='';
  if(id==='cycle'){
   t.choice=t.order[(t.order.indexOf(t.choice)+1)%t.order.length]
  }else if(id==='cancel'){tuning=null;paint();return}
  else if(id==='remove'){t.ask=true;t.choice='keep';t.order=['keep','erase']}
  else if(id==='erase'){begin(t.i);return}
  else if(id==='keep'){t.ask=false;t.choice='up';t.order=[...scanDirs,'save','cancel','remove']}
  else if(id==='save'){
   const reserved=[...initial('warm').points,...placed.slice(0,t.i),...goals.slice(t.i+1)];
   if(reserved.some(p=>same(p,t.dot))){
    t.error='That spot is reserved for another dot. Move one square and try again.';t.choice=t.order[0]
   }else{
    if(!same(placed[t.i],t.dot)){prior=position(placed[t.i]);placed[t.i]=position(t.dot)}
    if(s===3)q=position(t.dot);
    tuning=null;paint();return
   }
  }else if(deltas[id]){
   const [dx,dy]=deltas[id],x=round(t.dot.x+dx),y=round(t.dot.y+dy);
   if(x<0||x>6||y<0||y>5)t.error='Edge of the grid. Try a different arrow.';
   else t.dot={x,y};
   t.choice=id;
   const i=scanDirs.indexOf(id);
   t.order=[id,'save',...scanDirs.slice(i+1),...scanDirs.slice(0,i),'cancel','remove']
  }
  paintMove()
 }
 $('lbrand').innerHTML=document.querySelector('header .brand').innerHTML+'<span class="practice">Two-switch practice</span>';
 practice.addEventListener('click',e=>{
  e.stopPropagation();const el=e.target.closest('button');if(!el||el.disabled)return;
  if(el.id==='skipIntro')full(false);
  else if(el.id==='again')begin(0);
  else if(el.id==='editDot')tuning?moveAction('save'):startMove();
  else if(el.id==='undoLesson'&&prior){q=position(prior);placed[n]=position(q);prior=null;paint()}
  else if(el.dataset.do)moveAction(el.dataset.do);
  else if(!tuning)tap(el.id==='lenter')
 });
 document.addEventListener('keydown',e=>{
  if(practice.hidden||e.target.closest?.('a')||e.altKey||e.metaKey||e.ctrlKey)return;
  e.stopImmediatePropagation();
  if(e.key==='Tab'){tabbing=true;return}
  const k=e.key.toLowerCase();
  if(tabbing&&practice.contains(e.target)&&e.target.tagName==='BUTTON'&&(k==='enter'||k===' '))return;
  if(k==='escape'){if(tuning)moveAction(tuning.ask?'keep':'cancel');else full(false);return}
  if(![' ','enter','e'].includes(k)&&!pointerKeys[k])return;
  e.preventDefault();if(e.repeat)return;
  if(k==='e'){if(!tuning)startMove();else if(!tuning.ask)moveAction('save');return}
  if(tuning){
   if(k===' ')moveAction('cycle');
   else if(k==='enter')moveAction(tuning.choice);
   else if(!tuning.ask)moveAction(pointerKeys[k]);
   return
  }
  if(k===' '||k==='enter')tap(k==='enter')
 },true);
 practice.addEventListener('pointerdown',()=>tabbing=false);
 function open(){
  justPlaced=false;
  if(glide)stopGlide();
  clearTimeout(scanTimer);stopHold();$('message').hidden=true;
  document.body.classList.add('learning');practice.hidden=false;tabbing=false;begin(0)
 }
 const replay=document.createElement('button');replay.id='introAgain';replay.textContent='Practice';replay.className='bare';
 replay.addEventListener('click',e=>{e.stopPropagation();open();replay.blur()});
 // Guided practice always transfers into its own graph.
 if(guided){$('session').prepend(replay);if(args.get('resume')!=='1')open()}

})()
