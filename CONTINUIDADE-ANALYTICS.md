# Continuidade — auditoria GA4, Meta Pixel e CSP

**Atualizado em:** 28/11/2026  
**Repositório:** `BrunoPogianMallta/pagina-piloto-mama-sara`  
**Branch analisada:** `main`

## Identificadores

- GA4: `G-K12JZ0CMZP`
- Fluxo GA4: `16436177560`
- Meta Pixel: `928346779861349`

## Objetivo

Diagnosticar a inicialização do GA4 e Meta Pixel após consentimento, investigar bloqueios CSP e evitar liberar origens externas sem comprovação de necessidade.

## Arquivos inspecionados

- `index.html`
- `js/consent.js`
- `js/analytics.js`
- `js/main.js`
- `js/boot.js`
- `_headers`
- `politicas.html`
- `README.md`
- `CHANGELOG.md`

## Fluxo de consentimento confirmado no código

### `js/consent.js`

- Guarda a escolha em `localStorage`, chave `mamasara_consent_v1`.
- Categorias opcionais: `analytics` e `marketing`.
- “Aceitar todos” salva ambas como `true`.
- Dispara `ms:consent-change` com o estado atualizado.
- Expõe `window.MSConsent.get()`.

### `js/analytics.js`

- Registra listener de `ms:consent-change`.
- Também lê `window.MSConsent.get()` durante a inicialização.
- GA4 é inicializado apenas com `consent.analytics === true`.
- Meta Pixel é inicializado apenas com `consent.marketing === true`.
- O GA4 usa fila `dataLayer`/função `gtag`; o Pixel usa fila `fbq`.
- O código marca `gaLoaded`/`pixelLoaded` antes de confirmar que o script remoto terminou de carregar. Se o script remoto falhar, não há tentativa automática de carregamento novamente nessa página.

### `index.html`

Os scripts são carregados com `defer`, nesta ordem:

1. `js/consent.js`
2. `js/analytics.js?v=20261128-analytics-cache-fix`
3. `js/main.js?v=20261128-fix-selector`

O script de consentimento cria o estado antes da execução do analytics; o analytics consulta o estado atual ao iniciar. A sequência não apresenta, por si só, uma corrida de inicialização.

### `js/main.js`

- Eventos analíticos são enviados a `gtag('event', ...)` somente se Analytics estiver autorizado.
- Eventos de marketing são mapeados para `fbq('track', ...)` somente se Marketing estiver autorizado.
- Mapeamento Meta: `order_open → ViewContent`, `order_submit_pix → Lead`, `checkout_card → InitiateCheckout`, `whatsapp_click → Contact`.
- Não há chamadas explícitas aos endpoints `a.run.app` ou `ecs.us-east-1.on.aws` nesse arquivo.

## CSP atual

Em `_headers`:

```text
Content-Security-Policy:
  default-src 'self';
  base-uri 'self';
  object-src 'none';
  frame-ancestors 'none';
  form-action 'self' https://www.facebook.com;
  frame-src https://www.facebook.com;
  img-src 'self' https://www.facebook.com;
  font-src 'self';
  style-src 'self';
  script-src 'self' https://www.googletagmanager.com https://connect.facebook.net;
  connect-src 'self' https://www.google-analytics.com https://region1.google-analytics.com https://www.facebook.com https://connect.facebook.net;
  manifest-src 'self';
  upgrade-insecure-requests
```

## Evidências reportadas pelo usuário em 28/11/2026

### Meta Pixel PageView

Teste feito com Preserve log desmarcado, Disable cache marcado, Network limpo e uma única recarga:

- Uma requisição `tr` observada.
- `id=928346779861349`
- `ev=PageView`
- `dl=https://janaluzastrologia.com.br/`

Conclusão: não foi observada duplicidade do PageView nesse carregamento.

### Estado JavaScript

O Console retornou:

- `gtag: 'function'`
- `fbq: 'function'`
- `dataLayerTipo: 'array'`
- `dataLayer: Array(6)`
- `consentimento: {…}`

A presença de `gtag` e `fbq` não comprova, isoladamente, que os scripts remotos terminaram de carregar: ambas as funções são filas criadas pelo código local.

### Bloqueios CSP

O navegador reportou bloqueio de chamadas para:

- `https://mpc2-prod-29-is5qnl632q-uc.a.run.app/events?cee=no`
- `https://mm-b87d1f4….ecs.us-east-1.on.aws/events?cee=no`

Essas origens não constam em `connect-src`. A busca nos arquivos do site não encontrou referências diretas a esses hosts.

A origem do Console aponta para código remoto associado ao Meta Pixel (`928346779861349?v=2...`, linha 159), não para um arquivo local da landing page. Pesquisas públicas encontraram padrões semelhantes de `mpc*-prod-*.a.run.app/events` e `*.ecs.us-east-1.on.aws/events` em outros sites, em contextos de scripts auxiliares de mensuração e parâmetros CAPI. Isso torna provável que sejam chamadas auxiliares de código remoto do ecossistema de mensuração, mas não identifica conclusivamente o operador de cada endpoint.

**Decisão:** não adicionar esses hosts à CSP sem identificar o serviço, sua finalidade e a necessidade funcional. Os bloqueios não provam falha do PageView principal do Pixel.

### Google Tag Manager beacon

Foi reportado bloqueio de imagem para:

`https://www.googletagmanager.com/a?v=3&t=l&pid=...`

A política atual não permite `www.googletagmanager.com` em `img-src`. O padrão `/a?v=3&t=l` aparece publicamente como beacon auxiliar de telemetria/tag do Google. Não é o endpoint padrão de coleta de eventos GA4 (`/g/collect`).

**Decisão:** não ampliar `img-src` apenas para eliminar esse aviso sem demonstrar impacto funcional. O carregamento de `gtag.js` já está permitido em `script-src`.

### Coleta GA4

O usuário já compartilhou anteriormente uma URL de requisição no formato:

`https://www.google-analytics.com/g/collect?v=2&tid=G-K12JZ0CMZP`

Ela corresponde ao endpoint de coleta GA4 e ao Measurement ID configurado. Isso é evidência de que uma requisição de coleta foi gerada. Para comprovar entrega bem-sucedida, é necessário confirmar status/resposta da requisição ou evento no Tempo real/DebugView do GA4.

