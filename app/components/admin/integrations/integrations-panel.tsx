"use client";

import { useQuery } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { toast } from "react-toastify";
import { integrationsService, type AiConfig, type WhatsappConfig } from "@/app/services/integrations.service";
import { useIsAuthenticated } from "@/hooks/use-admin";
import { API_URL, ApiError, errorMessage } from "@/lib/api";
import { WithHelp } from "../../help";
import { IconBolt, IconCopy, IconSparkles, IconWhatsapp } from "../../icons";
import { StatusPill } from "../marketing/previews";

/* Integrações do atendimento: WhatsApp (Evolution API) e IA (OpenAI).
   Só a interface por enquanto: as chaves vão direto para a API do painel e NUNCA ficam no navegador
   (o servidor guarda criptografado e devolve só "chave configurada"). Enquanto a API não tiver
   esses endpoints, a tela avisa e guarda localmente apenas os campos que não são secretos. */

const DRAFT_KEY = "defsilk:integrations-draft";
const MODELS = ["gpt-4o-mini", "gpt-4.1-mini", "gpt-4.1", "gpt-4o"];

type Draft = { whatsapp: Omit<WhatsappConfig, "hasApiKey" | "status" | "phone">; ai: Omit<AiConfig, "hasApiKey" | "usage"> };

const EMPTY: Draft = {
  whatsapp: { serverUrl: "", instance: "" },
  ai: { model: "gpt-4o-mini", temperature: 0.4, maxTokens: 300, monthlyBudgetUsd: 20 },
};

function readDraft(): Draft {
  try {
    const saved = JSON.parse(localStorage.getItem(DRAFT_KEY) ?? "null") as Partial<Draft> | null;
    return { whatsapp: { ...EMPTY.whatsapp, ...saved?.whatsapp }, ai: { ...EMPTY.ai, ...saved?.ai } };
  } catch {
    return EMPTY;
  }
}

export function IntegrationsPanel() {
  const status = useQuery({
    queryKey: ["admin", "integrations"],
    queryFn: integrationsService.get,
    enabled: useIsAuthenticated(),
    retry: false,
  });
  // 404 = a API ainda não tem as integrações (só a interface foi feita).
  const serverMissing = status.error instanceof ApiError && status.error.status === 404;
  const [draft, setDraft] = useState<Draft>(readDraft);

  function saveDraft(next: Draft) {
    setDraft(next);
    // Só campos que não são secretos ficam guardados no navegador.
    localStorage.setItem(DRAFT_KEY, JSON.stringify(next));
  }

  return (
    <section className="panel">
      <div className="panel-head">
        <div>
          <h2>Integrações do atendimento</h2>
          <p>WhatsApp e IA da tela Conversas. As chaves ficam só no servidor — nunca aparecem de volta aqui.</p>
        </div>
      </div>
      <div className="panel-body [display:grid] gap-4">
        {serverMissing || status.isError ? (
          <p className="alert m-0 text-[13px]">
            <b>Interface pronta, servidor pendente.</b> A API do painel ainda não tem a parte de integrações. Você pode preencher os campos para
            conferir; endereço e preferências ficam salvos neste navegador, e as chaves secretas só serão enviadas quando o servidor estiver pronto.
          </p>
        ) : null}
        <div className="integrations-grid">
          <WhatsappCard
            remote={status.data?.whatsapp}
            draft={draft.whatsapp}
            offline={serverMissing || status.isError}
            onDraft={whatsapp => saveDraft({ ...draft, whatsapp })}
          />
          <AiCard remote={status.data?.ai} draft={draft.ai} offline={serverMissing || status.isError} onDraft={ai => saveDraft({ ...draft, ai })} />
        </div>
      </div>
    </section>
  );
}

