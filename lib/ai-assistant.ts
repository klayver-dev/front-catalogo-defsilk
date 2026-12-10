/* Assistente de vendas (demonstração no navegador).
   Quando a integração for ligada, `analyze` passa a chamar a API (que conversa com a OpenAI);
   o formato da resposta continua o mesmo, então a tela não muda.
   O "aprendizado" guarda as respostas que o vendedor aprovou ou corrigiu e as usa nas próximas sugestões. */

export type Sender = "client" | "seller";
export type Message = { id: string; from: Sender; text: string; at: string; ai?: boolean };
export type Stage = "novo" | "negociando" | "orcamento" | "fechado" | "perdido";

export type Conversation = {
  id: string;
  name: string;
  phone: string;
  source: string;
  device: string;
  stage: Stage;
  unread: number;
  /** IA pausada só nesta conversa (mesmo com o automático ligado). */
  aiPaused?: boolean;
  viewedProducts: { name: string; views: number }[];
  quote?: { number: number; status: string; total: string };
  messages: Message[];
};

export type IntentKey =
  | "preco"
  | "prazo"
  | "personalizacao"
  | "quantidade"
  | "frete"
  | "pagamento"
  | "objecao"
  | "hesitacao"
  | "fechamento"
  | "saudacao"
  | "amostra";

export const INTENTS: Record<IntentKey, { label: string; words: RegExp }> = {
  preco: { label: "Preço", words: /pre[çc]o|valor|quanto (custa|fica|sai)|or[çc]amento|tabela/i },
  prazo: { label: "Prazo", words: /prazo|quando (fica|chega)|demora|dias [úu]teis|urgente|entrega/i },
  personalizacao: { label: "Personalização", words: /personaliz|logo|marca|arte|estampa|cor(es)?\b|impress/i },
  quantidade: { label: "Quantidade", words: /m[íi]nimo|quantidade|unidades|\b\d{2,5}\s?(un|unid|pe[çc]as|sacolas|caixas)/i },
  frete: { label: "Frete", words: /frete|envio|enviam|retirar|retirada|cidade|cep|correios/i },
  pagamento: { label: "Pagamento", words: /pix|cart[ãa]o|parcel|boleto|pagamento|sinal|entrada/i },
  objecao: { label: "Achou caro", words: /caro|desconto|mais barat|concorr|melhor pre[çc]o|abaixa/i },
  hesitacao: { label: "Em dúvida", words: /vou pensar|depois (eu )?(vejo|falo)|ver com (meu|minha)|talvez|n[ãa]o sei/i },
  fechamento: { label: "Quer fechar", words: /fechar|fechado|pode fazer|vamos fazer|quero (sim|esse|essa)|confirm|aprovad/i },
  saudacao: { label: "Primeiro contato", words: /^(oi|ol[áa]|bom dia|boa tarde|boa noite|opa)\b/i },
  amostra: { label: "Quer ver modelo", words: /foto|modelo|amostra|exemplo|cat[áa]logo|ver (como|o)/i },
};

export type Suggestion = { id: string; label: string; text: string; learned?: boolean; intent: IntentKey | "geral" };

export type Analysis = {
  intents: IntentKey[];
  summary: string;
  nextStep: string;
  risk: "baixo" | "medio" | "alto";
  waitingSince: string | null;
  suggestions: Suggestion[];
};

export type LearnedExample = { id: string; intent: IntentKey | "geral"; text: string; score: number; at: string };

export type AiMemory = {
  tone: "amigavel" | "profissional" | "direto";
  rules: string;
  faq: { q: string; a: string }[];
  examples: LearnedExample[];
  stats: { suggested: number; used: number; edited: number; liked: number; disliked: number };
};

export const DEFAULT_MEMORY: AiMemory = {
  tone: "amigavel",
  rules:
    "Pedido mínimo de 100 unidades.\nPrazo de produção: 10 a 15 dias úteis após aprovação da arte.\nArte da personalização é grátis.\nPagamento: 50% de entrada no Pix e o restante na entrega.",
  faq: [
    { q: "Fazem com a minha logo?", a: "Fazemos sim! A arte é por nossa conta, você só manda a logo em boa qualidade." },
    { q: "Enviam para outras cidades?", a: "Enviamos para todo o Brasil. O frete é calculado pelo CEP." },
  ],
  examples: [],
  stats: { suggested: 0, used: 0, edited: 0, liked: 0, disliked: 0 },
};

const firstName = (name: string) => name.split(" ")[0];

function ruleLine(memory: AiMemory, pattern: RegExp) {
  return memory.rules.split("\n").find(line => pattern.test(line))?.trim();
}

