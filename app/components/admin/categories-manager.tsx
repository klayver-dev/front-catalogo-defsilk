"use client";

import { useState, type KeyboardEvent } from "react";
import { categoryNameSchema } from "@/app/schemas/admin.schema";
import {
  useAdminCategories,
  useCreateCategory,
  useDeleteCategory,
  useRenameCategory,
  useReorderCategories,
} from "@/hooks/use-admin";
import { errorMessage } from "@/lib/api";
import { toast } from "@/store/toast.store";
import type { AdminCategory } from "@/types/api";
import { IconPlus, IconTrash } from "../icons";

export function CategoriesManager() {
  const categories = useAdminCategories();
  const create = useCreateCategory();
  const rename = useRenameCategory();
  const reorder = useReorderCategories();
  const remove = useDeleteCategory();
  const [newName, setNewName] = useState("");

  const list = categories.data ?? [];

  function add() {
    const parsed = categoryNameSchema.safeParse(newName);
    if (!parsed.success) return;
    create.mutate(parsed.data, {
      onSuccess: () => {
        setNewName("");
        toast("Categoria criada");
      },
      onError: error => toast(errorMessage(error, "Não foi possível criar a categoria")),
    });
  }

  function onRename(category: AdminCategory, value: string) {
    const parsed = categoryNameSchema.safeParse(value);
    if (!parsed.success) return toast(parsed.error.issues[0].message);
    if (parsed.data === category.name) return;
    rename.mutate(
      { id: category.id, name: parsed.data },
      {
        onSuccess: () => toast("Categoria renomeada"),
        onError: error => toast(errorMessage(error, "Não foi possível renomear")),
      },
    );
  }

  function moveUp(index: number) {
    const ids = list.map(category => category.id);
    [ids[index - 1], ids[index]] = [ids[index], ids[index - 1]];
    reorder.mutate(ids, { onError: error => toast(errorMessage(error, "Não foi possível reordenar")) });
  }

  function onDelete(category: AdminCategory) {
    if (category.productCount > 0) return toast("Mova ou exclua os produtos desta categoria antes");
    if (!confirm(`Excluir a categoria "${category.name}"?`)) return;
    remove.mutate(category.id, {
      onSuccess: () => toast("Categoria excluída"),
      onError: error => toast(errorMessage(error, "Não foi possível excluir a categoria")),
    });
  }

  return (
    <>
      <div className="admin-top">
        <div>
          <h1>Categorias</h1>
          <p>Aparecem no menu lateral do catálogo, nesta ordem.</p>
        </div>
      </div>
      <div className="panel">
        <div className="panel-head" style={{ flexWrap: "nowrap" }}>
          <input
            className="input"
            placeholder="Nova categoria (ex.: Caixas)"
            value={newName}
            maxLength={60}
            onChange={e => setNewName(e.target.value)}
            onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => {
              if (e.key === "Enter") add();
            }}
          />
          <button type="button" className="btn btn-green" onClick={add} disabled={create.isPending}>
            <IconPlus />
            <span>Adicionar</span>
          </button>
        </div>
        <div className="panel-body" style={{ paddingTop: 6, paddingBottom: 6 }}>
          {categories.isPending ? (
            Array.from({ length: 3 }, (_, i) => (
              <div className="cat-row" key={i}>
                <div className="skeleton" style={{ height: 42 }} />
              </div>
            ))
          ) : categories.isError ? (
            <div className="empty" style={{ margin: "12px 0" }}>
              {errorMessage(categories.error, "Não foi possível carregar as categorias.")}
              <br />
              <button type="button" className="btn btn-outline btn-sm" onClick={() => void categories.refetch()}>
                Tentar novamente
              </button>
            </div>
          ) : list.length ? (
            list.map((category, i) => (
              <div className="cat-row" key={category.id}>
                <input
                  className="input"
                  defaultValue={category.name}
                  key={category.name}
                  maxLength={60}
                  aria-label="Nome da categoria"
                  onBlur={e => onRename(category, e.target.value)}
                  onKeyDown={e => {
                    if (e.key === "Enter") e.currentTarget.blur();
                  }}
                />
                <span className={`tag ${category.productCount ? "tag-green" : "tag-gray"}`}>
                  {category.productCount} {category.productCount === 1 ? "produto" : "produtos"}
                </span>
                <div className="row-actions">
                  <button
                    type="button"
                    className="icon-del"
                    style={{ color: "var(--ink)" }}
                    onClick={() => moveUp(i)}
                    aria-label="Subir"
                    disabled={!i || reorder.isPending}
                  >
                    ↑
                  </button>
                  <button type="button" className="icon-del" onClick={() => onDelete(category)} aria-label="Excluir">
                    <IconTrash />
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="empty" style={{ margin: "12px 0" }}>
              Nenhuma categoria ainda.
            </div>
          )}
        </div>
      </div>
    </>
  );
}
