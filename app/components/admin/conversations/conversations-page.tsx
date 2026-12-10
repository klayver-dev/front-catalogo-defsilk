"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { toast } from "react-toastify";
import {
  DEFAULT_MEMORY,
  INTENTS,
  analyze,
  demoConversations,
  detectIntents,
  learn,
  learningLevel,
  rate,
  type AiMemory,
  type Conversation,
  type Message,
  type Stage,
  type Suggestion,
} from "@/lib/ai-assistant";
import { sourceLabel, timeAgo } from "@/lib/analytics";
import {
  IconBack,
  IconBolt,
  IconCheck,
  IconChevronDown,
  IconClose,
  IconExpand,
  IconFile,
  IconSearch,
  IconSend,
  IconShrink,
  IconSidebar,
  IconSparkles,
  IconThumbDown,
  IconThumbUp,
  IconTrash,
  IconUser,
  IconWhatsapp,
} from "../../icons";
import { FormModal } from "../dialog";
import { Help, WithHelp } from "../../help";
import type { HelpKey } from "@/lib/help-texts";

/* Conversas do WhatsApp com a IA sugerindo respostas.
   Por enquanto roda só no navegador com conversas de demonstração: a conexão com o WhatsApp Business
   e com a OpenAI será feita pela API (a chave nunca fica no navegador). */

const CONV_KEY = "defsilk:demo-conversations";
const MEMORY_KEY = "defsilk:ai-memory";
const AUTO_KEY = "defsilk:ai-auto";
const LIST_KEY = "defsilk:chat-list-collapsed";
const SUGGEST_KEY = "defsilk:ai-suggest-open";

const STAGES: Record<Stage, { label: string; tone: string }> = {
  novo: { label: "Novo", tone: "bg-(--blue-soft) text-(--blue-text)" },
  negociando: { label: "Negociando", tone: "bg-[rgba(230,170,60,.16)] text-[#f0c470]" },
  orcamento: { label: "Orçamento enviado", tone: "bg-[rgba(160,120,255,.16)] text-[#c4a8ff]" },
  fechado: { label: "Fechado", tone: "bg-(--accent-soft) text-(--accent-text)" },
  perdido: { label: "Perdido", tone: "bg-white/5 text-(--muted)" },
};

const RISK = {
  baixo: { label: "Conversa em dia", tone: "text-(--accent-text)", dot: "bg-(--accent)" },
  medio: { label: "Aguardando você", tone: "text-[#f0c470]", dot: "bg-[#e6aa3c]" },
  alto: { label: "Risco de perder a venda", tone: "text-[#ff9b7d]", dot: "bg-[#e85d3d]" },
};

const SIMULATED = [
  "Vocês fazem com a minha logo?",
  "Qual o pedido mínimo?",
  "Achei caro, tem desconto?",
  "Aceitam Pix? Dá pra parcelar?",
  "Preciso para daqui 10 dias, consegue?",
  "Pode fazer, quero fechar!",
];

/** Estado guardado no navegador (o painel só renderiza no cliente, então pode ler direto). */
function usePersistent<T>(key: string, initial: () => T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const saved = localStorage.getItem(key);
      return saved ? (JSON.parse(saved) as T) : initial();
    } catch {
      return initial();
    }
  });
  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(value));
  }, [key, value]);
  return [value, setValue] as const;
}

/** Marca, em cada lista, os itens que abrem um dia novo (separadores "Hoje", "12 de dezembro"...). */
function withDays<T>(items: T[], day: (item: T) => string) {
  return items.map((item, index) => ({ item, day: day(item), showDay: index === 0 || day(items[index - 1]) !== day(item) }));
}

const initials = (name: string) =>
  name
    .split(" ")
    .slice(0, 2)
    .map(part => part[0])
    .join("")
    .toUpperCase();

const hour = (iso: string) => new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

