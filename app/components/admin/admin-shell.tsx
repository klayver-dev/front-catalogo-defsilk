'use client';

import { useSessionBootstrap } from '@/hooks/use-session';
import { useAutoHideHeader } from '@/hooks/use-ui-effects';
import { logout } from '@/lib/auth-client';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, type ReactNode } from 'react';
import { toast } from 'react-toastify';
import { IconBox, IconFile, IconFolder, IconGear, IconLogout, IconStore, IconUsers } from '../icons';

const NAV: { href: string; label: string; short?: string; icon: typeof IconBox }[] = [
  { href: '/painel', label: 'Produtos', icon: IconBox },
  { href: '/painel/orcamentos', label: 'Orçamentos', icon: IconFile },
  { href: '/painel/categorias', label: 'Categorias', icon: IconFolder },
  { href: '/painel/administradores', label: 'Administradores', short: 'Admins', icon: IconUsers },
  { href: '/painel/configuracoes', label: 'Configurações', icon: IconGear },
];

function activeHref(pathname: string) {
  if (pathname.startsWith('/painel/orcamentos')) return '/painel/orcamentos';
  if (pathname.startsWith('/painel/categorias')) return '/painel/categorias';
  if (pathname.startsWith('/painel/administradores')) return '/painel/administradores';
  if (pathname.startsWith('/painel/configuracoes')) return '/painel/configuracoes';
  return '/painel'; // lista e edição de produtos
}

/** Layout do painel (admin.html do protótipo) + proteção de rota. */
export function AdminShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const status = useSessionBootstrap();
  const mobilebarRef = useRef<HTMLDivElement>(null);
  useAutoHideHeader(mobilebarRef);

  // A proteção real está na API; aqui só evitamos mostrar o painel sem sessão.
  useEffect(() => {
    if (status === 'unauthenticated') {
      router.replace(`/painel/login?next=${encodeURIComponent(pathname)}`);
    }
  }, [status, router, pathname]);

  async function handleLogout() {
    try {
      await logout();
      toast.info('Você saiu do painel');
    } catch {
      toast.info('Sessão encerrada neste navegador');
    }
    router.replace('/painel/login');
  }

  if (status !== 'authenticated') {
    return <div className="admin-loading theme-dark">Carregando painel...</div>;
  }

  const active = activeHref(pathname);
  // Na barra inferior do celular os rótulos longos usam a versão curta.
  const nav = (compact: boolean) =>
    NAV.map(item => (
      <button
        key={item.href}
        type="button"
        className={item.href === active ? 'active' : ''}
        onClick={() => router.push(item.href)}
      >
        <item.icon />
        <span>{compact ? (item.short ?? item.label) : item.label}</span>
      </button>
    ));

  return (
    <>
      <div className="admin theme-dark">
        <aside className="admin-side">
          <div className="admin-logo">
            {/* eslint-disable-next-line @next/next/no-img-element -- logo estática */}
            <img src="/logo.png" alt="Defsilk" />
          </div>
          <nav className="admin-nav">{nav(false)}</nav>
          <div className="side-foot">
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

        <div className="admin-content">
          <div className="admin-mobilebar" ref={mobilebarRef}>
            {/* eslint-disable-next-line @next/next/no-img-element -- logo estática */}
            <img src="/logo.png" alt="Déf Silk" />
            <div className="right">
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
      <nav className="admin-tabbar theme-dark">{nav(true)}</nav>
    </>
  );
}
