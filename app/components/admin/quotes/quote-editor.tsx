"use client";

import { WithHelp } from "../../help";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { useBodyScrollLock } from "@/hooks/use-ui-effects";
import { useCreateQuote, useCreateQuoteVersion, usePublishQuote, useQuote, useSaveQuoteDraft } from "@/hooks/use-quotes";
import { errorMessage } from "@/lib/api";
import {
  addDaysIso,
  bpToInput,
  calcTotals,
  centsToBrl,
  centsToInput,
  discountLabel,
  formatQuoteNumber,
  parseBrlToCents,
  parsePercentToBp,
  todayIso,
} from "@/lib/quote";
import type { QuoteContent, QuoteDetail, QuoteDiscountType, QuoteDraftPayload, QuoteVersion } from "@/types/api";
import { IconBack, IconCheck, IconClose, IconEye, IconPlus, IconTrash } from "../../icons";
import { QuoteDocument } from "../../quote/quote-document";
import { ConfirmDialog } from "../dialog";
import { ProductPicker, type PickedProduct } from "./product-picker";
import { StatusBadge } from "./quote-ui";

/* ---------- Estado do formulário (texto, como o usuário digita) ---------- */

type Line = {
  key: string;
  id?: string;
  productId?: string;
  name: string;
  description: string;
  unitLabel: string;
  imageUrl: string | null;
  quantity: string;
  price: string;
  discount: string;
};

type Fields = {
  client: string;
  title: string;
  description: string;
  issueDate: string;
  validUntil: string;
  deliveryTime: string;
  paymentTerms: string;
  notes: string;
  discountType: QuoteDiscountType;
  discount: string;
};

type Errors = Partial<Record<keyof Fields | "items", string>> & { lines?: Record<string, string> };

const newKey = () => (typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : String(Math.random()));

function fromVersion(version: QuoteVersion | null): { fields: Fields; lines: Line[] } {
  if (!version) {
    const today = todayIso();
    return {
      fields: {
        client: "",
        title: "",
        description: "",
        issueDate: today,
        validUntil: addDaysIso(today, 15),
        deliveryTime: "",
        paymentTerms: "",
        notes: "",
        discountType: "FIXED",
        discount: "",
      },
      lines: [],
    };
  }
  return {
    fields: {
      client: version.client,
      title: version.title,
      description: version.description,
      issueDate: version.issueDate,
      validUntil: version.validUntil,
      deliveryTime: version.deliveryTime,
      paymentTerms: version.paymentTerms,
      notes: version.notes,
      discountType: version.discountType,
      discount: version.discountValue
        ? version.discountType === "PERCENT"
          ? bpToInput(version.discountValue)
          : centsToInput(version.discountValue)
        : "",
    },
    lines: version.items.map(item => ({
      key: item.id,
      id: item.id,
      productId: item.productId ?? undefined,
      name: item.name,
      description: item.description,
      unitLabel: item.unitLabel,
      imageUrl: item.imageUrl,
      quantity: String(item.quantity),
      price: centsToInput(item.unitPriceCents),
      discount: item.discountCents ? centsToInput(item.discountCents) : "",
    })),
  };
}

const parseQuantity = (value: string) => (/^\d+$/.test(value.trim()) ? Number(value.trim()) : null);

function lineValues(line: Line) {
  return {
    quantity: parseQuantity(line.quantity) ?? 0,
    unitPriceCents: parseBrlToCents(line.price) ?? 0,
    discountCents: parseBrlToCents(line.discount) ?? 0,
  };
}

function generalDiscount(fields: Fields) {
  return fields.discountType === "PERCENT" ? parsePercentToBp(fields.discount) : parseBrlToCents(fields.discount);
}