export function ConversationsPage() {
  const [conversations, setConversations] = usePersistent<Conversation[]>(CONV_KEY, demoConversations);
  const [memory, setMemory] = usePersistent<AiMemory>(MEMORY_KEY, () => DEFAULT_MEMORY);
  const [auto, setAuto] = usePersistent<boolean>(AUTO_KEY, () => false);
  const [chosenId, setSelectedId] = useState<string | null>(null);
  // No computador já abre a primeira conversa; no celular começa pela lista.
  const [isDesktop] = useState(() => window.matchMedia("(min-width: 1101px)").matches);
  const [filter, setFilter] = useState<"todas" | "aguardando" | "risco">("todas");
  const [search, setSearch] = useState("");
  const [confirmAuto, setConfirmAuto] = useState(false);
  const [training, setTraining] = useState(false);
  const [contextOpen, setContextOpen] = useState(false);
  const [listCollapsed, setListCollapsed] = usePersistent<boolean>(LIST_KEY, () => false);
  const [fullscreen, setFullscreen] = useState(false);

  // Esc fecha a gaveta do cliente e, depois, sai da tela cheia.
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      if (contextOpen) setContextOpen(false);
      else setFullscreen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [contextOpen]);

  const analyses = useMemo(() => new Map(conversations.map(c => [c.id, analyze(c, memory)])), [conversations, memory]);

  const list = useMemo(() => {
    const term = search.trim().toLowerCase();
    return [...conversations]
      .filter(c => !term || c.name.toLowerCase().includes(term) || c.messages.some(m => m.text.toLowerCase().includes(term)))
      .filter(c => (filter === "aguardando" ? Boolean(analyses.get(c.id)?.waitingSince) : filter === "risco" ? analyses.get(c.id)?.risk === "alto" : true))
      .sort((a, b) => (b.messages.at(-1)?.at ?? "").localeCompare(a.messages.at(-1)?.at ?? ""));
  }, [conversations, analyses, filter, search]);

  const selectedId = chosenId ?? (isDesktop ? (list[0]?.id ?? null) : null);
  const selected = conversations.find(c => c.id === selectedId) ?? null;
  const waitingCount = conversations.filter(c => analyses.get(c.id)?.waitingSince).length;

  function update(id: string, change: (c: Conversation) => Conversation) {
    setConversations(current => current.map(c => (c.id === id ? change(c) : c)));
  }

  function open(id: string) {
    setSelectedId(id);
    update(id, c => ({ ...c, unread: 0 }));
  }

  function toggleAuto() {
    if (auto) {
      setAuto(false);
      toast.info("Resposta automática desligada: a IA volta só a sugerir");
    } else setConfirmAuto(true);
  }

  return (
    <div className="[display:grid] grid-cols-[minmax(0,1fr)] gap-4">
      <div className="admin-top m-0!">
        <div>
          <h1>Conversas</h1>
          <p>WhatsApp com a IA sugerindo a melhor resposta. Você revisa e envia.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className="btn btn-outline" onClick={() => setTraining(true)}>
            <IconSparkles />
            Treinar IA
            <span className="ai-level" aria-label={`Aprendizado ${learningLevel(memory)}%`}>
              {learningLevel(memory)}%
            </span>
          </button>
          <Help k="chat.training" />
          <label className={`ai-auto ${auto ? "is-on" : ""}`}>
            <input type="checkbox" checked={auto} onChange={toggleAuto} />
            <i aria-hidden="true" />
            <span>
              <b>Resposta automática</b>
              <small>{auto ? "Ligada: a IA responde sozinha" : "Desligada: a IA só sugere"}</small>
            </span>
          </label>
          <Help k="chat.auto" />
        </div>
      </div>

      <div className="alert flex flex-wrap items-center gap-x-3 gap-y-1">
        <IconWhatsapp className="size-4 flex-none" />
        <span className="min-w-0 flex-[1_1_240px]">
          <b>Modo demonstração.</b> As conversas abaixo são de exemplo. Para atender clientes reais falta conectar o número no WhatsApp Business e a
          chave da OpenAI (feito pelo servidor).
        </span>
        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={() => {
            setConversations(demoConversations());
            setSelectedId(null);
            toast.info("Conversas de exemplo restauradas");
          }}
        >
          Restaurar exemplo
        </button>
      </div>

      <div className={`chat-shell ${selected ? "has-selected" : ""} ${listCollapsed ? "list-collapsed" : ""} ${fullscreen ? "is-full" : ""}`}>
        <aside className="chat-list" aria-label="Lista de conversas">
          <div className="chat-list-head">
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="icon-btn chat-collapse"
                onClick={() => setListCollapsed(value => !value)}
                aria-label={listCollapsed ? "Mostrar lista de conversas" : "Recolher lista de conversas"}
                aria-expanded={!listCollapsed}
                title={listCollapsed ? "Mostrar lista" : "Recolher lista"}
              >
                <IconSidebar />
              </button>
              <b className="chat-list-title">Conversas</b>
            </div>
            <div className="search">
              <IconSearch />
              <input placeholder="Buscar conversa" value={search} onChange={event => setSearch(event.target.value)} />
            </div>
            <div className="history-filter">
              {(
                [
                  ["todas", "Todas"],
                  ["aguardando", `Aguardando (${waitingCount})`],
                  ["risco", "Em risco"],
                ] as const
              ).map(([key, label]) => (
                <button key={key} type="button" aria-pressed={filter === key} onClick={() => setFilter(key)}>
                  {label}
                </button>
              ))}
            </div>
          </div>
          <ul>
            {list.map(c => {
              const analysis = analyses.get(c.id)!;
              const last = c.messages.at(-1);
              return (
                <li key={c.id}>
                  <button type="button" className={c.id === selectedId ? "active" : ""} onClick={() => open(c.id)} title={listCollapsed ? c.name : undefined}>
                    <span className="chat-avatar">
                      {initials(c.name)}
                      {c.unread ? <b className="chat-avatar-unread">{c.unread}</b> : null}
                      <i className={RISK[analysis.risk].dot} aria-label={RISK[analysis.risk].label} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2">
                        <b className="truncate">{c.name}</b>
                        <small>{last ? timeAgo(last.at) : ""}</small>
                      </span>
                      <span className="flex items-center justify-between gap-2">
                        <span className="chat-preview">
                          {last?.from === "seller" ? (last.ai ? "IA: " : "Você: ") : ""}
                          {last?.text}
                        </span>
                        {c.unread ? <span className="badge-count static!">{c.unread}</span> : null}
                      </span>
                      <span className={`mt-1 inline-block rounded-full px-2 py-px text-[10.5px] font-bold ${STAGES[c.stage].tone}`}>{STAGES[c.stage].label}</span>
                    </span>
                  </button>
                </li>
              );
            })}
            {!list.length ? <li className="p-6 text-center text-[13px] text-(--muted)">Nenhuma conversa.</li> : null}
          </ul>
        </aside>

        {selected ? (
          <ChatWindow
            key={selected.id}
            conversation={selected}
            memory={memory}
            auto={auto && !selected.aiPaused}
            onBack={() => setSelectedId(null)}
            onContext={() => setContextOpen(true)}
            fullscreen={fullscreen}
            onFullscreen={() => setFullscreen(value => !value)}
            onUpdate={change => update(selected.id, change)}
            onMemory={setMemory}
          />
        ) : (
          <div className="chat-empty">
            <IconWhatsapp />
            <p>Escolha uma conversa para ver as sugestões da IA.</p>
          </div>
        )}

        {selected ? (
          <ClientContext
            conversation={selected}
            analysis={analyses.get(selected.id)!}
            open={contextOpen}
            onClose={() => setContextOpen(false)}
            onStage={stage => update(selected.id, c => ({ ...c, stage }))}
            onPause={paused => update(selected.id, c => ({ ...c, aiPaused: paused }))}
            autoOn={auto}
          />
        ) : null}
      </div>

      {confirmAuto ? (
        <FormModal
          title="Ligar resposta automática?"
          subtitle="A IA vai responder os clientes sem você revisar antes."
          submitLabel="Ligar automático"
          onClose={() => setConfirmAuto(false)}
          onSubmit={event => {
            event.preventDefault();
            setAuto(true);
            setConfirmAuto(false);
            toast.success("Resposta automática ligada");
          }}
        >
          <ul className="m-0 [display:grid] gap-2 pl-5 text-[14px] text-(--text-2)">
            <li>Responde dúvidas simples (prazo, mínimo, frete, pagamento) com as regras que você ensinou.</li>
            <li>
              <b>Passa para você</b> quando o cliente acha caro, fica em dúvida ou quer fechar — a IA nunca dá desconto nem fecha venda sozinha.
            </li>
            <li>Você pode pausar a IA em uma conversa específica a qualquer momento.</li>
          </ul>
        </FormModal>
      ) : null}

      {training ? <TrainingDialog memory={memory} onChange={setMemory} onClose={() => setTraining(false)} /> : null}
    </div>
  );
}

