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
import { IconArrowUpRight, IconBox, IconBrush, IconWhatsapp } from "../icons";
import { PasswordInput } from "./dialog";

/** Só permite voltar para rotas internas do painel (evita redirecionamento aberto). */
function safeNext(value: string | null) {
  return value && value.startsWith("/painel") && !value.startsWith("//") ? value : "/painel";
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
    <div className="auth-page theme-dark">
      <div className="auth-shell">
        <aside className="auth-hero">
          {/* eslint-disable-next-line @next/next/no-img-element -- logo estática */}
          <img className="auth-logo" src="/logo.png" alt="Defsilk" />
          <h1>Bem-vindo de volta.</h1>
          <p className="auth-lead">Entre para cuidar do catálogo e manter os pedidos chegando.</p>
          <ul className="auth-features">
            <li>
              <span>
                <IconBox />
              </span>
              <div>
                <strong>Gerencie o catálogo</strong>
                <small>Produtos, categorias e preços em um só lugar.</small>
              </div>
            </li>
            <li>
              <span>
                <IconWhatsapp />
              </span>
              <div>
                <strong>Pedidos no WhatsApp</strong>
                <small>O cliente monta o carrinho e finaliza direto com você.</small>
              </div>
            </li>
            <li>
              <span>
                <IconBrush />
              </span>
              <div>
                <strong>Sua marca em destaque</strong>
                <small>Banners e textos do catálogo sempre atualizados.</small>
              </div>
            </li>
          </ul>
        </aside>

        <section className="auth-panel">
          <form className="auth-form" onSubmit={onSubmit} noValidate>
            <div className="auth-title">
              <h2>Entrar no painel</h2>
              <p>Acesso restrito ao administrador.</p>
            </div>

            {notice && !formError ? <div className="alert alert-danger">{notice}</div> : null}
            {formError ? <div className="alert alert-danger" role="alert">{formError}</div> : null}

            <label className="field">
              <span>E-mail</span>
              <input
                className={`input${errors.email ? " has-error" : ""}`}
                type="email"
                autoComplete="username"
                inputMode="email"
                placeholder="voce@exemplo.com"
                {...register("email")}
              />
              {errors.email ? <em className="field-error">{errors.email.message}</em> : null}
            </label>
            <label className="field">
              <span>Senha</span>
              <PasswordInput
                className={`input${errors.password ? " has-error" : ""}`}
                autoComplete="current-password"
                placeholder="Digite sua senha"
                {...register("password")}
              />
              {errors.password ? <em className="field-error">{errors.password.message}</em> : null}
            </label>

            <button className="btn auth-submit" type="submit" disabled={isSubmitting || checking}>
              {isSubmitting ? "Entrando..." : checking ? "Verificando sessão..." : "Entrar"}
              <IconArrowUpRight />
            </button>
            <p className="auth-foot">
              Não é administrador? <Link href="/">Voltar ao catálogo</Link>
            </p>
          </form>
        </section>
      </div>
    </div>
  );
}