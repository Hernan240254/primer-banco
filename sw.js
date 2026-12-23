const CACHE = "taller-9v-v17";
const ARCHIVOS = [
  "./",
  "./index.html",
  "./estilos.css?v=17",
  "./publico.js?v=17",
  "./motor.js?v=17",
  "./contenido.js?v=17",
  "./dibujo.js?v=17",
  "./app.js?v=17",
  "./manifest.webmanifest",
  "./icono.svg",
  "./img/portada.jpg",
  "./img/estacion-01.jpg",
  "./img/estacion-02.jpg",
  "./img/estacion-03.jpg",
  "./img/estacion-04.jpg",
  "./img/estacion-05.jpg",
  "./img/estacion-06.jpg",
  "./img/estacion-07.jpg",
  "./img/estacion-08.jpg",
  "./img/estacion-09.jpg",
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