function WhatsappCard({
  remote,
  draft,
  offline,
  onDraft,
}: {
  remote?: WhatsappConfig;
  draft: Draft["whatsapp"];
  offline: boolean;
  onDraft: (value: Draft["whatsapp"]) => void;
}) {
  const [apiKey, setApiKey] = useState("");
  const [saving, setSaving] = useState(false);
  const [qr, setQr] = useState<string | null>(null);
  const webhook = `${API_URL}/webhooks/evolution`;
  const state = remote?.status === "connected" ? "ok" : remote?.status === "connecting" ? "pending" : "off";
  const stateLabel = remote?.status === "connected" ? `Conectado${remote.phone ? ` · ${remote.phone}` : ""}` : remote?.status === "connecting" ? "Aguardando QR Code" : "Não conectado";

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!/^https?:\/\/\S+$/.test(draft.serverUrl)) return toast.warning("Informe a URL do servidor Evolution (https://...)");
    if (!draft.instance.trim()) return toast.warning("Informe o nome da instância");
    if (offline) return toast.info("Endereço salvo neste navegador. A chave será enviada quando o servidor tiver a integração.");
    setSaving(true);
    try {
      await integrationsService.saveWhatsapp({ ...draft, apiKey: apiKey || undefined });
      setApiKey("");
      toast.success("WhatsApp salvo");
    } catch (error) {
      toast.error(errorMessage(error, "Não foi possível salvar"));
    } finally {
      setSaving(false);
    }
  }

  async function connect() {
    if (offline) return toast.info("A conexão por QR Code funciona quando o servidor tiver a integração com a Evolution API.");
    try {
      const { qrCode } = await integrationsService.connectWhatsapp();
      setQr(qrCode);
    } catch (error) {
      toast.error(errorMessage(error, "Não foi possível gerar o QR Code"));
    }
  }

  return (
    <form className="integration-card" onSubmit={submit} noValidate>
      <header>
        <span className="integration-icon is-wa">
          <IconWhatsapp />
        </span>
        <div className="min-w-0 flex-1">
          <b>
            <WithHelp k="int.evolution">WhatsApp · Evolution API</WithHelp>
          </b>
          <small>Recebe e envia as mensagens da tela Conversas.</small>
        </div>
        <StatusPill state={offline ? "pending" : state}>{offline ? "Servidor pendente" : stateLabel}</StatusPill>
      </header>
      <label className="field">
        <span>
          <WithHelp k="int.evolutionUrl">URL do servidor</WithHelp>
        </span>
        <input className="input" placeholder="https://evolution.suaempresa.com.br" value={draft.serverUrl} onChange={e => onDraft({ ...draft, serverUrl: e.target.value.trim() })} />
      </label>
      <label className="field">
        <span>
          <WithHelp k="int.instance">Instância</WithHelp>
        </span>
        <input className="input" placeholder="defsilk" value={draft.instance} onChange={e => onDraft({ ...draft, instance: e.target.value.trim() })} />
      </label>
      <label className="field">
        <span>
          <WithHelp k="int.evolutionKey">Chave da API (apikey)</WithHelp>
        </span>
        <input
          className="input"
          type="password"
          autoComplete="off"
          placeholder={remote?.hasApiKey ? "•••••••• configurada — digite para trocar" : "Cole a apikey da Evolution"}
          value={apiKey}
          onChange={e => setApiKey(e.target.value)}
        />
      </label>
      <div className="field">
        <span>
          <WithHelp k="int.webhook">Webhook (cole na Evolution)</WithHelp>
        </span>
        <div className="copy-row">
          <code>{webhook}</code>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => void navigator.clipboard.writeText(webhook).then(() => toast.success("Webhook copiado"))}
          >
            <IconCopy /> Copiar
          </button>
        </div>
        <em>Eventos: MESSAGES_UPSERT e CONNECTION_UPDATE.</em>
      </div>
      {qr ? (
        <div className="qr-box">
          {/* eslint-disable-next-line @next/next/no-img-element -- QR Code gerado pela Evolution */}
          <img src={qr.startsWith("data:") ? qr : `data:image/png;base64,${qr}`} alt="QR Code para conectar o WhatsApp" />
          <p>No celular: WhatsApp → Aparelhos conectados → Conectar aparelho.</p>
        </div>
      ) : null}
      <footer>
        <button type="button" className="btn btn-outline btn-sm" onClick={connect}>
          Conectar número (QR Code)
        </button>
        <button type="submit" className="btn btn-accent btn-sm" disabled={saving}>
          {saving ? "Salvando..." : "Salvar"}
        </button>
      </footer>
    </form>
  );
}