/** Valida como a API e monta o corpo da requisição (a API recalcula e valida de novo). */
function buildPayload(fields: Fields, lines: Line[]): { payload: QuoteDraftPayload | null; errors: Errors } {
  const errors: Errors = {};
  const lineErrors: Record<string, string> = {};
  if (!fields.client.trim()) errors.client = "Informe o cliente.";
  if (!fields.issueDate) errors.issueDate = "Informe a data de emissão.";
  if (!fields.validUntil) errors.validUntil = "Informe a validade.";
  else if (fields.issueDate && fields.validUntil < fields.issueDate) errors.validUntil = "A validade não pode ser antes da emissão.";

  for (const line of lines) {
    const quantity = parseQuantity(line.quantity);
    const price = parseBrlToCents(line.price);
    const discount = parseBrlToCents(line.discount);
    if (!line.name.trim()) lineErrors[line.key] = "Informe o nome do produto.";
    else if (quantity === null || quantity < 1 || quantity > 1_000_000) lineErrors[line.key] = "Quantidade deve ser um número inteiro de 1 a 1.000.000.";
    else if (price === null) lineErrors[line.key] = "Valor unitário inválido.";
    else if (discount === null) lineErrors[line.key] = "Desconto inválido.";
    else if (discount > quantity * price) lineErrors[line.key] = "O desconto não pode ser maior que o valor do item.";
  }
  if (Object.keys(lineErrors).length) errors.lines = lineErrors;

  const discountValue = generalDiscount(fields);
  const totals = calcTotals(lines.map(lineValues), fields.discountType, discountValue ?? 0);
  if (discountValue === null) errors.discount = "Desconto inválido.";
  else if (fields.discountType === "PERCENT" && discountValue > 10_000) errors.discount = "O desconto não pode passar de 100%.";
  else if (fields.discountType === "FIXED" && discountValue > totals.subtotalCents - totals.itemsDiscountCents)
    errors.discount = "O desconto geral não pode ser maior que o valor dos itens.";

  if (Object.keys(errors).length) return { payload: null, errors };
  return {
    errors,
    payload: {
      client: fields.client.trim(),
      title: fields.title.trim(),
      description: fields.description.trim(),
      issueDate: fields.issueDate,
      validUntil: fields.validUntil,
      deliveryTime: fields.deliveryTime.trim(),
      paymentTerms: fields.paymentTerms.trim(),
      notes: fields.notes.trim(),
      discountType: fields.discountType,
      discountValue: discountValue ?? 0,
      items: lines.map(line => ({
        ...(line.id ? { id: line.id } : { productId: line.productId }),
        name: line.name.trim(),
        description: line.description.trim(),
        unitLabel: line.unitLabel.trim(),
        ...lineValues(line),
      })),
    },
  };
}

/* ---------- Componentes ---------- */

function MoneyInput({ value, onChange, label, invalid, percent }: { value: string; onChange: (v: string) => void; label: string; invalid?: boolean; percent?: boolean }) {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[13px] text-(--muted)">{percent ? "%" : "R$"}</span>
      <input
        className={`input pl-9! text-right ${invalid ? "border-(--danger)!" : ""}`}
        inputMode="decimal"
        placeholder={percent ? "0" : "0,00"}
        aria-label={label}
        aria-invalid={invalid || undefined}
        value={value}
        onChange={e => onChange(e.target.value)}
        onBlur={() => {
          if (percent) return;
          const cents = parseBrlToCents(value);
          if (cents !== null && value.trim()) onChange(centsToInput(cents));
        }}
      />
    </div>
  );
}

function PreviewModal({ content, number, version, onClose }: { content: QuoteContent; number: number | null; version: number | null; onClose: () => void }) {
  useBodyScrollLock(true);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-label="Pré-visualização" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <div className="modal w-[min(900px,100%)]!">
        <div className="modal-head">
          <div>
            <h2>Como o cliente vai ver</h2>
            <p className="modal-sub">Pré-visualização com os dados atuais do formulário (ainda não publicados).</p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Fechar">
            <IconClose />
          </button>
        </div>
        <div className="modal-body bg-[#f1f3f2]">
          <QuoteDocument content={content} number={number} version={version} />
        </div>
      </div>
    </div>
  );
}

type FormProps = { quote: QuoteDetail | null; draft: QuoteVersion | null };

