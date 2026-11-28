import { IconWhatsapp } from "../icons";

/** Botão flutuante do WhatsApp. */
export function WhatsappFab({ href, onProduct = false }: { href?: string; onProduct?: boolean }) {
  return (
    <a className={`fab${onProduct ? " on-product" : ""}`} href={href} target="_blank" rel="noopener" aria-label="WhatsApp">
      <IconWhatsapp />
    </a>
  );
}
