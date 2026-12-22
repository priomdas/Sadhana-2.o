const version=new URL(self.location.href).searchParams.get('v')||'legacy';
const CACHE='sadhana-shell-'+version;
const compatible=html=>html.includes('name="sadhana-version" content="'+version+'"');

const SHELL = ['/', '/welcome', '/vrindavan.webp', '/tulasi-japa.webp', '/app-icon-192.png', '/manifest.webmanifest'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(async cache => {
    await cache.addAll(SHELL);
    const shell = await cache.match('/');
    const html = await shell.text();
    if(!compatible(html))throw new Error('Build changed during installation');
    const assets = new Set(Array.from(html.matchAll(/(?:src|href)="(\/_next\/static\/[^"]+)"/g), match => match[1]));
    await Promise.all(Array.from(assets, path => cache.add(path)));
  }));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('sadhana-shell-') && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('message', event => {
  if (event.data?.type !== 'cache-assets') return;
  const paths = (event.data.paths || []).filter(path => typeof path === 'string' && path.startsWith('/_next/static/'));
  event.waitUntil(caches.open(CACHE).then(cache => Promise.allSettled(paths.map(path => cache.add(path)))));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (request.mode === 'navigate' && ['/', '/welcome'].includes(url.pathname)) {
    event.respondWith((async () => {
      const cache=await caches.open(CACHE);
      try {
        const response=await fetch(request);
        if (response.ok && compatible(await response.clone().text())) await cache.put(url.pathname,response.clone()).catch(()=>{});
        return response;
      } catch {
        return (await cache.match(url.pathname))||Response.error();
      }
    })());
  } else if (url.pathname.startsWith('/_next/static/') || SHELL.slice(2).includes(url.pathname)) {
    event.respondWith(caches.open(CACHE).then(async cache => {
      const cached = await cache.match(request);
      if (cached) return cached;
      const response = await fetch(request);
      if (response.ok) await cache.put(request, response.clone());
      return response;
    }));
  }
});
self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(async clients=>{
    const target=new URL('/#notifications',self.location.origin).href;
    const workspace=clients.find(client=>client.url.startsWith(self.location.origin+'/'));
    if(workspace) {await workspace.navigate(target);return workspace.focus();}
    return self.clients.openWindow(target);
  }));
});
