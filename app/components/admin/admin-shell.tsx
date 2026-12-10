'use client';

import { useSessionBootstrap } from '@/hooks/use-session';
import { useAutoHideHeader } from '@/hooks/use-ui-effects';
import { logout } from '@/lib/auth-client';
import { NO_TRACK_KEY } from '@/lib/tracker';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { toast } from 'react-toastify';
import {
  IconBox,
  IconChart,
  IconChat,
  IconChevronDown,
  IconFile,
  IconFolder,
  IconGear,
  IconLogout,
  IconMegaphone,
  IconMore,
  IconSidebar,
  IconStore,
  IconUsers,
} from '../icons';
import { BootLoader } from './page-loader';

type NavItem = { href: string; label: string; short?: string; icon: typeof IconBox; primary?: boolean };
type NavGroup = { group: string; label: string; icon: typeof IconBox; children: NavItem[] };
type NavEntry = NavItem | NavGroup;

/* Marketing: só entram aqui telas que já funcionam de verdade. */
const MARKETING: NavGroup = {
  group: 'marketing',
  label: 'Marketing',
  icon: IconMegaphone,
  children: [
    { href: '/painel/marketing/seo', label: 'SEO e presença digital', short: 'SEO', icon: IconMegaphone },
    { href: '/painel/marketing/google-shopping', label: 'Google Shopping', icon: IconMegaphone },
    { href: '/painel/marketing/compartilhamento', label: 'Compartilhamento', icon: IconMegaphone },
  ],
};

const NAV: NavEntry[] = [
  { href: '/painel', label: 'Produtos', icon: IconBox, primary: true },
  { href: '/painel/orcamentos', label: 'Orçamentos', icon: IconFile, primary: true },
  { href: '/painel/conversas', label: 'Conversas', short: 'WhatsApp', icon: IconChat, primary: true },
  { href: '/painel/analises', label: 'Análises', icon: IconChart, primary: true },
  MARKETING,
  { href: '/painel/categorias', label: 'Categorias', icon: IconFolder },
  { href: '/painel/administradores', label: 'Administradores', short: 'Admins', icon: IconUsers },
  { href: '/painel/configuracoes', label: 'Configurações', icon: IconGear },
];

const isGroup = (entry: NavEntry): entry is NavGroup => 'group' in entry;
const ALL_ITEMS = NAV.flatMap(entry => (isGroup(entry) ? entry.children : [entry]));
const SIDE_KEY = 'defsilk:side-collapsed';

function activeHref(pathname: string) {
  const match = [...ALL_ITEMS]
    .sort((a, b) => b.href.length - a.href.length)
    .find(item => item.href !== '/painel' && pathname.startsWith(item.href));
  return match?.href ?? '/painel'; // lista e edição de produtos
}

