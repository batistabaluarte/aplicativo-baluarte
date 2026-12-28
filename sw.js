/* Aplicativo Batista Baluarte: copia leve guardada no celular.
   Sem internet, as telas do aplicativo continuam abrindo, os jogos
   Palavra do Dia, Chama do Espírito e Memória da Fé abrem a partir do aplicativo
   e o episodio da semana
   do PodCaminhar, depois de ouvido uma vez com internet, tambem toca
   sem internet. A comunidade e os outros sites continuam pedindo
   internet.

   Para publicar uma versao nova, troque o numero no nome do cache do
   aplicativo abaixo (por exemplo, de v4 para v5) e envie este arquivo
   junto do index.html. Ao abrir o aplicativo com internet, o celular
   baixa a versao nova, apaga a copia antiga e passa a usar a nova,
   sem a pessoa limpar nada. Ao atualizar um dos jogos,
   envie tambem o arquivo novo do jogo e troque o numero do
   cache do aplicativo, para a copia guardada receber a versao nova.

   Troca semanal do PodCaminhar: ao publicar o episodio novo, troque
   tambem o numero no nome do cache do podcast (por exemplo, de
   semana1 para semana2), junto da troca do cache do aplicativo.
   Na abertura seguinte com internet, o episodio antigo sai do celular
   sozinho e o novo entra na primeira escuta. Guarde somente o
   episodio atual: nunca some episodios na copia. */
"use strict";

const CACHE = "baluarte-app-v20-2026-12-28";
const CACHE_PODCAST = "baluarte-podcast-semana2-2026-12-23";
const EPISODIO = "podcaminhar-semana.mp3";

/* Somente os arquivos leves do proprio aplicativo, incluindo as
   paginas dos jogos Palavra do Dia e Chama do Espírito, arquivos
   unicos com a logo embutida. O audio do PodCaminhar nao entra nesta lista: ele so e
   guardado quando a pessoa toca para ouvir, para nao gastar dados
   de quem nao vai ouvir. Nenhum dado da comunidade entra aqui. */
const ARQUIVOS = [
  "./index.html",
  "./palavra-do-dia.html",
  "./chama-do-espirito.html",
  "./memoria-da-fe.html",
  "./memoria-icone-192.png",
  "./chama-icone-192.png",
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
        nomes
          .filter((nome) => nome !== CACHE && nome !== CACHE_PODCAST)
          .map((nome) => caches.delete(nome))
      ))
      .then(() => self.clients.claim())
  );
});

/* Resposta limpa do episodio, so com os cabecalhos que o tocador
   precisa. Cabecalhos velhos da rede, como codificacao ou tamanho
   de outro corpo, fazem o celular recusar o audio guardado. */
function respostaDoAudio(arquivo, faixa) {
  const total = arquivo.size;
  const cabecalhos = {
    "Content-Type": "audio/mpeg",
    "Accept-Ranges": "bytes"
  };
  if (!faixa) {
    cabecalhos["Content-Length"] = String(total);
    return new Response(arquivo, { status: 200, headers: cabecalhos });
  }
  const partes = /bytes=(\d*)-(\d*)/.exec(faixa);
  let inicio = partes && partes[1] ? parseInt(partes[1], 10) : 0;
  let fim = partes && partes[2] ? parseInt(partes[2], 10) : total - 1;
  if (partes && !partes[1] && partes[2]) {
    inicio = Math.max(total - parseInt(partes[2], 10), 0);
    fim = total - 1;
  }
  if (!partes || inicio > fim || inicio >= total) {
    return new Response(null, {
      status: 416,
      statusText: "Range Not Satisfiable",
      headers: { "Content-Range": "bytes */" + total }
    });
  }
  fim = Math.min(fim, total - 1);
  cabecalhos["Content-Range"] = "bytes " + inicio + "-" + fim + "/" + total;
  cabecalhos["Content-Length"] = String(fim - inicio + 1);
  return new Response(arquivo.slice(inicio, fim + 1, "audio/mpeg"), {
    status: 206,
    statusText: "Partial Content",
    headers: cabecalhos
  });
}

