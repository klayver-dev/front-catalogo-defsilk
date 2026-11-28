"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { useSessionBootstrap } from "@/hooks/use-session";
import { useAutoHideHeader } from "@/hooks/use-ui-effects";
import { logout } from "@/lib/auth-client";
import { toast } from "@/store/toast.store";
import { IconBox, IconFolder, IconGear, IconLogout, IconPlus, IconStore, IconUsers } from "../icons";
import { ThemeToggle, ThemeToggleLabel } from "../theme-toggle";

const NAV: { href: string; label: string; short?: string; icon: typeof IconBox }[] = [
  { href: "/admin", label: "Produtos", icon: IconBox },
  { href: "/admin?novo=1", label: "Novo produto", icon: IconPlus },
  { href: "/admin/categorias", label: "Categorias", icon: IconFolder },
  { href: "/admin/administradores", label: "Administradores", short: "Admins", icon: IconUsers },
  { href: "/admin/configuracoes", label: "Configurações", icon: IconGear },
];

function activeHref(pathname: string, creating: boolean) {
  if (creating) return "/admin?novo=1";
  if (pathname.startsWith("/admin/categorias")) return "/admin/categorias";
  if (pathname.startsWith("/admin/administradores")) return "/admin/administradores";
  if (pathname.startsWith("/admin/configuracoes")) return "/admin/configuracoes";
  return "/admin"; // lista e edição de produtos
}

/** Layout do painel (admin.html do protótipo) + proteção de rota. */
export function AdminShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const status = useSessionBootstrap();
  const mobilebarRef = useRef<HTMLDivElement>(null);
  useAutoHideHeader(mobilebarRef);

  // A proteção real está na API; aqui só evitamos mostrar o painel sem sessão.
  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace(`/admin/login?next=${encodeURIComponent(pathname)}`);
    }
  }, [status, router, pathname]);

  async function handleLogout() {
    try {
      await logout();
      toast("Você saiu do painel");
    } catch {
      toast("Sessão encerrada neste navegador");
    }
    router.replace("/admin/login");
  }

  if (status !== "authenticated") {
    return <div className="admin-loading">Carregando painel...</div>;
  }

  const active = activeHref(pathname, params.has("novo"));
  // Na barra inferior do celular os rótulos longos usam a versão curta.
  const nav = (compact: boolean) =>
    NAV.map(item => (
      <button key={item.href} type="button" className={item.href === active ? "active" : ""} onClick={() => router.push(item.href)}>
        <item.icon />
        <span>{compact ? (item.short ?? item.label) : item.label}</span>
      </button>
    ));

  return (
    <>
      <div className="admin">
        <aside className="admin-side">
          <div className="admin-logo">
            {/* eslint-disable-next-line @next/next/no-img-element -- logo estática */}
            <img src="/logo.png" alt="Déf Silk" />
            <span>Painel</span>
          </div>
          <nav className="admin-nav">{nav(false)}</nav>
          <div className="side-foot">
            <ThemeToggleLabel />
            <a href="/" target="_blank">
              <IconStore />
              Ver catálogo ↗
            </a>
            <button type="button" onClick={handleLogout}>
              <IconLogout />
              Sair
            </button>
          </div>
        </aside>

        <div>
          <div className="admin-mobilebar" ref={mobilebarRef}>
            {/* eslint-disable-next-line @next/next/no-img-element -- logo estática */}
            <img src="/logo.png" alt="Déf Silk" />
            <div className="right">
              <ThemeToggle />
              <a href="/" target="_blank">
                Ver loja ↗
              </a>
              <button type="button" className="hbtn" onClick={handleLogout} aria-label="Sair">
                <IconLogout />
              </button>
            </div>
          </div>
          <main className="admin-main">{children}</main>
        </div>
      </div>
      <nav className="admin-tabbar">{nav(true)}</nav>
    </>
  );
}
