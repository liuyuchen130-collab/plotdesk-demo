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
const tabs=Array.from(document.querySelectorAll('[data-task]'));
function select(task){
 if(!Object.hasOwn(exercises,task))task='warm';
 tabs.forEach(t=>t.setAttribute('aria-pressed',String(t.dataset.task===task)));
 const [k,title,detail]=exercises[task];
 byId('kind').textContent=k;
 byId('name').textContent=title;
 byId('detail').textContent=detail;
 byId('art').innerHTML=illustration(task);
 byId('paper').hidden=task!=='paper';
 document.querySelectorAll('[data-mode]').forEach(a=>a.href=`graph.html?task=${task}&mode=${a.dataset.mode}`)
}
tabs.forEach(t=>t.addEventListener('click',()=>{
 select(t.dataset.task);
 try{history.replaceState(null,'','?task='+t.dataset.task)}catch{}
}));
select(new URLSearchParams(location.search).get('task'));
byId('tips').addEventListener('click',()=>byId('help').showModal());
let stepped=false;
document.addEventListener('keydown',e=>{
 if(byId('help').open||e.altKey||e.ctrlKey||e.metaKey)return;
 if(e.key==='Tab'){stepped=false;return}
 if(e.key===' '&&(stepped||document.activeElement===document.body)){
  e.preventDefault();if(e.repeat)return;
  stepped=true;
  const stops=[...tabs,...document.querySelectorAll('[data-mode],.practice')];
  stops[(stops.indexOf(document.activeElement)+1)%stops.length].focus();
 }
 if(e.key==='Enter'&&document.activeElement===document.body){
  e.preventDefault();document.querySelector('.practice').click()
 }
});
document.addEventListener('pointerdown',()=>stepped=false)
