'use strict'
const $=s=>document.getElementById(s)
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const btn=(id,text,cls='',disabled=false)=>`<button data-act="${esc(id)}" class="${cls}"${disabled?' disabled':''}>${esc(text)}</button>`
const band=(name,html,cls='row')=>`<div data-band="${esc(name)}" class="${cls}">${html}</div>`
const opt=(id,title,desc,svg='')=>`<button data-act="${esc(id)}">${svg?`<svg viewBox="0 0 32 32" aria-hidden="true">${svg}</svg>`:''}<span>${esc(title)}<small>${esc(desc)}</small></span></button>`
const uid=()=>crypto.randomUUID()
const clone=v=>structuredClone(v)
const params=new URLSearchParams(location.search)
const sample=[
 ['Grouped data','stats','A survey records journey times in minutes. Enter the class midpoints and frequencies. Estimate the mean and population standard deviation.'],
 ['Scientific calculator','calc','Evaluate 12 × sin(35°) + √81. Record your working and give your answer to three significant figures.'],
 ['Angles and reasons','geometry','On triangle ABC, mark angle ABC and label the equal sides AB and AC. Explain what this tells you about the base angles.'],
 ['Compass and ruler','construct','Construct the perpendicular bisector of segment AB using equal-radius arcs. Mark an intersection and label the midpoint M.'],
 ['Transformations','transform','Draw a triangle, then draw its image after a quarter turn anticlockwise about the origin. Describe the transformation.'],
 ['Histogram','hist','The intervals 0–10, 10–20, 20–40 and 40–50 have frequencies 6, 14, 26 and 4. Draw a histogram using frequency density.'],
 ['Cumulative frequency','cumulative','For the classes ending at 10, 20, 30, 40 and 50, the frequencies are 6, 14, 17, 9 and 4. Plot cumulative frequencies starting at (0, 0).'],
 ['Probability tree','tree','A bag contains three blue and two red counters. Two are drawn without replacement. Label each branch with an outcome and its probability.'],
 ['Venn diagram','venn','Of 30 students, 16 play tennis, 12 swim and 5 do both. Label the sets and fill in the four regions. Shade the intersection.'],
 ['Number line','number','Represent −2 < x ≤ 4 on a number line. Use the correct endpoint styles.'],
 ['Algebra and reasoning','words','The volume of water in a container is V = h² + 2h. At first V = 840 cm³. Find the initial height h and explain your choice of root.'],
 ['Curve and tangent','graph','Plot (1, 5), (1.5, 2), (2, 1), (2.5, 0.8), (3, 1), (4, 2), (5, 3.4) and (6, 5). Shape the curve and draw a tangent at x = 4.'],
 ['Table of values','table','Create a table for x = 0, 1, 2, 3 and y = 2x + 1. Write a sentence describing the pattern.']
]
const labels={stats:'Statistics',calc:'Calculator',geometry:'Annotate',construct:'Construction',transform:'Transformations',hist:'Histogram',cumulative:'Cumulative frequency',tree:'Probability tree',venn:'Venn diagram',number:'Number line',table:'Table',words:'Explanation',graph:'Graph',math:'Maths working'}
const limits={templates:'Pre-drawn trees, sets and number lines',calc:'Scientific calculator',stats:'Statistics calculator',measure:'Distance and angle measurements',auto:'Transformation and chart tools',voice:'Voice input'}
const allow=k=>!book.policy||book.policy[k]===true
function permitted(k){
 if(['voice','calc','stats'].includes(k))return allow(k)
 if(clean&&['tree','venn','number'].includes(k))return allow('templates')
 if(['hist','cumulative'].includes(k))return allow('auto')
 return true
}
const newBook=(name,questions,policy=null)=>({id:uid(),name,questions,policy,q:0,n:0})
const samples=policy=>newBook('Maths practice',sample.map(([title,kind,text])=>({title,kind,text,parts:[{}]})),policy)
let book,db,tool,photo='',pageZoom=1,loading=true,notice,revision=0,menu='',answerCallback,editingText='',timer
const q=()=>book.questions[book.q],part=()=>q().parts[book.n],partName=(i=book.n)=>String.fromCharCode(97+i)
const questionTitle=()=>clean?pageLabel(q(),book.q)+' '+partLabel(part(),book.n):`${book.pdf?'Page':'Q'} ${book.q+1} (${partName()}) · ${q().title}`
const localGet=k=>{try{return localStorage.getItem('paper:'+k)}catch{return null}}
const localPut=(k,v)=>{try{localStorage.setItem('paper:'+k,v)}catch{}}
function tell(msg){
 clearTimeout(notice)
 if($('pop').open){$('alert').textContent=msg;return}
 $('message').textContent=msg;$('message').hidden=false
 notice=setTimeout(()=>$('message').hidden=true,3400)
}
function openDB(){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open('paperdesk-v1',1)
  req.onupgradeneeded=()=>{for(const n of ['books','images'])req.result.createObjectStore(n)}
  req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)
 })
}
function transaction(store,action){
 return new Promise((resolve,reject)=>{
  const tx=db.transaction(store,'readwrite'),r=action(tx.objectStore(store))
  tx.oncomplete=()=>resolve(r?.result)
  tx.onabort=()=>reject(tx.error)
 })
}
const get=(store,k)=>transaction(store,s=>s.get(k))
function status(txt,warn=false){$('saved').textContent=txt;$('saved').classList.toggle('warn',warn)}
async function save(){
 const r=++revision
 status('Saving…')
 try{
  const id=book.id
  await transaction('books',s=>s.put({...book,updated:Date.now()},id))
  if(revision===r){localPut(slot,id);status('Saved on this device')}
  return true
 }catch{if(revision===r)status('Session only · save a copy',true);return false}
}
async function openPart(){
 loading=true;clearTimeout(timer);photo='';pageZoom=1
 $('main').inert=true
 try{if(book.pdf)photo=await get('images',book.id+'/'+book.q)||''}catch{}
 $('main').inert=false;loading=false
 if(book.pdf&&!photo)tell('This page is missing. No other page has been substituted.')
 const selected=clean?'blank':part().lastTool||q().kind
 tool=permitted(selected)?selected:'words'
 resetTool();render();save()
}
async function start(){
 try{
  db=await openDB()
  const id=localGet(slot)
  if(id)book=await get('books',id)
 }catch{}
 if(!book||Boolean(book.desk)!==clean)book=clean?blankBook(null):samples(null)
 const target=sample.findIndex(s=>s[1]===params.get('tool'))
 if(!clean&&target>=0&&!book.pdf&&!book.policy){book.q=target;book.n=0}
 await openPart()
}
function popup(title,body,name='menu',wide=false){
 menu=name
 const d=$('pop')
 d.className=wide?'review':''
 d.innerHTML=`<div class="spread"><h2 id="popupTitle">${esc(title)}</h2>${btn('close','Close','small')}</div><div class="dialogbody">${body}</div><p role="status" id="alert"></p>`
 if(!d.open)d.showModal()
 d.scrollTop=0;resetScan()
}
function dismiss(){
 if(menu==='voice')stopVoice()
 menu='';answerCallback=null;$('pop').close();$('pop').innerHTML='';resetScan()
}
$('pop').addEventListener('cancel',e=>{e.preventDefault();dismiss()})
function editText(name,value,apply,numeric=false,validate=null){
 editingText=name
 answerCallback=value=>{
  const issue=validate?.(value)
  if(issue){
   tell(issue)
   if(pref.mode==='keyboard')$('draft').focus()
   return
  }
  dismiss();apply(value)
 }
 popup(name,`<textarea id="draft" aria-label="${esc(name)}" maxlength="2000" ${numeric?'inputmode="decimal"':''}>${esc(value)}</textarea>`+
  `<div class="pad">${textPad(numeric)}</div><div class="cols">${btn('eraseText','Delete')}${btn('applyText','Keep','primary')}</div>`,'text')
 if(validate){
  $('draft').before($('alert'))
  $('draft').addEventListener('input',()=>{$('alert').textContent=''})
 }
 if(pref.mode==='keyboard'){$('draft').focus();$('draft').select()}
 else $('draft').setSelectionRange($('draft').value.length,$('draft').value.length)
}
function addText(c){
 $('alert').textContent=''
 const el=$('draft'),i=el.selectionStart,j=el.selectionEnd
 if(c==='del')el.setRangeText('',i===j?Math.max(i-1,0):i,j,'end')
 else if(el.value.length<2000)el.setRangeText(c,i,j,'end')
 if(pref.mode!=='two')return resetScan()
 group=null
 // Continue digits and fractions on the number rows. Repeated Delete stops at empty.
 const keepNumbers=/^[0-9/]$/.test(c)||(c==='.'&&/\d/.test(el.value[i-1]))
 highlight=null
 if(c==='del'&&el.value)highlight=$('pop').querySelector('[data-act="eraseText"]')
 else if(keepNumbers)highlight=$('pop').querySelector('[data-act="char:49"]')?.closest('[data-band]')
 paintScan()
}
function resetTool(){
 resetCalc();resetDrawing()
}
function render(){
 if(!book||loading)return
 const t=book.policy?'Assessment demo':'Practice'
 $('access').textContent=stream?'Mic on · Stop':modeName()
 $('question').innerHTML=`<div><div class="line"><span class="tag">${t}</span><h1>${esc(questionTitle())}</h1></div>`+
 band('Questions',btn('prev','←','',!book.q)+btn('questions',`${book.q+1} / ${book.questions.length} · Questions`)+btn('next','→','',book.q===book.questions.length-1),'line')+
 `</div><p>${esc(givenText(q())||'See the original page below.')}</p>`+
 band('Parts and reading',q().parts.map((a,i)=>btn('part:'+i,'('+partName(i)+')','small '+(i===book.n?'primary':''))).join('')+
 btn('newPart','+ Part','small',q().parts.length>=26)+btn('say','Read question','small')+btn('flag',q().flag?'★ Flagged':'☆ Flag','small')+
 (book.pdf?btn('original','View PDF page','small'):'')+ (book.policy?btn('rules','Allowed tools','small'):''),'row')
 $('tools').innerHTML=`<h2>${labels[tool]}</h2>`+btn('chooseTool','All tools ▾')
 $('deskTitle').innerHTML=`<h2>${esc(q().title)}</h2>`
 $('surface').className=''
 $('deskActions').innerHTML=''
 if(tool==='blank'){
  for(const id of ['surface','tools','rail','deskTitle'])$(id).replaceChildren()
 }else if(['calc','stats','table','hist','cumulative'].includes(tool))drawCalculator()
 else if(['geometry','construct','transform','tree','venn','number'].includes(tool))drawTool()
 else{
  $('deskTitle').innerHTML='<h2>Working and explanation</h2>'
  $('surface').innerHTML=(photo?`<img src="${photo}" alt="Question page">`:'')+(response(part())||'<p>Start a line of maths or write your reasoning here.</p>')
  $('rail').innerHTML=(tool==='graph'?btn('graph','Draw a graph','primary')+btn('math','Write maths'):btn('math','Write maths','primary')+btn('graph','Draw a graph'))+btn('explain','Write explanation')+(allow('voice')?btn('voice','Dictate a line'):'')
 }
 const plain=tool==='words'||tool==='graph'
 $('deskActions').innerHTML=(plain?'':btn('math','Write maths','tint')+btn('explain','Explain'))+btn('sayAnswer','Read answer')+
  (allow('voice')&&!plain?btn('voice','Voice input'):'')
 $('answer').innerHTML=`<div class="spread"><h2>Answer · ${esc(questionTitle())}</h2>${btn('review','Review booklet','small')}</div>`+
 (tool==='words'||tool==='graph'?'<p>Working is shown above.</p>':response(part())||'<p>Your saved work for this part will appear here.</p>')
 if(clean)drawDesk()
 resetScan()
}
const iconsArt={
 calc:'<rect x="5" y="2" width="22" height="28" rx="4"/><path d="M10 8h12M10 15h2m4 0h2m4 0h1M10 21h2m4 0h2m4 0h1"/>',
 stats:'<path d="M4 27h25M6 26V16h6v10m2 0V5h6v21m2 0V11h6v15"/>',
 graph:'<path d="M4 3v25h25M7 8q10 27 22-4"/>',
 geometry:'<path d="M3 26 16 4l13 22zM10 26q0-5-4-6"/>',
 construct:'<circle cx="16" cy="7" r="4"/><path d="m14 11-9 18m13-18 9 18M5 17q11 8 22 0"/>',
 math:'<path d="M3 16h26M10 4h12v7H10zM10 21h12v7H10z"/>',
 words:'<path d="M4 6h24M4 13h24M4 20h16M4 27h11"/>',
 table:'<rect x="3" y="5" width="26" height="22" rx="3"/><path d="M3 13h26M3 20h26M12 5v22M21 5v22"/>',
 number:'<path d="M2 16h28M6 12v8m20-8v8"/><circle cx="15" cy="16" r="4"/>',
 venn:'<circle cx="11" cy="16" r="10"/><circle cx="21" cy="16" r="10"/>',
 tree:'<path d="M2 16 15 8l13-5M2 16l13 8 13 5M15 8l13 5M15 24l13-5"/>',
 transform:'<path d="m2 26 10-17v17zM30 26 20 9v17zM16 2v28" stroke-dasharray="4 1"/>'
}
function toolsMenu(){
 const options={math:'Equations and fractions',words:'Explain your reasoning',graph:'Plotdesk grid and ruler',calc:'Powers, roots and trigonometry',stats:'Values and frequencies',table:'Make a custom table',geometry:'Label points, sides and angles',construct:'Compass, ruler and protractor',transform:'Translate, reflect, turn or enlarge',hist:'Intervals and bar heights',cumulative:'Enter points for a curve',tree:'Outcomes and probabilities',venn:'Sets, counts and shading',number:'Endpoints and rays'}
 const arr=Object.keys(options).filter(permitted)
 const cards=arr.map(k=>opt('tool:'+k,labels[k],options[k],iconsArt[k]||iconsArt[k==='hist'?'stats':'graph']))
 popup('Add to this answer',Array.from({length:Math.ceil(cards.length/4)},(_,i)=>band(arr.slice(i*4,i*4+4).map(k=>labels[k]).join(', '),cards.slice(i*4,i*4+4).join(''),'options')).join(''))
}
function chunkList(items){
 if(items.length<=6)return items.join('')
 return Array.from({length:Math.ceil(items.length/5)},(_,i)=>band(`${i*5+1} to ${Math.min(items.length,i*5+5)}`,items.slice(i*5,i*5+5).join(''),'stack')).join('')
}
// End of workspace layout
let pendingPolicy=null
async function papers(){
 let all=[]
 try{all=await transaction('books',s=>s.getAll())}catch{}
 all=all.filter(a=>Boolean(a.desk)===clean)
 popup(clean?'Workbooks':'Papers',`<p>Each attempt keeps its own questions and answers in this browser. Use Finish to save a copy. Imported papers stay on this device.</p>`+
  `<div class="cols">${btn('fresh',clean?'New workbook':'New practice','tint')}${btn('pdf','Import PDF','primary')}</div>`+
  btn('assessment','Set up an assessment demo')+(clean?'<h3>Resume a workbook</h3>':'<h3>Resume a paper</h3>')+
  chunkList(all.sort((a,b)=>b.updated-a.updated).map(a=>opt('load:'+a.id,a.name+(a.policy?' · Assessment':''),`${a.pdf?'Page':clean?'Sheet':'Question'} ${a.questions[a.q].page||a.q+1} · ${new Date(a.updated).toLocaleString()} · ${a.id.slice(0,6)}`)))+
  btn('home','Back to all demos'))
}
function settingsPolicy(setup){
 const flags=setup?pendingPolicy:book.policy
 popup(setup?'New assessment demo':'Allowed tools',`<p>Choose the tools available for this attempt. Graph coordinates are hidden. Selections stay fixed after starting. This demo has no browser lockdown or exam approval.</p>`+
  Object.keys(limits).filter(k=>clean||k!=='templates').map(k=>btn('policy:'+k,limits[k]+' · '+(flags[k]?'Allowed':'Off'),flags[k]?'green':'',!setup)).join('')+
  (setup?btn('sampleExam',clean?'Start blank':'Start with sample questions','primary')+btn('examPdf','Import a PDF'):''))
}
function startPdf(assessment){
 if(!assessment)pendingPolicy=null
 $('file').value='';$('file').click()
}
$('file').addEventListener('change',async()=>{
 const file=$('file').files[0];if(!file)return
 const rule=pendingPolicy
 dismiss();loading=true;clearTimeout(timer);$('main').inert=true
 let pdf
 try{
  status('Reading document…')
  if(file.size>25*1024*1024)throw Error('Choose a PDF up to 25 MB.')
  const lib=await import('./pdf/pdf.min.mjs')
  lib.GlobalWorkerOptions.workerSrc=new URL('./pdf/pdf.worker.min.mjs',location.href).href
  pdf=await lib.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,enableXfa:false,useSystemFonts:true}).promise
  let first=1,last=pdf.numPages
  if(clean||last>40){
   loading=false;$('main').inert=false
   const range=await rangeDialog(last)
   if(!range){save();return}
   ;[first,last]=range
   loading=true;clearTimeout(timer);$('main').inert=true
  }
  const next=newBook(file.name,[],rule),images=[]
  next.pdf=true;next.desk=clean
  for(let i=first;i<=last;i++){
   status(`Opening page ${i} of ${last}`)
   const page=await pdf.getPage(i),base=page.getViewport({scale:1})
   const vp=page.getViewport({scale:Math.min(1350/base.width,1900/base.height)})
   const c=document.createElement('canvas')
   c.width=Math.ceil(vp.width);c.height=Math.ceil(vp.height)
   await page.render({canvasContext:c.getContext('2d'),viewport:vp}).promise
   const text=(await page.getTextContent()).items.map(x=>x.str||'').join(' ').trim()
   images.push(c.toDataURL('image/jpeg',.92))
   next.questions.push({page:i,title:'Imported page '+i,kind:clean?'blank':'geometry',text:text.length>170?text.slice(0,165)+'…':text||'Image page · No readable text found.',read:text,ratio:c.height/c.width,parts:[{}]})
   page.cleanup()
  }
  await new Promise((resolve,reject)=>{
   const tx=db.transaction(['images','books'],'readwrite')
   tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error)
   images.forEach((src,i)=>tx.objectStore('images').put(src,next.id+'/'+i))
   tx.objectStore('books').put(next,next.id)
  })
  book=next;pendingPolicy=null;await openPart()
 }catch(e){tell('Could not open this paper. '+e.message);save()}
 finally{pdf?.destroy();loading=false;$('main').inert=false;resetScan()}
})
function response(a,image=photo){
 const section=(title,content)=>content?`<div class="response"><h3>${esc(title)}</h3>${content}</div>`:''
 let html=''
 if(a.lines?.some(r=>r.length))html+=section('Working',a.lines.map(r=>`<math xmlns="http://www.w3.org/1998/Math/MathML"><mrow>${maths(r)}</mrow></math>`).join(''))
 if(a.words)html+=section('Explanation','<p>'+esc(a.words)+'</p>')
 if(a.graphImage)html+=section('Graph',`<img alt="Graph" src="${esc(a.graphImage)}">`)
 for(const k of ['stats','table','hist','cumulative'])if(a[k]?.rows.some(r=>r.some(Boolean)))html+=section(labels[k],dataSheet(a[k],k,false))
 for(const k of ['geometry','construct','transform','tree','venn','number'])if(a[k]?.used)html+=section(labels[k],diagram(k,a[k],false,image))
 return html
}
function maths(a){
 const row=arr=>'<mrow>'+maths(arr)+'</mrow>'
 return a.map(x=>{
  if(typeof x==='string'){
   const tag=/^\d$/.test(x)?'mn':/^[A-Za-zπθ]$/.test(x)?'mi':'mo'
   return `<${tag}>${esc(x)}</${tag}>`
  }
  const cells=x.a.map(row)
  if(x.t==='matrix'){
   let body=''
   for(let i=0;i<x.r;i++)body+='<mtr>'+cells.slice(x.c*i,x.c*(i+1)).map(c=>'<mtd>'+c+'</mtd>').join('')+'</mtr>'
   return '<mo>(</mo><mtable>'+body+'</mtable><mo>)</mo>'
  }
  if(x.t==='arrow')return '<mover>'+cells[0]+'<mo>→</mo></mover>'
  if(x.t==='integral')return '<msubsup><mo>∫</mo>'+cells[0]+cells[1]+'</msubsup>'+cells[2]
  if(x.t==='nth')return '<mroot>'+cells.reverse().join('')+'</mroot>'
  const tag={frac:'mfrac',power:'msup',sub:'msub',root:'msqrt'}[x.t]
  return `<${tag}>${cells.length===1&&tag!=='msqrt'?'<mrow/>':''}${cells.join('')}</${tag}>`
 }).join('')||'<mo>□</mo>'
}
function appendLine(value){
 const a=part()
 if((a.lines?.length||0)>=100)return tell('This answer already has 100 lines.')
 if(!a.lines?.some(r=>r.length))a.lines=[]
 a.lines.push([...String(value).replaceAll('-','−')]);a.active=a.lines.length-1
 save();render();tell('Added to working. Choose Write maths to edit.')
}
async function review(){
 const id=book.id
 popup('Answer booklet','<p>Preparing your pages…</p>','review',true)
 let html=`<h1>${esc(book.name)}</h1><p>${book.policy?'Assessment demo':'Practice'} · ${esc(id.slice(0,6))} · ${book.questions.length} ${book.pdf?'pages':clean?'sheets':'questions'}</p>`
 for(const [i,item] of book.questions.entries()){
  let image=''
  if(book.pdf)try{image=await get('images',id+'/'+i)}catch{}
  if(menu!=='review'||id!==book.id)return
  html+=`<article class="page"><h2>${pageLabel(item,i)}${item.title&&!book.pdf?' · '+esc(item.title):''}${item.flag?' · Flagged':''}</h2>`+
   (book.pdf?(image?`<img class="pageImage" alt="Original page ${i+1}" src="${image}">`:'<p>Original page unavailable</p>'):`<p>${esc(givenText(item))}</p>`)+
   item.parts.map((a,j)=>`<h3>${esc(partLabel(a,j))}</h3>`+(response(a,image)||'<p>No response</p>')).join('')+'</article>'
 }
 const actions=`<div class="cols">${btn('download','Save offline copy','primary')}${btn('print','Print / PDF')}</div>`
 const pages=`<section id="reviewPages">${html}</section>`
 const navigation=`<div class="cols reviewNav">${btn('reviewNext','Next view ↓')}${btn('reviewPrev','Previous view ↑')}</div>`
 popup('Answer booklet',pref.mode==='keyboard'
  ?'<p>Check the original questions and your working. Nothing is submitted automatically.</p>'+actions+pages
  :navigation+pages+actions,'review',true)
}
function moveReview(direction){
 const pages=$('reviewPages')
 // Overlap each view so a line split by the edge is readable on the next press.
 pages.scrollTop+=direction*Math.max(1,Math.floor(pages.clientHeight*.8))
 const end=pages.scrollHeight-pages.scrollTop-pages.clientHeight<1
 $('alert').textContent=end?'End of booklet':pages.scrollTop===0?'Start of booklet':''
}
function output(id){
 const content=$('reviewPages').innerHTML
 if(id==='print'){
  $('printout').innerHTML=content
  const d=$('pop');d.close();window.print();d.showModal();$('printout').innerHTML='';return
 }
 const css=Array.from(document.styleSheets[0].cssRules).map(x=>x.cssText).join('\n')
 const src=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Maths answer booklet</title><style>${css}body{background:white;padding:3%;max-width:980px;margin:auto}#printout{display:block!important}</style><body><section id="printout">${content}</section></body></html>`
 const a=document.createElement('a');a.download='Answers-'+book.id.slice(0,8)+'.html';a.href=URL.createObjectURL(new Blob([src],{type:'text/html'}))
 $('pop').append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function openEditor(type){
 const a=part(),math=type==='math'
 clearTimeout(timer);stopSound();stopVoice()
 const policy=book.policy
 window.paperBridge={
  prompt:questionTitle(),data:math?{line:a.active||0,lines:clone(a.lines||[[]])}:clone(a.graph),
  pref:clone(pref),clean,key:remap,example:q().kind==='graph',
  update(data,img){
   if(math){a.lines=clone(data.lines);a.active=data.line}
   else{a.graph=clone(data);a.graphImage=img}
   save()
  },
  close(){
   $('full').hidden=true;$('main').inert=false
   document.querySelector('header').inert=false;window.paperBridge=null;if(clean)showCatalogue();else render()
   // Route the very next switch press to the paper, even while the editor unloads.
   if(pref.mode!=='keyboard')$('scan').focus({preventScroll:true})
   $('frame').src='about:blank'
  }
 }
 $('context').textContent=questionTitle()+(clean?' · Keep & return to choose another tool':' · '+givenText(q()))
 $('full').hidden=false;$('main').inert=true;document.querySelector('header').inert=true
 $('frame').onload=()=>{if(!$('full').hidden)$('frame').focus()}
 const graphMode=pref.mode==='two'&&!(clean&&pref.glide)?'manual':pref.mode
 $('frame').src=math?`../mathdesk/index.html?v=4&book=1&page=blank&mode=${pref.mode}`:`../graph.html?v=4&book=1&task=blank&mode=${graphMode}${policy?'&assessment=1':''}`
}
async function run(action){
 if(loading||!$('full').hidden)return
 const [id,v,u]=action.split(':')
 if(id==='close'){dismiss();return}
 if(menu==='pages'&&rangeAction)return rangeAction(id,v)
 if(clean&&id==='input'){
  if(stream)stopSound()
  pref.mode=v;localPut('controls',JSON.stringify(pref));render();return
 }
 if(clean&&id==='catalogue')return showCatalogue()
 if(clean&&id==='glideMode'){
  pref.glide=!pref.glide;localPut('controls',JSON.stringify(pref));render()
  tell(pref.glide?'Glide on. Select to lock a moving guide.':'Step on. Move at your own pace.');return
 }
 if(clean&&id==='showWork'){
  const el=$('answer').querySelector('button')
  if(pref.mode==='keyboard')el.focus()
  else{group=null;highlight=el;paintScan()}
  $('answer').scrollIntoView({block:'start'});return
 }
 if(clean&&id==='newSheet'&&!book.pdf){
  book.q=book.questions.push(blankSheet())-1;book.n=0;return openPart()
 }
 if(clean&&id==='labelPart')return editText('Part label',part().label||'',text=>{part().label=text.trim().slice(0,56);save();render()})
 if(id==='char'){addText(String.fromCodePoint(+v));return}
 if(id==='eraseText'){addText('del');return}
 if(id==='applyText')return answerCallback($('draft').value)
 if(id==='papers')return papers()
 if(id==='home'){location.href='../index.html'+(pref.mode==='one'?'?scan=one':'');return}
 if(id==='assessment'){pendingPolicy=Object.fromEntries(Object.keys(limits).map(k=>[k,false]));return settingsPolicy(true)}
 if(id==='policy'){pendingPolicy[v]=!pendingPolicy[v];return settingsPolicy(true)}
 if(id==='rules')return settingsPolicy(false)
 if(id==='pdf'||id==='examPdf')return startPdf(id==='examPdf')
 if(['load','fresh','sampleExam'].includes(id)){
  let next
  if(id==='load')next=await get('books',v)
  else next=(clean?blankBook:samples)(id==='fresh'?null:pendingPolicy)
  if(!next||Boolean(next.desk)!==clean)return tell('Paper unavailable.')
  dismiss();book=next;pendingPolicy=null;return openPart()
 }
 if(id==='questions')return popup(book.pdf?'Go to a page':clean?'Go to a sheet':'Go to a question',chunkList(book.questions.map((a,i)=>opt('q:'+i,clean?pageLabel(a,i)+(a.parts[0].label?' · '+a.parts[0].label:''):`${i+1} · ${a.title}${a.flag?' ★':''}`,a.parts.some(x=>response(x))?'Started':'Unanswered'))))
 if(['prev','next','q','part','newPart'].includes(id)){
  dismiss()
  if(id==='newPart'){q().parts.push({});book.n=q().parts.length-1}
  else if(id==='part')book.n=+v
  else{book.q=id==='q'?+v:book.q+(id==='next'?1:-1);book.n=0}
  return openPart()
 }
 if(id==='flag'){q().flag=!q().flag;save();render();return}
 if(id==='original')return popup('Original page',photo?`<img class="pageImage" src="${photo}" alt="Paper page">`:'Page unavailable','original',true)
 if(id==='chooseTool')return clean?showCatalogue():toolsMenu()
 if(id==='tool'){
  if(!permitted(v))return
  if(menu)dismiss()
  if(clean&&v==='words')return run('explain')
  if(clean&&v==='voice')return run('voice')
  if(['graph','math'].includes(v))return openEditor(v)
  tool=v;if(!clean)part().lastTool=v;resetTool();save();render();if(clean)window.scrollTo(0,0);return
 }
 if(id==='math'||id==='graph')return openEditor(id)
 if(id==='explain')return editText('Your explanation',part().words||'',text=>{part().words=text;save();render()})
 if(id==='review')return review()
 if(id==='reviewNext'||id==='reviewPrev')return moveReview(id==='reviewNext'?1:-1)
 if(id==='download'||id==='print')return output(id)
 if(accessAction(id,v,u))return
 if(calcAction(id,v,u))return
 drawAction(id,v,u)
}
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-act]')
 if(el&&!el.disabled)run(el.dataset.act)
})
// End of paper actions