function EditorForm({ quote, draft }: FormProps) {
  const router = useRouter();
  const create = useCreateQuote();
  const save = useSaveQuoteDraft();
  const publish = usePublishQuote();
  const [initial] = useState(() => fromVersion(draft));
  const [fields, setFields] = useState(initial.fields);
  const [lines, setLines] = useState(initial.lines);
  const [errors, setErrors] = useState<Errors>({});
  const [savedSnapshot, setSavedSnapshot] = useState(() => JSON.stringify(initial));
  const [picking, setPicking] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const [confirmPublish, setConfirmPublish] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);

  const dirty = JSON.stringify({ fields, lines }) !== savedSnapshot;
  const busy = create.isPending || save.isPending || publish.isPending;
  const totals = calcTotals(lines.map(lineValues), fields.discountType, generalDiscount(fields) ?? 0);
  const today = todayIso();

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const set = <K extends keyof Fields>(key: K, value: Fields[K]) => {
    setFields(f => ({ ...f, [key]: value }));
    setErrors(e => ({ ...e, [key]: undefined }));
  };
  const setLine = (key: string, patch: Partial<Line>) => {
    setLines(ls => ls.map(line => (line.key === key ? { ...line, ...patch } : line)));
    setErrors(e => (e.lines?.[key] ? { ...e, lines: { ...e.lines, [key]: "" } } : e));
  };
  const moveLine = (index: number, delta: number) =>
    setLines(ls => {
      const next = [...ls];
      const [line] = next.splice(index, 1);
      next.splice(index + delta, 0, line);
      return next;
    });

  function addProduct(item: PickedProduct) {
    setLines(ls => [
      ...ls,
      {
        key: newKey(),
        productId: item.productId,
        name: item.name,
        description: item.description,
        unitLabel: item.unitLabel,
        imageUrl: item.imageUrl,
        quantity: "1",
        price: centsToInput(item.unitPriceCents),
        discount: "",
      },
    ]);
    setErrors(e => ({ ...e, items: undefined }));
    setPicking(false);
    toast.success(`${item.name} adicionado`);
  }

  function validate() {
    const result = buildPayload(fields, lines);
    setErrors(result.errors);
    if (!result.payload) toast.error("Revise os campos destacados.");
    return result.payload;
  }

  /** Salva e devolve o orçamento atualizado (ou null se deu erro). */
  async function persist(payload: QuoteDraftPayload): Promise<QuoteDetail | null> {
    try {
      const saved = quote ? await save.mutateAsync({ id: quote.id, payload }) : await create.mutateAsync(payload);
      setSavedSnapshot(JSON.stringify({ fields, lines }));
      return saved;
    } catch (error) {
      toast.error(errorMessage(error, "Não foi possível salvar o rascunho"));
      return null;
    }
  }

  async function onSave() {
    const payload = validate();
    if (!payload) return;
    const saved = await persist(payload);
    if (!saved) return;
    toast.success(quote ? "Rascunho salvo" : `Orçamento ${formatQuoteNumber(saved.number)} criado como rascunho`);
    if (!quote) router.replace(`/painel/orcamentos/${saved.id}/editar`);
  }

  function requestPublish() {
    const payload = validate();
    if (!payload) return;
    const missing: Errors = {};
    if (!payload.title) missing.title = "Informe o título antes de publicar.";
    if (!payload.items.length) missing.items = "Adicione pelo menos um produto antes de publicar.";
    if (payload.validUntil < today) missing.validUntil = "A validade já passou. Ajuste antes de publicar.";
    if (Object.keys(missing).length) {
      setErrors(missing);
      toast.error(Object.values(missing)[0] as string);
      return;
    }
    setConfirmPublish(true);
  }

  async function onPublish() {
    const payload = buildPayload(fields, lines).payload;
    if (!payload) return;
    // Sem alterações desde o último salvamento, publica direto (não gera "rascunho atualizado" à toa).
    const saved = quote && !dirty ? quote : await persist(payload);
    if (!saved) return setConfirmPublish(false);
    try {
      const published = await publish.mutateAsync(saved.id);
      toast.success(quote?.activeVersion ? "Nova versão publicada no mesmo link" : "Orçamento publicado! O link já pode ser enviado.");
      router.push(`/painel/orcamentos/${published.id}`);
    } catch (error) {
      toast.error(errorMessage(error, "Não foi possível publicar"));
      setConfirmPublish(false);
      if (!quote) router.replace(`/painel/orcamentos/${saved.id}/editar`);
    }
  }

  const back = () => router.push(quote ? `/painel/orcamentos/${quote.id}` : "/painel/orcamentos");
  const previewContent: QuoteContent = {
    ...fields,
    discountValue: generalDiscount(fields) ?? 0,
    ...totals,
    items: lines.map(line => {
      const values = lineValues(line);
      return {
        name: line.name,
        description: line.description,
        unitLabel: line.unitLabel,
        imageUrl: line.imageUrl,
        ...values,
        totalCents: Math.max(0, values.quantity * values.unitPriceCents - values.discountCents),
      };
    }),
  };
  const fieldError = (key: keyof Fields) => (errors[key] ? <em className="field-error">{errors[key]}</em> : null);
  const invalid = (key: keyof Fields) => (errors[key] ? "border-(--danger)!" : "");

  return (
    <>
      <div className="admin-top">
        <div>
          <button type="button" className="btn btn-ghost btn-sm -ml-3 mb-1" onClick={() => (dirty ? setConfirmLeave(true) : back())}>
            <IconBack />
            {quote ? "Voltar ao orçamento" : "Orçamentos"}
          </button>
          <h1 className="flex flex-wrap items-center gap-3">
            {quote ? `Orçamento ${formatQuoteNumber(quote.number)}` : "Novo orçamento"}
            {quote ? <StatusBadge status={quote.status} /> : null}
          </h1>
          <p>
            {quote
              ? `Editando o rascunho da versão ${draft?.version}.${quote.activeVersion ? ` O cliente continua vendo a versão ${quote.activeVersion} até você publicar.` : ""}`
              : "O número é gerado automaticamente ao salvar o rascunho."}
          </p>
        </div>
      </div>

      <div className="form-layout">
        <div className="[display:grid] grid-cols-[minmax(0,1fr)] min-w-0 gap-4">
          <section className="panel">
            <div className="panel-head">
              <div>
                <h2>Dados do orçamento</h2>
                <p>O cliente é só um nome livre: pessoa, empresa ou como preferir.</p>
              </div>
            </div>
            <div className="panel-body form-grid">
              <div className="field">
                <span>Número</span>
                <div className="input flex items-center text-(--muted)">{quote ? formatQuoteNumber(quote.number) : "Automático"}</div>
              </div>
              <label className="field">
                <span>Cliente *</span>
                <input
                  className={`input ${invalid("client")}`}
                  maxLength={160}
                  placeholder="Ex.: Maria Silva ou Joalheria Brilho"
                  value={fields.client}
                  onChange={e => set("client", e.target.value)}
                />
                {fieldError("client")}
              </label>
              <label className="field full">
                <span>Título</span>
                <input
                  className={`input ${invalid("title")}`}
                  maxLength={160}
                  placeholder="Ex.: Tags personalizadas para coleção de verão"
                  value={fields.title}
                  onChange={e => set("title", e.target.value)}
                />
                {fieldError("title")}
              </label>
              <label className="field full">
                <span>Descrição</span>
                <textarea maxLength={4000} rows={3} value={fields.description} onChange={e => set("description", e.target.value)} />
              </label>
              <label className="field">
                <span>Data de emissão *</span>
                <input type="date" className={`input ${invalid("issueDate")}`} value={fields.issueDate} onChange={e => set("issueDate", e.target.value)} />
                {fieldError("issueDate")}
              </label>
              <label className="field">
                <span>
                  <WithHelp k="quote.validUntil">Válido até *</WithHelp>
                </span>
                <input
                  type="date"
                  className={`input ${invalid("validUntil")}`}
                  min={fields.issueDate || undefined}
                  value={fields.validUntil}
                  onChange={e => set("validUntil", e.target.value)}
                />
                {fieldError("validUntil")}
              </label>
              <label className="field">
                <span>Prazo de entrega</span>
                <input
                  className="input"
                  maxLength={200}
                  placeholder="Ex.: 10 dias úteis após aprovação"
                  value={fields.deliveryTime}
                  onChange={e => set("deliveryTime", e.target.value)}
                />
              </label>
              <label className="field">
                <span>Condições de pagamento</span>
                <input
                  className="input"
                  maxLength={500}
                  placeholder="Ex.: 50% na aprovação e 50% na entrega"
                  value={fields.paymentTerms}
                  onChange={e => set("paymentTerms", e.target.value)}
                />
              </label>
              <label className="field full">
                <span>Observações</span>
                <textarea maxLength={4000} rows={3} value={fields.notes} onChange={e => set("notes", e.target.value)} />
              </label>
            </div>
          </section>

          <section className="panel">
            <div className="panel-head">
              <div>
                <h2>Produtos</h2>
                <p>Preço e descrição ficam guardados no orçamento: mudanças no catálogo não alteram esta proposta.</p>
              </div>
              <button type="button" className="btn btn-accent btn-sm" onClick={() => setPicking(true)}>
                <IconPlus />
                Adicionar produto
              </button>
            </div>
            <div className="panel-body [display:grid] grid-cols-[minmax(0,1fr)] gap-3">
              {errors.items ? <p className="alert alert-danger m-0">{errors.items}</p> : null}
              {lines.length ? (
                lines.map((line, index) => {
                  const values = lineValues(line);
                  const error = errors.lines?.[line.key];
                  return (
                    <div key={line.key} className={`[display:grid] grid-cols-[minmax(0,1fr)] gap-3 rounded-[12px] border bg-(--surface-2) p-3 ${error ? "border-(--danger)" : "border-(--line)"}`}>
                      {/* No celular: foto e botões na primeira linha, campos ocupando a largura toda embaixo */}
                      <div className="[display:grid] grid-cols-[56px_minmax(0,1fr)] gap-3 sm:grid-cols-[56px_minmax(0,1fr)_auto]">
                        {line.imageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element -- foto do snapshot
                          <img src={line.imageUrl} alt="" className="size-14 flex-none rounded-[10px] object-cover" />
                        ) : (
                          <div className="size-14 flex-none rounded-[10px] bg-(--surface-3)" aria-hidden="true" />
                        )}
                        <div className="[display:grid] min-w-0 grid-cols-[minmax(0,1fr)] gap-2 max-sm:col-span-2 sm:grid-cols-[minmax(0,1fr)_180px]">
                          <input
                            className="input font-bold"
                            maxLength={200}
                            aria-label="Nome do produto"
                            value={line.name}
                            onChange={e => setLine(line.key, { name: e.target.value })}
                          />
                          <input
                            className="input"
                            maxLength={80}
                            aria-label="Unidade"
                            placeholder="Unidade (ex.: lote c/ 100 un.)"
                            value={line.unitLabel}
                            onChange={e => setLine(line.key, { unitLabel: e.target.value })}
                          />
                          <textarea
                            className="min-h-[60px]! sm:col-span-2"
                            rows={2}
                            maxLength={2000}
                            aria-label="Descrição do produto"
                            placeholder="Descrição do produto no orçamento"
                            value={line.description}
                            onChange={e => setLine(line.key, { description: e.target.value })}
                          />
                        </div>
                        <div className="flex gap-1 self-start max-sm:col-start-2 max-sm:row-start-1 max-sm:justify-end sm:flex-col">
                          <button type="button" className="icon-del" onClick={() => setLines(ls => ls.filter(l => l.key !== line.key))} aria-label={`Remover ${line.name}`}>
                            <IconTrash />
                          </button>
                          <button
                            type="button"
                            className="icon-btn size-8! text-[12px] disabled:opacity-30"
                            onClick={() => moveLine(index, -1)}
                            disabled={index === 0}
                            aria-label="Mover para cima"
                          >
                            ▲
                          </button>
                          <button
                            type="button"
                            className="icon-btn size-8! text-[12px] disabled:opacity-30"
                            onClick={() => moveLine(index, 1)}
                            disabled={index === lines.length - 1}
                            aria-label="Mover para baixo"
                          >
                            ▼
                          </button>
                        </div>
                      </div>
                      <div className="[display:grid] grid-cols-2 gap-2 sm:grid-cols-[110px_1fr_1fr_1fr] sm:items-end">
                        <label className="field">
                          <span className="text-[12px]!">Quantidade</span>
                          <input
                            className="input text-right"
                            type="number"
                            min={1}
                            max={1_000_000}
                            step={1}
                            inputMode="numeric"
                            value={line.quantity}
                            onChange={e => setLine(line.key, { quantity: e.target.value })}
                          />
                        </label>
                        <label className="field">
                          <span className="text-[12px]!">Valor unitário</span>
                          <MoneyInput label="Valor unitário" value={line.price} onChange={v => setLine(line.key, { price: v })} />
                        </label>
                        <label className="field">
                          <span className="text-[12px]!">Desconto no item</span>
                          <MoneyInput label="Desconto no item" value={line.discount} onChange={v => setLine(line.key, { discount: v })} />
                        </label>
                        <div className="field">
                          <span className="text-[12px]!">Subtotal</span>
                          <strong className="flex h-[42px] items-center justify-end text-[16px]">
                            {centsToBrl(Math.max(0, values.quantity * values.unitPriceCents - values.discountCents))}
                          </strong>
                        </div>
                      </div>
                      {error ? <em className="field-error">{error}</em> : null}
                    </div>
                  );
                })
              ) : (
                <div className="empty py-10!">
                  Nenhum produto no orçamento.
                  <br />
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => setPicking(true)}>
                    <IconPlus />
                    Buscar no catálogo
                  </button>
                </div>
              )}
            </div>
          </section>
        </div>

        <aside className="preview-sticky [display:grid] grid-cols-[minmax(0,1fr)] gap-4 max-[1024px]:max-w-none!">
          <section className="panel">
            <div className="panel-head">
              <h2>Resumo financeiro</h2>
            </div>
            <div className="panel-body [display:grid] grid-cols-[minmax(0,1fr)] gap-3 text-[14px]">
              <div className="flex justify-between">
                <span className="text-(--muted)">Subtotal ({lines.length} {lines.length === 1 ? "item" : "itens"})</span>
                <span>{centsToBrl(totals.subtotalCents)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-(--muted)">Descontos nos itens</span>
                <span>{totals.itemsDiscountCents ? `−${centsToBrl(totals.itemsDiscountCents)}` : centsToBrl(0)}</span>
              </div>
              <div className="field">
                <span>
                  <WithHelp k="quote.discount">Desconto geral</WithHelp>
                </span>
                <div className="[display:grid] grid-cols-[96px_1fr] gap-2">
                  <select
                    value={fields.discountType}
                    onChange={e => {
                      set("discountType", e.target.value as QuoteDiscountType);
                      set("discount", "");
                    }}
                    aria-label="Tipo de desconto"
                  >
                    <option value="FIXED">R$</option>
                    <option value="PERCENT">%</option>
                  </select>
                  <MoneyInput
                    label="Valor do desconto geral"
                    percent={fields.discountType === "PERCENT"}
                    invalid={Boolean(errors.discount)}
                    value={fields.discount}
                    onChange={v => set("discount", v)}
                  />
                </div>
                {fieldError("discount")}
              </div>
              {totals.discountCents ? (
                <div className="flex justify-between">
                  <span className="text-(--muted)">{discountLabel(fields.discountType, generalDiscount(fields) ?? 0)}</span>
                  <span>−{centsToBrl(totals.discountCents)}</span>
                </div>
              ) : null}
              <div className="flex items-center justify-between rounded-[12px] bg-(--surface-3) px-3 py-3">
                <span className="text-[12px] font-bold uppercase tracking-[.1em]">Total</span>
                <strong className="text-[22px] text-(--accent-text)">{centsToBrl(totals.totalCents)}</strong>
              </div>
              <p className="m-0 text-[12px] text-(--muted)">O valor final é recalculado e conferido pelo servidor ao salvar.</p>
            </div>
          </section>

          <section className="panel">
            <div className="panel-body [display:grid] grid-cols-[minmax(0,1fr)] gap-2">
              <button type="button" className="btn btn-accent btn-block" onClick={requestPublish} disabled={busy}>
                <IconCheck />
                {quote?.activeVersion ? `Publicar versão ${draft?.version}` : "Publicar e gerar link"}
              </button>
              <button type="button" className="btn btn-outline btn-block" onClick={onSave} disabled={busy}>
                {save.isPending || create.isPending ? "Salvando..." : dirty || !quote ? "Salvar rascunho" : "Rascunho salvo"}
              </button>
              <button type="button" className="btn btn-ghost btn-block" onClick={() => setPreviewing(true)}>
                <IconEye />
                Pré-visualizar como cliente
              </button>
              {dirty ? <p className="m-0 text-center text-[12px] text-(--muted)">Há alterações não salvas.</p> : null}
            </div>
          </section>
        </aside>
      </div>

      {picking ? <ProductPicker onPick={addProduct} onClose={() => setPicking(false)} /> : null}
      {previewing ? (
        <PreviewModal content={previewContent} number={quote?.number ?? null} version={draft?.version ?? 1} onClose={() => setPreviewing(false)} />
      ) : null}
      {confirmPublish ? (
        <ConfirmDialog
          tone="accent"
          icon={<IconCheck />}
          title={quote?.activeVersion ? `Publicar a versão ${draft?.version}?` : "Publicar orçamento?"}
          message={
            quote?.activeVersion
              ? `O link continua o mesmo e o cliente passa a ver a versão ${draft?.version}. A versão ${quote.activeVersion} fica guardada no histórico e uma resposta anterior do cliente deixa de valer.`
              : "Os dados ficam congelados e um link exclusivo é gerado para enviar ao cliente. Para mudar depois, você cria uma nova versão."
          }
          confirmLabel="Publicar"
          pendingLabel="Publicando..."
          pending={busy}
          onConfirm={onPublish}
          onCancel={() => setConfirmPublish(false)}
        />
      ) : null}
      {confirmLeave ? (
        <ConfirmDialog
          title="Sair sem salvar?"
          message="As alterações feitas desde o último salvamento serão perdidas."
          confirmLabel="Sair sem salvar"
          onConfirm={back}
          onCancel={() => setConfirmLeave(false)}
        />
      ) : null}
    </>
  );
}