A ausência de `gtag/js` em uma captura anterior não basta para concluir falha: a coleta deve ser avaliada pela requisição `g/collect` e pelo estado de consentimento correspondente.

## Conclusões atuais

1. A sequência local de consentimento e inicialização não apresenta falha evidente no código inspecionado.
2. `gtag`/`fbq` são filas locais; não comprovam carregamento remoto.
3. O Meta Pixel gerou um PageView único no teste reportado.
4. Os endpoints auxiliares de eventos estão bloqueados pela CSP, mas não há evidência de que sejam necessários ao PageView principal.
5. O beacon `googletagmanager.com/a?v=3&t=l` é distinto da coleta GA4 `google-analytics.com/g/collect`.
6. Não foi feita alteração em `analytics.js`, `consent.js` ou `_headers` nesta investigação.

## Próximas ações

1. Confirmar no Network se `gtag.js?id=G-K12JZ0CMZP` termina com status de sucesso após consentimento Analytics.
2. Confirmar a requisição `google-analytics.com/g/collect` e o parâmetro `tid=G-K12JZ0CMZP`, verificando status/resposta.
3. Confirmar no GA4 Tempo real ou DebugView a chegada do evento `page_view`.
4. Para Meta, preservar a CSP atual enquanto os endpoints auxiliares não forem identificados de forma conclusiva.
5. Se for necessário rastrear a origem dos endpoints auxiliares com precisão, consultar no DevTools a coluna Initiator e a cadeia completa do request; o código local pesquisado não contém esses domínios.
6. Não alterar a CSP para incluir hosts dinâmicos de terceiros apenas para silenciar mensagens do Console.

## Referências públicas consultadas

- Exemplo público de `mpc2-prod-*.a.run.app/events`: https://pulsedive.com/ioc-url/76701602/https_mpc2_prod_29_is5qnl632q_uc_a_run_app_events
- Exemplo de `meta-capi-param-builder-clientjs` e endpoints auxiliares `ecs.us-east-1.on.aws`: https://whogetsmydata.com/website/enterslice.com
- Exemplo de `mpc2-prod-*.a.run.app/events` em outro site: https://whogetsmydata.com/scan/135382
- Exemplos de beacon `googletagmanager.com/a?v=3&t=l`: https://whogetsmydata.com/scan/206705 e https://whogetsmydata.com/website/keter.com

**Nota:** referências públicas de terceiros são indícios comparativos, não documentação oficial nem prova da origem exata das chamadas observadas nesta página.


## Atualização — 28/11/2026: investigação dos bloqueios CSP de endpoints auxiliares

### Evidência nova do Console

O navegador reportou que o script remoto identificado como `928346779861349?v=2…`, linha 159, tentou executar `fetch` para:

- `https://mpc2-prod-29-is5qnl632q-uc.a.run.app/events?cee=no`
- `https://mm-b87d1f4….ecs.us-east-1.on.aws/events?cee=no`

Ambas as chamadas foram bloqueadas pela diretiva `connect-src` atual. O texto do Console indica que o iniciador está associado ao código remoto do Pixel/Signals, e não a uma chamada explícita de `js/analytics.js` ou `js/main.js`.

### Reavaliação da atribuição dos destinos

- O primeiro host está sob `a.run.app`, infraestrutura Google Cloud Run. Isso identifica a infraestrutura de hospedagem, não o operador ou a finalidade exata do endpoint.
- O segundo host está sob `ecs.us-east-1.on.aws`, infraestrutura AWS. O nome do host, isoladamente, não identifica o operador nem a finalidade.
- Há registros públicos de endpoints `mpc*-prod-*.a.run.app/events?cee=no` e `*.ecs.us-east-1.on.aws/events?cee=no` em outros sites. São evidências comparativas de ocorrência, não documentação oficial que permita atribuir com certeza esses endpoints à Meta ou a um fornecedor específico.
- A origem do script remoto aponta para o ecossistema de configuração/sinais do Pixel. Isso não prova que os destinos sejam infraestrutura própria da Meta.

### Decisão técnica

**Manter a CSP sem esses destinos por enquanto.**

Não adicionar `*.ecs.us-east-1.on.aws` nem um curinga amplo para `a.run.app` em `connect-src`: isso autorizaria conexões a uma classe ampla de hosts externos não identificados.

Os avisos indicam que essas chamadas auxiliares foram bloqueadas. Eles não demonstram, por si só, falha do evento principal `PageView`, que já foi observado anteriormente em `facebook.com/tr/` com o Pixel ID correto e sem duplicidade no teste de um carregamento.

### O que falta para eliminar os avisos sem ampliar a CSP

1. Identificar no Meta Events Manager/Configurações do Pixel se há algum recurso remoto de configuração automática, mensuração ou integração habilitado que esteja gerando essas chamadas.
2. Se houver configuração documentada para desativar especificamente esse recurso, testar a desativação mantendo o Pixel e o PageView principal ativos.
3. Repetir o teste com Network limpo e verificar se `facebook.com/tr/?id=928346779861349&ev=PageView` continua ocorrendo uma única vez.
4. Se não houver opção documentada de desativação, decidir conscientemente entre manter os bloqueios (avisos esperados de CSP) ou autorizar somente os destinos exatos após identificação e aprovação de privacidade. Não usar curingas.

### Estado da alteração

- Nenhuma mudança em `_headers`, `js/analytics.js` ou `js/consent.js` foi feita por causa desses avisos.
- A CSP permanece restritiva.
- O diagnóstico não deve ser descrito como falha do PageView principal.
- A origem e a finalidade final dos dois endpoints permanecem não confirmadas.


## Atualização — 28/11/2026: liberação controlada de endpoint auxiliar do Pixel

A cliente possui o Pixel criado em sua própria conta e foi considerada viável a autorização de chamadas auxiliares de mensuração associadas à integração.

### Alteração aplicada em `_headers`

Foi acrescentada à diretiva `connect-src` somente a origem exata:

`https://mpc2-prod-29-is5qnl632q-uc.a.run.app`

Nenhum curinga de Google Cloud Run ou AWS foi adicionado. As demais diretivas da CSP foram preservadas.

### Endpoint AWS ainda pendente

O registro do Console recebido exibe o segundo host truncado como:

`mm-b87d1f4….ecs.us-east-1.on.aws`

