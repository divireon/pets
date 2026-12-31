'use strict';
/* Used by both sides: the pets, and talking to Supabase. The key below is the public one; it only opens what setup.sql allows. */
const API='https://tvvwqyplnhorvthrpelc.supabase.co', PUB='sb_publishable_zQwx3A2c9w9B1IFccCXf2A_yqDC6qgi';
const PETS=[
{name:'Fish',bg:'--fish',items:[['fish-food','Fed','Not fed yet']],art:`<svg viewBox="0 0 160 140" aria-hidden="true"><path d="M112 70q36-42 42-28-8 28 0 56-8 14-42-28z" fill="#e8541e"/><path d="M52 38q22-32 48-8l-8 20z" fill="#e8541e"/><ellipse cx="70" cy="72" rx="58" ry="40" fill="#ff7c3a"/><path d="M14 82q56 34 112-4-14 34-56 34-42 0-56-30z" fill="#e8541e"/><path d="M58 34q16 38 0 77l18 1q16-40 0-79z" fill="#fff"/><path d="M84 74q24-8 24 8-12 14-24-8z" fill="#c8400f"/><circle cx="36" cy="62" r="10" fill="#fff"/><circle cx="34" cy="62" r="5.5" fill="#231b33"/><path d="M16 84q10 6 17-2" fill="none" stroke="#231b33" stroke-width="3.5" stroke-linecap="round"/><g fill="#fff" opacity=".8"><circle cx="12" cy="34" r="6"/><circle cx="24" cy="16" r="4"/></g></svg>`},
{name:'Coco',bg:'--ham',items:[['hamster-food','Fed','Not fed yet'],['hamster-water','Has water','Not checked yet']],art:`<svg viewBox="0 0 160 140" aria-hidden="true"><g fill="#737b88"><circle cx="40" cy="34" r="19"/><circle cx="120" cy="34" r="19"/></g><g fill="#ffb3ae"><circle cx="41" cy="36" r="10"/><circle cx="119" cy="36" r="10"/></g><path d="M80 16c44 0 66 30 66 66 0 34-26 52-66 52s-66-18-66-52c0-36 22-66 66-66z" fill="#9aa2ae"/><path d="M80 48c10 12 60 8 60 40 0 28-26 42-60 42s-60-14-60-42c0-32 50-28 60-40z" fill="#ffffff"/><g fill="#ffb3ae"><circle cx="36" cy="92" r="10"/><circle cx="124" cy="92" r="10"/></g><g fill="#231b33"><circle cx="54" cy="68" r="7.5"/><circle cx="106" cy="68" r="7.5"/></g><g fill="#fff"><circle cx="56.500" cy="65" r="2.500"/><circle cx="108.500" cy="65" r="2.500"/></g><path d="M75 93h10v10h-10z" fill="#fff" stroke="#231b33" stroke-width="2"/><path d="M66 90q7 8 14 0 7 8 14 0" fill="none" stroke="#231b33" stroke-width="3.500" stroke-linecap="round"/><ellipse cx="80" cy="82" rx="7" ry="5" fill="#e8707a"/></svg>`},
{name:'Odie and Garfield',bg:'--duo',items:[['dogcat-food','Fed','Not fed yet'],['dogcat-water','Have water','Not checked yet']],art:`<svg viewBox="0 0 160 140" aria-hidden="true"><g fill="#54301a"><circle cx="15" cy="52" r="11"/><circle cx="12" cy="67" r="12"/><circle cx="15" cy="82" r="12"/><circle cx="22" cy="94" r="10"/><circle cx="87" cy="52" r="11"/><circle cx="90" cy="67" r="12"/><circle cx="87" cy="82" r="12"/><circle cx="80" cy="94" r="10"/></g><path d="M51 30c22 0 30 16 30 34 0 14-8 24-12 36-3 11-9 18-18 18s-15-7-18-18c-4-12-12-22-12-36 0-18 8-34 30-34z" fill="#8a5631"/><path d="M51 66c11 0 17 9 16 22-1 17-7 28-16 28s-15-11-16-28c-1-13 5-22 16-22z" fill="#a87247"/><g fill="#6b3f22"><circle cx="29" cy="34" r="12"/><circle cx="73" cy="34" r="12"/><circle cx="34" cy="22" r="13"/><circle cx="68" cy="22" r="13"/><circle cx="51" cy="16" r="15"/><circle cx="43" cy="33" r="12"/><circle cx="59" cy="33" r="12"/></g><g fill="#7f4e2c"><circle cx="45" cy="14" r="5"/><circle cx="60" cy="21" r="5"/><circle cx="35" cy="26" r="4.5"/><circle cx="70" cy="30" r="4"/></g><g fill="#231b33"><circle cx="37" cy="58" r="6"/><circle cx="65" cy="58" r="6"/><path d="M42 78q9-6 18 0-2 10-9 10t-9-10z"/></g><g fill="#fff"><circle cx="39" cy="56" r="2"/><circle cx="67" cy="56" r="2"/></g><path d="M45 99h12v7q-6 8-12 0z" fill="#ef5f78"/><path d="M40 96q6 6 11 0 5 6 11 0" fill="none" stroke="#231b33" stroke-width="3" stroke-linecap="round"/><path d="M86 52l4 40 24-22zM154 52l-4 40-24-22z" fill="#cf5f17"/><ellipse cx="120" cy="98" rx="36" ry="32" fill="#f58d33"/><path d="M114 67h12l-6 17zM102 70l7-2 1 11zM138 70l-7-2-1 11z" fill="#cf5f17"/><ellipse cx="120" cy="113" rx="17" ry="12" fill="#fff1de"/><g fill="#d9f2a2"><circle cx="105" cy="96" r="7"/><circle cx="135" cy="96" r="7"/></g><g fill="#231b33"><ellipse cx="105" cy="96" rx="2.500" ry="6"/><ellipse cx="135" cy="96" rx="2.500" ry="6"/></g><path d="M115 106h10l-5 6z" fill="#ef5f78"/><path d="M112 115q5 4 8-2 3 6 8 2" fill="none" stroke="#231b33" stroke-width="2.500" stroke-linecap="round"/><path d="M88 106l13 3M88 118l13-3M152 106l-13 3M152 118l-13-3" stroke="#fff1de" stroke-width="2"/></svg>`}];
const TICK=`<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9.5l4 4 8-9"/></svg>`;
/* Coco eats every other day: the day after a feeding is a day off, unless the food was given anyway. Same rule as pets_off in setup.sql. */
const ALT='hamster-food';
const before=d=>{const x=new Date(d+'T12:00Z');x.setUTCDate(x.getUTCDate()-1);return x.toISOString().slice(0,10)};
const resting=(checks,fedBefore)=>fedBefore&&!checks?.[ALT];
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
