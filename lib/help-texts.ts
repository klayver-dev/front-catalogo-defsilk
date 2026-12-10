import type { ReactNode } from "react";

/* Textos da ajuda contextual (i) do painel — um lugar só para revisar e corrigir.
   Regra: explicar o que o número/campo É de verdade, conforme o cálculo do sistema.
   `text` = frase curta (aparece ao passar o mouse). `more` = detalhe (aparece ao clicar). */

export type HelpEntry = { title: string; text: ReactNode; more?: ReactNode; link?: { href: string; label: string } };

const DOCS = {
  searchConsole: { href: "https://support.google.com/webmasters/answer/9008080?hl=pt-BR", label: "Como verificar no Search Console" },
  merchant: { href: "https://support.google.com/merchants/answer/7052112?hl=pt-BR", label: "Especificações do feed (Google)" },
  shoppingPolicy: { href: "https://support.google.com/merchants/answer/6149970?hl=pt-BR", label: "Políticas do Google Shopping" },
  ga4: { href: "https://support.google.com/analytics/answer/9539598?hl=pt-BR", label: "Onde achar o ID do GA4" },
  gtm: { href: "https://support.google.com/tagmanager/answer/6103696?hl=pt-BR", label: "Configurar o Tag Manager" },
  bing: { href: "https://www.bing.com/webmasters/help/add-and-verify-site-12184f8b", label: "Verificar site no Bing" },
  indexnow: { href: "https://www.indexnow.org/pt_br/index", label: "O que é o IndexNow" },
  business: { href: "https://support.google.com/business/answer/10514137?hl=pt-BR", label: "Perfil da Empresa no Google" },
  seoStarter: { href: "https://developers.google.com/search/docs/fundamentals/seo-starter-guide?hl=pt-br", label: "Guia de SEO do Google" },
  title: { href: "https://developers.google.com/search/docs/appearance/title-link?hl=pt-br", label: "Como o Google escolhe o título" },
  snippet: { href: "https://developers.google.com/search/docs/appearance/snippet?hl=pt-br", label: "Como o Google mostra a descrição" },
  structured: { href: "https://developers.google.com/search/docs/appearance/structured-data/product?hl=pt-br", label: "Dados estruturados de produto" },
  local: { href: "https://developers.google.com/search/docs/appearance/structured-data/local-business?hl=pt-br", label: "Dados de empresa local" },
  og: { href: "https://ogp.me/", label: "Protocolo Open Graph" },
  redirects: { href: "https://developers.google.com/search/docs/crawling-indexing/301-redirects?hl=pt-br", label: "Redirecionamentos e o Google" },
  evolution: { href: "https://doc.evolution-api.com/", label: "Documentação da Evolution API" },
  openaiKeys: { href: "https://platform.openai.com/api-keys", label: "Criar chave na OpenAI" },
  openaiPricing: { href: "https://openai.com/api/pricing/", label: "Preços por token (OpenAI)" },
};