/** Tela de criar (sem id) ou editar o rascunho de um orçamento. */
export function QuoteEditor({ quoteId }: { quoteId: string | null }) {
  const router = useRouter();
  const quote = useQuote(quoteId);
  const createVersion = useCreateQuoteVersion();

  if (!quoteId) return <EditorForm quote={null} draft={null} />;

  if (quote.isPending) {
    return (
      <div className="[display:grid] grid-cols-[minmax(0,1fr)] gap-4">
        <div className="skeleton h-10 w-64" />
        <div className="skeleton h-80" />
      </div>
    );
  }
  if (quote.isError) {
    return (
      <div className="empty">
        {errorMessage(quote.error, "Não foi possível carregar o orçamento.")}
        <br />
        <button type="button" className="btn btn-outline btn-sm" onClick={() => router.push("/painel/orcamentos")}>
          Voltar aos orçamentos
        </button>
      </div>
    );
  }

  const data = quote.data;
  const draft = data.versions.find(version => version.status === "DRAFT") ?? null;
  if (!draft) {
    return (
      <div className="empty [display:grid] justify-items-center gap-2">
        <strong className="text-(--text)">A versão {data.activeVersion} do orçamento {formatQuoteNumber(data.number)} já foi publicada.</strong>
        <span>O que foi enviado ao cliente não muda. Para alterar, crie uma nova versão a partir dela.</span>
        <div className="flex flex-wrap justify-center gap-2">
          <button type="button" className="btn btn-outline btn-sm" onClick={() => router.push(`/painel/orcamentos/${data.id}`)}>
            Ver orçamento
          </button>
          <button
            type="button"
            className="btn btn-accent btn-sm"
            disabled={createVersion.isPending}
            onClick={() =>
              createVersion.mutate(data.id, {
                onSuccess: () => toast.success("Nova versão criada para edição"),
                onError: error => toast.error(errorMessage(error, "Não foi possível criar a nova versão")),
              })
            }
          >
            {createVersion.isPending ? "Criando..." : "Criar nova versão"}
          </button>
        </div>
      </div>
    );
  }
  // A chave reinicia o formulário se o rascunho mudar (ex.: nova versão criada em outra aba).
  return <EditorForm key={draft.id} quote={data} draft={draft} />;
}
