'use strict';
/* The owner's side: checking things off, calendar, alerts, and the nanny's link. */
{
let auth=kept.get('pets.auth'), d=auth&&kept.get('pets.dad'), pick='', month='', down=false, renewing=null;
/* checks on their way to the server, and a count of saves so an older answer never undoes a newer tap */
const wait=new Map();let saves=0;
/* ---- signing in ---- */
const keep=j=>{auth={a:j.access_token,r:j.refresh_token,x:Date.now()+(j.expires_in||3600)*1000};kept.set('pets.auth',auth)};
function forget(){auth=d=null;kept.set('pets.auth',null);kept.set('pets.dad',null);pick='';draw()}
async function token(force){
  if(!auth)throw {status:401};
  if(!force&&auth.x-60000>Date.now())return auth.a;
  return renewing??=ask('/auth/v1/token?grant_type=refresh_token',{refresh_token:auth.r}).then(j=>{keep(j);return j.access_token}).catch(e=>{if([400,401,403].includes(e.status))forget();throw e}).finally(()=>renewing=null);
}
async function call(n,b={}){
  try{return await rpc(n,b,await token())}catch(e){if(e.status!==401||!auth)throw e;return rpc(n,b,await token(true))}
}
$('form').onsubmit=async e=>{
  e.preventDefault();const b=$('form').querySelector('button');b.disabled=true;$('err').textContent='';
  try{keep(await ask('/auth/v1/token?grant_type=password',{email:$('email').value.trim(),password:$('pass').value}));$('pass').value='';await load();draw();await alerts()}
  catch(x){$('err').textContent=x.status===0?'No connection. Try again in a moment.':x.status===400?'That email or password isn’t right.':x.status===429?'Too many tries. Wait a minute, then try again.':'Couldn’t sign in. Try again.'}
  b.disabled=false;
};
/* ---- forgotten password: Supabase emails a link that comes back here with a short-lived sign-in after the # ---- */
let back=null,backErr='';
{const h=new URLSearchParams(location.hash.slice(1));
if(h.get('type')==='recovery'&&h.get('access_token'))back={access_token:h.get('access_token'),refresh_token:h.get('refresh_token'),expires_in:+h.get('expires_in')||3600};
else if(h.get('error'))backErr='That reset link has expired or was already used. Tap Forgot password to get a new one.';
if(back||backErr)history.replaceState(null,'',location.pathname)}
$('forgot').onclick=async()=>{
  const e=$('email');if(!e.value.trim()||!e.checkValidity()){$('err').textContent='Type your email above first.';e.focus();return}
  $('forgot').disabled=true;$('err').textContent='';
  try{await ask('/auth/v1/recover?redirect_to='+encodeURIComponent(location.origin+location.pathname),{email:e.value.trim()});$('err').textContent='If that’s your Gym Log email, a reset link is on its way. Check your junk folder too.'}
  catch(x){$('err').textContent=x.status===0?'No connection. Try again in a moment.':x.status===429?'A link was just sent. Wait a few minutes before asking for another.':'Couldn’t send the email. Try again later.'}
  $('forgot').disabled=false;
};
$('show').onchange=()=>{$('newpass').type=$('show').checked?'text':'password'};
$('newform').onsubmit=async e=>{
  e.preventDefault();const b=$('newform').querySelector('button');b.disabled=true;$('newerr').textContent='';
  try{await ask('/auth/v1/user',{password:$('newpass').value},back.access_token,'PUT');keep(back);back=null;$('newpass').value='';draw();await load();await alerts()}
  catch(x){
    if([401,403].includes(x.status)){back=null;$('err').textContent='That reset link has expired. Tap Forgot password to get a new one.';draw()}
    else $('newerr').textContent=x.status===0?'No connection. Try again in a moment.':x.code==='same_password'?'That’s already your password. You can use it to sign in.':x.code==='weak_password'?'That password is too easy to guess. Try a longer one.':'Couldn’t save it. Try again.';
  }
  b.disabled=false;
};
/* ---- data ---- */
async function load(){
  if(!auth)return;
  try{let v,j;do{v=saves;j=await call('pets_dad')}while(v!==saves);if(!auth)return;d=j;kept.set('pets.dad',d);down=false}
  catch(e){if(e.code==='28000'){forget();$('err').textContent='This account can’t open the pet calendar.';return}down=true}
  draw();
}
const byDay=()=>{const m={};for(const [day,item,at] of d.checks)(m[day]??={})[item]=at;
  for(const w of wait.values()){const c=m[w.day]??={};if(w.done)c[w.item]??=w.at;else delete c[w.item]}return m};
const count=(m,x)=>{const c=Object.keys(m[x]||{}).length;return [c,resting(m[x],m[before(x)]?.[ALT])?4:5]}; // done, and how many are due
const step=(m,n)=>{const [y,k]=m.split('-').map(Number),x=new Date(y,k-1+n,1);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')};
/* the owner's own checks: shown at once, taken back if they can't be saved */
async function tap(id){
  const day=pick,k=day+id,today=dayIn(d.tz);
  if(today!==shownToday){draw();return} // midnight passed while this was open: show the new day first
  if(wait.has(k))return;
  const all=byDay(),done=!all[day]?.[id];
  if(done&&id===ALT&&resting(all[day],all[before(day)]?.[ALT])&&!confirm('Coco was fed the day before and eats every other day. Check it off anyway?'))return;
  if(!done&&day!==today&&!confirm('Uncheck this for '+longDay(day)+'?'))return;
  const w={day,item:id,done,at:Date.now()};
  wait.set(k,w);$('daymsg').textContent='';draw();
  try{
    await call('pets_dad_set',{item:id,day,done,at_ms:w.at});saves++;
    if(d){d.checks=d.checks.filter(c=>c[0]!==day||c[1]!==id);if(done)d.checks.push([day,id,w.at]);kept.set('pets.dad',d)}
  }catch{$('daymsg').textContent='Couldn’t save that. Check your connection and tap it again.'}
  wait.delete(k);draw();
}
$('day').onclick=e=>{const b=e.target.closest('button');if(b)tap(b.id)};
/* ---- drawing ---- */
let drawn='',shownToday='',inSet=false,wasAt=0;
const turn=on=>{if(on)wasAt=scrollY;inSet=on;draw();scrollTo(0,on?0:wasAt);$(on?'done':'gear').focus({preventScroll:true})};
$('gear').onclick=()=>turn(true);$('done').onclick=()=>turn(false);
function draw(){
  const ok=!!auth&&!!d&&!back;if(!ok)inSet=false;
  $('reset').hidden=!back;$('login').hidden=!!auth||!!back;$('home').hidden=!ok||inSet;$('settings').hidden=!ok||!inSet;
  $('gear').hidden=!ok||inSet;$('done').hidden=!ok||!inSet;$('title').textContent=inSet?'Settings':'Pets';$('msg').hidden=inSet;
  if(back){$('msg').textContent='';return}
  if(!auth){$('msg').textContent='';return}
  if(!d){$('msg').textContent=down?'Can’t reach the checklist. Trying again.':'Loading…';return}
  const today=dayIn(d.tz),m=byDay();
  if(!pick||(pick===shownToday&&today!==shownToday)){pick=today;month=today.slice(0,7)}
  shownToday=today;
  const [n,due]=count(m,today);
  $('msg').textContent=(n===due?'Everything is done today':n+' of '+due+' done today')+(down?'. No connection, so this may be old.':'');
  $('month').textContent=new Date(month+'-01T12:00').toLocaleDateString('en-US',{month:'long',year:'numeric'});
  $('next').disabled=month>=today.slice(0,7);$('prev').disabled=month<=step(today.slice(0,7),-12);
  const [y,k]=month.split('-').map(Number),lead=new Date(y,k-1,1).getDay(),len=new Date(y,k,0).getDate();
  $('cal').classList.toggle('short',lead+len<=35); // five rows or fewer: taller rows
  $('cal').innerHTML=['Su','Mo','Tu','We','Th','Fr','Sa'].map(x=>`<small>${x}</small>`).join('')+'<span></span>'.repeat(lead)+Array.from({length:len},(_,i)=>{
    const x=month+'-'+String(i+1).padStart(2,'0'),[c,of]=count(m,x);
    return `<button data-d="${x}" aria-current="${x===pick}" aria-label="${longDay(x)}, ${c} of ${of} done"${x>today?' disabled':''}><u class="${c===of?'all':c?'some':''}${x===today?' now':''}" style="--n:${c/of*5}">${i+1}</u></button>`}).join('');
  $('which').textContent=pick===today?'Today':longDay(pick);$('today').hidden=pick===today;
  const c=m[pick]||{},off=resting(c,m[before(pick)]?.[ALT]),when=t=>dayIn(d.tz,+t)===pick?clock(t,d.tz):'Done';
  const html=PETS.map(p=>`<section style="background:var(${p.bg})">${p.art}<div><h3>${p.name}</h3><div class="b">${p.items.map(([id])=>{const w=id.endsWith('food')?'Food':'Water',rest=off&&id===ALT,s=c[id]?when(c[id]):rest?(pick===today?'Not today':'Day off'):pick===today?'Not yet':'Not done';return `<button id="${id}" class="${rest?'off':''}" aria-pressed="${!!c[id]}" aria-label="${p.name}: ${w}, ${s}"><i>${TICK}</i><span><b>${w}</b><small>${s}</small></span></button>`}).join('')}</div></div></section>`).join('');
  if(html!==drawn){const f=$('day').contains(document.activeElement)&&document.activeElement.id;$('day').innerHTML=drawn=html;if(f)$(f)?.focus({preventScroll:true})}
  const on=!!d.key;$('send').hidden=$('copy').hidden=$('revoke').hidden=!on;$('renew').textContent=on?'Make a new link':'Make a link';$('renew').classList.toggle('warn',on);
  $('linkwhy').textContent=on?'She opens it and taps. No sign-in. Send it only to her.':'Access is off. No link works right now, and only you can check things off. Need help again? Make a link and send it.';
  if(document.activeElement!==$('hour'))$('hour').value=d.hour;
  $('remind').checked=d.remind;$('hourrow').hidden=!d.remind;
}
$('cal').onclick=e=>{const b=e.target.closest('button');if(b&&!b.disabled){pick=b.dataset.d;$('daymsg').textContent='';draw();$('cal').querySelector(`[data-d="${pick}"]`).focus({preventScroll:true});if($('which').getBoundingClientRect().top<0)$('which').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})}};
$('today').onclick=()=>{$('daymsg').textContent='';pick=dayIn(d.tz);month=pick.slice(0,7);draw()};
$('prev').onclick=()=>{month=step(month,-1);draw()};$('next').onclick=()=>{month=step(month,1);draw()};
$('hour').innerHTML=Array.from({length:18},(_,i)=>i+6).map(h=>`<option value="${h}">${h%12||12} ${h<12?'AM':'PM'}</option>`).join('');
/* ---- the nanny's link ---- */
const link=()=>new URL('../#'+d.key,location.href).href;
const copy=async()=>{try{await navigator.clipboard.writeText(link());$('linkmsg').textContent='Copied.'}catch{$('linkmsg').textContent='Couldn’t copy. Try Send link.'}};
$('copy').onclick=copy;
$('send').onclick=()=>{if(!navigator.share)return copy();navigator.share({title:'Pet checklist',url:link()}).catch(()=>{})};
$('renew').onclick=async()=>{
  const had=!!d.key;if(had&&!confirm('Make a new link? The nanny’s current link will stop working right away, and you’ll need to send her the new one.'))return;
  try{d.key=await call('pets_dad_newlink');kept.set('pets.dad',d);draw();$('linkmsg').textContent=had?'New link ready. The old one no longer works.':'Link ready. Tap Send link.'}catch{$('linkmsg').textContent='Couldn’t change the link. Check your connection.'}
};
$('revoke').onclick=async()=>{
  if(!confirm('Turn off the nanny’s access? Her link will stop working right away. Your calendar stays, and you can make a new link any time.'))return;
  try{await call('pets_dad_revoke');saves++;d.key=null;kept.set('pets.dad',d);draw();$('linkmsg').textContent='Done. Her link no longer works.';alerts()}catch{$('linkmsg').textContent='Couldn’t turn it off, so her link still works. Check your connection and try again.'}
};
/* a fresh preview of her side every time */
$('see').onclick=()=>{
  const f=document.createElement('iframe');f.title='The nanny’s side';f.src='../#try';
  $('try').querySelector('iframe')?.remove();$('try').append(f);$('try').showModal();
};
$('tried').onclick=()=>$('try').close();
$('try').onclose=()=>{if(!$('try').open)$('try').querySelector('iframe')?.remove()}; // this can arrive late, after it was opened again
/* ---- alerts ---- */
const can='serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(/Mac/.test(navigator.userAgent)&&navigator.maxTouchPoints>1);
const installed=navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
const raw=k=>Uint8Array.from(atob(k.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const sub=async()=>can?(await worker)?.pushManager.getSubscription():null;
const tell=s=>{const k=s.toJSON().keys;return call('pets_dad_alerts',{endpoint:s.endpoint,p256dh:k.p256dh,auth:k.auth})};
async function alerts(){
  if(!auth||!d)return;
  let st='off';
  if(ios&&!installed)st='install';else if(!can)st='none';else if(Notification.permission==='denied')st='blocked';
  else if(Notification.permission==='granted'&&await sub().catch(()=>null))st='on';
  $('nudge').hidden=!(st==='off'||st==='install');$('on').hidden=st!=='off';
  $('why').textContent=st==='install'?'To get alerts, add this page to your Home Screen first: tap the menu button beside the web address, then Share, then Add to Home Screen (it may be under View More). Then open it from there.':d.key?'Get an alert when the nanny checks something off, and a reminder if anything is missed.':'Get a reminder if something isn’t checked off.';
  $('test').hidden=st!=='on';
  $('alertmsg').textContent={on:'Alerts are on for this phone.',off:'Alerts are off for this phone.',install:'Alerts work once this is on your Home Screen.',none:'This browser can’t show alerts.',blocked:'Alerts are blocked. Turn them on in Settings, under Notifications, then Pets.'}[st];
}
$('on').onclick=async()=>{
  $('on').disabled=true;
  try{
    if(await Notification.requestPermission()==='granted'){
      const r=await worker;await navigator.serviceWorker.ready;
      const s=await r.pushManager.getSubscription()||await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:raw(d.push)});
      await tell(s);await call('pets_dad_test');
    }
    await alerts();
  }catch{$('why').textContent='Alerts couldn’t be turned on. Check your connection and try again.'}
  $('on').disabled=false;
};
$('test').onclick=async()=>{try{await tell(await sub());await call('pets_dad_test');$('alertmsg').textContent='Test sent. It should show up in a few seconds.'}catch{$('alertmsg').textContent='Couldn’t send a test. Check your connection.'}};
const reminder=async()=>{
  const was={remind:d.remind,hour:d.hour};d.remind=$('remind').checked;d.hour=+$('hour').value;$('remindmsg').textContent='';$('hourrow').hidden=!d.remind;
  try{await call('pets_dad_remind',{is_on:d.remind,at_hour:d.hour});kept.set('pets.dad',d)}catch{Object.assign(d,was);$('hour').value=d.hour;$('remindmsg').textContent='Couldn’t save that. Check your connection.';draw()}
};
$('remind').onchange=$('hour').onchange=reminder;
$('out').onclick=async()=>{
  if(!confirm('Sign out? This phone will stop getting alerts.'))return;
  try{const s=await sub();if(s){await call('pets_dad_alerts',{endpoint:s.endpoint,p256dh:null,auth:null}).catch(()=>{});await s.unsubscribe()}}catch{}
  const a=auth?.a;forget();if(a)ask('/auth/v1/logout?scope=local',{},a).catch(()=>{});
};
/* ---- start ---- */
offline('../',()=>!!back);
if(backErr)$('err').textContent=backErr;
draw();
const fresh=async()=>{await load();await alerts()};
fresh().then(async()=>{try{if(auth&&Notification.permission==='granted'){const s=await sub();if(s)await tell(s)}}catch{}});
if('serviceWorker' in navigator)navigator.serviceWorker.addEventListener('message',e=>{if(e.data==='changed')load()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)fresh()});
addEventListener('online',fresh);
setInterval(()=>{if(!document.hidden)load()},30000);
}
