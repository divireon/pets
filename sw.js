'use strict';
// Bump the number with every release: that is what makes phones fetch the new version.
// Only pets-* copies are ever deleted: other apps on the same github.io address share this storage.
const NAME='pets-1.4.5';
const FILES=['index.html','app.js','shared.js','style.css','calendar/index.html','calendar/app.js','calendar/manifest.webmanifest','pets-180.png','pets-192.png','pets-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(NAME).then(c=>c.addAll(FILES.map(u=>new Request(u+'?'+NAME,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('pets-')&&n!==NAME).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||u.origin!==location.origin)return;
  if(r.mode==='navigate'&&u.pathname.endsWith('/calendar'))return e.respondWith(Response.redirect(u.pathname+'/')); // without the slash its files can't be found
  const want=r.mode==='navigate'?(u.pathname.includes('/calendar')?'calendar/index.html':'index.html'):r;
  e.respondWith(caches.open(NAME).then(c=>c.match(want,{ignoreSearch:true})).then(x=>x||fetch(r)));
});
// iPhone requires every push to show something, so always show one.
self.addEventListener('push',e=>{
  let d={};try{d=e.data.json()}catch{}
  e.waitUntil(Promise.all([
    self.registration.showNotification(d.title||'Pets',{body:d.body||'',icon:'pets-192.png',badge:'pets-192.png'}),
    self.clients.matchAll({type:'window'}).then(w=>w.forEach(c=>c.postMessage('changed')))]));
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(w=>{const c=w.find(x=>x.url.includes('/calendar'));return c?c.focus():self.clients.openWindow('calendar/')}));
});
