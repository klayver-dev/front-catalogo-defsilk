/* Regras de exibição dos orçamentos. O cálculo espelha o da API só para mostrar os valores ao vivo:
   quem decide o valor final é sempre o backend (em centavos). */
import type { QuoteDiscountType, QuoteStatus, QuoteTotals } from "@/types/api";

export const formatQuoteNumber = (number: number) => String(number).padStart(4, "0");

const brlFormatter = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
/** 125000 → "R$ 1.250,00" */
export const centsToBrl = (cents: number) => brlFormatter.format((cents || 0) / 100);

/** "1.250,5" / "1250.50" / "R$ 10" → centavos inteiros; null se não for um valor válido. */
export function parseBrlToCents(input: string): number | null {
  const clean = input.replace(/[R$\s]/g, "");
  if (!clean) return 0;
  // Com vírgula: padrão brasileiro (ponto = milhar). Sem vírgula: ponto é decimal.
  const normalized = clean.includes(",") ? clean.replace(/\./g, "").replace(",", ".") : clean;
  if (!/^\d+(\.\d{0,2})?$/.test(normalized)) return null;
  const [int, dec = ""] = normalized.split(".");
  return Number(int) * 100 + Number(dec.padEnd(2, "0"));
}

/** centavos → "1.250,50" (para preencher campos editáveis). */
export const centsToInput = (cents: number) =>
  ((cents || 0) / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** "12,5" → 1250 pontos-base; null se inválido. */
export function parsePercentToBp(input: string): number | null {
  const normalized = input.replace("%", "").trim().replace(",", ".");
  if (!normalized) return 0;
  if (!/^\d+(\.\d{0,2})?$/.test(normalized)) return null;
  const [int, dec = ""] = normalized.split(".");
  return Number(int) * 100 + Number(dec.padEnd(2, "0"));
}

export const bpToInput = (bp: number) => (bp / 100).toLocaleString("pt-BR", { maximumFractionDigits: 2 });

export const formatDate = (iso: string | null) => (iso ? iso.slice(0, 10).split("-").reverse().join("/") : "—");
export const formatDateTime = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "—";

const pad = (n: number) => String(n).padStart(2, "0");
/** Hoje no fuso do navegador, YYYY-MM-DD. */
export function todayIso(date = new Date()) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
export function addDaysIso(iso: string, days: number) {
  const date = new Date(`${iso}T12:00:00`);
  date.setDate(date.getDate() + days);
  return todayIso(date);
}

export type LineValues = { quantity: number; unitPriceCents: number; discountCents: number };

export const lineTotal = (line: LineValues) => Math.max(0, line.quantity * line.unitPriceCents - line.discountCents);

/** Mesma regra da API: desconto geral incide sobre o valor já com os descontos dos itens. */
export function calcTotals(lines: LineValues[], discountType: QuoteDiscountType, discountValue: number): QuoteTotals {
  const subtotalCents = lines.reduce((sum, line) => sum + line.quantity * line.unitPriceCents, 0);
  const itemsDiscountCents = lines.reduce((sum, line) => sum + line.discountCents, 0);
  const afterItems = Math.max(0, subtotalCents - itemsDiscountCents);
  const discountCents =
    discountType === "PERCENT" ? Math.floor((afterItems * discountValue + 5000) / 10000) : Math.min(discountValue, afterItems);
  return { subtotalCents, itemsDiscountCents, discountCents, totalCents: afterItems - discountCents };
}

export const discountLabel = (type: QuoteDiscountType, value: number) =>
  type === "PERCENT" ? `Desconto geral (${bpToInput(value)}%)` : "Desconto geral";

export const STATUS: Record<QuoteStatus, { label: string; tone: string }> = {
  DRAFT: { label: "Rascunho", tone: "bg-white/10 text-[#d4d4d4]" },
  SENT: { label: "Enviado", tone: "bg-[#069ed4]/15 text-[#5cc6f0]" },
  VIEWED: { label: "Visualizado", tone: "bg-[#a78bfa]/15 text-[#c4b5fd]" },
  ACCEPTED: { label: "Aceito", tone: "bg-[#5fa37b]/20 text-[#8fd1aa]" },
  REJECTED: { label: "Recusado", tone: "bg-[#d64545]/15 text-[#ff8a8a]" },
  EXPIRED: { label: "Expirado", tone: "bg-[#f59e0b]/15 text-[#fbbf24]" },
};

export const STATUS_ORDER: QuoteStatus[] = ["DRAFT", "SENT", "VIEWED", "ACCEPTED", "REJECTED", "EXPIRED"];

/** Link público montado no domínio atual do catálogo. */
export const publicQuoteUrl = (token: string) => `${window.location.origin}/orcamento/${token}`;

export function whatsappShareUrl(client: string, number: number, url: string) {
  const text = `Olá, ${client}! Seu orçamento nº ${formatQuoteNumber(number)} está disponível.\nAcesse o link abaixo para visualizar os produtos e as condições:\n${url}`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export const pdfFileName = (number: number, version?: number) =>
  `orcamento-${formatQuoteNumber(number)}${version && version > 1 ? `-v${version}` : ""}.pdf`;
