// 思い出ガチャ：オフラインでも開けるようにするための仕組み
const V='omoide-v6';
const SHELL=['./','./index.html','./manifest.webmanifest','./icon-192-v2.png','./icon-512-v2.png','./apple-touch-icon-v2.png','./icon-maskable-512-v2.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V&&k!=='omoide-img'&&k!=='omoide-bgm1').map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET')return;
  // カードの一覧（更新ボタン）は毎回ネットから
  if(u.hostname==='res.cloudinary.com'&&u.pathname.includes('/image/list/'))return;
  // 写真：一度見たらスマホに残す
  if(u.hostname==='res.cloudinary.com'){
    e.respondWith(caches.open('omoide-img').then(async c=>{const hit=await c.match(e.request);if(hit)return hit;const r=await fetch(e.request);if(r.ok||r.type==='opaque')c.put(e.request,r.clone());return r}));
    return;
  }
  // BGM：一度聞いたらスマホに残す（曲を替えたら omoide-bgm1 の数字を上げる）
  if(u.origin===location.origin&&u.pathname.endsWith('.mp3')){
    e.respondWith(caches.open('omoide-bgm1').then(async c=>{const hit=await c.match(e.request.url);if(hit)return hit;const r=await fetch(e.request);if(r.status===200)c.put(e.request.url,r.clone()).catch(()=>{});return r}));
    return;
  }
  // アプリ本体：ネット優先、つながらなければ保存済み
  if(u.origin===location.origin){
    e.respondWith(fetch(e.request).then(r=>{const cp=r.clone();caches.open(V).then(c=>c.put(e.request,cp));return r}).catch(()=>caches.match(e.request).then(r=>r||caches.match('./index.html'))));
    return;
  }
  // フォントと通信の部品：保存済みを先に使う
  if(/fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr\.net/.test(u.hostname)){
    e.respondWith(caches.open(V).then(async c=>{const hit=await c.match(e.request);const net=fetch(e.request).then(r=>{c.put(e.request,r.clone());return r}).catch(()=>hit);return hit||net}));
  }
});