/** Modelos base por intenção, ajustados pelo tom e pelas regras da loja. */
function templates(intent: IntentKey | "geral", c: Conversation, memory: AiMemory): { label: string; text: string }[] {
  const name = firstName(c.name);
  const hi = memory.tone === "profissional" ? `Olá, ${name}.` : memory.tone === "direto" ? `${name},` : `Oi, ${name}! 😊`;
  const product = c.viewedProducts[0]?.name;
  const minimum = ruleLine(memory, /m[íi]nimo/i);
  const deadline = ruleLine(memory, /prazo/i);
  const payment = ruleLine(memory, /pagamento|pix/i);

  switch (intent) {
    case "saudacao":
      return [
        { label: "Acolher", text: `${hi} Que bom ter você aqui. ${product ? `Vi que você olhou a ${product} no catálogo. ` : ""}Me conta: é para qual tipo de negócio e mais ou menos quantas unidades?` },
        { label: "Direta", text: `${hi} Em que posso te ajudar? Se já tiver a quantidade e o modelo em mente, te passo o valor na hora.` },
      ];
    case "preco":
      return [
        { label: "Consultiva", text: `${hi} O valor muda com a quantidade e o acabamento. ${product ? `Para a ${product}, ` : ""}quantas unidades você precisa? Assim te mando o preço certinho${minimum ? ` (${minimum.toLowerCase()})` : ""}.` },
        { label: "Com orçamento", text: `${hi} Já preparo um orçamento com 2 opções de quantidade para você comparar. Pode me confirmar a quantidade e se a personalização é em 1 ou mais cores?` },
      ];
    case "prazo":
      return [{ label: "Prazo", text: `${hi} ${deadline ?? "O prazo de produção é de 10 a 15 dias úteis após a aprovação da arte."} Tem alguma data limite? Se for urgente, vejo o que consigo adiantar para você.` }];
    case "personalizacao":
      return [{ label: "Personalização", text: `${hi} Fazemos sim com a sua marca! ${ruleLine(memory, /arte/i) ?? "A arte fica por nossa conta."} Pode me mandar a logo (PNG ou PDF) que eu te mostro uma prévia antes de produzir.` }];
    case "quantidade":
      return [{ label: "Quantidade", text: `${hi} ${minimum ?? "Trabalhamos a partir de 100 unidades."} Quanto maior o lote, menor o valor por unidade. Quer que eu simule 2 quantidades para você ver a diferença?` }];
    case "frete":
      return [{ label: "Frete", text: `${hi} Enviamos para todo o Brasil. Me passa seu CEP que calculo o frete e já incluo no orçamento.` }];
    case "pagamento":
      return [{ label: "Pagamento", text: `${hi} ${payment ?? "Aceitamos Pix, cartão e boleto."} Qual fica melhor para você?` }];
    case "objecao":
      return [
        { label: "Valor", text: `${hi} Entendo! Nosso preço inclui arte grátis e acabamento que valoriza sua marca. Se aumentar um pouco a quantidade, o valor por unidade cai bastante. Quer que eu simule?` },
        { label: "Alternativa", text: `${hi} Posso te mostrar uma opção com papel mais em conta, mantendo a sua logo. Assim fica dentro do que você planejou. Te mando?` },
      ];
    case "hesitacao":
      return [
        { label: "Sem pressão", text: `${hi} Claro, fique à vontade! Para te ajudar a decidir, posso deixar o orçamento reservado com esse valor até sexta. Ficou alguma dúvida que eu possa esclarecer agora?` },
        { label: "Descobrir dúvida", text: `${hi} Sem problema! Só para eu entender: o que está pesando mais na decisão, o valor, o prazo ou o modelo?` },
      ];
    case "fechamento":
      return [{ label: "Fechar", text: `${hi} Perfeito, vamos fazer! 🎉 Vou te mandar o orçamento final para aprovação pelo link. ${payment ?? ""} Assim que confirmar, já começo a arte.` }];
    case "amostra":
      return [{ label: "Mostrar", text: `${hi} Te mando fotos de trabalhos que já fizemos. Você também pode ver todos os modelos no nosso catálogo: ${typeof window !== "undefined" ? window.location.origin : ""}` }];
    default:
      return [{ label: "Seguir conversa", text: `${hi} Ficou alguma dúvida? Posso te ajudar a escolher o melhor modelo e quantidade.` }];
  }
}

function lastClientIndex(messages: Message[]) {
  for (let i = messages.length - 1; i >= 0; i -= 1) if (messages[i].from === "client") return i;
  return -1;
}