/** Layout do painel (admin.html do protótipo) + proteção de rota. */
export function AdminShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const status = useSessionBootstrap();
  const mobilebarRef = useRef<HTMLDivElement>(null);
  const [moreOpen, setMoreOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(SIDE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [groupOpen, setGroupOpen] = useState<boolean | null>(null);
  useAutoHideHeader(mobilebarRef);

  // A proteção real está na API; aqui só evitamos mostrar o painel sem sessão.
  useEffect(() => {
    if (status === 'unauthenticated') {
      router.replace(`/painel/login?next=${encodeURIComponent(pathname)}`);
    }
  }, [status, router, pathname]);

  // Navegador de quem administra a loja: seus acessos ao catálogo não entram nas análises.
  useEffect(() => {
    if (status === 'authenticated') {
      try {
        localStorage.setItem(NO_TRACK_KEY, '1');
      } catch {
        // navegação privada sem armazenamento
      }
    }
  }, [status]);

  useEffect(() => {
    try {
      localStorage.setItem(SIDE_KEY, collapsed ? '1' : '0');
    } catch {
      // sem armazenamento
    }
  }, [collapsed]);

  async function handleLogout() {
    try {
      await logout();
      toast.info('Você saiu do painel');
    } catch {
      toast.info('Sessão encerrada neste navegador');
    }
    router.replace('/painel/login');
  }

  if (status !== 'authenticated') return <BootLoader />;

  const active = activeHref(pathname);
  const marketingActive = MARKETING.children.some(item => item.href === active);
  // O grupo abre sozinho quando uma de suas telas está aberta.
  const marketingOpen = groupOpen ?? marketingActive;
  const go = (href: string) => {
    setMoreOpen(false);
    router.push(href);
  };
  const navButton = (item: NavItem, compact: boolean, child = false) => (
    <button
      key={item.href}
      type="button"
      className={`${item.href === active ? 'active' : ''} ${child ? 'nav-child' : ''}`}
      onClick={() => go(item.href)}
      title={collapsed && !compact ? item.label : undefined}
      aria-current={item.href === active ? 'page' : undefined}
    >
      {child ? <i className="nav-dot" aria-hidden="true" /> : <item.icon />}
      <span className="nav-label">{compact ? (item.short ?? item.label) : item.label}</span>
    </button>
  );
  const primary = ALL_ITEMS.filter(item => item.primary);
  const secondary = ALL_ITEMS.filter(item => !item.primary);
  const secondaryActive = secondary.some(item => item.href === active);

  return (
    <>
      <div className={`admin theme-dark ${collapsed ? 'side-collapsed' : ''}`}>
        <aside className="admin-side" aria-label="Menu do painel">
          <div className="admin-logo">
            {/* eslint-disable-next-line @next/next/no-img-element -- logo estática */}
            <img src="/logo.png" alt="Defsilk" />
            <button
              type="button"
              className="side-toggle"
              onClick={() => setCollapsed(value => !value)}
              aria-label={collapsed ? 'Expandir menu' : 'Recolher menu'}
              aria-expanded={!collapsed}
              title={collapsed ? 'Expandir menu' : 'Recolher menu'}
            >
              <IconSidebar />
            </button>
          </div>
          <nav className="admin-nav">
            {NAV.map(entry =>
              isGroup(entry) ? (
                <div key={entry.group} className={`nav-group ${marketingOpen ? 'is-open' : ''} ${marketingActive ? 'has-active' : ''}`}>
                  <button
                    type="button"
                    className="nav-group-btn"
                    aria-expanded={marketingOpen}
                    title={collapsed ? entry.label : undefined}
                    onClick={() => {
                      // Menu recolhido: abre o menu já com o grupo aberto.
                      if (collapsed) {
                        setCollapsed(false);
                        setGroupOpen(true);
                      } else setGroupOpen(!marketingOpen);
                    }}
                  >
                    <entry.icon />
                    <span className="nav-label">{entry.label}</span>
                    <IconChevronDown className="nav-chevron" />
                  </button>
                  <div className="nav-group-items">
                    <div>{entry.children.map(item => navButton(item, false, true))}</div>
                  </div>
                </div>
              ) : (
                navButton(entry, false)
              ),
            )}
          </nav>
          <div className="side-foot">
            <a href="/" target="_blank" title={collapsed ? 'Ver catálogo' : undefined}>
              <IconStore />
              <span className="nav-label">Ver catálogo ↗</span>
            </a>
            <button type="button" onClick={handleLogout} title={collapsed ? 'Sair' : undefined}>
              <IconLogout />
              <span className="nav-label">Sair</span>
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

      {/* Celular: 4 atalhos principais + "Mais" (marketing, categorias, administradores, configurações) */}
      <nav className="admin-tabbar theme-dark">
        {primary.map(item => navButton(item, true))}
        <button type="button" className={secondaryActive || moreOpen ? 'active' : ''} onClick={() => setMoreOpen(open => !open)} aria-expanded={moreOpen}>
          <IconMore />
          <span>Mais</span>
        </button>
      </nav>
      {moreOpen ? (
        <div className="theme-dark">
          <div className="more-backdrop" onClick={() => setMoreOpen(false)} />
          <div className="more-sheet" role="menu">
            <p className="more-sheet-title">Marketing</p>
            {MARKETING.children.map(item => (
              <button key={item.href} type="button" role="menuitem" className={item.href === active ? 'active' : ''} onClick={() => go(item.href)}>
                <IconMegaphone />
                {item.label}
              </button>
            ))}
            <p className="more-sheet-title">Painel</p>
            {secondary
              .filter(item => !MARKETING.children.includes(item))
              .map(item => (
                <button key={item.href} type="button" role="menuitem" className={item.href === active ? 'active' : ''} onClick={() => go(item.href)}>
                  <item.icon />
                  {item.label}
                </button>
              ))}
          </div>
        </div>
      ) : null}
    </>
  );
}
