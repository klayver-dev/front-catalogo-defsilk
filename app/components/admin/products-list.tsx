"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";
import { useAdminCategories, useAdminProducts, useDeleteProduct, useToggleVisibility } from "@/hooks/use-admin";
import { errorMessage } from "@/lib/api";
import { brl, coverImage, minPrice } from "@/lib/catalog";
import { toast } from "@/store/toast.store";
import type { Product } from "@/types/api";
import { IconEdit, IconPlus, IconSearch, IconTrash } from "../icons";
import { Pagination } from "./pagination";
import { ProductFormModal } from "./product-form";

const PAGE_SIZE = 10;

export function ProductsList() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const products = useAdminProducts();
  const categories = useAdminCategories();
  const toggle = useToggleVisibility();
  const remove = useDeleteProduct();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [page, setPage] = useState(1);

  // Modal de cadastro/edição controlado pela URL (?novo=1 ou ?editar=<id>).
  const editingId = params.get("editar");
  const modalOpen = params.has("novo") || Boolean(editingId);
  const openModal = (query: string) => router.replace(`${pathname}?${query}`, { scroll: false });
  const closeModal = useCallback(() => router.replace(pathname, { scroll: false }), [router, pathname]);

  const all = products.data ?? [];
  const term = q.trim().toLowerCase();
  const list = all.filter(p => (!cat || p.categoryId === cat) && (!term || p.name.toLowerCase().includes(term)));
  const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  const currentPage = Math.min(page, pages); // ex.: após excluir o último item da página
  const pageItems = list.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  function onToggle(product: Product, active: boolean) {
    toggle.mutate(
      { id: product.id, active },
      {
        onSuccess: () => toast(active ? "Produto visível no catálogo" : "Produto oculto do catálogo"),
        onError: error => toast(errorMessage(error, "Não foi possível alterar a visibilidade")),
      },
    );
  }

  function onDelete(product: Product) {
    if (!confirm(`Excluir "${product.name}"? Essa ação não pode ser desfeita.`)) return;
    remove.mutate(product.id, {
      onSuccess: () => toast("Produto excluído"),
      onError: error => toast(errorMessage(error, "Não foi possível excluir o produto")),
    });
  }

  return (
    <>
      <div className="admin-top">
        <div>
          <h1>Produtos</h1>
          <p>Cadastre e organize os itens do seu catálogo.</p>
        </div>
        <button type="button" className="btn btn-green" onClick={() => openModal("novo=1")}>
          <IconPlus />
          Novo produto
        </button>
      </div>
      <div className="stats">
        <div className="stat">
          <small>Produtos</small>
          <strong>{products.data ? all.length : "–"}</strong>
        </div>
        <div className="stat">
          <small>Visíveis</small>
          <strong>{products.data ? all.filter(p => p.active).length : "–"}</strong>
        </div>
        <div className="stat">
          <small>Categorias</small>
          <strong>{categories.data ? categories.data.length : "–"}</strong>
        </div>
      </div>
      <div className="panel">
        <div className="panel-head">
          <div className="toolbar" style={{ width: "100%" }}>
            <label className="search">
              <IconSearch />
              <input type="search" placeholder="Buscar produto..." value={q} onChange={e => {
                  setQ(e.target.value);
                  setPage(1);
                }} />
            </label>
            <select style={{ maxWidth: 220 }} value={cat} onChange={e => {
                setCat(e.target.value);
                setPage(1);
              }} aria-label="Filtrar por categoria">
              <option value="">Todas as categorias</option>
              {categories.data?.map(c => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <table className="table">
          <thead>
            <tr>
              <th>Produto</th>
              <th>Categoria</th>
              <th>A partir de</th>
              <th>Visível</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {products.isPending ? (
              Array.from({ length: 4 }, (_, i) => (
                <tr key={i} aria-hidden="true">
                  <td className="td-prod" colSpan={5}>
                    <div className="prod-cell">
                      <div className="skeleton" style={{ width: 48, height: 48 }} />
                      <div style={{ flex: 1, display: "grid", gap: 6 }}>
                        <div className="skeleton" style={{ height: 14, width: "40%" }} />
                        <div className="skeleton" style={{ height: 10, width: "25%" }} />
                      </div>
                    </div>
                  </td>
                </tr>
              ))
            ) : products.isError ? (
              <tr>
                <td colSpan={5}>
                  <div className="empty" style={{ margin: "12px 0" }}>
                    {errorMessage(products.error, "Não foi possível carregar os produtos.")}
                    <br />
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => void products.refetch()}>
                      Tentar novamente
                    </button>
                  </div>
                </td>
              </tr>
            ) : list.length ? (
              pageItems.map(p => (
                <tr key={p.id}>
                  <td className="td-prod">
                    <div className="prod-cell">
                      {/* eslint-disable-next-line @next/next/no-img-element -- miniatura do Blob */}
                      <img src={coverImage(p)} alt="" />
                      <div>
                        <strong>{p.name}</strong>
                        <small>
                          {p.dimension}
                          {p.dimension ? " · " : ""}
                          {brl(minPrice(p))} · {p.category.name}
                        </small>
                      </div>
                    </div>
                  </td>
                  <td className="td-cat">
                    <span className="tag">{p.category.name}</span>
                  </td>
                  <td className="td-price">
                    <strong>{brl(minPrice(p))}</strong>
                  </td>
                  <td>
                    <label className="switch">
                      <input
                        type="checkbox"
                        checked={p.active}
                        onChange={e => onToggle(p, e.target.checked)}
                        aria-label={`Visível no catálogo: ${p.name}`}
                      />
                      <i />
                    </label>
                  </td>
                  <td className="td-actions">
                    <div className="row-actions">
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => openModal(`editar=${p.id}`)}>
                        <IconEdit />
                        <span>Editar</span>
                      </button>
                      <button
                        type="button"
                        className="icon-del"
                        onClick={() => onDelete(p)}
                        disabled={remove.isPending && remove.variables === p.id}
                        aria-label="Excluir"
                      >
                        <IconTrash />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={5}>
                  <div className="empty" style={{ margin: "12px 0" }}>
                    Nenhum produto encontrado.
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
        <Pagination
          page={currentPage}
          pageSize={PAGE_SIZE}
          total={list.length}
          onChange={next => {
            setPage(next);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        />
      </div>
      {modalOpen ? <ProductFormModal productId={editingId} onClose={closeModal} /> : null}
    </>
  );
}
