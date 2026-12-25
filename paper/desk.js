'use strict'
// A fixed catalogue. No question text, previous answers or predicted choices affect its order.
const categories=[
 ['Writing',[
  ['math','Maths keyboard','Fractions, powers, integrals'],
  ['words','Text','Write an explanation'],
  ['table','Table','Rows and columns'],
  ['voice','Dictation','Review speech as text or maths']
 ]],
 ['Graphs and geometry',[
  ['graph','Graph','Axes, curves and lines'],
  ['geometry','Annotate','Points, labels and shading'],
  ['construct','Construction','Compass, arcs and ruler'],
  ['transform','Transformations','Shapes on a grid']
 ]],
 ['Calculations and data',[
  ['calc','Calculator','Scientific functions'],
  ['stats','Statistics','Values and frequencies'],
  ['hist','Histogram','Intervals and heights'],
  ['cumulative','Cumulative frequency','Points and curve']
 ]],
 ['Diagrams',[
  ['number','Number line','Intervals and rays'],
  ['venn','Venn diagram','Two sets and shading'],
  ['tree','Probability tree','Two stages, two branches']
 ]]
]
iconsArt.voice='<rect x="12" y="3" width="8" height="16" rx="4"/><path d="M7 14a9 9 0 0 0 18 0M16 23v6m-6 0h12"/>'
iconsArt.hist='<path d="M4 4v23h24M6 27V16h6v11m0 0V6h10v21m0 0V12h5v15"/>'
iconsArt.cumulative='<path d="M4 4v23h24M5 25C21 25 11 6 28 6"/>'
const clean=params.get('desk')==='blank'
const slot=clean?'desk-last':'last'
const blankSheet=()=>({title:'',text:'',kind:'blank',parts:[{}]})
const blankBook=policy=>({...newBook('Blank workbook',[blankSheet()],policy),desk:true})
const givenText=item=>!book.pdf&&item.kind==='stats'?item.text+' Minutes 0–10 · 10–20 · 20–30 · 30–40 · 40–50. Frequencies 6 · 14 · 17 · 9 · 4.':item.text
const pageLabel=(item,i)=>book.pdf?'Page '+(item.page||i+1):clean?'Sheet '+(i+1):'Question '+(i+1)
const partLabel=(a,i)=>'('+partName(i)+')'+(a.label?' · '+a.label:'')
function setupDesk(){
 if(!clean)return
 document.title='Plotdesk · Blank workspace'
 document.body.classList.add('clean')
 $('top').innerHTML='<button class="brand" data-act="catalogue"><img src="../mark.svg" alt="">Plotdesk</button>'+
  btn('catalogue','All tools','tint')+'<span id="saved" role="status"></span>'+btn('papers','Workbooks')+
  '<button id="access" data-act="access">Controls</button>'+btn('review','Review & save','primary')
}
function drawDesk(){
 const hub=tool==='blank'
 $('work').hidden=hub
 $('catalogue').hidden=!hub
 $('top').querySelector('[data-act="catalogue"].tint').hidden=hub
 $('access').textContent=stream?'Mic on · Stop':'Controls'
 const page=pageLabel(q(),book.q)
 const current=part()
 const controls=band('Input mode',['keyboard','two','one'].map((k,i)=>`<button data-act="input:${k}" aria-pressed="${pref.mode===k}">${['Keyboard & touch','Two switches','One switch'][i]}</button>`).join(''),'line inputModes')
 const items=book.questions.length
 const sheets=band('Pages',(items>1?btn('prev','←','small',book.q===0)+btn('questions',page+' / '+items,'small')+btn('next','→','small',book.q===items-1):'')+
  (!book.pdf?btn('newSheet','+ Sheet','small'):btn('original','View PDF page','small')+btn('say','Read page','small'))+
  (book.policy?btn('rules','Allowed tools','small'):''),'line')
 $('question').innerHTML='<div><div class="line"><h1>'+esc(page)+'</h1>'+sheets+'</div>'+controls+'</div>'+
  '<div class="row">'+band('Answer parts',q().parts.map((a,i)=>btn('part:'+i,partLabel(a,i),'small '+(i===book.n?'primary':''))).join('')+
  btn('newPart','+ Part','small',q().parts.length>=26)+btn('labelPart',current.label?'Rename':'Label part','small'),'line')+
  (book.policy?'<span class="tag">Restricted demo</span>':'')+
  (pref.mode==='two'?btn('glideMode','Graph · '+(pref.glide?'Glide':'Step'),'small'):'')+'</div>'
 const content=response(current)
 $('answer').hidden=hub&&!content
 if(hub){
  $('catalogue').innerHTML='<div class="spread"><h2>Choose a tool</h2><div class="line">'+(content?btn('showWork','View work ↓','tint'):'')+(!book.pdf?btn('pdf','Import PDF','small'):'<small>'+esc(book.name)+'</small>')+'</div></div>'+
   categories.map(([group,items])=>{
    const buttons=items.filter(([k])=>permitted(k)).map(([k,title,detail])=>opt('tool:'+k,title,detail,iconsArt[k])).join('')
    return buttons?`<div class="toolset"><h3>${group}</h3>${band(group,buttons,'options')}</div>`:''
   }).join('')
  $('answer').innerHTML='<div class="spread"><h2>Your work · '+esc(partLabel(current,book.n))+'</h2><div class="line">'+btn('sayAnswer','Read answer','small')+btn('catalogue','All tools ↑','small')+'</div></div>'+content
 }else{
  $('catalogue').replaceChildren()
  $('answer').hidden=false
 }
}
function showCatalogue(){
 tool='blank';resetTool();render();window.scrollTo(0,0)
 if(pref.mode==='keyboard')$('catalogue').querySelector('button[data-act^="tool:"]')?.focus({preventScroll:true})
}
function rangeDialog(n){
 let start=1,end=Math.min(40,n)
 return new Promise(resolve=>{
  const close=()=>{ $('pop').removeEventListener('close',close);rangeAction=null;resolve(null) }
  $('pop').addEventListener('close',close)
  function display(){
   const line=(label,key,value)=>band(label,btn(key+':-10','−10')+btn(key+':-1','−1')+`<strong>${value}</strong>`+btn(key+':1','+1')+btn(key+':10','+10'),'line')
   popup('Choose PDF pages',`<p>${n} pages in this file. Choose up to 40 consecutive pages. Leave out solutions if you’re testing independently.</p><h3>First page</h3>`+
     line('First page','from',start)+'<h3>Last page</h3>'+line('Last page','to',end)+btn('usePages',`Import pages ${start}–${end}`,'primary'),'pages')
  }
  rangeAction=(id,v)=>{
   if(id==='usePages'){
    $('pop').removeEventListener('close',close);rangeAction=null
    dismiss();resolve([start,end]);return
   }
   if(id==='from'){start=Math.max(1,Math.min(n,start+Number(v)));end=Math.max(start,Math.min(start+39,end))}
   if(id==='to'){end=Math.min(n,Math.max(start,end+Number(v)));start=Math.max(start,end-39)}
   display()
  }
  display()
 })
}
let rangeAction=null
setupDesk()
