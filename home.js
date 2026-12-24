'use strict'
const byId=id=>document.getElementById(id);
const exercises={
 warm:['Practice · Q6','Curve and tangent','Five points are in place. Plot three more, shape the curve and draw a tangent at x = 4.'],
 blank:['Practice · Q6','Start from a blank grid','Use the table to plot all eight points. Shape the curve, then decide where the tangent should go at x = 4.'],
 paper:['Cambridge O Level · June 2024','Exponential curve','Mathematics 4024/21, Q8(a)(i–ii). Find the missing table value, then draw the graph of y = 2ˣ / 5 for 0 ≤ x ≤ 5.']
}
function illustration(task){
 const tip=(x,y,text)=>`<path d="M49 ${y}H${x}V226" stroke="#305ad8" stroke-dasharray="5 5" stroke-width="2"/>
 <circle cx="${x}" cy="${y}" r="16" fill="#c7d6ff" opacity=".8"/><circle cx="${x}" cy="${y}" r="8" stroke="white" stroke-width="3" fill="#2853dc"/>
 <g transform="translate(${x-93} ${y-64})"><rect width="87" height="37" rx="9" fill="#193361"/><text x="43.5" y="24" text-anchor="middle" fill="white" font-size="17" font-weight="600">${text}</text></g>`;
 if(task==='paper')return `<g font-family="Georgia,serif" fill="#133570"><text x="263" y="110" font-size="49" text-anchor="middle" font-style="italic">y = 2<tspan dy="-22" font-size="29">x</tspan><tspan dy="22" font-style="normal"> / 5</tspan></text><text x="263" y="165" font-size="26" text-anchor="middle">0 ≤ x ≤ 5</text></g>`;
 if(task==='blank')return tip(259,146,'(3, 2)');
 return `<path d="M119 26 C131 95 143 123 154 146 S177 179 189 186 S212 195 224 194 S248 190 259 186 S306 163 329 146 S375 111 399 90 S446 48 469 26" stroke="#2552dc" stroke-width="4" stroke-linecap="round"/>
 <path d="M217 226L504 21" stroke="#00816a" stroke-width="3.2" stroke-linecap="round"/>
 ${[[119,26],[154,146],[189,186],[224,194],[259,186],[399,90],[469,26]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="7" stroke="white" stroke-width="2.7" fill="#2552dc"/>`).join('')}${tip(329,146,'(4, 2)')}`
}
const writing={
 writing:['Mathdesk · Fractions','Write a fraction','Enter 9x + 2 in the top box and 12 below. With two switches, choose a row, then a key. Move to the denominator when you’re ready.'],
 practice:['Mathdesk · Copy practice','Change one part','Copy the line and change the middle numerator from 5x to 7x. Check that the first line still has 5x.'],
 blank:['Mathdesk · Blank page','Write your own working','Start with a fresh line or continue your saved work. Try a fraction, a power, a root or a matrix. Choose Finish to review the page.']
}
function mathsArt(page){
 const frac=(cx,cy,width,num,den,active=false)=>`<g transform="translate(${cx},${cy})">
  ${active?`<rect x="${-width/2}" y="-59" width="${width}" height="52" rx="8" fill="#d9e6ff" stroke="#2552dc" stroke-width="2"/>`:''}
  <text y="-19">${num}</text><path d="M${-width/2} 0H${width/2}" stroke="#162e59" stroke-width="2.5"/>
  <text y="48">${den}</text></g>`
 const body=page==='writing'?frac(265,142,176,'9𝑥 + 2','12',true):
  page==='practice'?frac(102,139,151,'9(𝑥 + 2)','4')+'<text x="208" y="150">+</text>'+frac(267,139,72,'5𝑥','6',true)+'<text x="335" y="150">−</text>'+frac(425,139,125,'3𝑥 − 5','12'):
  '<text x="251" y="150">𝑦 = 𝑥<tspan dy="-19" font-size="25">2</tspan><tspan dy="19"> + 4</tspan></text><path d="M355 110v48" stroke="#2552dc" stroke-width="3"/>'
 return `<g fill="#142f5a" font-family="Cambria Math,Georgia,serif" text-anchor="middle" font-size="${page==='practice'?37:43}">${body}</g>`
}
const all=q=>Array.from(document.querySelectorAll(q))
const desks=all('[data-desk]'),modes=all('[data-mode]'),practice=document.querySelector('.practice')
const graphModes=modes.map(a=>[a.querySelector('b').textContent,a.querySelector('small').textContent])
const mathsModes={
 keyboard:['Keyboard & touch','Type directly or tap the keys. Tab moves between boxes.'],
 manual:['Two switches · Step','Space moves the highlight. Enter selects a row, then a key.'],
 one:['One switch','The highlight moves automatically. Press Space to select.']
}
const args=new URLSearchParams(location.search)
let auto=args.get('scan')==='one',timer
let maths=args.get('demo')==='maths'
let assessment=args.get('assessment')==='1'
let graph=Object.hasOwn(exercises,args.get('task'))?args.get('task'):'warm'
let page=Object.hasOwn(writing,args.get('page'))?args.get('page'):'writing'
const mathsLink=mode=>`mathdesk/index.html?page=${page}&mode=${mode}`
function renderHome(update=false){
 if(assessment&&graph==='warm')graph='paper'
 const flag=assessment?'&assessment=1':''
 const selected=maths?page:graph
 desks.forEach(t=>t.setAttribute('aria-pressed',String((t.dataset.desk==='maths')===maths)))
 document.querySelector('.tabs').hidden=maths
 byId('conditions').hidden=maths
 all('[data-condition]').forEach(t=>t.setAttribute('aria-pressed',String((t.dataset.condition==='assessment')===assessment)))
 document.querySelector('[data-task="warm"]').hidden=assessment
 byId('mathTabs').hidden=!maths
 all('[data-task],[data-page]').forEach(t=>t.setAttribute('aria-pressed',String((t.dataset.task||t.dataset.page)===selected)))
 const [kind,title,detail]=(maths?writing:exercises)[selected]
 byId('kind').textContent=!maths&&assessment?kind.replace('Practice','Assessment'):kind
 byId('name').textContent=title
 byId('detail').textContent=detail
 byId('axes').style.display=maths?'none':''
 byId('art').innerHTML=maths?mathsArt(page):assessment&&graph==='blank'?'':illustration(graph)
 byId('paper').hidden=maths||assessment||graph!=='paper'
 byId('graphChecklist').hidden=maths
 byId('mathChecklist').hidden=!maths
 modes.forEach((a,i)=>{
  const mode=a.dataset.mode
  a.hidden=maths&&mode==='two'
  if(a.hidden)return
  const [name,desc]=maths?mathsModes[mode]:graphModes[i]
  a.querySelector('b').textContent=name
  a.querySelector('small').textContent=desc
  a.href=maths?mathsLink(mode==='manual'?'two':mode):`graph.html?task=${graph}&mode=${mode}${flag}`
 })
 practice.hidden=maths||assessment
 byId('limits').hidden=maths||!assessment
 byId('limits').textContent='Assessment hides cursor coordinates and hints. '+(graph==='paper'?'Enter your own table value. ':'')+'This demo has no exam approval.'
 if(update)try{history.replaceState(null,'',(maths?'?demo=maths&page='+page:'?task='+graph+flag)+(auto?'&scan=one':''))}catch{}
}
all('[data-condition]').forEach(t=>t.addEventListener('click',()=>{
 assessment=t.dataset.condition==='assessment'
 renderHome(true)
 if(stepped)defaultLink().focus()
}))
desks.forEach(t=>t.addEventListener('click',()=>{
 maths=t.dataset.desk==='maths'
 renderHome(true)
 if(stepped)defaultLink().focus()
}))
all('[data-task],[data-page]').forEach(t=>t.addEventListener('click',()=>{
 if(maths)page=t.dataset.page
 else graph=t.dataset.task
 renderHome(true)
 if(stepped)defaultLink().focus()
}))
renderHome()
byId('tips').addEventListener('click',()=>byId('help').showModal())
let stepped=false
const defaultLink=()=>maths||assessment?document.querySelector('[data-mode="manual"]'):practice
const choices=()=>[desks[maths?0:1],...(maths?all('[data-page]'):all('[data-condition][aria-pressed=false],[data-task]:not([hidden])'))]
const oneLink=document.querySelector('[data-mode="one"]')
function automatic(target){
 clearTimeout(timer)
 if(!auto||document.hidden)return
 const stops=[oneLink,byId('paperDesk'),byId('cleanDesk'),...choices()]
 const selected=target||stops[(stops.indexOf(document.activeElement)+1)%stops.length]
 selected.focus()
 timer=setTimeout(()=>automatic(),1800)
}
function stopAuto(){
 auto=false;clearTimeout(timer)
 document.body.classList.remove('auto')
 document.querySelector('footer').textContent=footerText
}
const footerText=document.querySelector('footer').textContent
if(auto){
 byId('cleanDesk').href='paper/index.html?desk=blank&mode=one'
 byId('paperDesk').href='paper/index.html?mode=one'
 document.body.classList.add('auto')
 document.querySelector('footer').textContent='One switch is on. Press Space to choose the highlighted activity, exercise or One switch link. Esc stops scanning.'
 automatic(oneLink)
 document.addEventListener('visibilitychange',()=>automatic(oneLink))
 document.addEventListener('pointerdown',stopAuto,{once:true})
}
document.addEventListener('keydown',e=>{
 if(byId('help').open||e.altKey||e.ctrlKey||e.metaKey)return
 if(auto){
  if(e.key==='Tab'||e.key==='Escape'){stopAuto();return}
  if(e.key===' '||e.key==='Enter'){
   e.preventDefault();if(e.repeat)return
   const target=document.activeElement
   if(target===oneLink||target===byId('paperDesk')||target===byId('cleanDesk'))target.click()
   else{if(target.matches('[data-desk],[data-task],[data-page],[data-condition]'))target.click();automatic(oneLink)}
  }
  return
 }
 if(e.key==='Tab'){stepped=false;return}
 if(e.key===' '&&(stepped||document.activeElement===document.body)){
  e.preventDefault();if(e.repeat)return
  stepped=true
  const stops=[...choices(),byId('paperDesk'),byId('cleanDesk'),...modes.filter(a=>!a.hidden)]
  if(!practice.hidden)stops.push(practice)
  stops[(stops.indexOf(document.activeElement)+1)%stops.length].focus()
 }
 if(e.key==='Enter'&&stepped&&document.activeElement===byId('cleanDesk')){
  e.preventDefault();if(!e.repeat)location.href='paper/index.html?desk=blank&mode=two';return
 }
 if(e.key==='Enter'&&stepped&&document.activeElement===byId('paperDesk')){
  e.preventDefault();if(!e.repeat)location.href='paper/index.html?mode=two';return
 }
 if(e.key==='Enter'&&document.activeElement===document.body){
  e.preventDefault();if(!e.repeat)defaultLink().click()
 }
})
document.addEventListener('pointerdown',()=>stepped=false)
