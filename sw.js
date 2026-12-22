// Kith moved to ../motes/. This clears Kith's old offline copy and then retires itself.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('kith')).map(k => caches.delete(k)))).then(() => self.registration.unregister())); });