Como o hostname completo não está disponível, ele não foi incluído na CSP. Não substituir por `*.ecs.us-east-1.on.aws`: isso ampliaria a autorização para hosts não identificados.

**Próximo passo:** obter no DevTools > Network > requisição bloqueada > Headers o hostname completo da URL do segundo endpoint. Após confirmar o host exato, avaliar sua inclusão individual em `connect-src`.

### Validação pendente após deploy

1. Aguardar o deploy da alteração em `_headers`.
2. Recarregar o site com DevTools aberto e conferir a CSP efetivamente recebida na resposta do documento.
3. Verificar se a chamada ao host Cloud Run deixou de ser bloqueada.
4. Verificar se o PageView `facebook.com/tr/` continua sendo enviado uma única vez.
5. Capturar o hostname completo do endpoint AWS e confirmar se continua bloqueado.

### Commit

- `f5f64e757c0743df48ffb667dfe60bf415ba70e7` — `fix: permitir endpoint exato de mensuração do Pixel na CSP`

**Estado:** primeira origem liberada de forma restrita; segunda origem pendente de identificação completa; validação em produção ainda não realizada.


## Atualização — 28/11/2026: integração GA4 + Meta Pixel, correções aplicadas

O objetivo operacional foi reafirmado: manter GA4 e Meta Pixel funcionando, respeitando o consentimento de Analytics e Marketing configurado no site.

### Alterações aplicadas na branch `main`

#### 1. CSP em `_headers`

- Mantida a origem Cloud Run exata: `https://mpc2-prod-29-is5qnl632q-uc.a.run.app`.
- Adicionada a origem com wildcard restrito ao namespace regional de endpoints ECS observado: `https://*.ecs.us-east-1.on.aws`. Não foi liberado `*.on.aws` globalmente.
- Adicionados `https://connect.facebook.net` e `https://www.googletagmanager.com` a `img-src`, para permitir os beacons auxiliares que haviam gerado avisos CSP.
- As outras diretivas da política foram preservadas.

**Observação de segurança:** o wildcard ECS autoriza subdomínios sob `ecs.us-east-1.on.aws` nessa região. Foi adotado como concessão delimitada para viabilizar a integração solicitada; não equivale a liberar todos os domínios AWS.

#### 2. Robustez de carregamento em `js/analytics.js`

- Separado o estado de configuração/fila do estado real de carregamento do script remoto GA4.
- GA4 configura `gtag` e `config` uma única vez; o carregamento remoto passa a ter estados `idle/loading/loaded/failed`.
- Se o download de `gtag.js` falhar, o estado permite nova tentativa em uma próxima mudança de consentimento, sem repetir `gtag('config')`.
- Meta Pixel mantém `init` e `PageView` únicos; em falha de download do script, permite nova tentativa sem repetir esses comandos.
- A revogação e concessão de consentimento continuam sendo enviadas às respectivas filas.

#### 3. Cache em `index.html`

- Atualizada a versão da URL do script para `js/analytics.js?v=20261128-analytics-retry-v2`, evitando reutilização da versão antiga em cache.

### Commits desta etapa

- `7d263acd9727998b9f5c236c6d5c77e16525f5fa` — retry seguro dos scripts GA4 e Meta Pixel.
- `ab82f4bd7d5f1afef126bf626222ef8e0bbffb16` — CSP para endpoints auxiliares e beacons.
- `ae34cb3a5c7b4df6f4f97ac23858652e02599505` — invalidação do cache do analytics.js.

### Validação pendente em produção

As alterações foram gravadas no GitHub; ainda não há confirmação de que o deploy de produção terminou nem evidência de teste pós-deploy. Após o deploy, validar em janela anônima:

1. Abrir DevTools > Network, marcar Disable cache e limpar a lista.
2. Apagar a preferência antiga somente para o teste com `localStorage.removeItem('mamasara_consent_v1')` e recarregar.
3. Aceitar Analytics e Marketing.
4. Confirmar `gtag/js?id=G-K12JZ0CMZP` com resposta de sucesso.
5. Confirmar `google-analytics.com/g/collect` com `tid=G-K12JZ0CMZP` e evento `page_view`.
6. Confirmar `connect.facebook.net/en_US/fbevents.js` com resposta de sucesso.
7. Confirmar uma única chamada `facebook.com/tr/` com `id=928346779861349` e `ev=PageView`.
8. Verificar se os dois endpoints auxiliares deixaram de ser bloqueados por CSP.
9. Confirmar evento `page_view` no GA4 Tempo real/DebugView.

Se os endpoints auxiliares responderem com erro HTTP da aplicação, isso já não será bloqueio CSP; registrar status e resposta para diagnóstico separado.

**Status:** código e política atualizados; funcionamento ponta a ponta ainda depende do deploy e dos testes reais de Network/GA4.


## Complemento — 28/11/2026: ordem de consentimento e CSP do GA4

Durante a revisão adicional do código, foram identificados dois ajustes de sequência:

- GA4: o estado `analytics_storage: granted` agora é enfileirado depois do default denied e antes de `gtag('config')`. Assim, o `page_view` automático não é configurado antes da atualização de consentimento.
- Meta Pixel: `fbq('consent', 'grant')` agora é enfileirado antes de `fbq('init')` e `fbq('track', 'PageView')`.

A CSP também foi complementada seguindo a orientação oficial do Google para GA4: domínios de coleta Google Analytics/Analytics e Google Tag Manager nas diretivas `connect-src` e `img-src`, além de origem de script do Google Tag Manager. Os hosts já liberados para Meta e o endpoint regional AWS/Cloud Run foram preservados.

### Commits complementares
- `bae6dee13ad9366ac9f19a1fd561123c24b85d47` — CSP alinhada aos endpoints documentados para GA4.
- `80ef5b7a3c0f314a82700814030564464f82277f` — nova versão de cache do analytics.js: `20261128-consent-order-v3`.
- `cd2b7013d4fb90287bc657ee5456a2e5e92cf174` — ordem de consentimento antes dos eventos iniciais.

Referência técnica: documentação oficial Google para CSP e Google Analytics 4: https://developers.google.com/tag-platform/security/guides/csp?hl=pt-BR

### Situação
Os arquivos do repositório foram atualizados. Não foi possível verificar a resposta HTTP/headers do domínio de produção por esta sessão; portanto deploy, ausência de bloqueios CSP e recepção no GA4/Meta continuam aguardando teste real em produção.


