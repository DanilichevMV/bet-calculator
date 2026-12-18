const PRESET_BETS=[10,25,55,95,145,200,270,360,470,605,775,1000,1300,1650,2100,2650,3300,4150,5200,6450,8050,10100,12600,15750,19650,24500,31000,38460];
const SAVED_KEY='bet-calculator-saved';
const state={mode:'growth',startBet:10,multiplier:5.2,growthRate:1.25,targetProfit:42,targetWin:52,steps:28,timePerStep:5,bets:[...PRESET_BETS],editMode:false};
const $=id=>document.getElementById(id);
const fmt=n=>new Intl.NumberFormat('ru-RU').format(Math.round(n))+' ₽';
function toast(m){const el=$('toast');el.textContent=m;el.classList.add('show');clearTimeout(el._t);el._t=setTimeout(()=>el.classList.remove('show'),2000)}
function genGrowth(s,g,n){const b=[Math.max(1,Math.round(s))];for(let i=1;i<n;i++)b.push(Math.max(b[i-1]+1,Math.round(b[i-1]*g)));return b}
function genProfit(sp,g,m,n){const k=m-1;if(k<=.01)return genGrowth(10,1.25,n);const b=[];let spent=0;for(let i=0;i<n;i++){const p=sp*Math.pow(g,i);const bet=Math.max(1,Math.round((p+spent)/k));b.push(bet);spent+=bet}return b}
function genWin(sw,g,m,n){const b=[];for(let i=0;i<n;i++)b.push(Math.max(1,Math.round(sw*Math.pow(g,i)/m)));return b}
function regenerate(){if(state.mode==='growth')state.bets=genGrowth(state.startBet,state.growthRate,state.steps);else if(state.mode==='profit')state.bets=genProfit(state.targetProfit,state.growthRate,state.multiplier,state.steps);else state.bets=genWin(state.targetWin,state.growthRate,state.multiplier,state.steps)}
function calcRows(bets,m,tps){let spent=0;return bets.map((bet,i)=>{spent+=bet;const win=bet*m;return{step:i+1,bet,spent,win,profit:win-spent,time:(i+1)*tps}})}
function calcAvgGrowth(bets){if(bets.length<2||!bets[0])return'—';return'×'+Math.pow(bets[bets.length-1]/bets[0],1/(bets.length-1)).toFixed(3)}
function render(){const rows=calcRows(state.bets,state.multiplier,state.timePerStep);const tbody=document.querySelector('#betTable tbody');
tbody.innerHTML=rows.map(r=>`<tr><td>${r.step}</td><td><input class="bet-input" type="number" data-step="${r.step}" value="${r.bet}" ${state.editMode?'':'readonly'}></td><td>${fmt(r.spent)}</td><td>${fmt(r.win)}</td><td class="td-profit ${r.profit<=0?'loss':''}">${fmt(r.profit)}</td><td>${r.time} мин</td></tr>`).join('');
const last=rows[rows.length-1]||{spent:0,profit:0};
$('sumSpent').textContent=fmt(last.spent);$('sumProfit').textContent=fmt(last.profit);$('sumProfit').classList.toggle('profit',last.profit>0);
$('sumMax').textContent=fmt(rows.reduce((m,r)=>Math.max(m,r.bet),0));$('sumSteps').textContent=rows.length;$('sumGrowth').textContent=calcAvgGrowth(state.bets);
tbody.querySelectorAll('.bet-input').forEach(inp=>inp.addEventListener('change',e=>{state.bets[+e.target.dataset.step-1]=Math.max(1,+e.target.value||1);render()}));
renderSavedList()}
function renderSavedList(){const saved=JSON.parse(localStorage.getItem(SAVED_KEY)||'[]');const list=$('savedList');if(!saved.length){list.innerHTML='';return}
list.innerHTML=saved.map((s,i)=>`<div class="saved-item"><span>${s.name}</span><div><button data-load="${i}">📂</button><button data-del="${i}">🗑</button></div></div>`).join('');
list.querySelectorAll('[data-load]').forEach(b=>b.onclick=()=>loadStrategy(+b.dataset.load));list.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>deleteStrategy(+b.dataset.del))}
function readParams(){state.startBet=Math.max(1,parseFloat($('startBet').value)||10);state.growthRate=Math.max(1,parseFloat($('growthRate').value)||1.25);state.targetProfit=Math.max(1,parseFloat($('targetProfit').value)||42);state.targetWin=Math.max(1,parseFloat($('targetWin').value)||52);state.multiplier=Math.max(1.01,parseFloat($('multiplier').value)||5.2);state.steps=Math.min(100,Math.max(1,parseInt($('steps').value,10)||28))}
function updateModeVisibility(){document.querySelectorAll('[data-show-modes]').forEach(el=>{el.style.display=el.dataset.showModes.split(' ').includes(state.mode)?'':'none'})}
function setMode(mode){state.mode=mode;document.querySelectorAll('.mode-btn').forEach(b=>b.classList.toggle('active',b.dataset.mode===mode));updateModeVisibility();readParams();regenerate();render();toast('Режим изменён')}
function onParamChange(){readParams();regenerate();render()}
function onMultiplierChange(){readParams();if(state.mode!=='growth')regenerate();render()}
function loadPreset(){Object.assign(state,{mode:'growth',startBet:10,growthRate:1.25,multiplier:5.2,steps:PRESET_BETS.length,bets:[...PRESET_BETS],targetProfit:42,targetWin:52});['startBet','growthRate','multiplier','steps','targetProfit','targetWin'].forEach(id=>$(id).value=state[id]);document.querySelectorAll('.mode-btn').forEach(b=>b.classList.toggle('active',b.dataset.mode==='growth'));updateModeVisibility();render();toast('Пресет загружен')}
function saveStrategy(){const name=prompt('Название:',`Стратегия ${state.bets.length} шагов`);if(!name)return;const saved=JSON.parse(localStorage.getItem(SAVED_KEY)||'[]');saved.push({name,mode:state.mode,bets:[...state.bets],multiplier:state.multiplier,timePerStep:state.timePerStep});localStorage.setItem(SAVED_KEY,JSON.stringify(saved));renderSavedList();toast('Сохранено')}
function loadStrategy(idx){const s=JSON.parse(localStorage.getItem(SAVED_KEY)||'[]')[idx];if(!s)return;Object.assign(state,{bets:[...s.bets],multiplier:s.multiplier||5.2,steps:s.bets.length,mode:s.mode||'growth'});$('multiplier').value=state.multiplier;$('steps').value=state.steps;document.querySelectorAll('.mode-btn').forEach(b=>b.classList.toggle('active',b.dataset.mode===state.mode));updateModeVisibility();render();toast(`Загружено: ${s.name}`)}
function deleteStrategy(idx){const saved=JSON.parse(localStorage.getItem(SAVED_KEY)||'[]');saved.splice(idx,1);localStorage.setItem(SAVED_KEY,JSON.stringify(saved));renderSavedList()}
function exportJSON(){const data={mode:state.mode,bets:state.bets,multiplier:state.multiplier,timePerStep:state.timePerStep,createdAt:new Date().toISOString()};const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`strategy-${Date.now()}.json`;a.click();toast('Экспортировано')}
function importJSON(file){const r=new FileReader();r.onload=e=>{try{const d=JSON.parse(e.target.result);if(!Array.isArray(d.bets))throw new Error('Нет bets');state.bets=d.bets.map(b=>Math.max(1,+b));state.multiplier=+d.multiplier||5.2;state.steps=state.bets.length;$('multiplier').value=state.multiplier;$('steps').value=state.steps;render();toast('Импортировано')}catch(err){toast('Ошибка: '+err.message)}};r.readAsText(file)}
function toggleTheme(){const html=document.documentElement;const next=html.dataset.theme==='dark'?'light':'dark';html.dataset.theme=next;localStorage.setItem('bet-calc-theme',next);$('themeBtn').textContent=next==='dark'?'🌙':'☀️'}
let deferredPrompt;window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredPrompt=e;$('installBtn').classList.remove('hidden')});
$('installBtn').addEventListener('click',async()=>{if(!deferredPrompt)return;deferredPrompt.prompt();await deferredPrompt.userChoice;deferredPrompt=null;$('installBtn').classList.add('hidden')});
if('serviceWorker'in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(console.error));
function init(){const t=localStorage.getItem('bet-calc-theme')||'dark';document.documentElement.dataset.theme=t;$('themeBtn').textContent=t==='dark'?'🌙':'☀️';
$('themeBtn').onclick=toggleTheme;$('calcBtn').onclick=()=>{readParams();regenerate();render();toast('Пересчитано')};$('presetBtn').onclick=loadPreset;$('resetBtn').onclick=()=>confirm('Сбросить?')&&loadPreset();$('editMode').onchange=e=>{state.editMode=e.target.checked;render()};$('saveBtn').onclick=saveStrategy;$('loadBtn').onclick=()=>{const s=JSON.parse(localStorage.getItem(SAVED_KEY)||'[]');s.length?loadStrategy(s.length-1):toast('Нет сохранённых')};$('exportBtn').onclick=exportJSON;$('importBtn').onclick=()=>$('importFile').click();$('importFile').onchange=e=>{if(e.target.files[0])importJSON(e.target.files[0]);e.target.value=''};
document.querySelectorAll('.mode-btn').forEach(b=>b.onclick=()=>setMode(b.dataset.mode));
['startBet','growthRate','targetProfit','targetWin','steps'].forEach(id=>$(id).addEventListener('input',onParamChange));$('multiplier').addEventListener('input',onMultiplierChange);
updateModeVisibility();render()}
init();