export function detectIntents(text: string): IntentKey[] {
  return (Object.keys(INTENTS) as IntentKey[]).filter(key => INTENTS[key].words.test(text));
}

/** Lê a conversa e devolve o que o cliente quer, o risco de perder a venda e respostas sugeridas. */
export function analyze(c: Conversation, memory: AiMemory): Analysis {
  const lastIdx = lastClientIndex(c.messages);
  const waiting = lastIdx >= 0 && lastIdx === c.messages.length - 1;
  const lastClient = lastIdx >= 0 ? c.messages[lastIdx].text : "";
  const allClient = c.messages.filter(m => m.from === "client").map(m => m.text).join(" \n ");

  const current = detectIntents(lastClient);
  const history = detectIntents(allClient);
  const intents = [...new Set([...current, ...history])];

  const lastAt = c.messages.at(-1)?.at;
  const idleHours = lastAt ? (Date.now() - new Date(lastAt).getTime()) / 36e5 : 0;
  const risk: Analysis["risk"] =
    current.includes("hesitacao") || current.includes("objecao") || (waiting && idleHours > 2) || (!waiting && idleHours > 48)
      ? "alto"
      : waiting || intents.includes("objecao")
        ? "medio"
        : "baixo";

  // Sem nova mensagem do cliente há muito tempo: sugere retomar o contato (não deixar a venda esfriar).
  const focus: (IntentKey | "geral")[] = waiting ? (current.length ? current : ["geral"]) : idleHours > 24 ? ["hesitacao"] : ["geral"];

  const suggestions: Suggestion[] = [];
  for (const intent of focus.slice(0, 2)) {
    const learned = memory.examples
      .filter(example => example.intent === intent && example.score > 0)
      .sort((a, b) => b.score - a.score)[0];
    if (learned) {
      suggestions.push({ id: `l-${learned.id}`, label: "Seu jeito", text: learned.text.replace(/\{nome\}/g, firstName(c.name)), learned: true, intent });
    }
    templates(intent, c, memory).forEach((item, index) => suggestions.push({ id: `${intent}-${index}`, ...item, intent }));
  }
  const faq = memory.faq.find(item => item.q && detectIntents(item.q).some(intent => current.includes(intent)));
  if (faq) suggestions.unshift({ id: `faq-${faq.q}`, label: "Resposta pronta", text: faq.a, learned: true, intent: current[0] ?? "geral" });

  const wants = intents.filter(key => !["saudacao", "hesitacao", "objecao"].includes(key)).map(key => INTENTS[key].label.toLowerCase());
  const product = c.viewedProducts[0]?.name;
  const summary = `${firstName(c.name)} ${wants.length ? `quer saber sobre ${wants.join(", ")}` : "está no início da conversa"}${product ? `; olhou ${product} no catálogo${c.viewedProducts[0].views > 1 ? ` ${c.viewedProducts[0].views} vezes` : ""}` : ""}.`;

  const nextStep = current.includes("fechamento")
    ? "Enviar o orçamento final pelo link e confirmar o pagamento da entrada."
    : current.includes("objecao")
      ? "Não baixar o preço de cara: mostrar valor e oferecer outra quantidade ou papel."
      : current.includes("hesitacao")
        ? "Descobrir a dúvida real e combinar um prazo para a resposta."
        : !waiting && idleHours > 24
          ? "Retomar o contato com uma mensagem leve e uma novidade."
          : intents.includes("preco") && !c.quote
            ? "Montar um orçamento com 2 opções de quantidade."
            : "Responder e fazer uma pergunta para entender a necessidade.";

  return {
    intents: current.length ? current : intents.slice(0, 3),
    summary,
    nextStep,
    risk,
    waitingSince: waiting ? c.messages[lastIdx].at : null,
    suggestions: suggestions.slice(0, 3),
  };
}

/** Guarda o que o vendedor enviou: aprovou como está (reforça) ou corrigiu (aprende o jeito dele). */
export function learn(memory: AiMemory, used: Suggestion | null, sentText: string, name: string): AiMemory {
  if (!used) return memory;
  const edited = used.text.trim() !== sentText.trim();
  const generic = sentText.replace(new RegExp(`\\b${firstName(name)}\\b`, "g"), "{nome}");
  const existing = memory.examples.find(example => example.text === generic);
  const examples = existing
    ? memory.examples.map(example => (example === existing ? { ...example, score: example.score + 1 } : example))
    : [{ id: crypto.randomUUID(), intent: used.intent, text: generic, score: edited ? 2 : 1, at: new Date().toISOString() }, ...memory.examples].slice(0, 200);
  return {
    ...memory,
    examples,
    stats: { ...memory.stats, used: memory.stats.used + 1, edited: memory.stats.edited + (edited ? 1 : 0) },
  };
}

