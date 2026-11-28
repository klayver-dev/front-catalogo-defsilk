"use client";

import { brl, waLink } from "@/lib/catalog";
import { useBodyScrollLock } from "@/hooks/use-ui-effects";
import { cartTotal, useCartStore } from "@/store/cart.store";
import { IconClose, IconWhatsapp } from "../icons";

/** Carrinho em gaveta lateral; o pedido é finalizado no WhatsApp da loja. */
export function CartDrawer({ whatsapp }: { whatsapp?: string }) {
  const { items, isOpen, close, remove, clear } = useCartStore();
  useBodyScrollLock(isOpen);

  const total = cartTotal(items);
  const lines = items.map(
    (item, index) => `${index + 1}. *${item.name}* — ${item.qty} un.\n   ${item.options.join(" | ")}\n   ${brl(item.price)}`,
  );
  const sendHref = whatsapp
    ? waLink(whatsapp, `Olá! Gostaria de fazer este pedido:\n\n${lines.join("\n\n")}\n\n*Total: ${brl(total)}*`)
    : undefined;

  return (
    <div>
      <div className={`overlay${isOpen ? " open" : ""}`} onClick={close} />
      <aside className={`drawer${isOpen ? " open" : ""}`} aria-label="Carrinho" aria-hidden={!isOpen}>
        <div className="drawer-head">
          <h3>Seu carrinho</h3>
          <button type="button" className="icon-btn" onClick={close} aria-label="Fechar">
            <IconClose />
          </button>
        </div>
        <div className="drawer-body">
          {items.length ? (
            items.map(item => (
              <div className="cart-item" key={item.key}>
                {/* eslint-disable-next-line @next/next/no-img-element -- miniatura do Blob */}
                <img src={item.image} alt="" />
                <div>
                  <h4>{item.name}</h4>
                  <p>
                    {item.qty} un. · {item.options.join(" · ")}
                  </p>
                  <button type="button" className="link-remove" onClick={() => remove(item.key)}>
                    Remover
                  </button>
                </div>
                <div className="price">{brl(item.price)}</div>
              </div>
            ))
          ) : (
            <div className="empty" style={{ marginTop: 20 }}>
              Seu carrinho está vazio.
              <br />
              Escolha um produto para começar.
            </div>
          )}
        </div>
        <div className="drawer-foot">
          <div className="total-row">
            <span>Total</span>
            <strong>{brl(total)}</strong>
          </div>
          <a className={`btn btn-green btn-block${items.length ? "" : " hidden"}`} href={sendHref} target="_blank" rel="noopener">
            <IconWhatsapp />
            Finalizar pedido no WhatsApp
          </a>
          <button type="button" className={`btn btn-ghost btn-sm${items.length ? "" : " hidden"}`} onClick={clear}>
            Limpar carrinho
          </button>
        </div>
      </aside>
    </div>
  );
}
