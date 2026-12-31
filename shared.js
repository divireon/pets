'use strict';
/* Used by both sides: the pets, and talking to Supabase. The key below is the public one; it only opens what setup.sql allows. */
const API='https://tvvwqyplnhorvthrpelc.supabase.co', PUB='sb_publishable_zQwx3A2c9w9B1IFccCXf2A_yqDC6qgi';
const PETS=[
{name:'Fish',bg:'--fish',items:[['fish-food','Fed','Not fed yet']],art:`<svg viewBox="0 0 160 140" aria-hidden="true"><path d="M112 70q36-42 42-28-8 28 0 56-8 14-42-28z" fill="#e8541e"/><path d="M52 38q22-32 48-8l-8 20z" fill="#e8541e"/><ellipse cx="70" cy="72" rx="58" ry="40" fill="#ff7c3a"/><path d="M14 82q56 34 112-4-14 34-56 34-42 0-56-30z" fill="#e8541e"/><path d="M58 34q16 38 0 77l18 1q16-40 0-79z" fill="#fff"/><path d="M84 74q24-8 24 8-12 14-24-8z" fill="#c8400f"/><circle cx="36" cy="62" r="10" fill="#fff"/><circle cx="34" cy="62" r="5.5" fill="#231b33"/><path d="M16 84q10 6 17-2" fill="none" stroke="#231b33" stroke-width="3.5" stroke-linecap="round"/><g fill="#fff" opacity=".8"><circle cx="12" cy="34" r="6"/><circle cx="24" cy="16" r="4"/></g></svg>`},
{name:'Hamster',bg:'--ham',items:[['hamster-food','Fed','Not fed yet'],['hamster-water','Has water','Not checked yet']],art:`<svg viewBox="0 0 160 140" aria-hidden="true"><g fill="#b8682c"><circle cx="40" cy="34" r="19"/><circle cx="120" cy="34" r="19"/></g><g fill="#ffb3ae"><circle cx="41" cy="36" r="10"/><circle cx="119" cy="36" r="10"/></g><path d="M80 16c44 0 66 30 66 66 0 34-26 52-66 52s-66-18-66-52c0-36 22-66 66-66z" fill="#d98a45"/><path d="M80 48c10 12 60 8 60 40 0 28-26 42-60 42s-60-14-60-42c0-32 50-28 60-40z" fill="#fff3e0"/><g fill="#ffb3ae"><circle cx="36" cy="92" r="10"/><circle cx="124" cy="92" r="10"/></g><g fill="#231b33"><circle cx="54" cy="68" r="7.5"/><circle cx="106" cy="68" r="7.5"/></g><g fill="#fff"><circle cx="56.500" cy="65" r="2.500"/><circle cx="108.500" cy="65" r="2.500"/></g><path d="M75 93h10v10h-10z" fill="#fff" stroke="#231b33" stroke-width="2"/><path d="M66 90q7 8 14 0 7 8 14 0" fill="none" stroke="#231b33" stroke-width="3.500" stroke-linecap="round"/><ellipse cx="80" cy="82" rx="7" ry="5" fill="#e8707a"/></svg>`},
{name:'Dog and cat',bg:'--duo',items:[['dogcat-food','Fed','Not fed yet'],['dogcat-water','Have water','Not checked yet']],art:`<svg viewBox="0 0 160 140" aria-hidden="true"><path d="M20 30q-22 12-14 60 14 8 22-14zM82 30q22 12 14 60-14 8-22-14z" fill="#6b3d1f"/><path d="M51 12c30 0 36 24 34 56-2 34-14 48-34 48s-32-14-34-48c-2-32 4-56 34-56z" fill="#a9683a"/><path d="M51 14q9 30 8 48 18 8 14 30-6 22-22 22t-22-22q-4-22 14-30-1-18 8-48z" fill="#fff3e0"/><g fill="#231b33"><circle cx="35" cy="54" r="6"/><circle cx="67" cy="54" r="6"/><path d="M41 73q10-6 20 0-2 11-10 11t-10-11z"/></g><path d="M44 95h14v9q-7 9-14 0z" fill="#ef5f78"/><path d="M38 92q7 7 13-1 6 8 13 1" fill="none" stroke="#231b33" stroke-width="3" stroke-linecap="round"/><path d="M86 52l4 40 24-22zM154 52l-4 40-24-22z" fill="#4d4a5e"/><ellipse cx="120" cy="98" rx="36" ry="32" fill="#67647c"/><path d="M114 67h12l-6 17zM102 70l7-2 1 11zM138 70l-7-2-1 11z" fill="#4d4a5e"/><ellipse cx="120" cy="113" rx="17" ry="12" fill="#e9e6f2"/><g fill="#ffe27a"><circle cx="105" cy="96" r="7"/><circle cx="135" cy="96" r="7"/></g><g fill="#231b33"><ellipse cx="105" cy="96" rx="2.500" ry="6"/><ellipse cx="135" cy="96" rx="2.500" ry="6"/></g><path d="M115 106h10l-5 6z" fill="#ef5f78"/><path d="M112 115q5 4 8-2 3 6 8 2" fill="none" stroke="#231b33" stroke-width="2.500" stroke-linecap="round"/><path d="M88 106l13 3M88 118l13-3M152 106l-13 3M152 118l-13-3" stroke="#e9e6f2" stroke-width="2"/></svg>`}];
const $=i=>document.getElementById(i);
const kept={get:k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}},set:(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}}};
/* the day where the pets are, as 2026-12-31 */
const dayIn=(tz,t=Date.now())=>new Intl.DateTimeFormat('en-CA',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit'}).format(t);
const clock=(t,tz)=>new Date(+t).toLocaleTimeString('en-US',{timeZone:tz,hour:'numeric',minute:'2-digit'});
const longDay=d=>new Date(d+'T12:00').toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'});
/* throws {status:0} when there is no connection */
async function ask(path,body,token,method='POST'){
  let r;
  try{r=await fetch(API+path,{method,headers:{apikey:PUB,'Content-Type':'application/json',...(token&&{Authorization:'Bearer '+token})},body:JSON.stringify(body),signal:AbortSignal.timeout(12000)})}catch{throw {status:0}}
  const t=await r.text();let j=null;try{j=t?JSON.parse(t):null}catch{}
  if(!r.ok)throw {status:r.status,code:j?.error_code||j?.code,msg:j?.msg};
  return j;
}
const rpc=(n,b,token)=>ask('/rest/v1/rpc/'+n,b,token);
/* opens offline, and picks up a new version by itself */
let worker=Promise.resolve(null);
function offline(at,busy=()=>false){
  if(!('serviceWorker' in navigator))return;
  const s=navigator.serviceWorker;let had=!!s.controller,due=false;
  const go=()=>{if(due&&!busy())location.reload()};
  s.addEventListener('controllerchange',()=>{if(had)due=true;had=true;go()});
  worker=s.register(at+'sw.js',{scope:at,updateViaCache:'none'}).catch(()=>null);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden){go();worker.then(r=>r?.update()).catch(()=>{})}});
}