export function rate(memory: AiMemory, suggestion: Suggestion, good: boolean, name: string): AiMemory {
  const generic = suggestion.text.replace(new RegExp(`\\b${firstName(name)}\\b`, "g"), "{nome}");
  const existing = memory.examples.find(example => example.text === generic);
  const examples = existing
    ? memory.examples.map(example => (example === existing ? { ...example, score: example.score + (good ? 1 : -2) } : example))
    : [{ id: crypto.randomUUID(), intent: suggestion.intent, text: generic, score: good ? 1 : -2, at: new Date().toISOString() }, ...memory.examples];
  return {
    ...memory,
    examples,
    stats: { ...memory.stats, liked: memory.stats.liked + (good ? 1 : 0), disliked: memory.stats.disliked + (good ? 0 : 1) },
  };
}

/** 0–100: quanto a IA já conhece do jeito da loja (exemplos aprovados, regras e respostas prontas). */
export function learningLevel(memory: AiMemory) {
  const good = memory.examples.filter(example => example.score > 0).length;
  const rules = memory.rules.split("\n").filter(Boolean).length;
  return Math.min(100, Math.round(good * 4 + rules * 5 + memory.faq.length * 4 + memory.stats.liked));
}

/* ---------- Conversas de demonstração ---------- */

const ago = (minutes: number) => new Date(Date.now() - minutes * 60000).toISOString();
let seq = 0;
const msg = (from: Sender, text: string, minutesAgo: number, ai = false): Message => ({ id: `m${++seq}`, from, text, at: ago(minutesAgo), ai });

export function demoConversations(): Conversation[] {
  seq = 0;
  return [
    {
      id: "c1",
      name: "Mariana Alves",
      phone: "+55 11 98765-4321",
      source: "instagram",
      device: "Celular · iOS",
      stage: "negociando",
      unread: 2,
      viewedProducts: [
        { name: "Sacola Kraft Personalizada", views: 4 },
        { name: "Caixa Presente Média", views: 1 },
      ],
      messages: [
        msg("client", "Oi, boa tarde! Vi vocês no Instagram", 42),
        msg("seller", "Oi, Mariana! Tudo bem? Que bom que nos achou 😊 Em que posso ajudar?", 40),
        msg("client", "Queria sacolas com a logo da minha loja de roupas", 12),
        msg("client", "Quanto fica 300 unidades? E qual o prazo?", 11),
      ],
    },
    {
      id: "c2",
      name: "Rafael Costa",
      phone: "+55 21 99876-1234",
      source: "google",
      device: "Computador · Windows",
      stage: "orcamento",
      unread: 1,
      viewedProducts: [{ name: "Caixa Delivery Hamburguer", views: 3 }],
      quote: { number: 12, status: "Visualizado", total: "R$ 1.480,00" },
      messages: [
        msg("seller", "Rafael, segue o orçamento das caixas para a hamburgueria 👇", 60 * 26),
        msg("client", "Recebi. Achei um pouco caro, o concorrente fez mais barato", 60 * 3),
      ],
    },
    {
      id: "c3",
      name: "Juliana Martins",
      phone: "+55 31 97654-9876",
      source: "whatsapp",
      device: "Celular · Android",
      stage: "negociando",
      unread: 0,
      viewedProducts: [{ name: "Tag Personalizada", views: 2 }],
      messages: [
        msg("client", "Fazem tag com a minha marca? Preciso de 500", 60 * 52),
        msg("seller", "Fazemos sim! Te mandei o valor por aqui, deu R$ 290 as 500 tags.", 60 * 51),
        msg("client", "Vou pensar e te falo", 60 * 50),
      ],
    },
    {
      id: "c4",
      name: "Pedro Henrique",
      phone: "+55 41 99123-4567",
      source: "direto",
      device: "Celular · Android",
      stage: "novo",
      unread: 1,
      viewedProducts: [],
      messages: [msg("client", "Olá! Vocês enviam para Curitiba?", 3)],
    },
    {
      id: "c5",
      name: "Ana Beatriz",
      phone: "+55 11 91234-0000",
      source: "instagram",
      device: "Celular · iOS",
      stage: "fechado",
      unread: 0,
      viewedProducts: [{ name: "Sacola Kraft Personalizada", views: 2 }],
      quote: { number: 9, status: "Aceito", total: "R$ 920,00" },
      messages: [
        msg("client", "Aprovado! Pode fazer", 60 * 30),
        msg("seller", "Perfeito, Ana! Já vou começar a arte 🎉", 60 * 29, true),
      ],
    },
  ];
}
