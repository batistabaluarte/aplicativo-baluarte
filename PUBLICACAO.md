# Publicação do Aplicativo Batista Baluarte

Endereço final: https://aplicativo.batistabaluarte.com.br

O endereço batistabaluarte.com.br/aplicativo depende do site da igreja no Canva e não hospeda o aplicativo com comunidade. A rota certa é o subdomínio aplicativo.batistabaluarte.com.br, sem mexer no site atual. Depois, se quiser, o Canva ganha um botão Aplicativo apontando para esse endereço.

## Rota escolhida, sem custo

- Aplicativo (telas): GitHub Pages, conta batistabaluarte, repositório público novo, por exemplo aplicativo-baluarte. Gratuito, sem selo, HTTPS gratuito. Limites: site até 1 GB e cerca de 100 GB de banda por mês.
- Contas e postagens: Supabase, plano gratuito. Senhas guardadas pelo Supabase Auth com hash seguro. Limites gratuitos: banco de 500 MB, 50 mil usuários ativos por mês, 5 GB de transferência, 2 projetos ativos, sem backup automático. Atenção: projeto gratuito pausa após cerca de 1 semana sem atividade e precisa ser reativado no painel. Com uso semanal da igreja, a tendência é não pausar. E-mails automáticos do plano gratuito são limitados, por isso a confirmação de e-mail deve ficar desligada no cadastro.

## Passos que dependem de login com aprovação do Junio

1. Supabase: criar conta gratuita com batistabaluarte@gmail.com, criar projeto, abrir SQL Editor, colar o conteúdo de schema.sql e executar. Em Authentication, desligar Confirm email. Copiar Project URL e anon public key para config.js.
2. GitHub: criar repositório público aplicativo-baluarte na conta batistabaluarte e subir todos os arquivos desta pasta, incluindo CNAME e .nojekyll. Em Settings, Pages: Deploy from a branch, main, /(root). Custom domain: aplicativo.batistabaluarte.com.br. Salvar antes de mexer no DNS.
3. Umbler, conta batistabaluarte@gmail.com: no DNS de batistabaluarte.com.br, adicionar somente um registro novo: CNAME, nome aplicativo, valor batistabaluarte.github.io, TTL 1 hora. Não alterar nenhum registro existente do site da igreja, do e-mail ou de outros serviços.
4. Voltar ao GitHub Pages, aguardar a checagem de DNS e marcar Enforce HTTPS.
5. Abrir https://aplicativo.batistabaluarte.com.br como visitante, conferir HTTPS sem aviso e nenhum selo ou nome de plataforma.
6. Junio cria a primeira conta no aplicativo público. A primeira conta vira administradora e libera a área Administração para configurar a Rádio Baluarte e o link do YouTube. Só divulgar para os membros depois disso.
7. Teste com duas contas em aparelhos ou sessões separadas: conta A posta no mural, conta B vê, curte e comenta; conta A publica pedido de oração, conta B toca em Estou orando; conferir aniversariantes do mês e que visitante sem login não vê a comunidade.

## Arquivos

- index.html: aplicativo completo, telas e comunidade.
- config.js: endereço e chave pública do Supabase, preencher no passo 1.
- schema.sql: tabelas, regras de acesso e primeira conta administradora.
- CNAME e .nojekyll: publicação no GitHub Pages no subdomínio da igreja.
- logo.png, icon-192.png, icon-512.png: logo original e ícones de tela inicial.
- fachada.jpg, templo.jpg: fotos reais da igreja.
- podcaminhar-semana.mp3: episódio da semana do PodCaminhar, o único liberado. Os demais episódios não entram no pacote público.
