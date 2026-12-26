'use strict'
let pen='point',cursor,stepSize,anchors,artPast,artFuture,editMark=-1,handle=0
const range=(n,a,b)=>Math.min(b,Math.max(a,n))
const artHeight=()=>book.pdf?720*q().ratio:480
const marks={region:['Shade region',Infinity],point:['Point',1],label:['Label',1],line:['Ruler',2],circle:['Compass',2],arc:['Arc',3],angle:['Mark angle',3],length:['Measure',2],triangle:['Triangle',3],quad:['Quadrilateral',4],tick:['Equal sides',2],scale:['Set scale',2]}
const instructions={region:'Trace the boundary with three or more corners. Choose Fill region to close it.',point:'Choose a position to mark.',line:'Choose the start and end of the segment.',circle:'Choose a centre, then a point on the circle.',arc:'Choose a centre, radius point and end direction. The shorter arc is drawn.',angle:'Choose a point on the first ray, the vertex, then a point on the second ray.',tick:'Mark two ends of a side to add a matching tick.',triangle:'Place three vertices in order.',quad:'Place four vertices in order.',label:'Choose where your label should go.',length:'Choose two points to show their distance.',scale:'Choose both ends of a known length, then enter its size in cm.'}
function resetDrawing(){
 pen=tool==='geometry'?(clean?'point':'angle'):tool==='transform'?'triangle':tool==='construct'?'circle':'point'
 stepSize=30;anchors=[];artPast=[];artFuture=[];editMark=-1;handle=0
 cursor=[360,Math.round(artHeight()/2)]
}
const initialArt=k=>k==='tree'?{values:Array(6).fill(''),root:'Start'}:k==='venn'?{values:['','','',''],names:['A','B'],shade:[false,false,false,false]}:k==='number'?{min:-5,max:5,left:-1,right:2,filled:[false,false],side:0}:{marks:[],unit:30}
const drawing=()=>part()[tool]??=initialArt(tool)
const lineArt=(a,b,colour='#37577e',width=2)=>`<path d="M${a}L${b}" fill="none" stroke="${colour}" stroke-width="${width}"/>`
const circleArt=(p,rad,colour='#234db1',fill='white',width=2)=>`<circle cx="${p[0]}" cy="${p[1]}" r="${rad}" stroke="${colour}" fill="${fill}" stroke-width="${width}"/>`
const textArt=(p,t,size=19,colour='#172f55')=>`<text x="${p[0]}" y="${p[1]}" font-size="${size}" text-anchor="middle" dominant-baseline="middle" fill="${colour}" stroke="white" paint-order="stroke" stroke-width="4">${esc(t)}</text>`
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const mid=(a,b)=>a.map((x,j)=>(x+b[j])/2)
function angleInfo(o,a,b){
 const start=Math.atan2(a[1]-o[1],a[0]-o[0]),end=Math.atan2(b[1]-o[1],b[0]-o[0])
 const delta=Math.atan2(Math.sin(end-start),Math.cos(end-start))
 const ray=(t,r)=>[o[0]+Math.cos(t)*r,o[1]+Math.sin(t)*r]
 return {degrees:Math.abs(delta)*180/Math.PI,label:ray(start+delta/2,58),arc:r=>`M${ray(start,r)} A${r} ${r} 0 0 ${delta>0?1:0} ${ray(start+delta,r)}`}
}
function markSvg(obj,unit,colour){
 const [a,b,c]=obj.p,t=obj.t,d=b?distance(a,b):0,k=colour||obj.colour||'#194dda'
 const path=s=>`<path d="${s}" fill="none" stroke="${k}" stroke-width="3"/>`
 if(t==='region')return `<polygon points="${obj.p.join(' ')}" fill="${k}" fill-opacity=".25" stroke="${k}" stroke-width="2" stroke-linejoin="round"/>`
 if(t==='label')return textArt(a,obj.text,22,k)
 if(t==='point')return circleArt(a,5,k,k)
 if(t==='line')return lineArt(a,b,k,3)
 if(t==='circle')return circleArt(a,d,k,'none')+circleArt(a,2,k,k)
 if(t==='arc')return path(angleInfo(a,b,c).arc(d))
 if(t==='angle'){
  const info=angleInfo(b,a,c)
  return path(info.arc(31))+textArt(info.label,obj.measure?info.degrees.toFixed(1)+'°':obj.text||'',18,k)
 }
 if(t==='length')return lineArt(a,b,k,2)+textArt(mid(a,b),(d/unit).toFixed(2)+' cm',18,k)
 if(t==='tick'){
  const m=mid(a,b),dx=9*(a[1]-b[1])/(d||1),dy=9*(b[0]-a[0])/(d||1)
  return lineArt([m[0]-dx,m[1]-dy],[m[0]+dx,m[1]+dy],k,3)
 }
 return `<polygon points="${obj.p.join(' ')}" stroke="${k}" fill="${k}" fill-opacity=".11" stroke-width="3"/>`
}
function diagram(kind,d,live,src=photo){
 let s='',height=480
 if(kind==='tree'){
  const root=[75,240],parents=[[330,125],[330,355]],ends=[[650,60],[650,180],[650,300],[650,420]]
  const dest=[...parents,...ends]
  s+=dest.map((p,i)=>lineArt(i<2?root:parents[Math.floor((i-2)/2)],p)).join('')+textArt(root,d.root)
  for(const [i,p] of dest.entries())s+=textArt(p,d.values[i]||(live?String(i+1):''),19,'#154ec4')
 }else if(kind==='venn'){
  s+=`<rect x="32" y="32" width="656" height="416" rx="12" fill="${d.shade[3]?'#aad4fc':'white'}" stroke="#466488" stroke-width="2"/>`
  const pos=[[200,240],[360,240],[520,240],[615,400]]
  // Repaint the overlap independently of either circle.
  const a=[270,240],b=[450,240],off=Math.sqrt(160**2-90**2)
  s+=circleArt(a,160,'none',d.shade[0]?'#aad4fc':'white')+circleArt(b,160,'none',d.shade[2]?'#aad4fc':'white')
  s+=`<path d="M360 ${240-off}a160 160 0 0 1 0 ${2*off}a160 160 0 0 1 0 ${-2*off}Z" fill="${d.shade[1]?'#aad4fc':'white'}"/>`
  s+=circleArt(a,160,'#334e78','none')+circleArt(b,160,'#334e78','none')+textArt([151,77],d.names[0],24)+textArt([569,77],d.names[1],24)
  s+=pos.map((p,i)=>textArt(p,d.values[i]||(live?'·':''),23)).join('')
 }else if(kind==='number'){
  height=245
  const X=x=>55+610*(x-d.min)/(d.max-d.min)
  s+=lineArt([26,133],[694,133])+lineArt([26,133],[39,125])+lineArt([694,133],[681,125])+lineArt([26,133],[39,141])+lineArt([694,133],[681,141])
  const count=d.max-d.min<=12&&Number.isInteger(d.max-d.min)?d.max-d.min:10
  for(let j=0;j<=count;j++){
   const x=d.min+(d.max-d.min)*j/count
   s+=lineArt([X(x),126],[X(x),140])+textArt([X(x),165],num(x),16)
  }
  const l=d.side===1?24:X(d.left),r=d.side===2?696:X(d.right)
  s+=lineArt([l,98],[r,98],'#1c4dda',5)
  for(const [i,x] of [l,r].entries()){
   if(d.side===i+1)s+=lineArt([x,98],[x+(i?-14:14),87],'#1c4dda',4)+lineArt([x,98],[x+(i?-14:14),109],'#1c4dda',4)
   else s+=circleArt([x,98],8,'#214ec4',d.filled[i]?'#214ec4':'white',3)+textArt([x,66],i?d.right:d.left)
  }
 }else{
  height=d.height||480
  if(d.page){
   if(src)s+=`<image href="${esc(src)}" x="0" y="0" width="720" height="${height}"/>`
   else s+=textArt([360,40],'Original page unavailable')
  }else{
   for(let x=30;x<720;x+=30)s+=lineArt([x,0],[x,480],'#d9e5f7',1)
   for(let y=30;y<480;y+=30)s+=lineArt([0,y],[720,y],'#d9e5f7',1)
   if(kind==='transform'){
    s+=lineArt([20,240],[700,240])+lineArt([360,20],[360,460])
    for(let i=-11;i<=11;i++)if(i)s+=textArt([360+30*i,256],i,13)
    for(let i=-7;i<=7;i++)if(i)s+=textArt([345,240-30*i],i,13)
    s+=textArt([700,222],'x')+textArt([378,20],'y')
   }
   if(!d.blank&&kind==='geometry')s+=`<path d="M360 60L120 390H600Z" fill="none" stroke="#20365b" stroke-width="3"/>`+
    textArt([360,37],'A',24)+textArt([99,405],'B',24)+textArt([620,405],'C',24)
   if(!d.blank&&kind==='construct')s+=lineArt([240,240],[480,240],'#182c50',3)+textArt([240,265],'A')+textArt([480,265],'B')
  }
  s+=d.marks.map((m,i)=>markSvg(m,d.unit,live&&i===editMark?'#ce5f00':'')).join('')
  if(live){
   const pts=[...anchors,cursor]
   if(pen==='region'&&anchors.length){
    if(pts.length>2)s+=markSvg({t:'region',p:pts},d.unit,'#ad5100')
    else s+=lineArt(anchors[0],cursor,'#ad5100')
   }else if(anchors.length&&pts.length===marks[pen][1])s+=markSvg({t:pen,p:pts},d.unit,'#dd6100')
   else if(anchors.length)s+=lineArt(anchors.at(-1),cursor,'#dd6100')
   for(const a of anchors)s+=circleArt(a,5,'#a94800','#ffd899')
   const [x,y]=cursor
   s+=circleArt(cursor,11,'#cb4e00','none',3)+lineArt([x-18,y],[x+18,y],'#cb4e00')+lineArt([x,y-18],[x,y+18],'#cb4e00')
  }
 }
 return `<svg xmlns="http://www.w3.org/2000/svg" ${live?'id="board"':''} role="img" aria-label="${labels[kind]}" viewBox="0 0 720 ${height}" style="width:${live?pageZoom*100:100}%;background:white;font-family:Segoe UI,sans-serif">${s}</svg>`
}
function saveArt(fn){
 const d=drawing();artPast.push(clone(d));if(artPast.length>80)artPast.shift()
 artFuture=[];fn(d);d.used=true;anchors=[];editMark=-1;save();render()
}
function drawTool(){
 const d=drawing()
 if(clean&&d.marks&&!book.pdf&&!d.used)d.blank=true
 if(d.marks&&book.pdf){d.height=artHeight();d.page=true}
 const scene=$('surface')
 scene.className='art';scene.innerHTML=diagram(tool,d,true)
 $('deskTitle').innerHTML=`<h2>${labels[tool]}</h2>`+band('History and zoom',btn('artUndo','Undo','small',!artPast.length)+btn('artRedo','Redo','small',!artFuture.length)+btn('artZoom','Zoom '+pageZoom*100+'%','small'))
 if(tool==='tree'){
  $('rail').innerHTML='<p>Enter an outcome and probability on each branch. Blank branches stay blank on your answer.</p>'+btn('rootName','Start · '+d.root)+d.values.map((s,i)=>btn('treeValue:'+i,`${i+1} · ${s||'Add label'}`)).join('');return
 }
 if(tool==='venn'){
  const names=[d.names[0]+' only','Both',d.names[1]+' only','Neither']
  $('rail').innerHTML=band('Set names',d.names.map((n,i)=>btn('setName:'+i,'Rename '+n)).join(''),'cols')+names.map((name,i)=>band(name,btn('vennValue:'+i,name+' · '+(d.values[i]||'…'))+btn('shade:'+i,d.shade[i]?'Unshade':'Shade',d.shade[i]?'tint':''),'cols')).join('')+'<p>Choose a region to enter a value or change its shading.</p>';return
 }
 if(tool==='number'){
  $('rail').innerHTML=btn('ray',['Interval','Left ray','Right ray'][d.side]+' · Change','tint')+
   ['left','right'].map((name,i)=>d.side===i+1?'':band(name+' endpoint',btn('bound:'+name,name+' '+d[name])+btn('filled:'+i,d.filled[i]?'Closed ●':'Open ○'),'cols')).join('')+
   band('Scale',btn('bound:min','Min '+d.min)+btn('bound:max','Max '+d.max),'cols')+btn('keepNumber','Keep number line','primary')+(book.policy?'':'<p>Use open circles to exclude an endpoint and closed circles to include it.</p>');return
 }
 const [x,y]=cursor
 const region=pen==='region'&&editMark<0
 const primary=editMark>=0?'Save position':region?'Add corner '+(anchors.length+1):`Set point ${anchors.length+1} of ${marks[pen][1]}`
 const desc=editMark>=0?'Move the highlighted point, then save.':instructions[pen]
 $('rail').innerHTML=btn('place',primary,'primary')+
  band('Directions',btn('move:u','↑')+btn('move:r','→')+btn('move:d','↓')+btn('move:l','←'),'padline')+
  band('Step and instruments',btn('step','Step '+stepSize)+btn('pen',marks[pen][0]+' ▾','tint'),'cols')+
  (region?band('Shading',btn('fillRegion','Fill region','green',anchors.length<3)+btn('backCorner','Undo corner','',!anchors.length),'cols'):clean?btn('regionPen','Shade region','tint'):'')+
  `<p>${desc} Tap the drawing to aim or use the arrows. ${book.policy?'':tool==='transform'?`(${num((x-360)/30)}, ${num((240-y)/30)})`:''}</p>`+
  (tool==='transform'&&allow('auto')?btn('transform','Transform a polygon','green'):'')+
  (pen==='circle'&&d.marks.some(m=>m.t==='circle')?btn('reuse','Use previous radius'):'')+
  btn('editDrawing','Edit or remove a mark','',!d.marks.length)+btn('abandon','Cancel current mark','',!anchors.length&&editMark<0)+
  (allow('measure')?`<p>${d.page?'Calibrate a known length using Set scale before measuring.':'One grid square represents 1 cm.'}</p>`:'')
 $('board').addEventListener('click',e=>{
  const box=$('board').getBoundingClientRect()
  cursor=[Math.round(720*(e.clientX-box.left)/box.width),Math.round((d.height||480)*(e.clientY-box.top)/box.height)]
  render()
 })
}
function validRegion(p){
 return p.length>=3&&p.some(([x,y])=>(x-p[0][0])*(p[1][1]-p[0][1])!==(y-p[0][1])*(p[1][0]-p[0][0]))
}
function applyPen(){
 const d=drawing()
 if(pen==='region'){
  const pts=editMark>=0?d.marks[editMark].p:anchors
  if(pts.some((a,i)=>(editMark<0||i!==handle)&&distance(a,cursor)<.01))return tell('Move to a different corner or choose Fill region.')
  if(editMark>=0&&!validRegion(pts.map((a,i)=>i===handle?cursor:a)))return tell('Move this corner off the line.')
 }
 if(editMark>=0){saveArt(obj=>{obj.marks[editMark].p[handle]=cursor});return}
 const p=[...anchors,cursor]
 if(p.length<marks[pen][1]){anchors=p;render();return}
 const add=text=>saveArt(obj=>obj.marks.push({t:pen,p,text}))
 if(p.length>1&&p.some((pt,i)=>p.slice(i+1).some(other=>distance(pt,other)<.01)))return tell('Use separate points. Move the cursor and try again.')
 if(pen==='label')return editText('Label','',t=>{if(t)add(t)})
 if(pen==='length'&&d.page&&!d.calibrated)return tell('Choose Set scale first to calibrate this page.')
 if(pen==='scale')return editText('Known length in cm','',t=>{
  if(!(Number(t)>0&&Number.isFinite(+t)))return tell('Use a positive length.')
  saveArt(obj=>{obj.unit=distance(p[0],p[1])/Number(t);obj.calibrated=true})
  pen='length';render()
 },true)
 if(pen==='angle'){
  const measure=angleInfo(p[1],p[0],p[2]).degrees.toFixed(1)+'°'
  return popup('Angle marking',btn('angleMark','Mark only')+btn('angleText','Write your own value')+(allow('measure')?btn('protractor','Protractor · '+measure):''))
 }
 add('')
}
function chooseTransform(i){
 const m=drawing().marks[i]
 if(!m)return
 editMark=-1
 popup('Transform about the origin',`<p>The original stays in place. One grid square is one unit. For a translation, enter horizontal and vertical changes.</p>`+
  ['Translate','Reflect in x-axis','Reflect in y-axis','90° anticlockwise','180°','90° clockwise','Enlarge'].map((s,j)=>btn('applyMap:'+i+':'+j,s)).join(''))
}
function applyMap(i,j){
 const m=drawing().marks[i]
 function finish(f){
  const p=m.p.map(([x,y])=>f(x-360,240-y)).map(([x,y])=>[360+x,240-y])
  if(p.some(([x,y])=>![x,y].every(Number.isFinite)||x<0||y<0||x>720||y>480))return tell('The image would leave the grid. Try a different value.')
  saveArt(d=>d.marks.push({p,t:m.t,colour:'#087458'}))
 }
 if(j===0)return editText('Horizontal change','',x=>{if(!x||!Number.isFinite(+x))return tell('Enter a number.');editText('Vertical change','',y=>{if(!y||!Number.isFinite(+y))return tell('Enter a number.');finish((a,b)=>[a+30*x,b+30*y])},true)},true)
 if(j===6)return editText('Scale factor','',v=>{if(!+v)return tell('Use a nonzero scale factor.');finish((a,b)=>[a*v,b*v])},true)
 finish([null,(x,y)=>[x,-y],(x,y)=>[-x,y],(x,y)=>[-y,x],(x,y)=>[-x,-y],(x,y)=>[y,-x]][j])
}
function drawAction(id,v,u){
 const d=drawing(),i=+v
 const text=(name,old,fn)=>editText(name,old,s=>saveArt(obj=>fn(obj,s)))
 if(id==='artUndo'||id==='artRedo'){
  const undo=id==='artUndo',src=undo?artPast:artFuture
  if(src.length){(undo?artFuture:artPast).push(clone(d));part()[tool]=src.pop();editMark=-1;anchors=[];save();render()}
  return
 }
 if(id==='artZoom'){pageZoom=pageZoom===3?1:pageZoom+.5;render();return}
 if(id==='treeValue'||id==='vennValue')return text('Region or branch '+(i+1),d.values[i],(obj,s)=>obj.values[i]=s)
 if(id==='rootName')return text('Start label',d.root,(obj,s)=>obj.root=s)
 if(id==='setName')return text('Set name',d.names[i],(obj,s)=>obj.names[i]=s)
 if(id==='shade')return saveArt(obj=>obj.shade[i]=!obj.shade[i])
 if(id==='ray')return saveArt(obj=>obj.side=(obj.side+1)%3)
 if(id==='filled')return saveArt(obj=>obj.filled[i]=!obj.filled[i])
 if(id==='keepNumber')return saveArt(()=>{})
 if(id==='bound')return editText('Set '+v,String(d[v]),s=>saveArt(obj=>obj[v]=+s),true,s=>{
  const {left,right,min,max}={...d,[v]:+s}
  if(!s.trim()||!Number.isFinite(+s)||left<min||right>max||left>=right)return 'Keep left below right, within the scale.'
 })
 if(id==='move'){
  const [x,y]=cursor
  cursor=[range(x+stepSize*((v==='r')-(v==='l')),0,720),range(y+stepSize*((v==='d')-(v==='u')),0,d.height||480)]
  render()
  const el=$('surface'),rect=$('board').getBoundingClientRect()
  if(rect.width>el.clientWidth+1||rect.height>el.clientHeight+1){
   el.scrollLeft=cursor[0]*rect.width/720-el.clientWidth/2
   el.scrollTop=cursor[1]*rect.height/(d.height||480)-el.clientHeight/2
  }
  if(pref.mode==='two')pointScan('move:'+v)
  return
 }
 if(id==='step'){stepSize=({30:5,5:1,1:90,90:30})[stepSize];render();return}
 if(id==='pen')return popup('Drawing instrument',chunkList(Object.keys(marks).filter(k=>!['length','scale'].includes(k)||allow('measure')).map(k=>opt('usePen:'+k,marks[k][0],instructions[k]))))
 if(id==='usePen'){dismiss();pen=v;anchors=[];editMark=-1;render();return}
 if(id==='regionPen'){pen='region';editMark=-1;anchors=[];render();return}
 if(id==='backCorner'){anchors.pop();render();return}
 if(id==='fillRegion'&&pen==='region'){
  if(!validRegion(anchors))return tell('Choose at least three corners that do not all lie on a line.')
  return saveArt(obj=>obj.marks.push({t:'region',p:clone(anchors)}))
 }
 if(id==='place')return applyPen()
 if(id==='reuse'){
  const last=d.marks.findLast(o=>o.t==='circle'),centre=anchors[0]||cursor
  return saveArt(obj=>obj.marks.push({t:'circle',p:[centre,[centre[0]+distance(...last.p),centre[1]]]}))
 }
 if(id==='abandon'){anchors=[];editMark=-1;render();return}
 if(['angleMark','angleText','protractor'].includes(id)){
  const p=[...anchors,cursor];dismiss()
  const finish=text=>saveArt(obj=>obj.marks.push({t:'angle',p,text,measure:id==='protractor'}))
  if(id==='angleText')return editText('Angle label','',finish)
  return finish(id==='protractor'?angleInfo(p[1],p[0],p[2]).degrees.toFixed(1)+'°':'')
 }
 if(id==='editDrawing'||id==='transform'){
  const items=d.marks.map((m,j)=>id==='transform'&&!['triangle','quad'].includes(m.t)?'':btn((id==='transform'?'whichMap:':'whichMark:')+j,`${j+1} · ${marks[m.t][0]} ${m.text||''}`)).filter(Boolean)
  if(!items.length)return tell('Draw a triangle or quadrilateral first.')
  return popup('Choose a drawing',chunkList(items))
 }
 if(id==='whichMap')return chooseTransform(i)
 if(id==='applyMap'){dismiss();return applyMap(i,+u)}
 if(id==='whichMark'){
  const m=d.marks[i]
  return popup('Edit '+marks[m.t][0],chunkList(m.p.map((pt,j)=>btn(`handle:${i}:${j}`,'Move point '+(j+1))))+(['angle','label'].includes(m.t)?btn('relabel:'+i,'Change label'):'')+btn('deleteMark:'+i,'Remove mark','danger'))
 }
 if(id==='relabel'){dismiss();return text('Label',d.marks[i].text,(obj,s)=>{obj.marks[i].text=s;obj.marks[i].measure=false})}
 if(id==='handle'){dismiss();pen=d.marks[i].t;editMark=i;handle=+u;anchors=[];cursor=d.marks[i].p[handle].slice();render();return}
 if(id==='deleteMark'){dismiss();saveArt(obj=>obj.marks.splice(i,1))}
}
// End of drawing tools
