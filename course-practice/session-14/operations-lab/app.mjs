const $=id=>document.getElementById(id);let active=null,busy=false;
const show=(id,value)=>{$(id).textContent=JSON.stringify(value,null,2);};
async function refresh(){const response=await fetch('/api/state');if(!response.ok)throw new Error('State unavailable');const state=await response.json();active=state.health.active;show('health',state.health);show('state',{jobs:state.jobs,events:state.events});}
async function action(url,body){if(busy)return;busy=true;try{const response=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json','X-Open-Shed-Lab':'1'},body:JSON.stringify(body)});show('result',await response.json());await refresh();}catch{show('result',{error:'Local request failed. Preserve state and ask the trainer; do not repeat with a new key blindly.'});}finally{busy=false;}}
const key=()=>{$('key').value=`job-${crypto.randomUUID()}`;};key();
$('new-key').onclick=key;$('refresh').onclick=()=>refresh().catch(()=>show('result',{error:'Health unavailable'}));
$('submit').onclick=()=>action('/api/jobs',{client:$('client').value,key:$('key').value,questionId:$('question').value,fixtureId:'red-turn',fault:$('fault').value});
$('tick').onclick=()=>action('/api/tick',{});$('recover').onclick=()=>action('/api/recover',{});
$('release').onclick=()=>{if(!active)return;action('/api/release',{target:$('target').value,expected:active,acknowledged:$('ack').checked});$('ack').checked=false;};
$('inject').onclick=()=>action('/api/fault',{fault:'v2-outage'});$('restore').onclick=()=>action('/api/fault',{fault:'none'});
refresh().catch(()=>show('result',{error:'State unavailable; check the local terminal.'}));
