'use strict'
const dataKinds=['stats','hist','cumulative','table']
const num=n=>Number.isFinite(n)?String(+n.toPrecision(12)):'—'
let r=0,col=0,replaceCell=true,showResults=false,calcText='',lastValue=null,angleUnit='DEG',advanced=false,freshResult=false
let tableInterval=false
function resetCalc(){
 cellPast=[]
 tableInterval=false
 r=col=0;replaceCell=true;showResults=false;advanced=false
 const data=part()[tool]
 if(data?.focus)[r,col]=data.focus
 if(dataKinds.includes(tool)&&unfinishedBound(data?.rows[r]?.[col]))replaceCell=false
 calcText=part().scratch||'';lastValue=part().ans??null;freshResult=false
}
function evaluate(src,degrees=true,ans=null){
 if(src.length>180)throw Error('Use a shorter expression.')
 const s=src.replace(/\s/g,'').replaceAll('×','*').replaceAll('÷','/').replaceAll('−','-')
 let i=0
 const take=t=>s.startsWith(t,i)&&(i+=t.length)
 const unit=degrees?Math.PI/180:1
 const expect=t=>{if(!take(t))throw Error('Check the brackets.')}
 function atom(){
  if(take('(')){const x=expr();expect(')');return x}
  if(take('π'))return Math.PI
  if(take('Ans')){if(ans===null)throw Error('No previous answer.');return ans}
  const match=s.slice(i).match(/^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/)
  if(match){i+=match[0].length;return Number(match[0])}
  if(take('e'))return Math.E
  const funcs={sin:x=>Math.sin(x*unit),cos:x=>Math.cos(x*unit),tan:x=>Math.abs(Math.cos(x*unit))<1e-14?NaN:Math.tan(x*unit),asin:x=>Math.asin(x)/unit,acos:x=>Math.acos(x)/unit,atan:x=>Math.atan(x)/unit,ln:Math.log,log:Math.log10,'√':Math.sqrt,sqrt:Math.sqrt,abs:Math.abs}
  for(const name of Object.keys(funcs))if(take(name)){expect('(');const x=expr();expect(')');return funcs[name](x)}
  throw Error('Complete the expression first.')
 }
 function power(){
  if(take('-'))return -power()
  if(take('+'))return power()
  let x=atom()
  while(true){
   if(take('²'))x*=x
   else if(take('%'))x/=100
   else if(take('!')){
    if(!Number.isInteger(x)||x<0||x>170)throw Error('Use a whole number from 0 to 170.')
    let f=1;for(let j=2;j<=x;j++)f*=j;x=f
   }else break
  }
  return take('^')?x**power():x
 }
 function term(){
  let x=power()
  while(i<s.length){
   if(take('*'))x*=power()
   else if(take('/'))x/=power()
   else if(/^[π(A-Za-z√]/.test(s.slice(i)))x*=power()
   else break
  }
  return x
 }
 function expr(){
  let x=term()
  while(true){
   if(take('+'))x+=term()
   else if(take('-'))x-=term()
   else break
  }
  return x
 }
 const x=expr()
 if(i!==s.length||!Number.isFinite(x))throw Error('Check the expression and its domain.')
 return x
}
function dataset(k){
 const cfg={stats:[['Value','Frequency'],5],table:[['x','y'],4],hist:[['Lower','Upper','Height'],4],cumulative:[['x','Cumulative frequency'],6]}[k]
 return {headers:cfg[0],rows:Array.from({length:cfg[1]},()=>cfg[0].map(()=>''))}
}
// Use an en dash internally so the signs of both endpoints remain independent.
const intervalCell=j=>tool==='table'||tool==='stats'&&j===0
const unfinishedBound=value=>/–-?\.?$/.test(value)
const endpoint=s=>/^-?(?:\d+\.?\d*|\.\d+)$/.test(s)&&Number.isFinite(+s)
function readInterval(text){
 const pair=text.trim().replaceAll('−','-').match(/^(-?[\d.]+)\s*[-–]\s*(-?[\d.]+)$/)
 if(pair&&endpoint(pair[1])&&endpoint(pair[2]))return pair[1]+'–'+pair[2]
}
function intervalProblem(value){
 const text=readInterval(value)
 if(!text)return 'Enter both ends of the interval.'
 const [a,b]=text.split('–').map(Number)
 return a>=b?'The second number must be greater than the first.':''
}
function startIntervals(d,currentRow,keepValue){
 d.grouped=true
 if(d.headers[0]==='Value')d.headers[0]='Midpoint'
 d.headers.unshift('Interval')
 for(const a of d.rows)a.unshift('')
 // Only a number being typed is a lower bound. Keep saved values in place.
 if(!keepValue)currentRow[1]=''
}
function stats(d){
 let n=0,mean=0,m2=0,sum=0,sq=0
 for(const [i,a] of d.rows.entries()){
  const [x,f]=a.slice(-2)
  const invalid=(column,message)=>{throw Object.assign(Error('Row '+(i+1)+'. '+message),{row:i,column})}
  if(d.grouped&&a[0]){
   const issue=intervalProblem(a[0])
   if(issue)invalid(0,issue)
   if(!x||!Number.isFinite(+x))invalid(1,'Enter your midpoint before showing results.')
  }
  if(!x&&!f)continue
  if(!x||!Number.isFinite(+x))invalid(a.length-2,'Enter a number for '+d.headers[a.length-2]+'.')
  if(!f||!Number.isSafeInteger(+f)||+f<0)invalid(a.length-1,'Enter a whole frequency of zero or more.')
  if(!+f)continue
  const delta=(+x)-mean
  n+=+f;mean+=delta*(+f/n);m2+=+f*delta*(+x-mean)
  sum+=(+x)*(+f);sq+=(+x)**2*(+f)
 }
 if(!Number.isSafeInteger(n)||!n||![sum,sq,mean,m2].every(Number.isFinite))throw Error('Check the data and total frequency.')
 return [['Total frequency',n],['Mean',mean],['Population SD',Math.sqrt(Math.max(0,m2)/n)],...(n>1?[['Sample SD',Math.sqrt(Math.max(0,m2)/(n-1))]]:[]),['Σfx',sum],['Σfx²',sq]]
}
function plotData(d,k){
 const hist=k==='hist',rows=d.rows.filter(a=>a.some(Boolean))
 if(!rows.length)return ''
 if(rows.some(a=>a.some(v=>v===''||!Number.isFinite(+v))))return '<p>Complete the remaining cells to display this chart.</p>'
 const points=rows.map(a=>a.map(Number))
 if(hist&&points.some(([x,y,h],i)=>y<=x||h<0||i&&points[i-1][1]>x))return '<p>Check class order, width and height.</p>'
 const min=Math.min(0,...points.map(a=>a[0])),max=Math.max(1,...points.map(a=>a[hist?1:0]))
 const low=Math.min(0,...points.map(a=>a.at(-1))),hi=Math.max(1,...points.map(a=>a.at(-1)))
 const X=x=>70+(x-min)*520/(max-min),Y=y=>325-(y-low)*280/(hi-low)
 let g=''
 for(let j=0;j<=5;j++){
  const x=70+j*104,y=325-j*56
  g+=`<path d="M${x} 45V325M70 ${y}H590" stroke="#c4d3e6" fill="none"/><text x="${x}" y="347">${num(min+j*(max-min)/5)}</text><text x="60" y="${y+5}" text-anchor="end">${num(low+j*(hi-low)/5)}</text>`
 }
 g+=`<path d="M70 45V325H590" stroke="#203b62" fill="none" stroke-width="2"/><text x="330" y="382">${esc(d.headers[0])}${hist?' – '+esc(d.headers[1]):''}</text><text x="330" y="23">${esc(d.headers.at(-1))}</text>`
 if(hist){
  for(const [x,y,h] of points)g+=`<rect x="${X(x)}" y="${Y(h)}" width="${X(y)-X(x)}" height="${Y(0)-Y(h)}" stroke="#2857ca" stroke-width="2" fill="#9cbbff" fill-opacity=".5"/>`
 }else{
  const p=points.map(([x,y])=>[X(x),Y(y)])
  let path='M'+p[0].join(' ')
  for(let i=1;i<p.length;i++){
   const a=p[i-1],b=p[i],l=p[i-2]||a,f=p[i+1]||b
   const ctrl=(u,v,w)=>u.map((val,j)=>val+(v[j]-w[j])/6).join(' ')
   path+=d.smooth?`C${ctrl(a,b,l)} ${ctrl(b,a,f)} ${b.join(' ')}`:'L'+b.join(' ')
  }
  g+=`<path d="${path}" stroke="#2554ca" stroke-width="3" fill="none"/>`+p.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="5" fill="#214dc7"/>`).join('')
 }
 return `<svg viewBox="0 0 640 400" role="img" aria-label="${labels[k]}" style="width:100%" fill="#20365b" text-anchor="middle" font-size="15">${g}</svg>`
}
function dataSheet(d,k,edit){
 const head=d.headers.map((h,i)=>`<th>${edit?btn('heading:'+i,h,'small'):esc(h)}</th>`).join('')
 const body=d.rows.map((a,i)=>`<tr><th>${i+1}</th>${a.map((v,j)=>`<td>${edit?btn(`cell:${i}:${j}`,v||'·',i===r&&j===col?'current':''):esc(v)}</td>`).join('')}</tr>`).join('')
 return `<table><thead><tr><th>#</th>${head}</tr></thead><tbody>${body}</tbody></table>`+(['hist','cumulative'].includes(k)?plotData(d,k):'')
}
const calcRows=[['7','8','9','÷','('],['4','5','6','×',')'],['1','2','3','−','²'],['0','.','Ans','+','^']]
const sciRows=[['sin(','cos(','tan(','√('],['asin(','acos(','atan(','π'],['ln(','log(','abs(','e'],['%','!','(',')']]
function dataButtons(d){
 const value=d.rows[r][col],inRange=d.grouped&&col===0||tool==='table'&&tableInterval
 const lower=inRange&&endpoint(value)
 const last=col===d.headers.length-1&&r===d.rows.length-1
 const advance=lower?btn('separator','To →','primary'):last&&tool==='stats'?btn('results','Show results','primary'):btn('advance',last?'Add row':'Next cell →','primary')
 const digits=['12345','67890'].map(s=>band([...s].join(' '),[...s].map(k=>btn('digit:'+k,k)).join(''),'padline')).join('')
 const offer=intervalCell(col)
 const frequency=tool==='stats'&&col===d.headers.length-1
 const rows=band(offer?'Interval, decimal, negative and delete':'Decimal, negative and delete',
  (offer?btn(lower?'separator:pad':'separator','Interval –','',inRange&&!lower):'')+btn('digit:.','.','',frequency)+btn('negative','±','',frequency)+btn('delnum','Delete'),'padline ops'+(offer?' intervalKeys':''))
 let hint=''
 if(offer)hint=(tool==='stats'?'Enter a value or midpoint directly. ':'')+'For 10–20, choose 10 → Interval → 20.'
 if(tool==='stats'&&!d.grouped&&col===1)hint='Enter a count here. To record an interval, select a cell under '+esc(d.headers[0])+'.'
 if(inRange){
  if(!value.includes('–'))hint='Enter the first number, choose Interval, then enter the second number.'
  else if(tool==='stats'&&intervalProblem(value))hint=intervalProblem(value)
  else if(!readInterval(value))hint='Enter the second number to finish the interval.'
  else hint=tool==='stats'?'Next cell takes you to your midpoint.':'Choose Next cell to continue.'
 }
 const move=band('Cell controls',btn('previous','Previous cell')+btn('editCell','Edit cell'),'cols')
 return `<div class="spread output cell"><b>Row ${r+1} · ${esc(d.headers[col])}</b><span>${esc(d.rows[r][col])||'□'}</span></div>`+
  `<div class="pad">${advance}${digits}${rows}</div>`+
  (hint?'<p class="intervalHint">'+hint+'</p>':'')+
  (tool==='stats'&&!last?btn('results','Show results','green'):'')+
  (tool==='cumulative'?btn('smooth',d.smooth?'Join with straight lines':'Smooth curve'):'')+
  move+btn('tableMenu','Table tools')+
  (hint?'':`<p>${replaceCell?'Typing replaces this cell. Choose Edit cell to keep its contents.':'Keep typing here or choose Next cell.'}</p>`)
}
function drawCalculator(){
 if(tool==='calc'){
  $('deskTitle').innerHTML='<h2>Scientific calculator</h2>'+btn('angle',angleUnit,'tint')
  $('surface').innerHTML=`<div class="output">${esc(calcText)||'0'}<strong>${freshResult?num(lastValue):''}</strong></div><p>Choose a result to put it on a new maths line.</p>`+
   (part().traces||[]).map((x,i)=>`<p>${esc(x.expr)} = ${num(x.value)} · ${x.unit}</p>`).join('')
  $('rail').innerHTML='<div class="pad">'+(advanced?sciRows:calcRows).map(a=>band(a.join(' '),a.map(k=>btn('op:'+k,k)).join(''),'padline')).join('')+'</div>'+
   btn('equal','Calculate =','primary')+band('Calculator controls',btn('sci',advanced?'Basics':'Functions')+btn('delnum','Delete')+btn('clearCalc','Clear')+btn('angle','Use '+(angleUnit==='DEG'?'radians':'degrees')),'cols')+
   (freshResult?btn('insertAns','Add result to working','green')+btn('insertExpr','Add expression and result'):'')
  return
 }
 const d=part()[tool]??=dataset(tool)
 $('surface').innerHTML=dataSheet(d,tool,true)
 $('deskTitle').innerHTML=`<h2>${tool==='stats'?'Frequency table':labels[tool]}</h2>`+btn('dataUndo','Undo','small',!cellPast.length)
 $('rail').innerHTML=showResults?'<p>Choose a value to add it to your working.</p>'+stats(d).map(([name,x],i)=>btn('result:'+i,name+'   '+num(x),'tint')).join('')+btn('revise','Back to table'):dataButtons(d)
 const el=$('surface').querySelector('.current')
 if(el){
  const rect=el.getBoundingClientRect(),box=$('surface').getBoundingClientRect()
  if(rect.bottom>box.bottom||rect.top<box.top)$('surface').scrollTop+=rect.top-box.top-30
  if(rect.right>box.right||rect.left<box.left)$('surface').scrollLeft+=rect.left-box.left-10
 }
}
let cellPast=[]
function rememberData(){
 cellPast.push({d:clone(part()[tool]),r,col,replaceCell,tableInterval})
 if(cellPast.length>150)cellPast.shift()
}
function dataAction(id,v,u){
 $('message').hidden=true
 const d=part()[tool],row=d.rows[r],value=row[col],width=d.headers.length
 function focus(i,j){
  r=Math.min(Math.max(i,0),d.rows.length-1);col=Math.min(Math.max(j,0),width-1)
  tableInterval=false;replaceCell=!unfinishedBound(d.rows[r][col]);showResults=false
 }
 function revise(){showResults=false;part()[tool].focus=[r,col];save();render()}
 if(id==='tableMenu')return popup('Table tools',btn('cells','Choose a cell')+btn('headings','Edit headings')+btn('addRow','Add row')+btn('removeRow','Remove row','danger')+(tool==='table'?btn('addCol','Add column')+btn('removeCol','Remove column'):'')+(d.grouped?btn('removeIntervals','Remove interval column','danger'):''))
 if(id==='removeIntervals')return popup('Remove all intervals?', '<p>Your midpoints and frequencies will stay in the table.</p>'+btn('clearIntervals','Remove intervals','danger')+btn('close','Cancel'))
 if(id==='clearIntervals'){
  dismiss();rememberData();delete d.grouped;d.headers.shift()
  if(d.headers[0]==='Midpoint')d.headers[0]='Value'
  for(const a of d.rows)a.shift()
  focus(r,col-1);return revise()
 }
 if(menu&&['addRow','removeRow','addCol','removeCol'].includes(id))dismiss()
 if(id==='dataUndo'){
  const prev=cellPast.pop()
  if(prev){part()[tool]=prev.d;r=prev.r;col=prev.col;replaceCell=prev.replaceCell;tableInterval=prev.tableInterval;revise()}
  return
 }
 if(id==='editCell')return editText('Row '+(r+1)+' · '+d.headers[col],value,t=>{
  if(intervalCell(col)&&readInterval(t)){
   rememberData()
   if(tool==='stats'&&!d.grouped)startIntervals(d,row,replaceCell)
   row[col]=readInterval(t);replaceCell=true;return revise()
  }
  rememberData();row[col]=t.trim();replaceCell=true;revise()
 },tool==='stats'&&col===0?'interval':tool!=='table',text=>{
  const t=text.trim()
  if(!t||tool==='table')return ''
  if(tool==='stats'&&col===0&&(d.grouped||readInterval(t)))return intervalProblem(t)
  if(!Number.isFinite(+t))return 'Use a number.'
  if(tool==='stats'&&col===width-1&&(!Number.isSafeInteger(+t)||+t<0))return 'Enter a whole frequency of zero or more.'
 })
 if(id==='heading'){if(menu)dismiss();return editText('Heading',d.headers[+v],t=>{if(t.trim()){rememberData();d.headers[+v]=t.slice(0,40);revise()}})}
 if(id==='headings')return popup('Edit heading',d.headers.map((h,i)=>btn('heading:'+i,h)).join(''))
 if(id==='cells')return popup('Choose row',chunkList(d.rows.map((a,i)=>btn('pickRow:'+i,'Row '+(i+1)+' · '+a.join('  ')))))
 if(id==='pickRow')return popup('Choose column',d.headers.map((h,j)=>btn('cell:'+v+':'+j,h)).join(''))
 if(id==='cell'){if(menu)dismiss();focus(+v,+u)}
 else if(id==='revise')showResults=false
 else if(id==='previous'||id==='advance'){
  if(id==='advance'&&d.grouped&&col===0&&value){
   const issue=intervalProblem(value)
   if(issue)return tell(issue)
  }
  const pos=r*width+col+(id==='advance'?1:-1)
  if(pos>=d.rows.length*width)return dataAction('addRow')
  if(pos>=0)focus(Math.floor(pos/width),pos%width)
 }else if(id==='results'||id==='result'){
  try{
   const output=stats(d)
   if(id==='result'){appendLine(num(output[+v][1]));return}
   showResults=true
  }catch(e){
   if(Number.isInteger(e.row)){focus(e.row,e.column);revise()}
   tell(e.message);return
  }
 }else{
  if(tool==='stats'&&col===width-1&&(id==='negative'||id==='digit'&&v==='.'))return tell('Frequency is a whole count. Enter intervals in the first column.')
  rememberData()
  if(id==='separator'){
   if(!intervalCell(col)){cellPast.pop();return}
   if(tool==='stats'&&!d.grouped&&replaceCell){
    startIntervals(d,row,true);return revise()
   }
   if(value&&!endpoint(value)){cellPast.pop();return tell('Enter one number before the interval dash.')}
   if(tool==='table')tableInterval=true
   if(tool==='stats'&&!d.grouped)startIntervals(d,row,false)
   row[col]=value?value+'–':''
   replaceCell=!value
  }else if(id==='digit'){
   const prefix=replaceCell?'':value
   const end=prefix.split('–').at(-1)
   if(end.length>=18||v==='.'&&end.includes('.')){cellPast.pop();return}
   row[col]=prefix+v;replaceCell=false
  }else if(id==='negative'){
   const prefix=v==='typed'&&replaceCell?'':value
   const j=prefix.lastIndexOf('–')+1
   row[col]=prefix.slice(0,j)+(prefix[j]==='-'?prefix.slice(j+1):'-'+prefix.slice(j));replaceCell=false
  }
  else if(id==='delnum'){row[col]=value.slice(0,-1);replaceCell=false}
  else if(id==='addRow'&&d.rows.length<100){d.rows.push(d.headers.map(()=>''));focus(d.rows.length-1,0)}
  else if(id==='removeRow'&&d.rows.length>1){d.rows.splice(r,1);focus(r,col)}
  else if(id==='addCol'&&width<8){d.headers.push('Col '+(width+1));d.rows.forEach(a=>a.push(''));col=width;replaceCell=true}
  else if(id==='removeCol'&&width>1){d.headers.splice(col,1);d.rows.forEach(a=>a.splice(col,1));col=Math.max(0,col-1);replaceCell=true}
  else if(id==='smooth')d.smooth=!d.smooth
  else{cellPast.pop();tell('Table size limit reached.');return}
  showResults=false
 }
 d.focus=[r,col];save();render()
}
function calcAction(id,v,u){
 if(dataKinds.includes(tool)){dataAction(id,v,u);return true}
 if(tool!=='calc')return false
 if(id==='op'){
  if(freshResult)calcText=/^[+\-−×÷*/^²!%]$/.test(v)?'Ans':''
  if(calcText.length<180)calcText+=v
  freshResult=false
 }else if(id==='angle'){angleUnit=angleUnit==='DEG'?'RAD':'DEG';freshResult=false}
 else if(id==='sci')advanced=!advanced
 else if(id==='delnum'){calcText=calcText.slice(0,-1);freshResult=false}
 else if(id==='clearCalc'){calcText='';freshResult=false}
 else if(id==='equal'){
  try{
   lastValue=evaluate(calcText,angleUnit==='DEG',lastValue)
   part().ans=lastValue;freshResult=true
   part().traces=[{expr:calcText,value:lastValue,unit:angleUnit},...(part().traces||[])].slice(0,6)
  }catch(e){tell(e.message);return true}
 }else if(id==='insertAns'||id==='insertExpr'){
  if(freshResult)appendLine((id==='insertExpr'?calcText+'=':'')+num(lastValue))
  return true
 }else return false
 part().scratch=calcText;save();render();return true
}
// End of calculator
