"use client";

import { useFieldArray, useFormContext } from "react-hook-form";
import type { ProductFormInput } from "@/app/schemas/product-form.schema";
import { IconPlus, IconTrash } from "../icons";
import { WithHelp } from "../help";

/** Seção "3. Quantidades e preços". */
export function TiersFields() {
  const { control, register, getValues } = useFormContext<ProductFormInput>();
  const { fields, append, remove } = useFieldArray({ control, name: "tiers" });

  function addTier() {
    const tiers = getValues("tiers");
    const last = tiers[tiers.length - 1];
    append({ quantity: last?.quantity ? last.quantity * 2 : 100, price: Number.NaN });
  }

  return (
    <section className="panel">
      <div className="panel-head">
        <div>
          <h2>
            <WithHelp k="product.tiers">3. Quantidades e preços</WithHelp>
          </h2>
          <p>Preço do lote para cada quantidade.</p>
        </div>
      </div>
      <div className="panel-body">
        <div className="price-rows">
          {fields.map((field, i) => (
            <div className="price-row" key={field.id}>
              <label className="field">
                <span>Quantidade</span>
                <div className="input-suffix">
                  <input className="input" type="number" min={1} inputMode="numeric" {...register(`tiers.${i}.quantity`, { valueAsNumber: true })} />
                  <b>un.</b>
                </div>
              </label>
              <label className="field">
                <span>Preço do lote</span>
                <div className="input-prefix">
                  <b>R$</b>
                  <input
                    className="input"
                    type="number"
                    min={0}
                    step="0.01"
                    inputMode="decimal"
                    placeholder="0,00"
                    {...register(`tiers.${i}.price`, { valueAsNumber: true })}
                  />
                </div>
              </label>
              <button type="button" className="icon-del" onClick={() => remove(i)} aria-label="Remover">
                <IconTrash />
              </button>
            </div>
          ))}
        </div>
        <button type="button" className="add-link" onClick={addTier}>
          <IconPlus />
          Adicionar quantidade
        </button>
      </div>
    </section>
  );
}

function GroupEditor({ index, onRemove }: { index: number; onRemove: () => void }) {
  const { control, register, setFocus } = useFormContext<ProductFormInput>();
  const { fields, append, remove } = useFieldArray({ control, name: `groups.${index}.options` });

  return (
    <div className="group">
      <div className="group-head">
        <input className="input" placeholder="Nome do grupo (ex.: Papel)" {...register(`groups.${index}.name`)} />
        <button type="button" className="icon-del" onClick={onRemove} aria-label="Remover grupo">
          <IconTrash />
        </button>
      </div>
      <div className="group-body">
        {fields.map((field, oi) => (
          <div className="opt-row" key={field.id}>
            <input className="input" placeholder="Opção (ex.: Couchê 250g)" {...register(`groups.${index}.options.${oi}.label`)} />
            <div className="input-prefix">
              <b>+R$</b>
              <input
                className="input"
                style={{ paddingLeft: 46 }}
                type="number"
                step="0.01"
                min={0}
                inputMode="decimal"
                placeholder="0"
                {...register(`groups.${index}.options.${oi}.extraPrice`, { valueAsNumber: true })}
              />
            </div>
            <button type="button" className="icon-del" onClick={() => remove(oi)} aria-label="Remover opção">
              <IconTrash />
            </button>
          </div>
        ))}
        <button
          type="button"
          className="add-link"
          onClick={() => {
            append({ label: "", extraPrice: Number.NaN });
            setTimeout(() => setFocus(`groups.${index}.options.${fields.length}.label`));
          }}
        >
          <IconPlus />
          Adicionar opção
        </button>
      </div>
    </div>
  );
}

/** Seção "4. Variações". */
export function GroupsFields() {
  const { control, setFocus } = useFormContext<ProductFormInput>();
  const { fields, append, remove } = useFieldArray({ control, name: "groups" });

  return (
    <section className="panel">
      <div className="panel-head">
        <div>
          <h2>
            <WithHelp k="product.groups">4. Variações</WithHelp>
          </h2>
          <p>Papel, impressão, acabamento… Com 1 opção aparece fixo; com 2+ vira seleção.</p>
        </div>
      </div>
      <div className="panel-body">
        <p className="hint">“Valor adicional” soma ao preço do lote quando o cliente escolhe a opção (deixe 0 se não muda o preço).</p>
        <div className="group-list">
          {fields.length ? (
            fields.map((field, gi) => <GroupEditor key={field.id} index={gi} onRemove={() => remove(gi)} />)
          ) : (
            <div className="empty" style={{ padding: 24 }}>
              Nenhuma variação. O produto terá só as quantidades.
            </div>
          )}
        </div>
        <button
          type="button"
          className="add-link"
          onClick={() => {
            append({ name: "", options: [{ label: "", extraPrice: Number.NaN }] });
            setTimeout(() => setFocus(`groups.${fields.length}.name`));
          }}
        >
          <IconPlus />
          Adicionar grupo de variação
        </button>
      </div>
    </section>
  );
}
