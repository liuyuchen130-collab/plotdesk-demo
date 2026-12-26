'use strict'
const pref={mode:'keyboard',next:' ',choose:'Enter',interval:1600,contrast:false,guard:true,fav:'',...JSON.parse(localGet('controls')||'{}')}
if(['keyboard','two','one'].includes(params.get('mode')))pref.mode=params.get('mode')
const modeName=()=>({one:'One switch',two:'Two switches',keyboard:'Keyboard & touch'})[pref.mode]
const keyName=k=>k===' '?'Space':k
let group=null,highlight=null,rebind='',speech=null,stream=null,soundContext=null,levelTimer=null,caseUp=false
function textPad(numbers=false){
 const lines=numbers?['12345','67890','-.']:['abcdef','ghijkl','mnopqr','stuvwx','yz,?!','12345','67890.','/=+-()']
 const space=band('Space or change case',btn('char:32','Space')+btn('caps',caseUp?'abc':'ABC'),'cols')
 return lines.map(x=>{
  const chars=caseUp?x.toUpperCase():x
  return (x==='12345'&&!numbers?space:'')+band([...chars].join(' '),[...chars].map(c=>btn('char:'+c.codePointAt(0),c)).join(''),'padline alpha')
 }).join('')+(numbers==='interval'?btn('char:8211','Interval –'):'')
}
function controls(){
 rebind=''
 popup('Controls',band('Choose controls',['keyboard','two','one'].map((k,i)=>btn('mode:'+k,['Keyboard & touch','Two switches','One switch'][i],pref.mode===k?'tint':'')).join(''))+
  '<p>Two switches advance and select. One switch selects while the highlight moves. Choose a row, then a key. Select the whole row again to go back. Escape closes a panel.</p>'+
  band('Timing and display',btn('interval',`Scan every ${pref.interval/1000} s`)+btn('contrast',pref.contrast?'Standard contrast':'High contrast')+btn('guard','Ignore repeats · '+(pref.guard?'On':'Off'))+btn('favourites','Pinned letters · '+(pref.fav||'Auto')),'cols')+
  '<h3>Switch mapping</h3><p>Space and Enter always work. Choose an action and press a spare key. Pinned letters fill the two shortcut positions in Mathdesk.</p>'+
  band('Map switches',btn('bind:next','Next · '+keyName(pref.next))+btn('bind:choose','Select · '+keyName(pref.choose)),'cols')+
  btn('resetKeys','Reset switch keys')+
  (allow('voice')?btn('sounds',stream?'Stop sound switch':'Set up a sound switch'):'')+btn('close','Done','primary'),'settings')
}
function remap(e){
 if(!e.isTrusted||pref.mode==='keyboard'||rebind||e.ctrlKey||e.altKey||e.metaKey)return
 const k=e.key===pref.next?' ':e.key===pref.choose?'Enter':null
 if(!k||k===e.key)return
 e.preventDefault();e.stopImmediatePropagation()
 if(!e.repeat)e.target.dispatchEvent(new e.view.KeyboardEvent('keydown',{key:k,bubbles:true,cancelable:true,view:e.view}))
}
window.addEventListener('keydown',remap,true)
function eligible(el){return el&&!el.disabled&&!el.closest('[hidden]')&&el.getClientRects().length}
function stops(){
 if(group&&eligible(group)){
  const buttons=Array.from(group.querySelectorAll('button')).filter(eligible)
  // Let a student place a mark without leaving Directions and scanning the entire desk.
  if(pref.mode==='two'&&group.querySelector('[data-act="move:u"]')){
   const place=$('rail').querySelector('[data-act="place"]')
   if(eligible(place))buttons.push(place)
  }
  return [...buttons,group]
 }
 group=null
 const roots=menu?[$('pop').querySelector('.dialogbody'),$('pop').querySelector('button[data-act=close]')]:
  [...$('catalogue').querySelectorAll('[data-band]'),$('rail'),$('tools'),$('deskActions'),$('question'),$('deskTitle'),$('catalogue').querySelector('.spread'),$('answer'),$('top')]
 return roots.flatMap(el=>{
  if(!eligible(el))return []
  if(el.matches('button,[data-band]'))return [el]
  return [...el.querySelectorAll('button,[data-band]')].filter(x=>eligible(x)&&!x.parentElement.closest('[data-band]'))
 }).filter(el=>el.tagName==='BUTTON'||el.querySelector('button:enabled'))
}
function resetScan(){
 group=null;highlight=null
 if(!menu&&dataKinds.includes(tool)&&!showResults&&(replaceCell||unfinishedBound(part()[tool]?.rows[r]?.[col])))highlight=$('rail').querySelector('.padline')
 paintScan()
}
function paintScan(){
 clearTimeout(timer)
 document.querySelectorAll('.target').forEach(x=>x.classList.remove('target'))
 document.body.classList.toggle('contrast',pref.contrast)
 const bar=$('scan')
 bar.hidden=pref.mode==='keyboard'
 if(bar.hidden||loading||document.hidden||!$('full').hidden||rebind)return
 const list=stops()
 if(!list.includes(highlight))highlight=list[0]
 if(!highlight)return
 highlight.classList.add('target')
 const name=highlight===group?'Back to rows':highlight.dataset.band||highlight.textContent.trim()
 bar.innerHTML=(pref.mode==='one'?`${esc(keyName(pref.next))} selects`:`${esc(keyName(pref.next))} next · ${esc(keyName(pref.choose))} select`)+` &nbsp; <b>${esc(name.slice(0,75))}</b>`
 const rect=highlight.getBoundingClientRect()
 if(rect.bottom>innerHeight-5||rect.top<60||menu)highlight.scrollIntoView({block:'nearest',inline:'nearest'})
 if(pref.mode==='one')timer=setTimeout(advanceScan,pref.interval)
}
function pointScan(act){
 const el=document.querySelector('#rail [data-act="'+act+'"]')
 if(el){group=el.closest('[data-band]');highlight=el;paintScan()}
}
function advanceScan(){
 const list=stops()
 highlight=list[(list.indexOf(highlight)+1)%list.length];paintScan()
}
function selectScan(){
 const el=highlight
 if(!el)return resetScan()
 if(el.tagName==='BUTTON'){el.click();return}
 group=el===group?null:el
 highlight=group?null:el;paintScan()
}
document.addEventListener('visibilitychange',()=>{if(document.hidden){stopSound();stopVoice()}paintScan()})
document.addEventListener('keydown',e=>{
 if(loading||!$('full').hidden||e.ctrlKey||e.metaKey||e.altKey)return
 const k=e.key
 if(rebind){
  e.preventDefault()
  if(k==='Escape'){controls();return}
  if(e.repeat||['Tab','Shift','Control','Alt','Meta','Enter',' '].includes(k)||k===pref[rebind==='next'?'choose':'next'])return tell('Choose a different unused key or Escape to cancel.')
  pref[rebind]=k;localPut('controls',JSON.stringify(pref));controls();return
 }
 if(k==='Escape'){
  if(menu)return
  if(group){highlight=group;group=null;paintScan()}
  return
 }
 if(e.repeat&&pref.guard){e.preventDefault();return}
 if(pref.mode!=='keyboard'&&(k===' '||k==='Enter')){
  e.preventDefault()
  if(e.repeat)return
  if(pref.mode==='two'&&k===' ')advanceScan()
  else selectScan()
  return
 }
 if(menu||e.target.closest?.('textarea,input,select'))return
 if(e.target.tagName==='BUTTON'&&(k===' '||k==='Enter'))return
 const arrows={ArrowRight:'r',ArrowLeft:'l',ArrowUp:'u',ArrowDown:'d'}
 if(tool==='calc'){
  if(/^[0-9+\-/*^().!%]$/.test(k)){e.preventDefault();run('op:'+k)}
  else if(k==='='||k==='Enter'){e.preventDefault();run('equal')}
  else if(k==='Backspace'){e.preventDefault();run('delnum')}
 }else if(dataKinds.includes(tool)){
  if(/^[0-9.]$/.test(k)){e.preventDefault();run('digit:'+k)}
  else if(k==='-'||k==='–'||k==='−'){
   e.preventDefault()
   const value=part()[tool].rows[r][col]
   run(intervalCell(col)&&endpoint(value)&&(k==='–'||k==='-'&&!replaceCell)?'separator':'negative:typed')
  }
  else if(k==='Backspace'){e.preventDefault();run('delnum')}
  else if(k==='Enter'){e.preventDefault();run($('rail').querySelector('.pad button.primary')?.dataset.act||'advance')}
  else if(arrows[k]){
   e.preventDefault()
   const dr=(k==='ArrowDown')-(k==='ArrowUp'),dc=(k==='ArrowRight')-(k==='ArrowLeft')
   run('cell:'+(r+dr)+':'+(col+dc))
  }
 }else if(['geometry','transform','construct'].includes(tool)){
  if(arrows[k]){e.preventDefault();run('move:'+arrows[k])}
  if(k==='Enter'||k===' '){e.preventDefault();run('place')}
 }
})
function readOut(text){
 if(!window.speechSynthesis)return tell('This browser cannot read aloud.')
 if(speechSynthesis.speaking){speechSynthesis.cancel();return}
 if(!text)return tell('No readable text. Image-only pages need a text layer.')
 stopSound()
 $('access').textContent=modeName()
 const voice=new SpeechSynthesisUtterance(text)
 voice.lang='en-GB';voice.rate=.92;voice.onerror=e=>{if(e.error!=='interrupted'&&e.error!=='canceled')tell('No speech voice available.')}
 speechSynthesis.speak(voice)
}
function stopVoice(){
 if(speech){const old=speech;speech=null;old.abort()}
}
function voicePanel(){
 stopSound()
 popup('Dictate a line',`<p>Your browser may send speech to its recognition provider. Use only practice material. Start once, then check the text and its destination before adding it.</p>`+
 btn('listen','Start listening','primary')+`<textarea id="heard" aria-label="Review transcription"></textarea><p>${esc(questionTitle())}</p>`+
 btn('useVoice','Append as explanation')+btn('mathVoice','Preview as maths'),'voice')
}
function listen(){
 const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition
 if(!Recognition)return tell('Speech recognition is unavailable. Use the keyboard or switches.')
 stopVoice()
 const rec=speech=new Recognition()
 rec.lang='en-SG'
 rec.onresult=e=>{if(rec===speech&&menu==='voice')$('heard').value=e.results[0][0].transcript}
 rec.onerror=e=>{if(rec===speech)tell('Speech unavailable · '+e.error)}
 rec.onend=()=>{if(rec===speech){speech=null;if(menu==='voice')$('pop').querySelector('[data-act=listen]').textContent='Start listening'}}
 try{rec.start();$('pop').querySelector('[data-act=listen]').textContent='Listening…'}catch{tell('Could not start speech recognition.')}
}
function stopSound(){
 clearInterval(levelTimer)
 stream?.getTracks().forEach(t=>t.stop());stream=null
 soundContext?.close();soundContext=null
 $('access').textContent=modeName()
}
async function soundOn(){
 try{
  const input=await navigator.mediaDevices.getUserMedia({audio:true})
  if(menu!=='sound'||document.hidden){input.getTracks().forEach(t=>t.stop());return}
  stream=input;soundContext=new AudioContext()
  await soundContext.resume()
  const analyser=soundContext.createAnalyser();analyser.fftSize=1024
  soundContext.createMediaStreamSource(input).connect(analyser)
  const samples=new Float32Array(1024)
  let last=performance.now(),ready=false
  pref.mode='one';dismiss();render()
  $('access').textContent='Mic on · Stop'
  levelTimer=setInterval(()=>{
   analyser.getFloatTimeDomainData(samples)
   const peak=Math.sqrt(samples.reduce((a,v)=>a+v*v,0)/samples.length)
   if(peak<.035)ready=true
   if(peak>.14&&ready&&performance.now()-last>950){
    last=performance.now();ready=false;selectScan()
   }
  },55)
 }catch{stopSound();tell('Microphone unavailable. Space still works as a switch.')}
}
window.addEventListener('pagehide',()=>{stopVoice();stopSound();window.speechSynthesis?.cancel()})
function accessAction(id,v){
 switch(id){
  case 'access':
   if(stream){stopSound();render();return true}
   controls();return true
  case 'caps':{
   caseUp=!caseUp;const pad=$('pop').querySelector('.pad');pad.innerHTML=textPad();resetScan();return true
  }
  case 'bind':rebind=v;clearTimeout(timer);tell('Press an unused key now. Escape cancels.');return true
  case 'resetKeys':pref.next=' ';pref.choose='Enter';break
  case 'mode':pref.mode=v;break
  case 'interval':{const speeds=[900,1200,1600,2200,3000,4500];pref.interval=speeds[(speeds.indexOf(pref.interval)+1)%speeds.length];break}
  case 'contrast':case 'guard':pref[id]=!pref[id];break
  case 'favourites':
   editText('Pin up to two letters in Mathdesk',pref.fav,s=>{
    pref.fav=[...new Set(s.replace(/[^a-zA-Z]/g,''))].slice(0,2).join('')
    localPut('controls',JSON.stringify(pref));controls()
   });return true
  case 'say':readOut(q().read||givenText(q()));return true
  case 'sayAnswer':{
   const data=part()[tool]
   function speak(v){
    if(typeof v==='string')return v
    const parts=v.a.map(a=>a.map(speak).join(' '))
    if(v.t==='integral')return 'integral from '+parts[0]+' to '+parts[1]+' of '+parts[2]+' end integral'
    if(v.t==='frac')return 'fraction '+parts.join(' over ')+' end fraction'
    if(v.t==='power')return parts.length===2?parts.join(' to the power '):'to the power '+parts[0]
    return v.t+' '+parts.join(', ')
   }
   const values=data?.rows?.map((row,i)=>'Row '+(i+1)+', '+row.map((v,j)=>data.headers[j]+' '+(v||'blank')).join(', '))||[]
   readOut([part().words,...(part().lines||[]).map(r=>r.map(speak).join(' ')),...values].filter(Boolean).join('. '))
   return true
  }
  case 'voice':if(allow('voice'))voicePanel();return true
  case 'listen':listen();return true
  case 'useVoice':case 'mathVoice':{
   const s=$('heard').value.trim()
   if(!s){tell('Record or type a line first.');return true}
   stopVoice()
   if(id==='mathVoice'){
    const symbols={plus:'+',minus:'−',times:'×',equals:'=',zero:0,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9}
    const maths=s.replace(/\b(plus|minus|times|equals|zero|one|two|three|four|five|six|seven|eight|nine)\b/gi,x=>symbols[x.toLowerCase()]).replaceAll(' ','')
    editText('Check new maths line · '+questionTitle(),maths,t=>{if(t)appendLine(t)})
   }else{part().words=[part().words,s].filter(Boolean).join('\n');dismiss();save();render()}
   return true
  }
  case 'sounds':
   if(stream){stopSound();controls();return true}
   popup('Sound switch','<p>Uses live microphone volume on this page to press the one-switch control. Loud background noise can select a key. No audio is saved. Opening an editor stops the microphone.</p>'+btn('mic','Start microphone','primary'),'sound');return true
  case 'mic':soundOn();return true
  default:return false
 }
 localPut('controls',JSON.stringify(pref));$('access').textContent=clean?'Controls':modeName();if(clean)render();controls();return true
}