export const HELP = {
  /* ---------- Análises ---------- */
  "analytics.period": {
    title: "Período",
    text: "Todos os números da tela consideram só os acessos dentro deste período.",
    more: "A comparação (▲/▼) é com o período anterior do mesmo tamanho. Ex.: em 7 dias, compara com os 7 dias antes deles.",
  },
  "analytics.visitors": {
    title: "Visitantes únicos",
    text: "Quantas pessoas diferentes abriram o catálogo no período. A mesma pessoa abrindo 10 vezes conta 1.",
    more: "Cada navegador recebe um código anônimo. Se a pessoa usar outro aparelho ou limpar o navegador, conta de novo. Seus acessos logado no painel não entram.",
  },
  "analytics.sessions": {
    title: "Visitas",
    text: "Quantas vezes as pessoas entraram no catálogo. Depois de 30 minutos parado, a próxima entrada conta como nova visita.",
    more: "“Páginas abertas” soma todas as telas vistas (início e produtos), incluindo repetidas.",
  },
  "analytics.productVisitors": {
    title: "Viram produtos",
    text: "Pessoas diferentes que abriram pelo menos um produto. O % é sobre o total de visitantes.",
  },
  "analytics.whatsapp": {
    title: "Chamaram no WhatsApp",
    text: "Pessoas diferentes que clicaram em algum botão do WhatsApp no catálogo.",
    more: "A conversão é essa quantidade dividida pelos visitantes únicos. Mostra o clique — não garante que a pessoa enviou a mensagem.",
  },
  "analytics.returning": {
    title: "Voltaram",
    text: "Pessoas que fizeram mais de uma visita no período (voltaram depois de pelo menos 30 minutos).",
    more: "Quem volta costuma estar comparando ou decidindo — bom sinal de interesse.",
  },
  "analytics.funnel": {
    title: "Funil de interesse",
    text: "Mostra quantas pessoas avançaram em cada etapa: entrar → abrir produto → carrinho → WhatsApp.",
    more: "O % de cada etapa é sobre a etapa anterior. Uma queda grande entre duas etapas indica onde as pessoas desistem.",
  },
  "analytics.daily": { title: "Visitantes por dia", text: "Pessoas diferentes em cada dia, no horário de Brasília." },
  "analytics.hours": {
    title: "Horários mais acessados",
    text: "Pessoas diferentes por faixa de hora, somando todos os dias do período (horário de Brasília).",
  },
  "analytics.heatmap": {
    title: "Dia × horário",
    text: "Cada quadrado é um dia da semana em uma hora. Quanto mais escuro, mais pessoas diferentes naquele momento.",
  },
  "analytics.sources": {
    title: "De onde vieram",
    text: "Por onde a pessoa chegou na primeira página da visita: link marcado, site de origem ou app (ex.: Instagram).",
    more: "O WhatsApp não informa a origem, então quem clica num link enviado por lá aparece como “Direto”. Use o link rastreável para separar.",
  },
  "analytics.devices": { title: "Como acessam", text: "Aparelho e navegador usados, por pessoa. “App do Instagram” = abriu o link dentro do Instagram." },
  "analytics.topProducts": {
    title: "Produtos mais vistos",
    text: "Pessoas = pessoas diferentes que abriram. Aberturas = total de vezes. Carrinho e WhatsApp = pessoas que fizeram isso com o produto.",
  },
  "analytics.leads": {
    title: "Clientes interessados",
    text: "Visitantes que mais demonstraram interesse no período, do mais quente ao mais frio. São anônimos até pedirem orçamento.",
    more: "Pontos: +2 por produto diferente, +1 por reabrir produto, +3 por visita extra, +4 por carrinho, +6 por clique no WhatsApp e +5 se abriu um orçamento. Quente: 14+ pontos · Morno: 7–13 · Frio: até 6.",
  },
  "analytics.searches": { title: "O que procuram", text: "Termos digitados na busca do catálogo e quantas pessoas buscaram cada um." },
  "analytics.link": {
    title: "Link rastreável",
    text: "Gera o link do catálogo com uma marcação (UTM) que diz de onde a pessoa veio.",
    more: "Use um link diferente para cada lugar (bio, status, anúncio). As visitas aparecem com essa origem em “De onde vieram”.",
  },

  /* ---------- Conversas e IA ---------- */
  "chat.auto": {
    title: "Resposta automática",
    text: "Desligada: a IA só sugere e você envia. Ligada: a IA responde sozinha as dúvidas simples.",
    more: "Mesmo ligada, ela nunca dá desconto nem fecha venda: quando o cliente acha caro, fica em dúvida ou quer fechar, a conversa passa para você.",
  },
  "chat.training": {
    title: "Treinar IA",
    text: "Tom de voz, regras da loja e respostas prontas que a IA usa para sugerir.",
    more: "O % sobe conforme você usa, corrige e avalia (👍/👎) sugestões: as respostas que você edita viram exemplos.",
  },
  "chat.suggestions": {
    title: "Sugestões da IA",
    text: "Respostas prontas com base no que o cliente perguntou. “Usar” coloca o texto na caixa para você revisar antes de enviar.",
  },
  "chat.risk": {
    title: "Risco de perder",
    text: "Estimativa pela conversa: tempo sem resposta, objeção de preço ou cliente hesitando aumentam o risco.",
  },
  "chat.stage": { title: "Etapa da venda", text: "Marque em que ponto está a negociação para filtrar e acompanhar." },
  "chat.pause": { title: "Pausar IA nesta conversa", text: "A resposta automática deixa de agir só neste cliente. As sugestões continuam." },

  /* ---------- Orçamentos ---------- */
  "quote.link": {
    title: "Link do cliente",
    text: "Endereço secreto que abre só este orçamento, sem login. Quem tiver o link consegue ver.",
  },
  "quote.tracking": {
    title: "Acompanhamento",
    text: "Quando e quantas vezes o cliente abriu o link. Abrir várias vezes costuma indicar que está decidindo.",
  },
  "quote.versions": {
    title: "Versões",
    text: "Cada publicação congela o orçamento como foi enviado. Para mudar algo, crie uma nova versão: o link passa a mostrar a mais nova.",
  },
  "quote.validUntil": {
    title: "Válido até",
    text: "Depois desta data o orçamento vence: o cliente ainda vê, mas não consegue mais aceitar ou recusar.",
  },
  "quote.discount": { title: "Desconto geral", text: "Aplicado sobre o subtotal de todos os produtos. Pode ser em R$ ou em %." },
  "quote.journey": {
    title: "O que o cliente viu",
    text: "Produtos do catálogo abertos no navegador em que o cliente abriu este orçamento. Ajuda a oferecer o que ele já olhou.",
  },
  "quote.history": { title: "Histórico", text: "Tudo o que aconteceu com o orçamento: criação, alterações, envios e acessos do cliente." },

  /* ---------- Produtos ---------- */
  "product.visible": { title: "Visível no catálogo", text: "Desligado, o produto some do site, mas continua salvo aqui e pode voltar a qualquer momento." },
  "product.leadTime": { title: "Prazo de produção", text: "Aparece no produto e nos orçamentos. Ex.: “7 a 10 dias úteis após aprovação da arte”." },
  "product.tiers": {
    title: "Quantidades e preços",
    text: "Cada linha é um lote: a quantidade e o preço do lote inteiro (não da unidade).",
    more: "No site aparece “a partir de” com o menor preço, e o cliente escolhe o lote.",
  },
  "product.groups": {
    title: "Variações",
    text: "Opções que o cliente escolhe (papel, acabamento…). O valor adicional soma ao preço do lote.",
  },
  "product.seo": {
    title: "SEO do produto",
    text: "Como este produto aparece no Google e quando compartilhado. Em branco, usamos o nome e a descrição do produto.",
    link: DOCS.structured,
  },
  "product.slug": {
    title: "Endereço (URL)",
    text: "A parte final do link do produto. Curto, sem acentos, com palavras separadas por hífen.",
    more: "Se você mudar, o endereço antigo continua funcionando: ele redireciona (301) para o novo, sem perder posição no Google.",
  },
  "product.focusKeyword": {
    title: "Palavra-chave principal",
    text: "O termo que um cliente digitaria no Google para achar este produto. Use-o no título e na descrição.",
  },
  "product.relatedTerms": { title: "Termos relacionados", text: "Outras formas de chamar o produto, separadas por vírgula. Use naturalmente na descrição." },
  "product.alt": {
    title: "Texto alternativo da foto",
    text: "Descreve a foto para quem não enxerga e para o Google Imagens. Ex.: “Sacola kraft com logo verde impresso”.",
  },
  "product.brand": { title: "Marca", text: "A marca do produto. Em branco, usamos a marca padrão do Google Shopping ou o nome da loja." },
  "product.gtin": {
    title: "GTIN / código de barras",
    text: "O número do código de barras (EAN). Produto personalizado normalmente não tem — deixe em branco.",
  },
  "product.mpn": { title: "Código do fabricante (MPN)", text: "Código interno que identifica o modelo. Opcional." },
  "product.indexable": {
    title: "Aparecer no Google",
    text: "Desligado, o produto continua no catálogo, mas pede ao Google para não mostrá-lo na pesquisa e sai do sitemap.",
  },
  "product.merchant": {
    title: "Enviar ao Google Shopping",
    text: "Inclui o produto no feed do Merchant Center. Só ligue para produtos com preço fixo de lote.",
    link: DOCS.shoppingPolicy,
  },

  /* ---------- Configurações gerais ---------- */
  "settings.whatsapp": { title: "WhatsApp da loja", text: "Número que recebe os pedidos do carrinho e os cliques do site. Com DDD." },
  "settings.hero": { title: "Destaque da página inicial", text: "Frase grande no topo do catálogo. A parte destacada aparece em verde." },
  "settings.backup": { title: "Backup", text: "Baixa uma cópia dos dados da loja para guardar com você." },

  /* ---------- Marketing / SEO ---------- */
  "seo.score": {
    title: "Pontuação de SEO",
    text: "Checagem dos itens básicos que o Google recomenda. Não é uma nota do Google e não garante posição.",
    link: DOCS.seoStarter,
  },
  "seo.title": {
    title: "Título no Google",
    text: "O título azul do resultado de pesquisa. Ideal: até 60 caracteres, com o que você vende e a cidade/região.",
    link: DOCS.title,
  },
  "seo.description": {
    title: "Descrição",
    text: "O texto abaixo do título no Google. Ideal: 70 a 160 caracteres, convidando a clicar.",
    more: "O Google pode trocar por outro trecho da página quando achar mais útil para a pesquisa.",
    link: DOCS.snippet,
  },
  "seo.keywords": { title: "Palavras-chave", text: "Termos principais do negócio. O Google não usa isso para posicionar — servem de guia para você escrever os textos." },
  "seo.siteUrl": {
    title: "Endereço do site (URL canônica)",
    text: "O endereço oficial do catálogo, ex.: https://www.suaempresa.com.br. Usado no sitemap, nos links do feed e para evitar páginas duplicadas.",
  },
  "seo.language": { title: "Idioma e região", text: "Informa ao Google o idioma das páginas e o país atendido." },
  "seo.favicon": { title: "Favicon", text: "Ícone pequeno da aba do navegador e, às vezes, ao lado do resultado no Google. Use imagem quadrada (mín. 48×48)." },
  "seo.logo": { title: "Logo", text: "Usado nos dados da empresa que o Google lê. Imagem quadrada ou horizontal, link https." },
  "seo.indexable": {
    title: "Aparecer no Google",
    text: "Desligado, o site inteiro pede para não ser mostrado na pesquisa (robots noindex). Use só em testes.",
  },
  "seo.sitemap": {
    title: "Sitemap",
    text: "Lista automática de todas as páginas públicas para o Google achar mais rápido. Atualiza sozinha quando você muda produtos.",
  },
  "seo.robots": {
    title: "robots.txt",
    text: "Avisa aos buscadores o que não deve ser lido: painel, orçamentos e páginas internas ficam de fora.",
  },
  "seo.redirects": {
    title: "Redirecionamentos 301",
    text: "Leva quem abre um endereço antigo para o novo, avisando o Google que mudou de vez.",
    more: "Mudanças de endereço de produto criam o redirecionamento sozinhas. Aqui você cria outros manualmente.",
    link: DOCS.redirects,
  },
  "seo.searchConsole": {
    title: "Google Search Console",
    text: "Ferramenta gratuita do Google para ver buscas e erros do site. Cole aqui o código de verificação (ou a tag inteira).",
    link: DOCS.searchConsole,
  },
  "seo.bing": { title: "Bing Webmaster Tools", text: "O mesmo que o Search Console, para Bing e buscadores parceiros. Cole o código msvalidate.01.", link: DOCS.bing },
  "seo.indexnow": {
    title: "IndexNow",
    text: "Avisa Bing e outros buscadores na hora em que um produto é criado ou alterado. O Google não participa do IndexNow.",
    more: "A chave é pública por natureza: fica em /indexnow-key.txt para provar que o site é seu.",
    link: DOCS.indexnow,
  },
  "seo.ga4": { title: "Google Analytics 4", text: "Cole o ID de medição (começa com G-). Os eventos do catálogo são enviados para lá também.", link: DOCS.ga4 },
  "seo.gtm": { title: "Google Tag Manager", text: "Cole o ID do contêiner (GTM-…). Use se quiser gerenciar tags e pixels por lá.", link: DOCS.gtm },
  "seo.events": {
    title: "Eventos enviados",
    text: "Os mesmos eventos das Análises vão ao GA4/GTM: produto visto (view_item), carrinho (add_to_cart), busca (search) e clique no WhatsApp (generate_lead).",
  },
  "seo.local": {
    title: "Empresa local",
    text: "Endereço, telefone e horário ajudam o Google a mostrar a loja em buscas da sua região.",
    more: "Ligado, o site publica esses dados como LocalBusiness (Schema.org). Ligue só se atender clientes em endereço físico ou numa região definida.",
    link: DOCS.local,
  },
  "seo.hours": { title: "Horário de atendimento", text: "Dias e horários em que você atende. Aparece nos dados da empresa." },
  "seo.serviceArea": { title: "Área de atendimento", text: "Onde você entrega ou atende. Ex.: “Grande São Paulo” ou “Todo o Brasil”." },
  "seo.business": { title: "Perfil da Empresa no Google", text: "Link do seu perfil no Google Maps/Busca. Vincula o site à ficha da empresa.", link: DOCS.business },
  "seo.structured": {
    title: "Dados estruturados",
    text: "Informações em formato que o Google entende (Schema.org): empresa, site e produtos com preço por lote.",
    more: "São gerados automaticamente a partir do que está cadastrado — nada é inventado.",
    link: DOCS.structured,
  },
  "seo.ai": {
    title: "Buscas com IA",
    text: "Buscadores com IA usam as mesmas regras de SEO: páginas públicas, conteúdo original e dados completos. Não existe configuração especial que garanta aparecer.",
  },
  "share.image": {
    title: "Imagem de compartilhamento",
    text: "Aparece quando o link do catálogo é enviado no WhatsApp, Instagram ou Facebook. Ideal: 1200×630, link https.",
  },
  "share.og": {
    title: "Open Graph",
    text: "Título e descrição usados nas prévias de link das redes. Em branco, usamos os do Google.",
    link: DOCS.og,
  },
  "merchant.feed": {
    title: "Feed de produtos",
    text: "Endereço com a lista dos produtos no formato do Google. Cadastre no Merchant Center como “feed programado”.",
    more: "O feed se atualiza sozinho quando você muda um produto. O preço enviado é o do menor lote, informado como pacote (multipack).",
    link: DOCS.merchant,
  },
  "merchant.eligibility": {
    title: "Elegibilidade",
    text: "Checagem dos dados obrigatórios do Google. Mesmo sem erros, a aprovação final é feita pelo Google.",
    more: "Catálogo de orçamento: o Google exige que o preço do anúncio seja o preço real de compra. Envie só produtos com preço fixo de lote.",
    link: DOCS.shoppingPolicy,
  },
  "merchant.id": { title: "ID do Merchant Center", text: "Número da sua conta no Merchant Center. Só para referência e atalhos." },

  /* ---------- Integrações (WhatsApp / IA) ---------- */
  "int.evolution": {
    title: "Evolution API",
    text: "Servidor que conecta o número do WhatsApp ao painel. Você precisa de um servidor Evolution próprio ou contratado.",
    link: DOCS.evolution,
  },
  "int.evolutionUrl": { title: "URL do servidor", text: "Endereço do seu servidor Evolution, ex.: https://evolution.suaempresa.com.br" },
  "int.instance": { title: "Instância", text: "Nome da conexão do número dentro da Evolution. Cada número de WhatsApp é uma instância." },
  "int.evolutionKey": { title: "Chave da API (apikey)", text: "Senha de acesso ao servidor Evolution. Fica só no servidor do painel — nunca aparece de volta aqui." },
  "int.webhook": { title: "Webhook", text: "Endereço que a Evolution chama a cada mensagem recebida. Copie e cole na configuração da instância." },
  "int.openaiKey": {
    title: "Chave da OpenAI",
    text: "Token secreto (sk-…) da sua conta OpenAI. É cobrado por uso. Fica só no servidor — nunca aparece de volta aqui.",
    link: DOCS.openaiKeys,
  },
  "int.model": { title: "Modelo", text: "Qual IA da OpenAI responde. Modelos maiores escrevem melhor e custam mais por token.", link: DOCS.openaiPricing },
  "int.tokens": {
    title: "Tokens",
    text: "A OpenAI cobra por tokens: pedaços de texto (1 token ≈ 4 letras). Cada sugestão gasta os tokens da conversa lida + a resposta.",
  },
  "int.maxTokens": { title: "Tamanho máximo da resposta", text: "Limite de tokens por resposta. Menos tokens = respostas mais curtas e mais baratas." },
  "int.budget": { title: "Limite mensal", text: "Quando o gasto estimado do mês chegar aqui, a IA para de sugerir até o mês virar. Evita surpresa na fatura." },
  "int.temperature": { title: "Criatividade", text: "Baixa: respostas mais previsíveis e parecidas. Alta: mais variadas. Para vendas, prefira baixa ou média." },
} satisfies Record<string, HelpEntry>;

export type HelpKey = keyof typeof HELP;