/* ---------- Janela da conversa ---------- */

function ChatWindow({
  conversation: c,
  memory,
  auto,
  onBack,
  onContext,
  fullscreen,
  onFullscreen,
  onUpdate,
  onMemory,
}: {
  conversation: Conversation;
  memory: AiMemory;
  auto: boolean;
  onBack: () => void;
  onContext: () => void;
  fullscreen: boolean;
  onFullscreen: () => void;
  onUpdate: (change: (c: Conversation) => Conversation) => void;
  onMemory: (change: (m: AiMemory) => AiMemory) => void;
}) {
  const [text, setText] = useState("");
  const [used, setUsed] = useState<Suggestion | null>(null);
  const [typing, setTyping] = useState<"client" | "ai" | null>(null);
  const [rated, setRated] = useState<Record<string, boolean>>({});
  const [readyFor, setReadyFor] = useState<string | undefined>(undefined);
  const [suggestOpen, setSuggestOpen] = usePersistent<boolean>(SUGGEST_KEY, () => true);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const analysis = useMemo(() => analyze(c, memory), [c, memory]);
  const simIndex = useRef(0);
  const updateRef = useRef(onUpdate);
  useEffect(() => {
    updateRef.current = onUpdate;
  });

  // "Pensando": as sugestões aparecem depois de um instante, como virão da API.
  const lastId = c.messages.at(-1)?.id;
  const thinking = readyFor !== lastId;
  useEffect(() => {
    const id = window.setTimeout(() => setReadyFor(lastId), 650);
    return () => window.clearTimeout(id);
  }, [lastId]);

  // Modo automático: responde dúvidas simples e passa para o vendedor nas situações delicadas.
  const delicate = Boolean(auto && analysis.waitingSince && analysis.intents.some(i => i === "objecao" || i === "hesitacao" || i === "fechamento"));
  const autoReply = auto && analysis.waitingSince && !delicate ? analysis.suggestions[0] : undefined;
  const shownTyping = typing ?? (autoReply ? "ai" : null);
  useEffect(() => {
    if (!autoReply) return;
    const suggestion = autoReply;
    const id = window.setTimeout(() => {
      updateRef.current(conv => ({ ...conv, messages: [...conv.messages, { id: crypto.randomUUID(), from: "seller", text: suggestion.text, at: new Date().toISOString(), ai: true }] }));
    }, 1600);
    return () => window.clearTimeout(id);
  }, [autoReply]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [c.messages.length, shownTyping]);

  function applySuggestion(suggestion: Suggestion) {
    setText(suggestion.text);
    setUsed(suggestion);
    requestAnimationFrame(() => {
      inputRef.current?.focus();
      inputRef.current?.setSelectionRange(suggestion.text.length, suggestion.text.length);
    });
  }

  function send() {
    const value = text.trim();
    if (!value) return;
    const message: Message = { id: crypto.randomUUID(), from: "seller", text: value, at: new Date().toISOString() };
    onUpdate(conv => ({ ...conv, messages: [...conv.messages, message], stage: conv.stage === "novo" ? "negociando" : conv.stage }));
    if (used) {
      onMemory(m => learn(m, used, value, c.name));
      if (used.text.trim() !== value) toast.info("A IA aprendeu com a sua correção", { autoClose: 2200 });
    }
    setText("");
    setUsed(null);
  }

  function simulateClient() {
    const value = SIMULATED[simIndex.current++ % SIMULATED.length];
    setTyping("client");
    window.setTimeout(() => {
      setTyping(null);
      onUpdate(conv => ({ ...conv, messages: [...conv.messages, { id: crypto.randomUUID(), from: "client", text: value, at: new Date().toISOString() }] }));
    }, 900);
  }

  function rateSuggestion(suggestion: Suggestion, good: boolean) {
    onMemory(m => rate(m, suggestion, good, c.name));
    setRated(current => ({ ...current, [suggestion.id]: good }));
    toast.info(good ? "Anotado: a IA vai sugerir mais assim" : "Anotado: a IA vai evitar esse tipo de resposta", { autoClose: 2000 });
  }

  const rows = withDays(c.messages, m => new Date(m.at).toLocaleDateString("pt-BR", { day: "2-digit", month: "long" }));

  return (
    <section className="chat-window">
      <header className="chat-head">
        <button type="button" className="icon-btn chat-back" onClick={onBack} aria-label="Voltar para a lista">
          <IconBack />
        </button>
        <span className="chat-avatar">{initials(c.name)}</span>
        <button type="button" className="min-w-0 flex-1 border-0 bg-transparent p-0 text-left text-(--text)" onClick={onContext}>
          <b className="block truncate text-[15px]">{c.name}</b>
          <small className="block truncate text-[12px] text-(--muted)">
            {c.phone} · origem: {sourceLabel(c.source)}
          </small>
        </button>
        <button type="button" className="btn btn-outline btn-sm chat-context-btn" onClick={onContext} title="Resumo, etapa da venda e o que ele viu no catálogo">
          <IconUser />
          <span>Sobre o cliente</span>
        </button>
        <button
          type="button"
          className="icon-btn chat-full-btn"
          onClick={onFullscreen}
          aria-label={fullscreen ? "Sair da tela cheia" : "Tela cheia"}
          title={fullscreen ? "Sair da tela cheia (Esc)" : "Tela cheia"}
        >
          {fullscreen ? <IconShrink /> : <IconExpand />}
        </button>
      </header>

      <div className="chat-scroll" ref={scrollRef}>
        {rows.map(({ item: m, day, showDay }) => {
          return (
            <div key={m.id} className="contents">
              {showDay ? <div className="chat-day">{day}</div> : null}
              <div className={`bubble ${m.from === "client" ? "from-client" : "from-seller"}`}>
                <p>{m.text}</p>
                <small>
                  {m.ai ? (
                    <span className="bubble-ai">
                      <IconSparkles /> IA
                    </span>
                  ) : null}
                  {hour(m.at)}
                  {m.from === "seller" ? <IconCheck className="bubble-check" /> : null}
                </small>
              </div>
            </div>
          );
        })}
        {shownTyping ? (
          <div className={`bubble ${shownTyping === "client" ? "from-client" : "from-seller"} is-typing`} aria-label="digitando">
            <span />
            <span />
            <span />
          </div>
        ) : null}
      </div>

      <div className={`ai-strip ${suggestOpen ? "" : "is-min"}`}>
        <div className="ai-strip-head">
          <button type="button" className="ai-badge ai-toggle" onClick={() => setSuggestOpen(value => !value)} aria-expanded={suggestOpen}>
            <IconSparkles /> Sugestões da IA
            {suggestOpen ? null : <span className="ai-count">{analysis.suggestions.length}</span>}
            <IconChevronDown className="ai-chevron" />
          </button>
          <Help k="chat.suggestions" />
          {analysis.intents.length ? (
            <span className="flex min-w-0 flex-wrap gap-1 text-[11.5px] text-(--muted)">
              cliente quer:
              {analysis.intents.map(intent => (
                <b key={intent} className="ai-intent">
                  {INTENTS[intent].label}
                </b>
              ))}
            </span>
          ) : null}
        </div>
        {delicate ? (
          <p className="ai-handoff">
            <IconBolt /> A IA não respondeu sozinha: o cliente {analysis.intents.includes("objecao") ? "achou caro" : analysis.intents.includes("fechamento") ? "quer fechar" : "está em dúvida"}. Essa
            é com você — escolha uma sugestão ou escreva.
          </p>
        ) : null}
        {!suggestOpen ? null : thinking ? (
          <div className="ai-cards">
            {[0, 1].map(i => (
              <div key={i} className="ai-card is-loading">
                <div className="skeleton h-3 w-20" />
                <div className="skeleton h-2.5 w-full" />
                <div className="skeleton h-2.5 w-4/5" />
              </div>
            ))}
          </div>
        ) : (
          <div className="ai-cards">
            {analysis.suggestions.map(suggestion => (
              <article key={suggestion.id} className={`ai-card ${used?.id === suggestion.id ? "is-used" : ""}`}>
                <header>
                  <b>{suggestion.label}</b>
                  {suggestion.learned ? <span className="ai-learned">aprendido</span> : null}
                </header>
                <p>{suggestion.text}</p>
                <footer>
                  <button type="button" className="btn btn-accent btn-sm" onClick={() => applySuggestion(suggestion)}>
                    Usar
                  </button>
                  <span className="ml-auto flex gap-1">
                    <button
                      type="button"
                      className={`ai-rate ${rated[suggestion.id] === true ? "on" : ""}`}
                      onClick={() => rateSuggestion(suggestion, true)}
                      aria-label="Boa sugestão"
                    >
                      <IconThumbUp />
                    </button>
                    <button
                      type="button"
                      className={`ai-rate ${rated[suggestion.id] === false ? "on" : ""}`}
                      onClick={() => rateSuggestion(suggestion, false)}
                      aria-label="Sugestão ruim"
                    >
                      <IconThumbDown />
                    </button>
                  </span>
                </footer>
              </article>
            ))}
          </div>
        )}
      </div>

      <form
        className="chat-composer"
        onSubmit={event => {
          event.preventDefault();
          send();
        }}
      >
        <textarea
          ref={inputRef}
          rows={1}
          placeholder="Escreva ou use uma sugestão da IA"
          value={text}
          onChange={event => setText(event.target.value)}
          onKeyDown={event => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              send();
            }
          }}
        />
        <button type="button" className="btn btn-outline btn-sm chat-sim" onClick={simulateClient} title="Demonstração: simula uma mensagem do cliente">
          Simular cliente
        </button>
        <button type="submit" className="chat-send" disabled={!text.trim()} aria-label="Enviar">
          <IconSend />
        </button>
      </form>
    </section>
  );
}

