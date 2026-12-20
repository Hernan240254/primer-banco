const CACHE = "taller-9v-v12";
const ARCHIVOS = [
  "./",
  "./index.html",
  "./estilos.css?v=12",
  "./motor.js?v=12",
  "./contenido.js?v=12",
  "./dibujo.js?v=12",
  "./app.js?v=12",
  "./manifest.webmanifest",
  "./icono.svg",
];

self.addEventListener("install", (evento) => {
  evento.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ARCHIVOS)));
  self.skipWaiting();
});

self.addEventListener("activate", (evento) => {
  evento.waitUntil(
    caches.keys().then((claves) =>
      Promise.all(claves.filter((clave) => clave !== CACHE).map((clave) => caches.delete(clave))),
    ),
  );
  self.clients.claim();
});

self.addEventListener("fetch", (evento) => {
  evento.respondWith(
    fetch(evento.request)
      .then((respuesta) => {
        const copia = respuesta.clone();
        caches.open(CACHE).then((cache) => cache.put(evento.request, copia)).catch(() => {});
        return respuesta;
      })
      .catch(() => caches.match(evento.request)),
  );
});
