/* Cache hors connexion. Changer CACHE à chaque mise en ligne pour forcer la mise à jour. */
const CACHE='trc-v27';
const FILES=["./", "index.html", "drill.html","anim.html", "icone.svg", "manifest.webmanifest", "lib/catalogue.js", "lib/three.min.js", "lib/GLTFLoader.js", "lib/SkeletonUtils.js", "lib/structures.js", "lib/fx.js","lib/kit.js", "lib/soldat_kit.glb", "lib/chien.glb", "vehicules.html", "paysages.html", "lib/paysage.js", "lib/decor.glb", "lib/vehicules.js", "lib/veh/vl.glb", "lib/veh/pickup.glb", "lib/veh/berline.glb", "lib/veh/camionnette.glb", "lib/engine.js", "lib/vision.js", "effets.html", "lib/engine-classique.js", "drills/contact.js", "drills/repli.js", "drills/rock.js", "vignettes/contact.jpg", "vignettes/repli.jpg", "vignettes/rock.jpg"];
/* Pages et scripts : réseau d'abord (toujours la dernière version, le cache ne sert que hors ligne).
   Bibliothèques et modèles 3D : cache d'abord. Les requêtes du service contournent le cache HTTP du navigateur. */
self.addEventListener('install',e=>{self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c=>Promise.all(FILES.map(f=>fetch(new Request(f,{cache:'reload'})).then(r=>r.ok?c.put(f,r):null).catch(()=>{})))));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(
  ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;const u=new URL(e.request.url);if(u.origin!==location.origin)return;
  const garde=res=>{if(res.ok){const cp=res.clone();caches.open(CACHE).then(c=>c.put(e.request,cp));}return res;};
  const frais=e.request.mode==='navigate'||/\.(html|js|webmanifest)$/.test(u.pathname)||u.pathname.endsWith('/');
  if(frais&&!/three\.min\.js|GLTFLoader|SkeletonUtils|soldier-model/.test(u.pathname))
    e.respondWith(fetch(e.request,{cache:'no-cache'}).then(garde).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match('index.html'))));
  else e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request,{cache:'no-cache'}).then(garde)).catch(()=>caches.match('index.html')));});
