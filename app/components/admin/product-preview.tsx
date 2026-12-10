"use client";

import { useWatch } from "react-hook-form";
import type { ProductFormInput } from "@/app/schemas/product-form.schema";
import { brl } from "@/lib/catalog";
import { ProductCard } from "../catalog/product-card";

const safe = (value: number) => (Number.isFinite(value) ? value : 0);

/** "Pré-visualização — como fica no catálogo", atualizada enquanto o formulário é preenchido. */
export function ProductPreview({ cover, hasVideo }: { cover?: string; hasVideo: boolean }) {
  const values = useWatch<ProductFormInput>() as ProductFormInput;

  const tiers = (values.tiers ?? []).map((t, i) => ({ id: String(i), quantity: safe(t.quantity), price: safe(t.price) }));
  const priced = tiers.filter(t => t.price > 0);
  const groups = (values.groups ?? []).map((g, i) => ({
    id: String(i),
    name: g.name,
    options: (g.options ?? []).map((o, j) => ({ id: String(j), label: o.label, extraPrice: safe(o.extraPrice) })),
  }));

  return (
    <aside className="preview-sticky">
      <div className="panel">
        <div className="panel-head">
          <div>
            <h2>Pré-visualização</h2>
            <p>Como fica no catálogo</p>
          </div>
        </div>
        <div className="panel-body">
          <ProductCard
            product={{
              name: values.name || "Nome do produto",
              dimension: values.dimension ?? "",
              images: cover ? [{ id: "cover", url: cover, alt: "" }] : [],
              tiers,
              groups,
              video: hasVideo || null,
            }}
            fromPrice={priced.length ? Math.min(...priced.map(t => t.price)) : 0}
          />
          <div className="preview-calc">
            {tiers
              .filter(t => t.quantity)
              .map(t => (
                <div key={t.id}>
                  <span>{t.quantity} un.</span>
                  <strong>
                    {brl(t.price)} <span style={{ color: "var(--muted)", fontWeight: 500 }}>({brl(t.price / t.quantity)}/un)</span>
                  </strong>
                </div>
              ))}
          </div>
        </div>
      </div>
    </aside>
  );
}