### Ajuste final da fila do Pixel — 28/11/2026

- Mantido `fbq.loaded = true` no stub de fila, conforme o snippet padrão do Meta Pixel; esse sinal indica que a função de fila está pronta, não que o download remoto terminou.
- A URL do script foi versionada como `analytics.js?v=20261128-consent-order-v4` para evitar cache da versão anterior.
- Commit do ajuste de fila: `167617d3cfc6d89003e48c3075a7fe8bcfa161ad`.
- Commit de cache: `969fa7750c9b68251a7b07d34389d1f9da559a02`.

A validação ponta a ponta continua pendente de deploy e de evidências do navegador e dos painéis GA4/Meta.


## Atualização — 28/11/2026: evidência de carregamento e divergência entre produção e repositório

### Resultado informado pelo usuário no DevTools

Após o consentimento, foram observadas as seguintes entradas no Network:

- `gtag/js?id=G-K12JZ0CMZP`: três entradas, todas com HTTP 200; uma transferência de 184 kB e duas entradas em disk cache.
- `fbevents.js`: três entradas, todas com HTTP 200; uma transferência de 99,0 kB e duas entradas em disk cache.
- `facebook.com/tr/`: três entradas listadas; duas com HTTP 200 e uma ainda como Pending no momento da captura.
- Estado do Console: `gtag: 'function'`, `fbq: 'function'`, `dataLayer: true`, `pixelQueue: 0`. O objeto de consentimento foi retornado, mas seus valores não foram expandidos no trecho compartilhado.

### Interpretação

- HTTP 200 confirma que as respostas dos arquivos de script foram bem-sucedidas.
- As entradas em disk cache não significam, isoladamente, que três PageViews ou três eventos GA4 foram enviados.
- A existência de três linhas `facebook.com/tr/` exige conferir os parâmetros `ev`, `id`, `dl` e o status final de cada requisição. A terceira linha Pending pode ser apenas uma requisição ainda aberta no instante da captura.
- `pixelQueue: 0` não é prova de sucesso nem de falha do Pixel: a fila pode já ter sido processada, e a propriedade da fila não substitui a inspeção da requisição de evento.
- O resultado compartilhado ainda não inclui a requisição `google-analytics.com/g/collect`, portanto não comprova o envio de `page_view` ao GA4.

### Divergência crítica identificada ao inspecionar a branch main

O `index.html` atualmente salvo em `main` contém uma única referência local ao analytics:

```html
<script src="js/consent.js" defer></script>
<script src="js/analytics.js?v=20261128-consent-order-v4" defer></script>
```

Entretanto, o Network informado pelo usuário mostra o iniciador:

`analytics.js?v=20261128-analytics-retry-v2`

Isso indica que o navegador recebeu uma versão anterior do HTML/script ou que a publicação ainda não incorporou os commits mais recentes. Não é possível concluir apenas com essa captura se a causa é deploy pendente, cache de HTML/CDN ou uma publicação servida de outra origem.

O repositório foi consultado na branch `main`; o arquivo atual `index.html` tem blob SHA `e81d8d09d4bd4b164d6701862371b12734b859f2`, e `js/analytics.js` tem blob SHA `cbc49136fee2bf9d9591a41a43fbea3785947e4e`. O script atual possui somente uma referência local no HTML. O carregador GA4 usa `loadRemoteScript`; o Pixel usa o snippet que injeta `fbevents.js` e possui um caminho de retry separado quando o carregamento falha.

### Próximas verificações — não alterar o código ainda

1. Abrir o domínio em janela anônima, com DevTools > Network, Disable cache marcado e Preserve log desmarcado.
2. Limpar a lista, navegar uma única vez para a página e verificar no documento principal (tipo Doc) o HTML efetivamente recebido e a versão do `analytics.js` referenciada.
3. Se ainda aparecer `analytics-retry-v2`, verificar cache/CDN ou publicação: o HTML de produção não está refletindo o `index.html` atual de `main`.
4. Quando aparecer `consent-order-v4`, filtrar `collect` e confirmar o evento GA4, com `tid=G-K12JZ0CMZP`, `en=page_view` e status final.
5. Filtrar `facebook.com/tr` e abrir individualmente cada linha para comparar `id=928346779861349`, `ev=PageView`, URL da página e status final. Determinar se as três linhas representam eventos distintos, repetição de PageView ou requisições de outra navegação.
6. Confirmar no GA4 Tempo real/DebugView a chegada do `page_view`.

**Estado:** os arquivos remotos do GA4 e Meta Pixel carregaram com HTTP 200 na captura do usuário. A coleta GA4 ainda não foi comprovada nesta captura; a quantidade de chamadas do Pixel ainda precisa ser discriminada; e há uma divergência entre a versão de analytics referenciada no Network (`retry-v2`) e a versão atual do repositório (`consent-order-v4`). Nenhuma alteração de código foi feita nesta etapa.


## Complemento — 28/11/2026: publicação ainda servindo retry-v2

O usuário confirmou que o HTML de produção (Response do documento principal) contém:

```
v = 20261128-analytics-retry-v2
```

A versão esperada no `index.html` de `main` é `20261128-consent-order-v4`.

### Inspeção do repositório

- A branch `main` contém o HTML com a referência `consent-order-v4`.
- O diretório raiz é um site estático (HTML, CSS, JS), com `_headers` e `_redirects`.
- Não foi encontrado diretório `.github/workflows` nem arquivo de workflow de deploy no diretório raiz.
- O README não documenta o provedor nem o procedimento de publicação.
- A consulta à página de configurações de GitHub Pages não foi autorizada/resolvida pelo conector; portanto, não foi possível confirmar por essa via o provedor, a branch/pasta de origem ou o status do deploy.
- O compare da branch `main` com o commit `969fa7750c9b68251a7b07d34389d1f9da559a02` mostrou somente dois commits à frente, ambos de documentação; a alteração do HTML para `consent-order-v4` já estava incluída no commit-base informado.

### Diagnóstico

A discrepância está entre o conteúdo publicado e o conteúdo atual de `main`. Isso é compatível com deploy não executado/concluído ou com publicação/cache servindo uma versão anterior. Ainda não há evidência suficiente para atribuir a causa a um provedor específico nem para afirmar que seja apenas cache do navegador.

Não foi feita nova alteração em `index.html`, `js/analytics.js` ou `_headers`: trocar novamente a query string no GitHub não corrigiria um deploy que não publica a branch atual.

