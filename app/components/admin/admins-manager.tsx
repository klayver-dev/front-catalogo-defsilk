"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { newAdminSchema, type NewAdminInput, type NewAdminOutput } from "@/app/schemas/admin.schema";
import { useAdmins, useCreateAdmin } from "@/hooks/use-admin";
import { ApiError, errorMessage } from "@/lib/api";
import { useAuthStore } from "@/store/auth.store";
import { toast } from "@/store/toast.store";
import { IconPlus } from "../icons";

const EMPTY: NewAdminInput = { name: "", email: "", password: "", confirm: "" };

/** Lista de administradores e cadastro de novos (sem cadastro público). */
export function AdminsManager() {
  const admins = useAdmins();
  const create = useCreateAdmin();
  const currentId = useAuthStore(state => state.admin?.id);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<NewAdminInput, unknown, NewAdminOutput>({ resolver: zodResolver(newAdminSchema), defaultValues: EMPTY });

  const onSubmit = handleSubmit(async ({ name, email, password }) => {
    try {
      await create.mutateAsync({ name, email, password });
      reset(EMPTY);
      toast("Administrador cadastrado");
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) setError("email", { message: error.message });
      toast(errorMessage(error, "Não foi possível cadastrar o administrador"));
    }
  });

  const cls = (name: keyof NewAdminInput) => `input${errors[name] ? " has-error" : ""}`;
  const err = (name: keyof NewAdminInput) =>
    errors[name] ? <em className="field-error">{errors[name]?.message}</em> : null;

  return (
    <>
      <div className="admin-top">
        <div>
          <h1>Administradores</h1>
          <p>Quem pode entrar no painel e gerenciar o catálogo.</p>
        </div>
      </div>

      <div className="panel">
        <div className="panel-body" style={{ paddingTop: 6, paddingBottom: 6 }}>
          {admins.isPending ? (
            Array.from({ length: 2 }, (_, i) => (
              <div className="cat-row" key={i}>
                <div className="skeleton" style={{ height: 42 }} />
              </div>
            ))
          ) : admins.isError ? (
            <div className="empty" style={{ margin: "12px 0" }}>
              {errorMessage(admins.error, "Não foi possível carregar os administradores.")}
              <br />
              <button type="button" className="btn btn-outline btn-sm" onClick={() => void admins.refetch()}>
                Tentar novamente
              </button>
            </div>
          ) : (
            admins.data.map(admin => (
              <div className="cat-row" key={admin.id} style={{ gridTemplateColumns: "1fr auto" }}>
                <div className="prod-cell">
                  <div>
                    <strong>{admin.name}</strong>
                    <small>{admin.email}</small>
                  </div>
                </div>
                {admin.id === currentId ? <span className="tag tag-green">Você</span> : <span />}
              </div>
            ))
          )}
        </div>
      </div>

      <form className="panel" onSubmit={onSubmit} noValidate>
        <div className="panel-head">
          <div>
            <h2>Novo administrador</h2>
            <p>A pessoa entra com este e-mail e senha. Combine a senha com ela por um canal seguro.</p>
          </div>
        </div>
        <div className="panel-body form-grid">
          <label className="field">
            <span>Nome</span>
            <input className={cls("name")} autoComplete="off" {...register("name")} />
            {err("name")}
          </label>
          <label className="field">
            <span>E-mail</span>
            <input className={cls("email")} type="email" inputMode="email" autoComplete="off" {...register("email")} />
            {err("email")}
          </label>
          <label className="field">
            <span>Senha</span>
            <input className={cls("password")} type="password" autoComplete="new-password" {...register("password")} />
            {err("password") ?? <em>Mínimo de 10 caracteres.</em>}
          </label>
          <label className="field">
            <span>Confirmar senha</span>
            <input className={cls("confirm")} type="password" autoComplete="new-password" {...register("confirm")} />
            {err("confirm")}
          </label>
        </div>
        <div className="savebar" style={{ position: "static", margin: 0, border: 0, borderTop: "1px solid var(--line)", borderRadius: "0 0 var(--radius) var(--radius)", boxShadow: "none" }}>
          <button type="submit" className="btn btn-green" disabled={isSubmitting}>
            <IconPlus />
            {isSubmitting ? "Cadastrando..." : "Cadastrar administrador"}
          </button>
        </div>
      </form>
    </>
  );
}
