"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import {
  editAdminSchema,
  newAdminSchema,
  type EditAdminInput,
  type EditAdminOutput,
  type NewAdminInput,
} from "@/app/schemas/admin.schema";
import { useAdmins, useCreateAdmin, useDeleteAdmin, useUpdateAdmin } from "@/hooks/use-admin";
import { ApiError, errorMessage } from "@/lib/api";
import { useAuthStore } from "@/store/auth.store";
import { toast } from "react-toastify";
import type { AdminUser } from "@/types/api";
import { IconEdit, IconPlus, IconSearch, IconTrash } from "../icons";
import { ConfirmDialog, FormModal, PasswordInput } from "./dialog";
import { Pagination } from "./pagination";
import { SortableTh, SortSelect, sortList, useSort } from "./sortable";

const PAGE_SIZE = 10;

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(part => part[0]?.toUpperCase())
    .join("");

const formatDate = (iso: string) => new Date(iso).toLocaleDateString("pt-BR");

/** Administradores: lista com busca e paginação, cadastro/edição em modal e exclusão com confirmação. */
export function AdminsManager() {
  const admins = useAdmins();
  const remove = useDeleteAdmin();
  const currentId = useAuthStore(state => state.admin?.id);
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<AdminUser | "new" | null>(null);
  const [deleting, setDeleting] = useState<AdminUser | null>(null);

  const all = admins.data ?? [];
  const term = q.trim().toLowerCase();
  const { sort, setSort, toggle } = useSort<"name" | "createdAt">({ key: "name", dir: "asc" });
  const list = sortList(
    all.filter(a => !term || `${a.name} ${a.email}`.toLowerCase().includes(term)),
    sort,
    { name: a => a.name, createdAt: a => Date.parse(a.createdAt) },
  );
  const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  const currentPage = Math.min(page, pages);
  const pageItems = list.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  function confirmDelete() {
    if (!deleting) return;
    remove.mutate(deleting.id, {
      onSuccess: () => {
        toast.success("Administrador excluído");
        setDeleting(null);
      },
      onError: error => toast.error(errorMessage(error, "Não foi possível excluir o administrador")),
    });
  }

  return (
    <>
      <div className="admin-top">
        <div>
          <h1>Administradores</h1>
          <p>Quem pode entrar no painel e gerenciar o catálogo.</p>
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
                placeholder="Buscar por nome ou e-mail..."
                value={q}
                onChange={e => {
                  setQ(e.target.value);
                  setPage(1);
                }}
              />
            </label>
            <SortSelect
              sort={sort}
              onChange={setSort}
              options={[
                { key: "name", label: "Nome" },
                { key: "createdAt", label: "Cadastro" },
              ]}
            />
            {admins.data ? (
              <span className="result-count">
                {list.length} {list.length === 1 ? "administrador" : "administradores"}
              </span>
            ) : null}
          </div>
        </div>
        <table className="table">
          <thead>
            <tr>
              <SortableTh label="Administrador" sortKey="name" sort={sort} onSort={toggle} />
              <SortableTh label="Cadastrado em" sortKey="createdAt" sort={sort} onSort={toggle} />
              <th />
            </tr>
          </thead>
          <tbody>
            {admins.isPending ? (
              Array.from({ length: 3 }, (_, i) => (
                <tr key={i} aria-hidden="true">
                  <td colSpan={3} className="td-prod">
                    <div className="prod-cell">
                      <div className="skeleton" style={{ width: 40, height: 40, borderRadius: "50%" }} />
                      <div style={{ flex: 1, display: "grid", gap: 6 }}>
                        <div className="skeleton" style={{ height: 14, width: "35%" }} />
                        <div className="skeleton" style={{ height: 10, width: "25%" }} />
                      </div>
                    </div>
                  </td>
                </tr>
              ))
            ) : admins.isError ? (
              <tr>
                <td colSpan={3}>
                  <div className="empty" style={{ margin: "12px 0" }}>
                    {errorMessage(admins.error, "Não foi possível carregar os administradores.")}
                    <br />
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => void admins.refetch()}>
                      Tentar novamente
                    </button>
                  </div>
                </td>
              </tr>
            ) : pageItems.length ? (
              pageItems.map(admin => {
                const isMe = admin.id === currentId;
                return (
                  <tr key={admin.id}>
                    <td className="td-prod">
                      <div className="prod-cell">
                        <span className="avatar">{initials(admin.name)}</span>
                        <div>
                          <strong>
                            {admin.name} {isMe ? <span className="tag tag-accent">Você</span> : null}
                          </strong>
                          <small>{admin.email}</small>
                        </div>
                      </div>
                    </td>
                    <td className="td-muted">{formatDate(admin.createdAt)}</td>
                    <td className="td-actions">
                      <div className="row-actions">
                        <button type="button" className="btn btn-outline btn-sm" onClick={() => setEditing(admin)}>
                          <IconEdit />
                          <span>Editar</span>
                        </button>
                        <button
                          type="button"
                          className="icon-del"
                          onClick={() => setDeleting(admin)}
                          disabled={isMe}
                          title={isMe ? "Você não pode excluir a própria conta" : undefined}
                          aria-label={`Excluir ${admin.name}`}
                        >
                          <IconTrash />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={3}>
                  <div className="empty" style={{ margin: "12px 0" }}>
                    Nenhum administrador encontrado.
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
        <Pagination page={currentPage} pageSize={PAGE_SIZE} total={list.length} onChange={setPage} label="administradores" />
      </div>

      {editing === "new" ? <NewAdminModal onClose={() => setEditing(null)} /> : null}
      {editing && editing !== "new" ? <EditAdminModal admin={editing} onClose={() => setEditing(null)} /> : null}

      {deleting ? (
        <ConfirmDialog
          title="Excluir administrador?"
          message={
            <>
              <b>{deleting.name}</b> ({deleting.email}) perde o acesso ao painel imediatamente.
            </>
          }
          pending={remove.isPending}
          onConfirm={confirmDelete}
          onCancel={() => setDeleting(null)}
        />
      ) : null}
    </>
  );
}

type FieldsProps = {
  register: ReturnType<typeof useForm<EditAdminInput>>["register"];
  errors: Partial<Record<keyof EditAdminInput, { message?: string }>>;
  editing: boolean;
};

/** Campos comuns do cadastro e da edição. */
function AdminFields({ register, errors, editing }: FieldsProps) {
  const cls = (name: keyof EditAdminInput) => `input${errors[name] ? " has-error" : ""}`;
  const err = (name: keyof EditAdminInput) => (errors[name] ? <em className="field-error">{errors[name]?.message}</em> : null);

  return (
    <>
      <label className="field">
        <span>Nome *</span>
        <input className={cls("name")} autoComplete="off" autoFocus {...register("name")} />
        {err("name")}
      </label>
      <label className="field">
        <span>E-mail *</span>
        <input className={cls("email")} type="email" inputMode="email" autoComplete="off" {...register("email")} />
        {err("email")}
      </label>
      <label className="field">
        <span>{editing ? "Nova senha" : "Senha *"}</span>
        <PasswordInput className={cls("password")} autoComplete="new-password" {...register("password")} />
        {err("password") ?? <em>{editing ? "Deixe em branco para manter a senha atual." : "Mínimo de 6 caracteres."}</em>}
      </label>
      <label className="field">
        <span>Confirmar senha{editing ? "" : " *"}</span>
        <PasswordInput className={cls("confirm")} autoComplete="new-password" {...register("confirm")} />
        {err("confirm")}
      </label>
    </>
  );
}

function NewAdminModal({ onClose }: { onClose: () => void }) {
  const create = useCreateAdmin();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<NewAdminInput>({ resolver: zodResolver(newAdminSchema), defaultValues: { name: "", email: "", password: "", confirm: "" } });

  const onSubmit = handleSubmit(async values => {
    const { name, email, password } = newAdminSchema.parse(values);
    try {
      await create.mutateAsync({ name, email, password });
      toast.success("Administrador cadastrado");
      onClose();
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) setError("email", { message: error.message });
      toast.error(errorMessage(error, "Não foi possível cadastrar o administrador"));
    }
  });

  return (
    <FormModal
      title="Novo administrador"
      subtitle="A pessoa entra com este e-mail e senha. Combine a senha por um canal seguro."
      onClose={onClose}
      onSubmit={onSubmit}
      submitLabel="Cadastrar"
      pending={isSubmitting}
    >
      <AdminFields register={register} errors={errors} editing={false} />
    </FormModal>
  );
}

function EditAdminModal({ admin, onClose }: { admin: AdminUser; onClose: () => void }) {
  const update = useUpdateAdmin();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<EditAdminInput, unknown, EditAdminOutput>({
    resolver: zodResolver(editAdminSchema),
    defaultValues: { name: admin.name, email: admin.email, password: "", confirm: "" },
  });

  const onSubmit = handleSubmit(async ({ name, email, password }) => {
    try {
      await update.mutateAsync({ id: admin.id, name, email, ...(password ? { password } : {}) });
      toast.success("Administrador atualizado");
      onClose();
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) setError("email", { message: error.message });
      toast.error(errorMessage(error, "Não foi possível atualizar o administrador"));
    }
  });

  return (
    <FormModal title="Editar administrador" subtitle={admin.email} onClose={onClose} onSubmit={onSubmit} submitLabel="Salvar alterações" pending={isSubmitting}>
      <AdminFields register={register} errors={errors} editing />
    </FormModal>
  );
}
