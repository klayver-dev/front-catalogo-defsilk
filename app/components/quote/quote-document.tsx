/* Orçamento como o cliente vê: mesma folha na página pública e na pré-visualização do painel.
   Sempre clara ("papel"), independente do tema do painel. */
import { centsToBrl, discountLabel, formatDate, formatQuoteNumber } from "@/lib/quote";
import type { QuoteContent } from "@/types/api";
import type { ReactNode } from "react";

type Props = {
  content: QuoteContent;
  number: number | null;
  version?: number | null;
  /** Faixa logo abaixo do cabeçalho (ex.: status, aviso de pré-visualização). */
  banner?: ReactNode;
};

function Info({ label, value }: { label: string; value: string }) {
  if (!value) return null;
  return (
    <div className="min-w-0">
      <dt className="text-[11px] font-bold uppercase tracking-[.08em] text-[#6b726e]">{label}</dt>
      <dd className="m-0 mt-1 whitespace-pre-line break-words text-[14px] font-semibold text-[#171a18]">{value}</dd>
    </div>
  );
}

export function QuoteDocument({ content, number, version, banner }: Props) {
  const hasItemDiscount = content.items.some(item => item.discountCents > 0);

  return (
    <article className="overflow-hidden rounded-[18px] border border-[#e4e8e6] bg-white text-[#171a18] shadow-[0_1px_2px_rgba(0,0,0,.04),0_8px_24px_rgba(0,0,0,.07)]">
      <header className="flex flex-wrap items-center justify-between gap-4 bg-black px-5 py-5 sm:px-8">
        {/* eslint-disable-next-line @next/next/no-img-element -- logo estática */}
        <img src="/logo.png" alt="Déf Silk" className="h-12 w-auto sm:h-14" />
        <div className="text-right text-white">
          <p className="m-0 text-[11px] font-bold uppercase tracking-[.14em] text-[#5fa37b]">Orçamento</p>
          <p className="m-0 text-[22px] font-extrabold leading-tight">nº {number ? formatQuoteNumber(number) : "—"}</p>
          {version ? <p className="m-0 text-[12px] text-[#a1a1a1]">Versão {version}</p> : null}
        </div>
      </header>

      {banner}

      <div className="[display:grid] grid-cols-[minmax(0,1fr)] gap-6 px-5 py-6 sm:px-8 sm:py-8">
        <dl className="m-0 [display:grid] grid-cols-2 gap-x-6 gap-y-4 rounded-[14px] bg-[#f5f7f6] p-4 sm:grid-cols-3 sm:p-5">
          <div className="col-span-2 sm:col-span-3">
            <Info label="Cliente" value={content.client || "—"} />
          </div>
          <Info label="Emissão" value={formatDate(content.issueDate)} />
          <Info label="Válido até" value={formatDate(content.validUntil)} />
          <Info label="Prazo de entrega" value={content.deliveryTime} />
          <div className="col-span-2 sm:col-span-3">
            <Info label="Condições de pagamento" value={content.paymentTerms} />
          </div>
        </dl>

        {content.title || content.description ? (
          <section>
            {content.title ? <h2 className="m-0 text-[20px] font-extrabold leading-snug sm:text-[24px]">{content.title}</h2> : null}
            {content.description ? (
              <p className="m-0 mt-2 whitespace-pre-line text-[14.5px] leading-relaxed text-[#3b413e]">{content.description}</p>
            ) : null}
          </section>
        ) : null}

        <section>
          <h3 className="m-0 mb-3 text-[12px] font-bold uppercase tracking-[.1em] text-[#6b726e]">
            Produtos ({content.items.length})
          </h3>
          <div className="max-md:hidden grid-cols-[minmax(0,1fr)_70px_110px_100px_120px] gap-3 border-b border-[#e4e8e6] pb-2 text-[11px] font-bold uppercase tracking-[.06em] text-[#6b726e] md:grid">
            <span>Produto</span>
            <span className="text-right">Qtd.</span>
            <span className="text-right">Valor unit.</span>
            <span className="text-right">Desconto</span>
            <span className="text-right">Subtotal</span>
          </div>
          <ul className="m-0 list-none p-0">
            {content.items.map((item, index) => (
              <li
                key={index}
                className="[display:grid] grid-cols-[56px_minmax(0,1fr)] gap-x-3 gap-y-2 border-b border-[#e4e8e6] py-4 last:border-b-0 md:grid-cols-[minmax(0,1fr)_70px_110px_100px_120px] md:items-center"
              >
                <div className="contents md:flex md:min-w-0 md:items-center md:gap-3">
                  {item.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element -- foto guardada no orçamento
                    <img src={item.imageUrl} alt="" className="size-14 rounded-[10px] bg-[#f5f7f6] object-cover md:flex-none" />
                  ) : (
                    <div className="size-14 rounded-[10px] bg-[#eef1ef] md:flex-none" aria-hidden="true" />
                  )}
                  <div className="min-w-0">
                    <p className="m-0 text-[15px] font-bold leading-snug">{item.name}</p>
                    {item.unitLabel ? <p className="m-0 text-[12.5px] font-semibold text-[#3f7d58]">{item.unitLabel}</p> : null}
                    {item.description ? (
                      <p className="m-0 mt-1 whitespace-pre-line text-[12.5px] leading-snug text-[#6b726e]">{item.description}</p>
                    ) : null}
                  </div>
                </div>
                {/* Celular: valores numa linha abaixo do nome. */}
                <div className="col-span-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-[13px] md:hidden">
                  <span className="text-[#3b413e]">
                    {item.quantity} × {centsToBrl(item.unitPriceCents)}
                    {item.discountCents ? <span className="text-[#d64545]"> · −{centsToBrl(item.discountCents)}</span> : null}
                  </span>
                  <strong className="text-[15px]">{centsToBrl(item.totalCents)}</strong>
                </div>
                <span className="max-md:hidden text-right text-[14px] md:block">{item.quantity}</span>
                <span className="max-md:hidden text-right text-[14px] md:block">{centsToBrl(item.unitPriceCents)}</span>
                <span className={`max-md:hidden text-right text-[14px] md:block ${item.discountCents ? "text-[#d64545]" : "text-[#6b726e]"}`}>
                  {item.discountCents ? `−${centsToBrl(item.discountCents)}` : "—"}
                </span>
                <strong className="max-md:hidden text-right text-[15px] md:block">{centsToBrl(item.totalCents)}</strong>
              </li>
            ))}
          </ul>
          {!content.items.length ? <p className="m-0 py-6 text-center text-[14px] text-[#6b726e]">Nenhum produto adicionado.</p> : null}
        </section>

        <section className="ml-auto [display:grid] grid-cols-[minmax(0,1fr)] w-full max-w-[380px] gap-2 text-[14px]">
          <div className="flex justify-between gap-4">
            <span className="text-[#6b726e]">Subtotal</span>
            <span>{centsToBrl(content.subtotalCents)}</span>
          </div>
          {hasItemDiscount ? (
            <div className="flex justify-between gap-4">
              <span className="text-[#6b726e]">Descontos nos itens</span>
              <span className="text-[#d64545]">−{centsToBrl(content.itemsDiscountCents)}</span>
            </div>
          ) : null}
          {content.discountCents ? (
            <div className="flex justify-between gap-4">
              <span className="text-[#6b726e]">{discountLabel(content.discountType, content.discountValue)}</span>
              <span className="text-[#d64545]">−{centsToBrl(content.discountCents)}</span>
            </div>
          ) : null}
          <div className="mt-2 flex items-end justify-between gap-4 border-t-2 border-[#171a18] pt-3">
            <span className="[display:grid] gap-0.5">
              <span className="text-[14px] font-bold text-[#171a18]">Total</span>
              {content.discountCents || hasItemDiscount ? (
                <span className="text-[12px] font-semibold text-[#3f7d58]">
                  Você economiza {centsToBrl(content.discountCents + content.itemsDiscountCents)}
                </span>
              ) : null}
            </span>
            <span className="text-[26px] font-extrabold leading-none tracking-[-.01em] text-[#171a18] tabular-nums">{centsToBrl(content.totalCents)}</span>
          </div>
        </section>

        {content.notes ? (
          <section className="rounded-[14px] border border-dashed border-[#e4e8e6] p-4">
            <h3 className="m-0 mb-1 text-[12px] font-bold uppercase tracking-[.1em] text-[#6b726e]">Observações</h3>
            <p className="m-0 whitespace-pre-line text-[14px] leading-relaxed text-[#3b413e]">{content.notes}</p>
          </section>
        ) : null}
      </div>
    </article>
  );
}