### Próximo passo operacional

Identificar o mecanismo que publica o domínio. Conferir no painel do provedor conectado ao domínio qual repositório, branch e diretório de publicação estão configurados e qual foi o último deploy concluído. O deploy precisa publicar a raiz da branch `main` contendo o `index.html` atual. Depois, validar novamente o Response do documento principal e confirmar `analytics.js?v=20261128-consent-order-v4`.

**Estado:** divergência de publicação confirmada pelo usuário; branch `main` contém a versão esperada; provedor e deploy efetivo ainda não identificados nesta sessão. A validação GA4/Meta segue pendente até a versão atual estar servida em produção.


## Complemento — 28/11/2026: provedor de hospedagem identificado (Netlify)

O usuário confirmou que o site está hospedado na **Netlify**.

### Inspeção adicional do repositório

Foram consultados os seguintes caminhos na branch `main`:

- `netlify.toml`: não encontrado (HTTP 404).
- `.netlify/state.json`: não encontrado (HTTP 404).
- `CNAME`: não encontrado (HTTP 404).
- `.gitignore`: não encontrado (HTTP 404).
- `.vscode/settings.json`: contém somente configuração da porta do Live Server local.
- `_redirects` e `_headers`: presentes, com regras e cabeçalhos compatíveis com hospedagem estática; sua presença, isoladamente, não identifica a configuração do deploy.
- `README.md`: não informa site Netlify, branch de produção, diretório de publicação ou comando de build.

A ausência de `netlify.toml` e de `.netlify/state.json` não impede deploy contínuo configurado diretamente no painel da Netlify. O repositório não contém evidência suficiente para descobrir qual site Netlify está conectado, qual branch publica em produção ou qual foi o último deploy.

### Diagnóstico atualizado

A divergência permanece: o HTML de produção observado pelo usuário referencia `analytics-retry-v2`, enquanto o `index.html` de `main` referencia `consent-order-v4`. Com o provedor agora identificado, a hipótese operacional prioritária é conferir o vínculo Git e o histórico de deploy na Netlify. Ainda não há evidência para afirmar que o deploy falhou, que a branch configurada está errada ou que o problema é somente cache.

Não foi encontrado conector Netlify disponível nesta sessão; portanto, não foi possível consultar ou disparar deploy pelo painel. Nenhum arquivo de tracking foi alterado nesta etapa.

### Próximas ações no painel Netlify

1. Abrir o projeto correspondente ao domínio `janaluzastrologia.com.br` no painel Netlify.
2. Em **Project configuration / Build & deploy / Continuous deployment**, conferir o repositório conectado e a **Production branch**. O esperado é `BrunoPogianMallta/pagina-piloto-mama-sara`, branch `main`.
3. Conferir **Base directory**, **Package directory** (se exibido) e **Publish directory**. Para este repositório estático, sem etapa de build identificada no README, a publicação esperada é a raiz do repositório; não presumir isso sem conferir o painel.
4. Em **Deploys**, abrir o deploy de produção mais recente e verificar commit publicado, branch, horário e logs. Comparar o commit publicado com o HEAD atual de `main`.
5. Se o deploy estiver associado à branch correta, mas o commit publicado for antigo, acionar **Trigger deploy → Deploy site** (sem limpar cache inicialmente) e aguardar o estado **Published**.
6. Depois da publicação, abrir o site com DevTools > Network > Disable cache, recarregar e inspecionar o Response do documento principal. A referência esperada é `js/analytics.js?v=20261128-consent-order-v4`.
7. Somente depois de confirmar o HTML atualizado, retomar os testes de `g/collect`, `facebook.com/tr/` e GA4 Tempo real/DebugView.

Se o painel mostrar branch, diretório ou commit diferentes, corrigir a configuração de publicação antes de mexer novamente no código. Não fazer novo bump de versão nem alterar a CSP apenas para tentar contornar uma publicação desatualizada.

**Estado:** provedor confirmado como Netlify; arquivos de configuração locais específicos da Netlify não foram encontrados; vínculo Git, branch de produção, diretório publicado e último commit implantado continuam pendentes de conferência no painel. Nenhum deploy foi acionado por esta sessão.


---

# Atualização — 28/11/2026: diagnóstico consolidado e handoff para resolução definitiva

## Resumo executivo para a próxima IA

O objetivo é concluir a validação de produção do GA4 e do Meta Pixel, corrigir a divergência entre o código publicado na Netlify e a branch `main`, e entregar uma integração estável, sem duplicidade e respeitando o consentimento do visitante.

**Não tratar a integração como totalmente validada ainda.** Existem evidências reais de que ambos os sistemas já enviaram eventos, mas ainda falta comprovar que a versão atual do código está publicada e que os fluxos completos de consentimento funcionam nessa versão.

### Identificadores fixos

- Site: https://janaluzastrologia.com.br/
- Repositório: https://github.com/BrunoPogianMallta/pagina-piloto-mama-sara
- Branch esperada: `main`
- Hospedagem: Netlify
- GA4 Measurement ID: `G-K12JZ0CMZP`
- GA4 stream ID: `16436177560`
- Meta Pixel ID: `928346779861349`
- Chave local de consentimento: `mamasara_consent_v1`

## Estado real, separado por nível de evidência

| Área | Evidência disponível | Estado |
|---|---|---|
| Meta Pixel | `fbevents.js` HTTP 200 e chamada `facebook.com/tr/` com `id=928346779861349`, `ev=PageView`, HTTP 200 | Evento enviado em teste |
| Duplicidade do Pixel | Em teste isolado, Network limpo e uma recarga, foi observada uma única chamada `tr` PageView | Sem duplicidade naquele teste; não generalizar para todos os fluxos |
| GA4 | Requisição `google-analytics.com/g/collect` com `tid=G-K12JZ0CMZP`, evento `page_view`, resposta HTTP 204 reportada em teste anterior | Coleta já observada |
| Scripts GA4/Meta | `gtag/js?id=G-K12JZ0CMZP` e `fbevents.js` retornaram HTTP 200 em captura posterior | Downloads confirmados naquela captura |
| GA4 após consentimento na versão publicada atual | Ainda falta repetir e registrar Network + Tempo real/DebugView após confirmar o deploy correto | Pendente |
| Recusa e revogação | Implementação condiciona os scripts às permissões; faltam testes ponta a ponta em produção | Pendente |
| Produção x GitHub | Referências e tamanhos de arquivos divergem | Divergência confirmada |
| Deploy Netlify | Provedor confirmado; log indica publicação estática da raiz, mas não contém SHA do commit implantado | Commit efetivo pendente |

