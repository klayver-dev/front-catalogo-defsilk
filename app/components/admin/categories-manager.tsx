"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { categoryFormSchema, type CategoryFormInput, type CategoryFormOutput } from "@/app/schemas/admin.schema";
import {
  useAdminCategories,
  useCreateCategory,
  useDeleteCategory,
  useRenameCategory,
  useReorderCategories,
} from "@/hooks/use-admin";
import { ApiError, errorMessage } from "@/lib/api";
import { toast } from "@/store/toast.store";
import type { AdminCategory } from "@/types/api";
import { IconEdit, IconPlus, IconSearch, IconTrash } from "../icons";
import { ConfirmDialog, FormModal } from "./dialog";
import { Pagination } from "./pagination";

const PAGE_SIZE = 10;

/** Lista de categorias com filtros, paginação, cadastro/edição em modal e exclusão com confirmação. */
export function CategoriesManager() {
  const categories = useAdminCategories();
  const reorder = useReorderCategories();
  const remove = useDeleteCategory();
  const [q, setQ] = useState("");
  const [usage, setUsage] = useState<"" | "with" | "without">("");
  const [page, setPage] = useState(1);
  // null = fechado · "new" = cadastro · categoria = edição
  const [editing, setEditing] = useState<AdminCategory | "new" | null>(null);
  const [deleting, setDeleting] = useState<AdminCategory | null>(null);

  const all = categories.data ?? [];
  const term = q.trim().toLowerCase();
  const filtering = Boolean(term || usage);
  const list = all.filter(
    c =>
      (!term || c.name.toLowerCase().includes(term)) &&
      (!usage || (usage === "with" ? c.productCount > 0 : c.productCount === 0)),
  );
  const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  const currentPage = Math.min(page, pages);
  const pageItems = list.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  /** Move na ordem geral do catálogo (desativado enquanto há filtro, para não confundir posições). */
  function move(category: AdminCategory, delta: -1 | 1) {
    const ids = all.map(c => c.id);
    const from = ids.indexOf(category.id);
    const to = from + delta;
    if (to < 0 || to >= ids.length) return;
    [ids[from], ids[to]] = [ids[to], ids[from]];
    reorder.mutate(ids, { onError: error => toast(errorMessage(error, "Não foi possível reordenar")) });
  }

  function confirmDelete() {
    if (!deleting) return;
    remove.mutate(deleting.id, {
      onSuccess: () => {
        toast("Categoria excluída");
        setDeleting(null);
      },
      onError: error => toast(errorMessage(error, "Não foi possível excluir a categoria")),
    });
  }

  return (
    <>
      <div className="admin-top">
        <div>
          <h1>Categorias</h1>
          <p>Aparecem no menu do catálogo, nesta ordem.</p>
        </div>
        <button type="button" className="btn btn-accent" onClick={() => setEditing("new")}>
          <IconPlus />
          Adicionar
        </button>
      </div>

      <div className="panel">
        <div className="panel-head">
          <div className="filters">
            <label className="search">
              <IconSearch />
              <input
                type="search"
                placeholder="Buscar categoria..."
                value={q}
                onChange={e => {
                  setQ(e.target.value);
                  setPage(1);
                }}
              />
            </label>
            <select
              value={usage}
              onChange={e => {
                setUsage(e.target.value as "" | "with" | "without");
                setPage(1);
              }}
              aria-label="Filtrar por uso"
            >
              <option value="">Todas</option>
              <option value="with">Com produtos</option>
              <option value="without">Sem produtos</option>
            </select>
            {categories.data ? (
              <span className="result-count">
                {list.length} {list.length === 1 ? "categoria" : "categorias"}
              </span>
            ) : null}
          </div>
        </div>
        <table className="table">
          <thead>
            <tr>
              <th>Ordem</th>
              <th>Nome</th>
              <th>Produtos</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {categories.isPending ? (
              Array.from({ length: 5 }, (_, i) => (
                <tr key={i} aria-hidden="true">
                  <td colSpan={4} className="td-prod">
                    <div className="skeleton" style={{ height: 18, width: `${40 + ((i * 13) % 30)}%` }} />
                  </td>
                </tr>
              ))
            ) : categories.isError ? (
              <tr>
                <td colSpan={4}>
                  <div className="empty" style={{ margin: "12px 0" }}>
                    {errorMessage(categories.error, "Não foi possível carregar as categorias.")}
                    <br />
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => void categories.refetch()}>
                      Tentar novamente
                    </button>
                  </div>
                </td>
              </tr>
            ) : pageItems.length ? (
              pageItems.map(category => {
                const position = all.indexOf(category);
                return (
                  <tr key={category.id}>
                    <td className="td-muted">
                      <div className="order-btns">
                        <button
                          type="button"
                          onClick={() => move(category, -1)}
                          disabled={filtering || position === 0 || reorder.isPending}
                          aria-label={`Subir ${category.name}`}
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          onClick={() => move(category, 1)}
                          disabled={filtering || position === all.length - 1 || reorder.isPending}
                          aria-label={`Descer ${category.name}`}
                        >
                          ↓
                        </button>
                      </div>
                    </td>
                    <td className="td-prod">
                      <strong>{category.name}</strong>
                    </td>
                    <td>
                      <span className={`tag ${category.productCount ? "tag-accent" : "tag-gray"}`}>
                        {category.productCount} {category.productCount === 1 ? "produto" : "produtos"}
                      </span>
                    </td>
                    <td className="td-actions">
                      <div className="row-actions">
                        <button type="button" className="btn btn-outline btn-sm" onClick={() => setEditing(category)}>
                          <IconEdit />
                          <span>Editar</span>
                        </button>
                        <button type="button" className="icon-del" onClick={() => setDeleting(category)} aria-label={`Excluir ${category.name}`}>
                          <IconTrash />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={4}>
                  <div className="empty" style={{ margin: "12px 0" }}>
                    {all.length ? "Nenhuma categoria encontrada." : "Nenhuma categoria ainda."}
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
        <Pagination page={currentPage} pageSize={PAGE_SIZE} total={list.length} onChange={setPage} label="categorias" />
      </div>

      {editing ? (
        <CategoryModal category={editing === "new" ? null : editing} onClose={() => setEditing(null)} />
      ) : null}

      {deleting ? (
        deleting.productCount > 0 ? (
          <ConfirmDialog
            title="Não dá para excluir ainda"
            message={
              <>
                <b>{deleting.name}</b> tem {deleting.productCount} {deleting.productCount === 1 ? "produto" : "produtos"}. Mova ou
                exclua esses produtos antes de excluir a categoria.
              </>
            }
            onCancel={() => setDeleting(null)}
          />
        ) : (
          <ConfirmDialog
            title="Excluir categoria?"
            message={
              <>
                A categoria <b>{deleting.name}</b> será excluída e não pode ser recuperada.
              </>
            }
            pending={remove.isPending}
            onConfirm={confirmDelete}
            onCancel={() => setDeleting(null)}
          />
        )
      ) : null}
    </>
  );
}

function CategoryModal({ category, onClose }: { category: AdminCategory | null; onClose: () => void }) {
  const create = useCreateCategory();
  const rename = useRenameCategory();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CategoryFormInput, unknown, CategoryFormOutput>({
    resolver: zodResolver(categoryFormSchema),
    defaultValues: { name: category?.name ?? "" },
  });

  const onSubmit = handleSubmit(async ({ name }) => {
    try {
      if (category) {
        if (name !== category.name) await rename.mutateAsync({ id: category.id, name });
        toast("Categoria atualizada");
      } else {
        await create.mutateAsync(name);
        toast("Categoria criada");
      }
      onClose();
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) setError("name", { message: error.message });
      toast(errorMessage(error, "Não foi possível salvar a categoria"));
    }
  });

  return (
    <FormModal
      title={category ? "Editar categoria" : "Nova categoria"}
      subtitle={category ? undefined : "Ela entra no fim da lista; depois você pode mudar a ordem."}
      onClose={onClose}
      onSubmit={onSubmit}
      submitLabel={category ? "Salvar alterações" : "Cadastrar categoria"}
      pending={isSubmitting}
    >
      <label className="field">
        <span>Nome *</span>
        <input
          className={`input${errors.name ? " has-error" : ""}`}
          placeholder="Ex.: Caixas"
          maxLength={60}
          autoFocus
          {...register("name")}
        />
        {errors.name ? <em className="field-error">{errors.name.message}</em> : null}
      </label>
    </FormModal>
  );
}
