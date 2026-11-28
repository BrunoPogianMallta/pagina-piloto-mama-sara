# Mama Sara 2027 — guia rápido

## Analytics e consentimento

O site está configurado para usar:
- **Google Analytics 4:** `G-K12JZ0CMZP`
- **Meta Pixel:** `928346779861349`

Os fornecedores opcionais só são carregados depois da escolha do visitante no painel de privacidade. As categorias são Necessários, Analytics e Marketing. A preferência fica salva no navegador e pode ser alterada pelo botão **Preferências de cookies**. Os eventos existentes em `js/main.js` são enviados ao GA4 somente quando Analytics foi autorizado.

### Eventos acompanhados

`order_open`, `order_submit_pix`, `checkout_card`, `whatsapp_click`, `instagram_click`, `email_click`, `section_view`, `scroll_depth`, `faq_open`, `web_vitals` (LCP/CLS) e `js_error`.

### Validação após publicar

1. Abra o site em janela anônima e confirme que nenhum pedido para Google Analytics ou Meta Pixel ocorre antes da escolha.
2. Rejeite opcionais e navegue pelo site: os eventos analíticos não devem ser enviados.
3. Reabra **Preferências de cookies**, autorize Analytics e confira os eventos no GA4 em Tempo real/DebugView.
4. Autorize Marketing separadamente e confira o carregamento do Pixel.
5. Teste a revogação das duas categorias.

A vinculação entre GA4 e Search Console é uma configuração de conta do Google e não pode ser concluída apenas alterando os arquivos do site. No GA4, acesse **Administrador → Vinculações de produtos → Vinculações do Search Console**, selecione a propriedade Search Console já verificada e conclua a associação. A propriedade precisa estar disponível na mesma conta Google e você precisa ter as permissões necessárias.

## Ser encontrada

1. Search Console: a meta de verificação já existe no HTML; envie `sitemap.xml` e solicite indexação da página inicial.
2. Bing Webmaster Tools: pode importar os dados do Search Console.
3. Google Perfil de Empresa: somente se houver atendimento/endereço elegível.
4. Teste `og-image.jpg` nos depuradores de compartilhamento.

## Pendências de conteúdo

Revisar dados empresariais, preço de referência, prazo de entrega e identificação de crédito do Instagram antes de atualizar as informações públicas.