function AiCard({ remote, draft, offline, onDraft }: { remote?: AiConfig; draft: Draft["ai"]; offline: boolean; onDraft: (value: Draft["ai"]) => void }) {
  const [apiKey, setApiKey] = useState("");
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const usage = remote?.usage;
  const spent = usage ? Math.min(100, Math.round((usage.costUsd / Math.max(draft.monthlyBudgetUsd, 0.01)) * 100)) : 0;
  const keyLooksWrong = apiKey !== "" && !/^sk-[\w-]{20,}$/.test(apiKey);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (keyLooksWrong) return toast.warning("A chave da OpenAI começa com sk-");
    if (offline) return toast.info("Preferências salvas neste navegador. A chave será enviada quando o servidor tiver a integração.");
    setSaving(true);
    try {
      await integrationsService.saveAi({ ...draft, apiKey: apiKey || undefined });
      setApiKey("");
      toast.success("IA salva");
    } catch (error) {
      toast.error(errorMessage(error, "Não foi possível salvar"));
    } finally {
      setSaving(false);
    }
  }

  async function test() {
    if (offline) return toast.info("O teste funciona quando o servidor tiver a integração com a OpenAI.");
    setTesting(true);
    try {
      const result = await integrationsService.testAi();
      toast.success(`IA respondeu em ${result.latencyMs} ms`);
    } catch (error) {
      toast.error(errorMessage(error, "A OpenAI não respondeu. Confira a chave e o saldo."));
    } finally {
      setTesting(false);
    }
  }

  return (
    <form className="integration-card" onSubmit={submit} noValidate>
      <header>
        <span className="integration-icon is-ai">
          <IconSparkles />
        </span>
        <div className="min-w-0 flex-1">
          <b>IA · OpenAI</b>
          <small>Sugere respostas e, se você ligar, responde sozinha.</small>
        </div>
        <StatusPill state={offline ? "pending" : remote?.hasApiKey ? "ok" : "off"}>
          {offline ? "Servidor pendente" : remote?.hasApiKey ? "Chave configurada" : "Sem chave"}
        </StatusPill>
      </header>
      <label className="field">
        <span>
          <WithHelp k="int.openaiKey">Chave da OpenAI (token)</WithHelp>
        </span>
        <input
          className={`input${keyLooksWrong ? " has-error" : ""}`}
          type="password"
          autoComplete="off"
          placeholder={remote?.hasApiKey ? "•••••••• configurada — digite para trocar" : "sk-..."}
          value={apiKey}
          onChange={e => setApiKey(e.target.value.trim())}
        />
        {keyLooksWrong ? <em className="field-error">A chave começa com sk-</em> : null}
      </label>
      <div className="form-grid">
        <label className="field">
          <span>
            <WithHelp k="int.model">Modelo</WithHelp>
          </span>
          <input className="input" list="openai-models" value={draft.model} onChange={e => onDraft({ ...draft, model: e.target.value.trim() })} />
          <datalist id="openai-models">
            {MODELS.map(model => (
              <option key={model} value={model} />
            ))}
          </datalist>
        </label>
        <label className="field">
          <span>
            <WithHelp k="int.maxTokens">Máx. de tokens por resposta</WithHelp>
          </span>
          <input
            className="input"
            type="number"
            min={50}
            max={2000}
            step={50}
            value={draft.maxTokens}
            onChange={e => onDraft({ ...draft, maxTokens: Math.min(2000, Math.max(50, Number(e.target.value) || 300)) })}
          />
        </label>
        <label className="field">
          <span>
            <WithHelp k="int.temperature">Criatividade</WithHelp>
          </span>
          <input type="range" min={0} max={1} step={0.1} value={draft.temperature} onChange={e => onDraft({ ...draft, temperature: Number(e.target.value) })} />
          <em>{draft.temperature <= 0.3 ? "Baixa — respostas previsíveis" : draft.temperature <= 0.6 ? "Média — recomendado" : "Alta — mais variadas"}</em>
        </label>
        <label className="field">
          <span>
            <WithHelp k="int.budget">Limite mensal (US$)</WithHelp>
          </span>
          <input
            className="input"
            type="number"
            min={1}
            step={1}
            value={draft.monthlyBudgetUsd}
            onChange={e => onDraft({ ...draft, monthlyBudgetUsd: Math.max(1, Number(e.target.value) || 1) })}
          />
        </label>
      </div>
      <div className="token-usage">
        <div className="flex items-center justify-between text-[12.5px]">
          <WithHelp k="int.tokens">
            <span>Uso no mês</span>
          </WithHelp>
          <span className="text-(--muted)">
            {usage
              ? `${(usage.tokensIn + usage.tokensOut).toLocaleString("pt-BR")} tokens · US$ ${usage.costUsd.toFixed(2)} de ${draft.monthlyBudgetUsd}`
              : "aparece quando a IA estiver ligada"}
          </span>
        </div>
        <div className="token-bar">
          <span style={{ width: `${spent}%` }} className={spent >= 90 ? "is-high" : ""} />
        </div>
      </div>
      <footer>
        <button type="button" className="btn btn-outline btn-sm" onClick={test} disabled={testing}>
          <IconBolt /> {testing ? "Testando..." : "Testar conexão"}
        </button>
        <button type="submit" className="btn btn-accent btn-sm" disabled={saving}>
          {saving ? "Salvando..." : "Salvar"}
        </button>
      </footer>
    </form>
  );
}
