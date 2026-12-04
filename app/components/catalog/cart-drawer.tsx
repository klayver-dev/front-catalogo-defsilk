"use client";

import { useEffect, useState, type FormEvent, type MouseEvent } from "react";
import { useCartSync } from "@/hooks/use-cart-sync";
import { brl, waLink } from "@/lib/catalog";
import { useBodyScrollLock } from "@/hooks/use-ui-effects";
import { cartTotal, itemCount, itemTotal, useCartStore } from "@/store/cart.store";
import { toast } from "react-toastify";
import { IconCart, IconClose, IconMinus, IconPlus, IconTag, IconTrash, IconWhatsapp } from "../icons";

/** Carrinho em gaveta lateral (visual escuro com verde); o pedido é finalizado no WhatsApp da loja. */
export function CartDrawer({ whatsapp }: { whatsapp?: string }) {
  const { items, isOpen, close, remove, clear, setCount } = useCartStore();
  const [couponInput, setCouponInput] = useState("");
  const [coupon, setCoupon] = useState("");
  const [checking, setChecking] = useState(false);
  const syncCart = useCartSync();
  useBodyScrollLock(isOpen);

  // Ao abrir o carrinho, confere de novo com o catálogo (preço, foto, se o produto ainda existe).
  useEffect(() => {
    if (isOpen) void syncCart();
  }, [isOpen, syncCart]);

  const total = cartTotal(items);
  const units = items.reduce((sum, item) => sum + itemCount(item), 0);
  const lines = items.map((item, index) => {
    const count = itemCount(item);
    const head = count > 1 ? `${count}x *${item.name}* — ${item.qty} un. cada` : `*${item.name}* — ${item.qty} un.`;
    return `${index + 1}. ${head}\n   ${item.options.join(" | ")}\n   ${brl(itemTotal(item))}`;
  });
  const message = `Olá! Gostaria de fazer este pedido:\n\n${lines.join("\n\n")}\n\n*Total: ${brl(total)}*${coupon ? `\nCupom: *${coupon}*` : ""}`;
  const sendHref = whatsapp ? waLink(whatsapp, message) : undefined;

  /** Antes de ir para o WhatsApp, garante que o pedido usa os dados atuais; se algo mudou, mostra o carrinho atualizado. */
  async function checkout(event: MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    if (checking) return;
    setChecking(true);
    const upToDate = await syncCart();
    setChecking(false);
    if (upToDate && sendHref) window.open(sendHref, "_blank", "noopener");
  }

  function applyCoupon(event: FormEvent) {
    event.preventDefault();
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    setCoupon(code);
    setCouponInput("");
    toast.info("Cupom adicionado ao pedido — a loja confirma o desconto no WhatsApp");
  }

  return (
    <div>
      <div className={`overlay${isOpen ? " open" : ""}`} onClick={close} />
      <aside className={`drawer${isOpen ? " open" : ""}`} aria-label="Carrinho" aria-hidden={!isOpen}>
        <div className="drawer-head">
          <h3>
            <IconCart />
            Meu Carrinho {items.length ? <span>({units})</span> : null}
          </h3>
          <div className="drawer-head-actions">
            {items.length ? (
              <button type="button" className="drawer-icon danger" onClick={clear} aria-label="Esvaziar carrinho">
                <IconTrash />
              </button>
            ) : null}
            <button type="button" className="drawer-icon" onClick={close} aria-label="Fechar">
              <IconClose />
            </button>
          </div>
        </div>

        {items.length ? (
          <>
            <div className="drawer-body">
              {items.map(item => (
                <div className="cart-item" key={item.key}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- miniatura do Blob */}
                  <img src={item.image} alt="" />
                  <div className="cart-item-info">
                    <h4>{item.name}</h4>
                    <p>
                      {item.qty} unidades{item.options.length ? ` · ${item.options.join(" · ")}` : ""}
                    </p>
                    <strong className="cart-price">{brl(itemTotal(item))}</strong>
                    <div className="cart-item-row">
                      <div className="stepper">
                        <button
                          type="button"
                          onClick={() => setCount(item.key, itemCount(item) - 1)}
                          disabled={itemCount(item) <= 1}
                          aria-label="Diminuir"
                        >
                          <IconMinus />
                        </button>
                        <span>{itemCount(item)}</span>
                        <button type="button" onClick={() => setCount(item.key, itemCount(item) + 1)} aria-label="Aumentar">
                          <IconPlus />
                        </button>
                      </div>
                      <button type="button" className="drawer-icon danger sm" onClick={() => remove(item.key)} aria-label="Remover item">
                        <IconTrash />
                      </button>
                    </div>
                  </div>
                </div>
              ))}

              <form className="coupon" onSubmit={applyCoupon}>
                <label htmlFor="coupon">
                  <IconTag />
                  Tem um cupom de desconto?
                </label>
                <div className="coupon-row">
                  <input
                    id="coupon"
                    placeholder="Digite o código"
                    autoComplete="off"
                    value={couponInput}
                    onChange={event => setCouponInput(event.target.value)}
                  />
                  <button type="submit" disabled={!couponInput.trim()}>
                    Aplicar
                  </button>
                </div>
                {coupon ? (
                  <div className="coupon-applied">
                    Cupom <b>{coupon}</b> será enviado com o pedido
                    <button type="button" onClick={() => setCoupon("")} aria-label="Remover cupom">
                      <IconClose />
                    </button>
                  </div>
                ) : null}
              </form>
            </div>

            <div className="drawer-foot">
              <div className="sub-row">
                <span>
                  Subtotal ({units} {units === 1 ? "item" : "itens"})
                </span>
                <span>{brl(total)}</span>
              </div>
              <div className="total-row">
                <span>Total</span>
                <strong>{brl(total)}</strong>
              </div>
              <a
                className={`btn btn-accent btn-block btn-checkout ${checking ? "pointer-events-none opacity-70" : ""}`}
                href={sendHref}
                target="_blank"
                rel="noopener"
                onClick={checkout}
                aria-busy={checking}
              >
                <IconWhatsapp />
                {checking ? "Conferindo o pedido..." : "Finalizar no WhatsApp"}
              </a>
            </div>
          </>
        ) : (
          <div className="cart-empty">
            <div className="cart-empty-icon">
              <IconCart />
            </div>
            <h4>Seu carrinho está vazio</h4>
            <p>Adicione produtos para continuar</p>
            <button type="button" className="btn btn-outline-dark" onClick={close}>
              Continuar Comprando
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
