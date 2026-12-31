'use strict';
/* The nanny's checklist. The private part of the link (after #) is the only key. Checks show at once,
   wait on this phone if there is no internet, and go out in order. */
{
const found=()=>(/^#([0-9a-f]{36})$/.exec(location.hash)||[])[1];
/* #try is the owner's preview, shown inside the calendar page: starts from today's real list, sends and saves nothing */
const trying=location.hash==='#try';
let key=found()||kept.get('pets.key'), seen=kept.get('pets.seen')||{tz:'America/Phoenix',day:'',checks:{}}, box=kept.get('pets.box')||[], dead=false, late=false, running=false, again=false;
if(trying){
  const d=kept.get('pets.dad')||{tz:'America/Phoenix',checks:[]},t=dayIn(d.tz);
  key='try';box=[];seen={tz:d.tz,day:t,checks:Object.fromEntries(d.checks.filter(c=>c[0]===t).map(c=>[c[1],c[2]])),last:d.checks.filter(c=>c[1]===ALT&&c[0]<t).map(c=>c[0]).sort().at(-1)};
}
const save=()=>trying||kept.set('pets.box',box.length?box:null);
const now=()=>dayIn(seen.tz);
let day=now();
$('list').innerHTML=PETS.map(p=>`<section style="background:var(${p.bg})">${p.art}<div><h2>${p.name}</h2><div class="b">${p.items.map(([id,yes])=>`<button id="${id}" aria-label="${p.name}: ${yes}"><i>${TICK}</i><span><b>${yes}</b><small></small></span></button>`).join('')}</div></div></section>`).join('');
const items=PETS.flatMap(p=>p.items);
/* what the server has, plus what is still waiting to go */
function checks(){
  const c=seen.day===day?{...seen.checks}:{};
  for(const o of box)if(o.day===day){if(o.done)c[o.item]??=o.at;else delete c[o.item]}
  return c;
}
const fedBefore=()=>{
  const y=before(day),o=box.findLast(o=>o.day===y&&o.item===ALT);
  return o?o.done:seen.day===y?!!seen.checks[ALT]:seen.last===y;
};
function draw(){
  day=now();
  $('date').textContent=longDay(day);
  $('list').hidden=!key||dead;
  $('list').style.display=!key||dead?'none':'contents';
  if(!key||dead){$('msg').textContent=dead?'This link has been turned off. If you still need it, ask for a new one.':'Open the link you were sent to see the checklist.';$('tip').hidden=true;return}
  const c=checks(),off=resting(c,fedBefore());
  for(const [id,,no] of items){
    $(id).setAttribute('aria-pressed',!!c[id]);
    $(id).querySelector('small').textContent=c[id]?clock(c[id],seen.tz):off&&id===ALT?'Not today. Fed yesterday.':no;
    $(id).classList.toggle('off',off&&id===ALT);
  }
  const n=items.filter(([id])=>!c[id]&&!(off&&id===ALT)).length;
  $('msg').textContent=(n?n+' left today':'All done for today. Thank you!')+(box.length&&late?'. Waiting for internet to send.':'');
  $('tip').hidden=trying||navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
}
function tap(id){
  if(day!==now()){draw();return} // midnight passed while this was open: show the new day first
  const c=checks(),done=!c[id];
  if(done&&id===ALT&&resting(c,fedBefore())&&!confirm('Coco was fed yesterday and eats every other day. Check it off anyway?'))return;
  const i=box.findLastIndex(o=>o.item===id&&o.day===day);
  if(i>=0&&!box[i].sent&&box[i].done!==done)box.splice(i,1); // never sent, so just take it back
  else box.push({item:id,day,done,at:Date.now()});
  save();draw();sync();
}
/* one at a time: send what is waiting, then read the list */
async function sync(){
  if(!key||dead||trying)return;
  if(running){again=true;return}
  running=true;
  const slow=setTimeout(()=>{late=true;draw()},4000);
  try{
    do{
      again=false;
      while(box.length){
        const o=box[0];o.sent=1;save(); // even a failed try may have reached the server
        try{await rpc('pets_set',{k:key,item:o.item,day:o.day,done:o.done,at_ms:o.at})}
        catch(e){if(!(e.status===400))throw e} // too old to count: let it go
        box.shift();
        if(seen.day!==o.day&&o.day===day)seen={...seen,last:seen.checks[ALT]?seen.day:seen.last,day:o.day,checks:{}};
        if(seen.day===o.day){if(o.done)seen.checks[o.item]??=o.at;else delete seen.checks[o.item]}
        save();kept.set('pets.seen',seen);
      }
      seen=await rpc('pets_list',{k:key});
      kept.set('pets.seen',seen);
    }while(again);
    late=false;
  }catch(e){
    if(e?.code==='28000')dead=true;else late=true;
  }finally{clearTimeout(slow);running=false;draw()}
}
function start(){
  if(trying){draw();return}
  const k=found();
  if(k&&k!==kept.get('pets.key')){key=k;dead=false;kept.set('pets.key',k)}
  if(key&&!k)history.replaceState(null,'','#'+key); // so adding to the Home Screen keeps the link
  draw();sync();
}
for(const [id] of items)$(id).onclick=()=>tap(id);
addEventListener('hashchange',start);
addEventListener('online',sync);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){draw();sync()}});
setInterval(()=>{if(day!==now())draw();if(!document.hidden||box.length)sync()},20000);
start();
if(!trying)offline('./',()=>!!box.length);
}