**Interpretação:** não afirmar que Pixel ou Analytics estão quebrados. Também não afirmar que estão 100% aprovados. A conclusão precisa distinguir: script baixado, evento gerado, evento recebido pela plataforma e comportamento correto diante do consentimento.

## Divergência de publicação — evidências mais recentes

### GitHub `main`

Consulta ao repositório retornou:

- `index.html`: blob SHA `e81d8d09d4bd4b164d6701862371b12734b859f2`; tamanho informado pela API na consulta anterior: 37.649 bytes/caracteres aproximados (a listagem posterior da API indicou 38.071 bytes; não usar esses tamanhos como hash nem como prova isolada).
- Referência esperada no HTML: `js/analytics.js?v=20261128-consent-order-v4`.
- `js/analytics.js`: blob SHA `cbc49136fee2bf9d9591a41a43fbea3785947e4e`; conteúdo com aproximadamente 4.315 caracteres.
- A implementação do GitHub separa configuração/fila local do estado de download remoto e possui lógica de retry para falha de carregamento.

### Produção Netlify

O usuário executou verificações no Console do próprio site:

- Documento principal: HTTP 200.
- URL: `https://janaluzastrologia.com.br/`.
- Cabeçalho `server: Netlify`.
- `cache-status: "Netlify Edge"; fwd=stale; fwd-status=200; stored`.
- `x-nf-request-id: 01M8HYXY5F73KNESSY3AW2R1YG`.
- HTML servido referencia `js/analytics.js?v=20261128-analytics-retry-v2`, enquanto o GitHub `main` referencia `consent-order-v4`.
- Arquivo de produção `/js/analytics.js`: HTTP 200, aproximadamente 3.891 caracteres.
- Arquivo do GitHub: aproximadamente 4.315 caracteres.
- O conteúdo servido em produção contém o GA4 ID correto, mas não contém a string `analytics-retry-v2` dentro do próprio arquivo; essa string está na query string da referência no HTML.
- A comparação exata por hash dos bytes da produção com GitHub ainda não foi concluída. Uma tentativa de `fetch(raw.githubusercontent.com)` a partir da página foi bloqueada pela CSP; não repetir essa abordagem no Console do site.

### Log de deploy fornecido pelo usuário

- Netlify preparou `refs/heads/main`.
- Node 22.17.1 / npm 10.9.2 / pnpm 10.13.1.
- `No build steps found, continuing to publishing`.
- `Starting to deploy site from '/'`.
- `2 new file(s) to upload`.
- `Site is live`.

O log demonstra publicação estática da raiz, mas não identifica o SHA do commit efetivamente publicado, nem prova que o HTML servido corresponde ao HEAD atual de `main`. O cache Netlify Edge com `fwd=stale` é uma pista a investigar, não prova isolada da causa.

### Próxima verificação prioritária na Netlify

No projeto que atende `janaluzastrologia.com.br`, abrir o deploy de produção mais recente e registrar:

1. Repositório conectado.
2. Production branch.
3. Commit SHA e mensagem do commit implantado.
4. Horário do deploy e estado final Published.
5. Base directory e Publish directory.
6. Se o deploy publicado corresponde ao HEAD atual da branch `main`.

O esperado é o repositório acima, branch `main`, e publicação da raiz estática. Não disparar novo deploy até confirmar a configuração e o commit. Se o deploy publicado for antigo, fazer deploy do commit correto e aguardar Published. Só usar Clear cache and deploy se houver evidência de cache persistente depois de publicar o commit correto.

## O que não fazer

- Não reescrever `analytics.js`, `consent.js` ou `_headers` antes de comparar a versão publicada com a versão do repositório.
- Não trocar novamente query strings de cache como tentativa de corrigir um deploy desatualizado.
- Não adicionar curingas amplos à CSP.
- Não interpretar três entradas de script com cache como três eventos enviados.
- Não interpretar a existência de `window.gtag` ou `window.fbq` como prova de que o script remoto carregou.
- Não considerar HTTP 200 do script como prova de que o evento chegou ao GA4/Meta.
- Não apagar a preferência de consentimento do usuário sem explicar que é um teste controlado; usar janela anônima ou perfil de teste.
- Não afirmar conclusão com base apenas em uma captura parcial do Network.
- Não fazer mudanças em produção sem identificar arquivo, causa, plano de teste e critério de rollback.

## Plano de resolução e aceite

### Fase 1 — estabelecer a versão efetivamente publicada

1. Obter SHA do deploy publicado na Netlify.
2. Comparar com o HEAD de `main`.
3. Confirmar que o HTML de produção referencia `consent-order-v4`.
4. Comparar conteúdo/hash de `index.html`, `js/analytics.js`, `js/consent.js` e `_headers` entre GitHub e produção usando um método que não dependa de `fetch` cross-origin bloqueado pela CSP. Pode-se baixar os arquivos em ambiente externo ao domínio, ou usar os recursos do provedor/CI.
5. Se os arquivos divergirem, resolver primeiro a configuração/deploy/cache da Netlify. Não mascarar a divergência com novas alterações no código.

### Fase 2 — auditoria estática do código

Ler a versão exata que será publicada e verificar:

- Ordem de carregamento: consentimento antes do analytics; confirmar que o estado já existe quando o analytics inicializa.
- Default deny: GA4 e Meta não devem disparar eventos antes de consentimento explícito nas respectivas categorias.
- GA4: `analytics_storage` default denied; update granted somente após autorização; configuração e `page_view` sem duplicidade; retry sem repetir configuração/eventos.
- Meta: `fbq('consent','grant')` antes de `init`/PageView; sem PageView duplicado; revogação respeitada.
- Mudanças de consentimento em tempo de execução.
- Eventos de negócio em `js/main.js`: garantir que só sejam enviados ao destino autorizado e que não exista outro inicializador ou tag duplicada no HTML.
- CSP: permissões mínimas necessárias, sem liberar domínios amplos desnecessariamente.
- Confirmar se existem tags duplicadas via HTML, GTM, scripts injetados ou plugins. Não assumir que entradas em cache são duplicidade de eventos.

