const PRESET_BETS=[10,25,55,95,145,200,270,360,470,605,775,1000,1300,1650,2100,2650,3300,4150,5200,6450,8050,10100,12600,15750,19650,24500,31000,38460];
const SAVED_KEY='bet-calculator-saved',STATE_KEY='bet-calculator-state-v2';
const state={mode:'growth',startBet:10,multiplier:5.2,growthRate:1.25,targetProfit:42,targetWin:52,steps:PRESET_BETS.length,timePerStep:5,rounding:1,deposit:200000,liveStep:1,logScale:false,bets:[...PRESET_BETS],editMode:false};
const $=id=>document.getElementById(id);
const fmt=n=>new Intl.NumberFormat('ru-RU').format(Math.round(n))+' ₽';
function toast(m){const el=$('toast');el.textContent=m;el.classList.add('show');clearTimeout(el._t);el._t=setTimeout(()=>el.classList.remove('show'),2200)}
function roundBet(v,r){const s=Math.max(1,+r||1);return Math.max(s,Math.round(v/s)*s)}
function genGrowth(st,g,n,r){const b=[roundBet(st,r)];for(let i=1;i<n;i++){let x=roundBet(Math.max(b[i-1]+1,b[i-1]*g),r);if(x<=b[i-1])x=roundBet(b[i-1]+Math.max(1,r),r);b.push(x)}return b}
function genProfit(sp,g,m,n,r){const k=m-1;if(k<=0.01)return genGrowth(10,1.25,n,r);const b=[];let s=0;for(let i=0;i<n;i++){const x=roundBet((sp*Math.pow(g,i)+s)/k,r);b.push(x);s+=x}return b}
function genWin(sw,g,m,n,r){const b=[];for(let i=0;i<n;i++)b.push(roundBet(sw*Math.pow(g,i)/m,r));return b}
function regenerate(){if(state.mode==='growth')state.bets=genGrowth(state.startBet,state.growthRate,state.steps,state.rounding);else if(state.mode==='profit')state.bets=genProfit(state.targetProfit,state.growthRate,state.multiplier,state.steps,state.rounding);else state.bets=genWin(state.targetWin,state.growthRate,state.multiplier,state.steps,state.rounding)}
function calcRows(bets,m,t){let s=0;return bets.map((b,i)=>{s+=b;const w=b*m;return{step:i+1,bet:b,spent:s,win:w,profit:w-s,time:(i+1)*t}})}
function calcAvgGrowth(b){return b.length<2||!b[0]?'—':'×'+Math.pow(b[b.length-1]/b[0],1/(b.length-1)).toFixed(3)}
function findAffordableStep(rows,dep){if(!dep||dep<=0)return rows.length;let m=0;for(const r of rows){if(r.spent<=dep)m=r.step;else break}return m}
function saveState(){try{localStorage.setItem(STATE_KEY,JSON.stringify(state))}catch{}}
function renderLive(rows){if(!rows.length)return;state.liveStep=Math.min(Math.max(1,state.liveStep||1),rows.length);const c=rows[state.liveStep-1];$('liveStepNum').textContent=c.step;$('liveStepsTotal').textContent=rows.length;$('liveBetValue').textContent=fmt(c.bet);$('liveMeta').textContent=`Вложено: ${fmt(c.spent-c.bet)} · Выигрыш: ${fmt(c.win)} · Прибыль: ${fmt(c.profit)}`;$('loseBtn').disabled=state.liveStep>=rows.length}
function renderWarnings(rows,mx,aff){const box=$('warnings'),it=[];const bad=rows.filter(r=>r.profit<=0).map(r=>r.step);if(bad.length)it.push(`⚠️ Убыточные шаги (${bad.length}): с ${bad[0]} по ${bad[bad.length-1]} при кэфе ×${state.multiplier}.`);if(state.deposit>0){const l=rows[rows.length-1];if(l&&l.spent>state.deposit)it.push(`⚠️ Депозита ${fmt(state.deposit)} хватит до шага ${aff}. Не хватает ${fmt(l.spent-state.deposit)}.`)}if(mx>100000)it.push(`⚠️ Макс. ставка ${fmt(mx)}.`);if(state.growthRate>1.5)it.push(`⚠️ Агрессивный рост ×${state.growthRate}.`);box.innerHTML=it.map(x=>`<div class="warning-item">${x}</div>`).join('');box.style.display=it.length?'flex':'none'}
function renderChart(rows){
  const svg=$('chart');if(!rows.length){svg.innerHTML='';return}
  const W=800,H=220,pL=58,pR=16,pT=14,pB=28,lg=state.logScale;
  const tr=v=>lg?Math.log10(Math.max(0,v)+1):Math.max(0,v);
  const ser=[{c:'#3b82f6',v:rows.map(r=>r.bet)},{c:'#f59e0b',v:rows.map(r=>r.spent)},{c:'#10b981',v:rows.map(r=>r.profit)}];
  const tser=ser.map(s=>s.v.map(tr));let mx=1;tser.forEach(a=>a.forEach(v=>{if(v>mx)mx=v}));
  const x=i=>pL+(rows.length===1?(W-pL-pR)/2:(i/(rows.length-1))*(W-pL-pR));
  const y=v=>H-pB-(v/mx)*(H-pT-pB);let h='';
  for(let g=0;g<=4;g++){const f=g/4,yy=H-pB-f*(H-pT-pB),rv=lg?Math.pow(10,f*mx)-1:f*mx,lb=rv>=1e6?(rv/1e6).toFixed(1)+'M':rv>=1e3?Math.round(rv/1e3)+'k':Math.round(rv);h+=`<line x1="${pL}" y1="${yy}" x2="${W-pR}" y2="${yy}" stroke="rgba(148,163,184,.35)" stroke-dasharray="3 3"/><text x="${pL-8}" y="${yy+4}" text-anchor="end" fill="#94a3b8" font-size="11">${lb}</text>`}
  [0,Math.floor((rows.length-1)/2),rows.length-1].filter((v,i,a)=>a.indexOf(v)===i).forEach(i=>{h+=`<text x="${x(i)}" y="${H-8}" text-anchor="middle" fill="#94a3b8" font-size="11">${rows[i].step}</text>`});
  const li=Math.min(state.liveStep-1,rows.length-1),lx=x(li);
  h+=`<line x1="${lx}" y1="${pT}" x2="${lx}" y2="${H-pB}" stroke="#3b82f6" stroke-width="1.5" stroke-dasharray="4 4"/>`;
  ser.forEach((s,si)=>{const pts=tser[si].map((v,i)=>`${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');h+=`<polyline fill="none" stroke="${s.c}" stroke-width="2.5" stroke-linejoin="round" points="${pts}"/>`});
  svg.innerHTML=h;
}
function render(){
  const rows=calcRows(state.bets,state.multiplier,state.timePerStep);
  state.liveStep=Math.min(Math.max(1,state.liveStep||1),rows.length||1);
  const aff=findAffordableStep(rows,state.deposit),tb=document.querySelector('#betTable tbody');
  tb.innerHTML=rows.map(r=>{const lv=r.step===state.liveStep,ov=state.deposit>0&&r.spent>state.deposit;return `<tr class="${lv?'live-row':''} ${ov?'over-budget':''}"><td class="step-cell" data-step="${r.step}">${r.step}${lv?' ▶':''}</td><td><input class="bet-input" type="number" data-step="${r.step}" value="${r.bet}" ${state.editMode?'':'readonly'}></td><td>${fmt(r.spent)}</td><td>${fmt(r.win)}</td><td class="td-profit ${r.profit<=0?'loss':''}">${fmt(r.profit)}</td><td>${r.time} мин</td></tr>`}).join('');
  const last=rows[rows.length-1]||{spent:0,profit:0},mx=rows.reduce((m,r)=>Math.max(m,r.bet),0);
  $('sumSpent').textContent=fmt(last.spent);$('sumProfit').textContent=fmt(last.profit);$('sumMax').textContent=fmt(mx);$('sumSteps').textContent=rows.length;$('sumGrowth').textContent=calcAvgGrowth(state.bets);$('sumDeposit').textContent=state.deposit>0?(aff>=rows.length?`хватает (${rows.length})`:`до шага ${aff}`):'—';
  tb.querySelectorAll('.bet-input').forEach(inp=>inp.onchange=e=>{state.bets[+e.target.dataset.step-1]=Math.max(1,+e.target.value||1);render()});
  tb.querySelectorAll('.step-cell').forEach(td=>td.onclick=()=>{state.liveStep=+td.dataset.step;render()});
  renderLive(rows);renderWarnings(rows,mx,aff);renderChart(rows);renderSavedList();saveState();
}
function renderSavedList(){const s=JSON.parse(localStorage.getItem(SAVED_KEY)||'[]'),l=$('savedList');if(!s.length){l.innerHTML='';return}l.innerHTML=s.map((x,i)=>`<div class="saved-item"><span>${x.name}</span><div><button data-load="${i}">📂</button><button data-del="${i}">🗑</button></div></div>`).join('');l.querySelectorAll('[data-load]').forEach(b=>b.onclick=()=>loadStrategy(+b.dataset.load));l.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>deleteStrategy(+b.dataset.del))}
function syncInputs(){['startBet','growthRate','targetProfit','targetWin','multiplier','steps','rounding','deposit'].forEach(k=>$(k).value=state[k]);$('logScale').checked=!!state.logScale;document.querySelectorAll('.mode-btn').forEach(b=>b.classList.toggle('active',b.dataset.mode===state.mode));updateModeVisibility()}
function readParams(){state.startBet=Math.max(1,parseFloat($('startBet').value)||10);state.growthRate=Math.max(1,parseFloat($('growthRate').value)||1.25);state.targetProfit=Math.max(1,parseFloat($('targetProfit').value)||42);state.targetWin=Math.max(1,parseFloat($('targetWin').value)||52);state.multiplier=Math.max(1.01,parseFloat($('multiplier').value)||5.2);state.steps=Math.min(100,Math.max(1,parseInt($('steps').value,10)||28));state.rounding=Math.max(1,parseInt($('rounding').value,10)||1);state.deposit=Math.max(0,Math.round(parseFloat($('deposit').value)||0))}
function updateModeVisibility(){document.querySelectorAll('[data-show-modes]').forEach(el=>{el.style.display=el.dataset.showModes.split(' ').includes(state.mode)?'':'none'})}
function setMode(m){state.mode=m;syncInputs();readParams();regenerate();render();toast('Режим изменён')}
function onParamChange(){readParams();regenerate();render()}
function onMultiplierChange(){readParams();if(state.mode!=='growth')regenerate();render()}
function loadPreset(){Object.assign(state,{mode:'growth',startBet:10,growthRate:1.25,multiplier:5.2,steps:PRESET_BETS.length,bets:[...PRESET_BETS],targetProfit:42,targetWin:52,rounding:1,liveStep:1});syncInputs();render();toast('Пресет загружен')}
function saveStrategy(){const n=prompt('Название:',`Стратегия ${state.bets.length} шагов`);if(!n)return;const s=JSON.parse(localStorage.getItem(SAVED_KEY)||'[]');s.push({name:n,...state});localStorage.setItem(SAVED_KEY,JSON.stringify(s));renderSavedList();toast('Сохранено')}
function loadStrategy(i){const s=JSON.parse(localStorage.getItem(SAVED_KEY)||'[]')[i];if(!s)return;Object.assign(state,s,{liveStep:1});syncInputs();render();toast('Загружено: '+s.name)}
function deleteStrategy(i){const s=JSON.parse(localStorage.getItem(SAVED_KEY)||'[]');s.splice(i,1);localStorage.setItem(SAVED_KEY,JSON.stringify(s));renderSavedList()}
function exportJSON(){const b=new Blob([JSON.stringify({mode:state.mode,bets:state.bets,multiplier:state.multiplier,growthRate:state.growthRate,rounding:state.rounding},null,2)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=`strategy-${Date.now()}.json`;a.click();toast('JSON сохранён')}
function exportCSV(){const rows=calcRows(state.bets,state.multiplier,state.timePerStep),l=['№;Ставка;Потрачено;Выигрыш;Прибыль;Время'];rows.forEach(r=>l.push(`${r.step};${r.bet};${r.spent};${Math.round(r.win)};${Math.round(r.profit)};${r.time}`));const b=new Blob(['\uFEFF'+l.join('\n')],{type:'text/csv;charset=utf-8;'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=`strategy-${Date.now()}.csv`;a.click();toast('CSV сохранён')}
function importJSON(f){const r=new FileReader();r.onload=e=>{try{const d=JSON.parse(e.target.result);if(!Array.isArray(d.bets))throw new Error('Нет bets');state.bets=d.bets.map(x=>Math.max(1,+x));state.multiplier=+d.multiplier||5.2;state.steps=state.bets.length;state.liveStep=1;syncInputs();render();toast('Импортировано')}catch(er){toast('Ошибка: '+er.message)}};r.readAsText(f)}
function toggleTheme(){const h=document.documentElement,n=h.dataset.theme==='dark'?'light':'dark';h.dataset.theme=n;localStorage.setItem('bet-calc-theme',n);$('themeBtn').textContent=n==='dark'?'🌙':'☀️'}
let deferredPrompt;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredPrompt=e;$('installBtn').classList.remove('hidden')});
$('installBtn').onclick=async()=>{if(!deferredPrompt)return;deferredPrompt.prompt();await deferredPrompt.userChoice;deferredPrompt=null;$('installBtn').classList.add('hidden')};
if('serviceWorker'in navigator){window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').then(r=>r.update().catch(()=>{})).catch(console.error))}
function init(){
  try{const s=localStorage.getItem(STATE_KEY);if(s)Object.assign(state,JSON.parse(s))}catch{}
  if(!Array.isArray(state.bets)||!state.bets.length)state.bets=[...PRESET_BETS];
  const t=localStorage.getItem('bet-calc-theme')||'dark';document.documentElement.dataset.theme=t;$('themeBtn').textContent=t==='dark'?'🌙':'☀️';
  syncInputs();
  $('themeBtn').onclick=toggleTheme;
  $('updateBtn').onclick=async()=>{const r=await navigator.serviceWorker?.getRegistration();if(r){await r.update();toast('Обновлено — перезагрузка...');setTimeout(()=>location.reload(),800)}else toast('Обновите страницу')};
  $('calcBtn').onclick=()=>{readParams();regenerate();render();toast('Пересчитано')};
  $('presetBtn').onclick=loadPreset;
  $('resetBtn').onclick=()=>confirm('Сбросить к пресету?')&&loadPreset();
  $('editMode').onchange=e=>{state.editMode=e.target.checked;render()};
  $('saveBtn').onclick=saveStrategy;
  $('loadBtn').onclick=()=>{const s=JSON.parse(localStorage.getItem(SAVED_KEY)||'[]');s.length?loadStrategy(s.length-1):toast('Нет сохранённых')};
  $('exportBtn').onclick=exportJSON;$('exportCsvBtn').onclick=exportCSV;
  $('importBtn').onclick=()=>$('importFile').click();
  $('importFile').onchange=e=>{if(e.target.files[0])importJSON(e.target.files[0]);e.target.value=''};
  $('copyBetBtn').onclick=()=>{const r=calcRows(state.bets,state.multiplier,state.timePerStep)[state.liveStep-1];if(!r)return;const s=String(r.bet);navigator.clipboard?navigator.clipboard.writeText(s).then(()=>toast('Скопировано: '+r.bet+' ₽')).catch(()=>toast('Ставка: '+r.bet+' ₽')):toast('Ставка: '+r.bet+' ₽')};
  $('loseBtn').onclick=()=>{const rows=calcRows(state.bets,state.multiplier,state.timePerStep);if(state.liveStep>=rows.length)return toast('Последний шаг!');state.liveStep++;render();toast('Шаг '+state.liveStep+': '+fmt(rows[state.liveStep-1].bet))};
  $('winBtn').onclick=()=>{state.liveStep=1;render();toast('Сброс — шаг 1')};
  document.querySelectorAll('.mode-btn').forEach(b=>b.onclick=()=>setMode(b.dataset.mode));
  document.querySelectorAll('.chip[data-mult]').forEach(b=>b.onclick=()=>{$('multiplier').value=b.dataset.mult;onMultiplierChange()});
  ['startBet','growthRate','targetProfit','targetWin','steps','rounding','deposit'].forEach(k=>$(k).addEventListener('input',onParamChange));
  $('multiplier').addEventListener('input',onMultiplierChange);
  $('logScale').addEventListener('change',e=>{state.logScale=e.target.checked;render()});
  updateModeVisibility();render();
}
init();
