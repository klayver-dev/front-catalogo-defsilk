"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { loginSchema, type LoginForm } from "@/app/schemas/auth.schema";
import { useSessionBootstrap } from "@/hooks/use-session";
import { errorMessage } from "@/lib/api";
import { login } from "@/lib/auth-client";
import { useAuthStore } from "@/store/auth.store";

/** Só permite voltar para rotas internas do painel (evita redirecionamento aberto). */
function safeNext(value: string | null) {
  return value && value.startsWith("/admin") && !value.startsWith("//") ? value : "/admin";
}

export function LoginView() {
  const router = useRouter();
  const params = useSearchParams();
  const status = useSessionBootstrap();
  const notice = useAuthStore(state => state.notice);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({ resolver: zodResolver(loginSchema), defaultValues: { email: "", password: "" } });

  useEffect(() => {
    if (status === "authenticated") router.replace(safeNext(params.get("next")));
  }, [status, router, params]);

  const onSubmit = handleSubmit(async values => {
    setFormError(null);
    try {
      await login(loginSchema.parse(values));
    } catch (error) {
      setFormError(errorMessage(error, "Não foi possível entrar. Tente novamente."));
    }
  });

  const checking = status === "idle" || status === "loading" || status === "authenticated";

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-brand">
          {/* eslint-disable-next-line @next/next/no-img-element -- logo estática */}
          <img src="/logo.jpg" alt="Déf Silk" />
        </div>
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Entrar no painel</h2>
              <p>Acesso restrito ao administrador.</p>
            </div>
          </div>
          <form className="panel-body grid gap-4" onSubmit={onSubmit} noValidate>
            {notice && !formError ? <div className="alert alert-danger">{notice}</div> : null}
            {formError ? <div className="alert alert-danger" role="alert">{formError}</div> : null}

            <label className="field">
              <span>E-mail</span>
              <input
                className={`input${errors.email ? " has-error" : ""}`}
                type="email"
                autoComplete="username"
                inputMode="email"
                {...register("email")}
              />
              {errors.email ? <em className="field-error">{errors.email.message}</em> : null}
            </label>
            <label className="field">
              <span>Senha</span>
              <input
                className={`input${errors.password ? " has-error" : ""}`}
                type="password"
                autoComplete="current-password"
                {...register("password")}
              />
              {errors.password ? <em className="field-error">{errors.password.message}</em> : null}
            </label>

            <button className="btn btn-green btn-block" type="submit" disabled={isSubmitting || checking}>
              {isSubmitting ? "Entrando..." : checking ? "Verificando sessão..." : "Entrar"}
            </button>
            <Link href="/" className="btn btn-ghost btn-sm">
              Voltar ao catálogo
            </Link>
          </form>
        </section>
      </div>
    </div>
  );
}