### Fase 3 — testes controlados em produção

Executar cada cenário separadamente, com DevTools > Network aberto, Disable cache marcado, lista limpa, Preserve log desmarcado, e registrar hora, consentimento e evidência.

**Cenário A — visitante novo, antes de qualquer escolha**
- Usar janela anônima ou perfil limpo.
- Confirmar ausência de `gtag/js`, `fbevents.js`, `g/collect` e `facebook.com/tr` antes de consentimento, conforme a política de consentimento implementada.
- Confirmar que o banner aparece e que nenhuma categoria opcional foi concedida implicitamente.

**Cenário B — aceitar Analytics e Marketing**
- Aceitar as duas categorias.
- Confirmar download de `gtag/js?id=G-K12JZ0CMZP` com status de sucesso.
- Confirmar requisição `google-analytics.com/g/collect` com `tid=G-K12JZ0CMZP` e `en=page_view`; verificar status/resposta.
- Confirmar `fbevents.js` com status de sucesso.
- Confirmar uma única chamada principal `facebook.com/tr/` com `id=928346779861349` e `ev=PageView`.
- Verificar GA4 Tempo real/DebugView e Meta Events Manager/Test Events, quando disponíveis.
- Fazer uma única navegação/reload por teste e distinguir PageView de outros eventos.

**Cenário C — aceitar somente Analytics**
- GA4 deve carregar e enviar page_view.
- Meta Pixel não deve carregar nem enviar eventos de marketing.

**Cenário D — aceitar somente Marketing**
- Meta Pixel deve carregar e enviar PageView.
- GA4 não deve carregar nem enviar eventos Analytics.

**Cenário E — recusar opcionais**
- Nenhum script/evento opcional deve ser carregado/enviado.
- Essenciais e funcionamento do site devem continuar disponíveis.

**Cenário F — revogar consentimento**
- Após aceitar ambas, abrir preferências e revogar uma categoria.
- Confirmar atualização de consentimento e que novos eventos da categoria revogada não são enviados.
- Distinguir eventos já enviados antes da revogação de novos eventos posteriores.
- Confirmar que reautorizar permite retomada sem duplicar inicialização ou PageView.

**Cenário G — retry de rede**
- Simular bloqueio/falha de rede de forma controlada em ambiente de teste, se possível.
- Confirmar que a recuperação tenta carregar o script novamente sem repetir `gtag('config')`, `fbq('init')` ou PageView.
- Não provocar falha artificial no site de clientes sem plano de rollback.

### Fase 4 — auditoria de eventos e duplicidade

- Inspecionar todos os requests `g/collect` e `facebook.com/tr/` individualmente.
- Para GA4, conferir `tid`, `en`, `dl`, `cid` e parâmetros de consentimento quando presentes.
- Para Meta, conferir `id`, `ev`, `dl`, timestamp e event_id quando aplicável.
- Verificar se PageView automático do GA4 está sendo combinado com um PageView manual.
- Verificar se há dois snippets de Pixel, GTM e integração direta simultaneamente.
- Verificar duplicidade entre browser Pixel e Conversions API somente quando houver evidência e event_id apropriado.
- Criar uma matriz de eventos esperados por ação do usuário e por categoria de consentimento.
- Não desativar recursos de mensuração sem demonstrar que são duplicados ou incompatíveis.

### Fase 5 — CSP e privacidade

A CSP já recebeu alterações para endpoints auxiliares de mensuração. Revisar o arquivo efetivamente publicado, não apenas o arquivo em `main`.

Origens mencionadas no histórico:
- `https://mpc2-prod-29-is5qnl632q-uc.a.run.app`
- `https://*.ecs.us-east-1.on.aws`
- `https://www.googletagmanager.com`
- `https://connect.facebook.net`
- origens de coleta Google Analytics já descritas no histórico.

O wildcard ECS foi adicionado em uma etapa anterior; avaliar se continua necessário e se pode ser substituído por host exato após identificar o hostname real. Não liberar `*.on.aws`, `*.a.run.app` nem outras famílias amplas. Distinguir erros CSP de erros HTTP da aplicação remota.

## Entregáveis obrigatórios da próxima IA

Ao concluir, produzir no próprio repositório:

1. Este documento atualizado com data, evidências, commits, alterações e resultados dos testes.
2. Uma tabela final com status **APROVADO / REPROVADO / NÃO TESTADO** para cada cenário.
3. Lista de arquivos alterados e justificativa técnica por arquivo.
4. SHA do commit implantado na Netlify e confirmação de que produção corresponde ao GitHub.
5. Evidências de Network e dos painéis GA4/Meta, sem expor dados pessoais de visitantes.
6. Procedimento de rollback.
7. Conclusão clara sobre se GA4 e Meta Pixel estão recebendo os eventos esperados e se o consentimento está sendo respeitado.

Não marcar como concluído se faltarem evidências de coleta na plataforma ou os cenários de consentimento. Se não houver acesso ao painel Netlify, GA4 ou Meta, declarar exatamente o que não foi possível validar e fornecer ao usuário o passo específico para obter a evidência faltante.

---

# PROMPT PROFISSIONAL PARA A PRÓXIMA IA

Atue como **Engenheiro(a) Sênior de MarTech / Analytics Engineering**, especialista em Google Analytics 4, Google tag / Consent Mode v2, Meta Pixel, Meta Conversions API, JavaScript no navegador, Content Security Policy (CSP), DevTools, Netlify e auditoria de tracking em produção. Trabalhe com rigor de produção, privacidade, rastreabilidade e prevenção de duplicidade.

Você está assumindo a auditoria do site **Jana Luz Astrologia**: https://janaluzastrologia.com.br/

Repositório: https://github.com/BrunoPogianMallta/pagina-piloto-mama-sara  
Branch: `main`  
Hospedagem: Netlify  
GA4: `G-K12JZ0CMZP`  
Fluxo GA4: `16436177560`  
Meta Pixel: `928346779861349`

**Sua missão é resolver a integração de ponta a ponta, não apenas fazer os scripts aparecerem como carregados.** O resultado deve provar que os eventos corretos chegam às plataformas, sem duplicidade, e somente conforme o consentimento do visitante.

## Contexto técnico obrigatório

Leia integralmente este arquivo antes de qualquer ação: `CONTINUIDADE-ANALYTICS.md`.

