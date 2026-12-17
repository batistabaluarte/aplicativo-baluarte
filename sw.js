/* Aplicativo Batista Baluarte: copia leve guardada no celular.
   Sem internet, as telas do aplicativo continuam abrindo.
   A comunidade e os outros sites continuam pedindo internet.

   Para publicar uma versao nova, troque o numero no nome do cache abaixo
   (por exemplo, de v1 para v2) e envie este arquivo junto do index.html.
   Ao abrir o aplicativo com internet, o celular baixa a versao nova,
   apaga a copia antiga e passa a usar a nova, sem a pessoa limpar nada. */
"use strict";

const CACHE = "baluarte-app-v1-2026-12-17";

/* Somente os arquivos leves do proprio aplicativo.
   O audio do PodCaminhar nao entra aqui: ele so baixa ao tocar.
   Nenhum dado da comunidade entra aqui. */
const ARQUIVOS = [
  "./index.html",
  "./logo.png",
  "./sede.jpg",
  "./templo.jpg",
  "./fachada.jpg",
  "./icon-192.png",
  "./icon-512.png",
  "./manifest.webmanifest"
];

self.addEventListener("install", (evento) => {
  evento.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(ARQUIVOS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (evento) => {
  evento.waitUntil(
    caches.keys()
      .then((nomes) => Promise.all(
        nomes.filter((nome) => nome !== CACHE).map((nome) => caches.delete(nome))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (evento) => {
  const pedido = evento.request;
  if (pedido.method !== "GET") return;

  const url = new URL(pedido.url);

  /* Outros sites sempre pela rede, nunca guardados:
     Supabase, Waze, Maps, jogos, Jornal, radio, YouTube e demais. */
  if (url.origin !== self.location.origin) return;

  /* Audio nunca entra na copia guardada. */
  if (url.pathname.endsWith(".mp3")) return;

  const caminho = url.pathname;

  /* Pagina do aplicativo: rede primeiro, para a versao nova chegar
     assim que houver internet. Sem internet, abre a copia guardada. */
  if (pedido.mode === "navigate" || caminho.endsWith("/") || caminho.endsWith("/index.html")) {
    evento.respondWith(
      fetch(pedido)
        .then((resposta) => {
          if (resposta && resposta.ok) {
            const copia = resposta.clone();
            caches.open(CACHE).then((cache) => cache.put("./index.html", copia));
          }
          return resposta;
        })
        .catch(() => caches.match("./index.html"))
    );
    return;
  }

  /* Fotos, logo, icones e manifest: abre a copia guardada na hora e
     busca a versao nova por tras, para a proxima abertura. */
  const nome = caminho.split("/").pop();
  const guardaveis = ["logo.png", "sede.jpg", "templo.jpg", "fachada.jpg",
    "icon-192.png", "icon-512.png", "manifest.webmanifest"];
  if (guardaveis.includes(nome)) {
    evento.respondWith(
      caches.match("./" + nome).then((guardada) => {
        const daRede = fetch(pedido)
          .then((resposta) => {
            if (resposta && resposta.ok) {
              const copia = resposta.clone();
              caches.open(CACHE).then((cache) => cache.put("./" + nome, copia));
            }
            return resposta;
          })
          .catch(() => guardada);
        return guardada || daRede;
      })
    );
  }

  /* Qualquer outro arquivo do proprio site, como o config.js,
     vai sempre pela rede, para nunca ficar desatualizado. */
});