/* ---------- Painel do cliente: tudo o que se sabe sobre ele ---------- */

function ClientContext({
  conversation: c,
  analysis,
  open,
  onClose,
  onStage,
  onPause,
  autoOn,
}: {
  conversation: Conversation;
  analysis: ReturnType<typeof analyze>;
  open: boolean;
  onClose: () => void;
  onStage: (stage: Stage) => void;
  onPause: (paused: boolean) => void;
  autoOn: boolean;
}) {
  const risk = RISK[analysis.risk];
  const allWants = [...new Set(c.messages.filter(m => m.from === "client").flatMap(m => detectIntents(m.text)))];
  return (
    <>
      {open ? <div className="more-backdrop chat-context-backdrop" onClick={onClose} /> : null}
      <aside className={`chat-context ${open ? "is-open" : ""}`}>
        <div className="flex items-center justify-between gap-2">
          <h3 className="m-0 text-[15px]">Sobre o cliente</h3>
          <button type="button" className="icon-btn chat-context-close" onClick={onClose} aria-label="Fechar">
            <IconClose />
          </button>
        </div>

        <Block title="Resumo da IA" help="chat.risk">
          <p className="m-0 text-[13.5px] leading-relaxed text-(--text-2)">{analysis.summary}</p>
          <p className={`m-0 mt-2 flex items-center gap-1.5 text-[12.5px] font-bold ${risk.tone}`}>
            <i className={`size-2 rounded-full ${risk.dot}`} />
            {risk.label}
            {analysis.waitingSince ? <span className="font-normal text-(--muted)"> · cliente esperando {timeAgo(analysis.waitingSince).replace("há ", "")}</span> : null}
          </p>
        </Block>

        <Block title="Próximo passo">
          <p className="m-0 text-[13.5px] text-(--text)">{analysis.nextStep}</p>
        </Block>

        <Block title="Etapa da venda" help="chat.stage">
          <div className="stage-pick">
            {(Object.keys(STAGES) as Stage[]).map(stage => (
              <button key={stage} type="button" aria-pressed={c.stage === stage} onClick={() => onStage(stage)}>
                {STAGES[stage].label}
              </button>
            ))}
          </div>
        </Block>

        <Block title="O que já perguntou">
          {allWants.length ? (
            <div className="flex flex-wrap gap-1.5">
              {allWants.map(intent => (
                <span key={intent} className="tag">
                  {INTENTS[intent].label}
                </span>
              ))}
            </div>
          ) : (
            <p className="m-0 text-[13px] text-(--muted)">Nada específico ainda.</p>
          )}
        </Block>

        <Block title="Olhou no catálogo">
          {c.viewedProducts.length ? (
            <ul className="m-0 [display:grid] list-none gap-1.5 p-0 text-[13px]">
              {c.viewedProducts.map(product => (
                <li key={product.name} className="flex justify-between gap-2">
                  <span className="truncate">{product.name}</span>
                  <b className="flex-none">{product.views}×</b>
                </li>
              ))}
            </ul>
          ) : (
            <p className="m-0 text-[13px] text-(--muted)">Ainda não abriu produtos.</p>
          )}
          <p className="m-0 mt-2 text-[12px] text-(--muted)">
            {sourceLabel(c.source)} · {c.device}
          </p>
        </Block>

        {c.quote ? (
          <Block title="Orçamento">
            <p className="m-0 flex items-center gap-2 text-[13.5px]">
              <IconFile className="size-4 text-(--muted)" />
              Nº {String(c.quote.number).padStart(4, "0")} · {c.quote.status} · <b>{c.quote.total}</b>
            </p>
          </Block>
        ) : null}

        {autoOn ? (
          <label className="switch text-[13px]!">
            <input type="checkbox" checked={!c.aiPaused} onChange={event => onPause(!event.target.checked)} />
            <i />
            IA automática nesta conversa
            <Help k="chat.pause" />
          </label>
        ) : null}
      </aside>
    </>
  );
}

