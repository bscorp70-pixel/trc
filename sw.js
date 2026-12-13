/* Cache hors connexion. Changer CACHE à chaque mise en ligne pour forcer la mise à jour. */
const CACHE='trc-v21';
const FILES=["./", "index.html", "drill.html","anim.html", "icone.svg", "manifest.webmanifest", "lib/catalogue.js", "lib/three.min.js", "lib/GLTFLoader.js", "lib/SkeletonUtils.js", "lib/structures.js", "lib/gear.js", "lib/vehicles.js", "lib/fx.js", "lib/soldier-model.js","lib/kit.js", "lib/soldat_kit.glb", "lib/chien.glb", "vehicules.html", "paysages.html", "lib/paysage.js", "lib/decor.glb", "lib/vehicules.js", "lib/veh/vl.glb", "lib/veh/pickup.glb", "lib/engine.js", "drills/contact.js", "drills/repli.js", "drills/rock.js", "vignettes/contact.jpg", "vignettes/repli.jpg", "vignettes/rock.jpg"];
self.addEventListener('install',e=>{self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c=>Promise.all(FILES.map(f=>c.add(f).catch(()=>{})))));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(
  ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;
  e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request).then(res=>{
    if(res.ok&&new URL(e.request.url).origin===location.origin){const cp=res.clone();caches.open(CACHE).then(c=>c.put(e.request,cp));}
    return res;}).catch(()=>caches.match('index.html'))));});