Leia também, na branch `main`, pelo menos:
- `index.html`
- `js/consent.js`
- `js/analytics.js`
- `js/main.js`
- `js/boot.js`
- `_headers`
- `politicas.html`
- `README.md`
- `CHANGELOG.md`

Não presuma que o código do GitHub é o mesmo código em produção.

Há uma divergência já observada:
- Produção Netlify entregou HTML referenciando `analytics.js?v=20261128-analytics-retry-v2`.
- GitHub `main` contém referência `analytics.js?v=20261128-consent-order-v4`.
- O arquivo de analytics de produção foi reportado com cerca de 3.891 caracteres; o do GitHub, cerca de 4.315.
- O documento de produção respondeu HTTP 200 e apresentou `server: Netlify`; o cabeçalho `cache-status` indicou `fwd=stale`.
- O log de deploy fornecido indicou publicação estática da raiz, mas não mostrou o SHA do commit implantado.

Resolva essa divergência primeiro. Consulte o painel/histórico de deploy Netlify, identifique repositório, branch, diretório de publicação, commit SHA, horário e estado Published. O objetivo esperado é que a produção corresponda ao HEAD correto de `main`. Não faça deploy às cegas nem altere o código para esconder a divergência.

## Evidências existentes — não as descarte nem as superestime

- Meta Pixel já produziu chamada `facebook.com/tr/` com Pixel ID correto, evento `PageView` e HTTP 200.
- Em um teste isolado com Network limpo e uma recarga foi observada uma única chamada PageView do Pixel.
- GA4 já produziu chamada `google-analytics.com/g/collect` com `tid=G-K12JZ0CMZP`, evento `page_view` e HTTP 204, conforme teste anterior relatado.
- Em captura posterior, `gtag/js?id=G-K12JZ0CMZP` e `fbevents.js` retornaram HTTP 200.
- Três entradas de scripts no Network, incluindo entradas em cache, não provam três eventos.
- `window.gtag` e `window.fbq` podem ser funções de fila local; não provam download remoto nem coleta.
- Ainda faltam os testes completos por categoria de consentimento, confirmação de eventos no GA4/Meta e correspondência exata entre produção e GitHub.

## Regras de execução

1. Comece com diagnóstico somente leitura. Não altere arquivos até compreender a divergência e mapear a inicialização inteira.
2. Não presuma a causa. Diferencie cache do navegador, Netlify Edge, deploy incorreto, branch errada, diretório de publicação e arquivo diferente.
3. Compare os arquivos reais servidos em produção com os blobs da branch `main`. Use hashes quando possível; se não for possível, explique o método e a limitação.
4. Faça busca por todos os pontos de inicialização de GA4/Pixel/GTM. Procure tags duplicadas no HTML, scripts locais, GTM, scripts remotos e integrações de terceiros.
5. Revise consentimento desde o estado inicial até concessão, recusa e revogação. O padrão para categorias opcionais deve ser negar até escolha explícita, conforme a implementação e a legislação aplicável.
6. Não envie dados pessoais, e-mails, telefones, nomes, conteúdo de pedidos ou outros dados identificáveis aos parâmetros de analytics. Revise URLs e parâmetros de eventos para evitar PII.
7. Não amplie CSP com curingas amplos para remover avisos. Identifique o iniciador, host e finalidade; autorize somente origens estritamente necessárias e documentadas.
8. Não desative consentimento, bloqueadores ou proteções de navegador para produzir um falso positivo.
9. Não considere HTTP 200 de um script como comprovação de evento entregue. Exija request de coleta e, quando disponível, confirmação no painel de destino.
10. Não marque como concluído o que não foi efetivamente testado.
11. Faça mudanças pequenas, justificadas, revisáveis e com rollback. Preserve o funcionamento da landing page.
12. Não invente resultados de acesso a painéis. Se não tiver acesso, solicite ao usuário a evidência mínima e dê instruções precisas para obtê-la.

## Critérios técnicos de aceite

A integração só será considerada resolvida quando:

- Produção e GitHub estiverem sincronizados e o SHA implantado estiver documentado.
- Visitante sem escolha não gerar eventos opcionais antes do consentimento.
- Consentimento somente Analytics habilitar GA4 e manter Meta desabilitado.
- Consentimento somente Marketing habilitar Meta e manter GA4 desabilitado.
- Aceitar ambos habilitar ambos, com um único PageView por carregamento/navegação esperada.
- Recusar opcionais manter ambos desabilitados.
- Revogar uma categoria impedir novos eventos daquela categoria.
- Retry de rede não repetir configuração, inicialização ou eventos.
- Eventos GA4 aparecerem no Network e no Tempo real/DebugView.
- Eventos Meta aparecerem no Network e no Events Manager/Test Events, quando disponível.
- Não existir duplicidade causada por snippets repetidos, GTM + tag direta ou PageView automático + manual.
- CSP permanecer restritiva e funcional.
- Não haver vazamento de PII para plataformas de mensuração.

## Forma de trabalho e comunicação com o usuário

Trabalhe em etapas e apresente:
1. Diagnóstico com evidências.
2. Causa raiz comprovada ou hipóteses claramente classificadas.
3. Plano de correção antes de editar.
4. Alterações e commits executados.
5. Testes com resultado observável.
6. Estado final e pendências externas.

O usuário prefere instruções práticas, claras e sequenciais. Não peça para ele repetir informações que já estão neste documento. Quando precisar de uma ação manual no painel Netlify, GA4 ou Meta, explique exatamente onde clicar e qual dado copiar. Evite enviar vários comandos de Console de uma vez; peça uma etapa, aguarde o resultado e então prossiga.

**Atualize este mesmo arquivo `CONTINUIDADE-ANALYTICS.md` ao final de cada etapa relevante**, preservando o histórico anterior. Registre data, evidência, decisão, arquivos alterados, commit SHA, deploy e resultado. Nunca apague o histórico para substituí-lo por um resumo.

**Prioridade absoluta agora:** confirmar o commit efetivamente publicado na Netlify e fazer a produção servir exatamente a versão auditada do GitHub; depois executar a matriz completa de consentimento e provar a chegada dos eventos no GA4 e Meta. Não encerre com a frase genérica “os scripts carregam”. A entrega é tracking correto, sem duplicidade, com consentimento respeitado e evidência verificável.