function Block({ title, help, children }: { title: string; help?: HelpKey; children: ReactNode }) {
  return (
    <section className="[display:grid] gap-2 border-t border-(--line) pt-3">
      <h4 className="m-0 text-[11.5px] font-bold uppercase tracking-[.08em] text-(--muted)">{help ? <WithHelp k={help}>{title}</WithHelp> : title}</h4>
      {children}
    </section>
  );
}

/* ---------- Treinar a IA ---------- */

function TrainingDialog({ memory, onChange, onClose }: { memory: AiMemory; onChange: (change: (m: AiMemory) => AiMemory) => void; onClose: () => void }) {
  const [draft, setDraft] = useState(memory);
  const level = learningLevel(draft);
  const learned = draft.examples.filter(example => example.score > 0);

  return (
    <FormModal
      title="Treinar a IA"
      subtitle="Quanto mais você ensina, mais as sugestões ficam com a cara da loja."
      submitLabel="Salvar"
      onClose={onClose}
      onSubmit={event => {
        event.preventDefault();
        onChange(() => draft);
        toast.success("A IA foi atualizada");
        onClose();
      }}
    >
      <div className="[display:grid] gap-2">
        <div className="flex items-center justify-between text-[13px]">
          <b>Nível de aprendizado</b>
          <span className="text-(--muted)">{level}%</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-(--surface-3)">
          <div className="h-full rounded-full bg-(--accent) transition-[width] duration-500" style={{ width: `${level}%` }} />
        </div>
        <p className="m-0 text-[12px] text-(--muted)">
          {draft.stats.used} respostas usadas · {draft.stats.edited} corrigidas por você · {draft.stats.liked} aprovadas · {draft.stats.disliked} reprovadas
        </p>
      </div>

      <label className="field">
        <span>Jeito de falar</span>
        <select className="input" value={draft.tone} onChange={event => setDraft({ ...draft, tone: event.target.value as AiMemory["tone"] })}>
          <option value="amigavel">Amigável (com emoji)</option>
          <option value="profissional">Profissional</option>
          <option value="direto">Direto ao ponto</option>
        </select>
      </label>

      <label className="field">
        <span>Regras da loja (uma por linha)</span>
        <textarea className="input min-h-[120px]" value={draft.rules} onChange={event => setDraft({ ...draft, rules: event.target.value })} />
        <em>Pedido mínimo, prazos, formas de pagamento, o que nunca prometer...</em>
      </label>

      <div className="[display:grid] gap-2">
        <span className="text-[13px] font-bold">Respostas prontas</span>
        {draft.faq.map((item, index) => (
          <div key={index} className="[display:grid] gap-1.5 rounded-[12px] border border-(--line) p-2.5">
            <input
              className="input"
              placeholder="Quando o cliente perguntar..."
              value={item.q}
              onChange={event => setDraft({ ...draft, faq: draft.faq.map((f, i) => (i === index ? { ...f, q: event.target.value } : f)) })}
            />
            <textarea
              className="input"
              placeholder="Responder..."
              value={item.a}
              onChange={event => setDraft({ ...draft, faq: draft.faq.map((f, i) => (i === index ? { ...f, a: event.target.value } : f)) })}
            />
            <button type="button" className="btn btn-ghost btn-sm justify-self-end" onClick={() => setDraft({ ...draft, faq: draft.faq.filter((_, i) => i !== index) })}>
              <IconTrash /> Remover
            </button>
          </div>
        ))}
        <button type="button" className="btn btn-outline btn-sm justify-self-start" onClick={() => setDraft({ ...draft, faq: [...draft.faq, { q: "", a: "" }] })}>
          + Adicionar resposta pronta
        </button>
      </div>

      <div className="[display:grid] gap-2">
        <span className="text-[13px] font-bold">O que a IA aprendeu com você ({learned.length})</span>
        {learned.length ? (
          <ul className="m-0 [display:grid] max-h-48 list-none gap-1.5 overflow-y-auto p-0">
            {learned.map(example => (
              <li key={example.id} className="flex items-start gap-2 rounded-[10px] bg-(--surface-3) p-2 text-[12.5px]">
                <span className="min-w-0 flex-1">
                  <b className="text-(--accent-text)">{example.intent === "geral" ? "Geral" : INTENTS[example.intent].label}</b> · {example.text}
                </span>
                <button
                  type="button"
                  className="icon-btn size-7! flex-none"
                  aria-label="Esquecer"
                  onClick={() => setDraft({ ...draft, examples: draft.examples.filter(e => e.id !== example.id) })}
                >
                  <IconTrash />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="m-0 text-[12.5px] text-(--muted)">Use e corrija as sugestões nas conversas: cada correção vira exemplo para as próximas.</p>
        )}
      </div>

      <div className="[display:grid] gap-2 rounded-[12px] border border-dashed border-(--line) p-3">
        <span className="text-[13px] font-bold">Conexões</span>
        <p className="m-0 flex items-center gap-2 text-[13px] text-(--text-2)">
          <i className="size-2 rounded-full bg-[#e6aa3c]" /> OpenAI (ChatGPT): não conectada
        </p>
        <p className="m-0 flex items-center gap-2 text-[13px] text-(--text-2)">
          <i className="size-2 rounded-full bg-[#e6aa3c]" /> WhatsApp Business: não conectado
        </p>
        <p className="m-0 text-[12px] text-(--muted)">A chave da OpenAI fica guardada só no servidor, nunca no navegador. Essa etapa entra junto com o backend das conversas.</p>
      </div>
    </FormModal>
  );
}