self.addEventListener("fetch", (evento) => {
  const pedido = evento.request;
  if (pedido.method !== "GET") return;

  const url = new URL(pedido.url);

  /* Outros sites sempre pela rede, nunca guardados: Supabase,
     Waze, Maps, os outros jogos, Jornal, radio, YouTube e demais.
     O Palavra do Dia fica neste mesmo endereco, por isso a copia
     guardada consegue abrir o jogo sem internet. */
  if (url.origin !== self.location.origin) return;

  const caminho = url.pathname;
  const nome = caminho.split("/").pop();

  /* Episodio da semana do PodCaminhar: se ja estiver guardado no
     celular, toca da copia, com ou sem internet. Se ainda nao
     estiver, baixa da rede e guarda para as proximas escutas.
     Somente o episodio atual fica guardado. */
  if (nome === EPISODIO) {
    const faixa = pedido.headers.get("range");
    evento.respondWith(
      caches.open(CACHE_PODCAST).then((cache) => {
        /* Baixa o episodio inteiro, sem pedaco, para guardar
           completo mesmo quando o tocador pede so uma parte.
           Guarda a copia limpa e espera terminar de guardar,
           para o celular nao encerrar no meio da gravacao. */
        const baixar = () =>
          fetch(new Request(url.href, { credentials: "same-origin" }))
            .then((resposta) => {
              if (!resposta || !resposta.ok) return resposta;
              return resposta.blob().then((arquivo) => {
                const guardar = cache.put(
                  "./" + EPISODIO,
                  respostaDoAudio(arquivo, null)
                ).catch(() => {});
                evento.waitUntil(guardar);
                return respostaDoAudio(arquivo, faixa);
              });
            });
        return cache.match("./" + EPISODIO).then((guardado) => {
          if (!guardado) return baixar();
          return guardado.blob().then((arquivo) =>
            arquivo && arquivo.size
              ? respostaDoAudio(arquivo, faixa)
              : baixar()
          );
        });
      })
    );
    return;
  }

  /* Qualquer outro audio nunca entra na copia guardada. */
  if (caminho.endsWith(".mp3")) return;

  /* Jogos Palavra do Dia, Chama do Espírito e Memória da Fé: rede primeiro, para a versao nova do jogo
     chegar assim que houver internet. Sem internet, abre a copia
     guardada. O progresso continua salvo no aparelho, como cada jogo ja faz. */
  if (nome === "palavra-do-dia.html" || nome === "chama-do-espirito.html" || nome === "memoria-da-fe.html") {
    evento.respondWith(
      fetch(pedido)
        .then((resposta) => {
          if (resposta && resposta.ok) {
            const copia = resposta.clone();
            caches.open(CACHE).then((cache) => cache.put("./" + nome, copia));
          }
          return resposta;
        })
        .catch(() => caches.match("./" + nome))
    );
    return;
  }

  /* Pagina do aplicativo: rede primeiro, para a versao nova chegar
     assim que houver internet. Sem internet, abre a copia guardada.
     Somente a pagina inicial entra aqui, para a pagina do jogo
     nunca sobrescrever a copia da pagina inicial. */
  if (caminho.endsWith("/") || caminho.endsWith("/index.html")) {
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
  const guardaveis = ["logo.png", "sede.jpg", "templo.jpg", "fachada.jpg",
    "icon-192.png", "icon-512.png", "chama-icone-192.png", "memoria-icone-192.png", "manifest.webmanifest"];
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

/* Notificacoes da igreja: chegam mesmo com o aplicativo fechado,
   para quem ativou em Avisos > Notificacoes. Ao tocar, abre o
   aplicativo direto na tela de avisos. */
self.addEventListener("push", (evento) => {
  let dados = {};
  try { dados = evento.data ? evento.data.json() : {}; } catch (e) {
    dados = { title: "Batista Baluarte", body: evento.data ? evento.data.text() : "" };
  }
  const titulo = dados.title || "Batista Baluarte";
  evento.waitUntil(
    self.registration.showNotification(titulo, {
      body: dados.body || "",
      icon: "icon-192.png",
      badge: "icon-192.png",
      tag: dados.tag || "baluarte-aviso",
      data: { url: dados.url || "./index.html#avisos" }
    })
  );
});

self.addEventListener("notificationclick", (evento) => {
  evento.notification.close();
  const destino = new URL(
    (evento.notification.data && evento.notification.data.url) || "./index.html#avisos",
    self.location.href
  ).href;
  evento.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((janelas) => {
      for (const janela of janelas) {
        if (janela.url.startsWith(self.location.origin) && "focus" in janela) {
          if ("navigate" in janela) janela.navigate(destino).catch(() => {});
          return janela.focus();
        }
      }
      return self.clients.openWindow(destino);
    })
  );
});
