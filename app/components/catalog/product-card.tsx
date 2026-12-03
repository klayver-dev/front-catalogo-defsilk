import Link from "next/link";
import { brl, coverImage, hasVariations, minPrice } from "@/lib/catalog";
import type { Product } from "@/types/api";
import { IconPlay } from "../icons";

type CardData = Pick<Product, "name" | "dimension" | "images" | "tiers" | "groups"> & { video: unknown };

type CardProps = {
  product: CardData;
  href?: string;
  compact?: boolean;
  /** Preço "a partir de" já calculado (a pré-visualização ignora quantidades sem preço). */
  fromPrice?: number;
};

/** Card do produto. Sem `href` vira só visual (pré-visualização no painel). */
export function ProductCard({ product, href, compact = false, fromPrice }: CardProps) {
  const body = (
    <>
      <div className="card-media">
        {/* eslint-disable-next-line @next/next/no-img-element -- imagens do Vercel Blob com o recorte do CSS original */}
        <img src={coverImage(product)} alt={compact ? "" : product.name} loading="lazy" />
        {product.dimension ? <span className="chip chip-dim">{product.dimension}</span> : null}
        {!compact && hasVariations(product) ? <span className="chip chip-var">variações</span> : null}
        {!compact && product.video ? (
          <span className="chip-video" title="Tem vídeo">
            <IconPlay />
          </span>
        ) : null}
      </div>
      <div className="card-body">
        <h3>{product.name}</h3>
        <small>a partir de</small>
        <div className="price">{brl(fromPrice ?? minPrice(product))}</div>
        <span className="btn btn-accent btn-sm btn-block">Ver opções</span>
      </div>
    </>
  );

  return href ? (
    <Link className="card" href={href}>
      {body}
    </Link>
  ) : (
    <div className="card">{body}</div>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="card is-skeleton" aria-hidden="true">
      <div className="card-media" />
      <div className="card-body">
        <div className="skeleton" style={{ height: 16, width: "80%" }} />
        <div className="skeleton" style={{ height: 10, width: "40%", marginTop: 8 }} />
        <div className="skeleton" style={{ height: 20, width: "55%", margin: "6px 0 12px" }} />
        <div className="skeleton" style={{ height: 34, borderRadius: 999 }} />
      </div>
    </div>
  );
}
