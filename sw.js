// 온라인이면 항상 최신 파일, 오프라인이면 저장본
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!e.request.url.startsWith(self.location.origin))return;
 e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();caches.open('mango1').then(x=>x.put(e.request,c))}return r}).catch(()=>caches.match(e.request)));
});
