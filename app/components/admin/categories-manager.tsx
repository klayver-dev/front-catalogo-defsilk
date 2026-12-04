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
import { toast } from "react-toastify";
import type { AdminCategory } from "@/types/api";
import { IconEdit, IconPlus, IconSearch, IconTrash } from "../icons";
import { ConfirmDialog, FormModal } from "./dialog";
import { Pagination } from "./pagination";
import { SortableTh, SortSelect, sortList, useSort } from "./sortable";

const PAGE_SIZE = 10;

type SortKey = "position" | "name" | "products";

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
  const { sort, setSort, toggle } = useSort<SortKey>({ key: "position", dir: "asc" });
  const [dragId, setDragId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const position = (c: AdminCategory) => all.indexOf(c);
  const list = sortList(
    all.filter(
      c =>
        (!term || c.name.toLowerCase().includes(term)) &&
        (!usage || (usage === "with" ? c.productCount > 0 : c.productCount === 0)),
    ),
    sort,
    { position, name: c => c.name, products: c => c.productCount },
  );
  // Arrastar só faz sentido vendo a ordem real do catálogo (sem filtro, ordenado por posição crescente).
  const canReorder = !filtering && sort.key === "position" && sort.dir === "asc" && !reorder.isPending;
  const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  const currentPage = Math.min(page, pages);
  const pageItems = list.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  /** Coloca a categoria na posição `to` da ordem geral do catálogo. */
  function moveTo(id: string, to: number) {
    const ids = all.map(c => c.id);
    const from = ids.indexOf(id);
    if (from < 0 || to < 0 || to >= ids.length || from === to) return;
    ids.splice(to, 0, ...ids.splice(from, 1));
    reorder.mutate(ids, { onError: error => toast.error(errorMessage(error, "Não foi possível reordenar")) });
  }

  function endDrag() {
    setDragId(null);
    setOverId(null);
  }

  function confirmDelete() {
    if (!deleting) return;
    remove.mutate(deleting.id, {
      onSuccess: () => {
        toast.success("Categoria excluída");
        setDeleting(null);
      },
      onError: error => toast.error(errorMessage(error, "Não foi possível excluir a categoria")),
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
            <SortSelect
              sort={sort}
              onChange={setSort}
              options={[
                { key: "position", label: "Ordem" },
                { key: "name", label: "Nome" },
                { key: "products", label: "Produtos" },
              ]}
            />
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
              <SortableTh label="Ordem" sortKey="position" sort={sort} onSort={toggle} className="w-32" />
              <SortableTh label="Nome" sortKey="name" sort={sort} onSort={toggle} />
              <SortableTh label="Produtos" sortKey="products" sort={sort} onSort={toggle} />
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
                const index = position(category);
                return (
                  <tr
                    key={category.id}
                    draggable={canReorder}
                    onDragStart={event => {
                      event.dataTransfer.effectAllowed = "move";
                      setDragId(category.id);
                    }}
                    onDragOver={event => {
                      if (!dragId) return;
                      event.preventDefault();
                      setOverId(category.id);
                    }}
                    onDrop={event => {
                      event.preventDefault();
                      if (dragId) moveTo(dragId, index);
                      endDrag();
                    }}
                    onDragEnd={endDrag}
                    className={`${dragId === category.id ? "opacity-40" : ""} ${
                      overId === category.id && dragId !== category.id ? "[&>td]:shadow-[inset_0_2px_0_var(--accent)]" : ""
                    }`}
                  >
                    <td className="td-muted">
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          disabled={!canReorder}
                          onKeyDown={event => {
                            if (event.key === "ArrowUp" || event.key === "ArrowDown") {
                              event.preventDefault();
                              moveTo(category.id, index + (event.key === "ArrowUp" ? -1 : 1));
                            }
                          }}
                          title={canReorder ? "Arraste para mudar a ordem (ou use ↑ ↓)" : "Limpe os filtros e ordene por Ordem ↑ para arrastar"}
                          aria-label={`Mover ${category.name} (posição ${index + 1})`}
                          className="grid size-7 place-items-center rounded-md border-0 bg-transparent text-(--muted) enabled:cursor-grab enabled:hover:bg-(--surface-2) enabled:hover:text-(--text) disabled:cursor-default disabled:opacity-30"
                        >
                          <svg viewBox="0 0 10 16" className="h-4 w-2.5" fill="currentColor" aria-hidden="true">
                            {[2, 8, 14].flatMap(y => [<circle key={`a${y}`} cx="2" cy={y} r="1.5" />, <circle key={`b${y}`} cx="8" cy={y} r="1.5" />])}
                          </svg>
                        </button>
                        <span className="tabular-nums">{index + 1}º</span>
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
        toast.success("Categoria atualizada");
      } else {
        await create.mutateAsync(name);
        toast.success("Categoria criada");
      }
      onClose();
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) setError("name", { message: error.message });
      toast.error(errorMessage(error, "Não foi possível salvar a categoria"));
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
