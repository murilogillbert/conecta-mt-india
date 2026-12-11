import * as React from 'react';
import { Link, NavLink, Outlet, ScrollRestoration, useLocation, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { LogOut, Menu, X } from 'lucide-react';
import { CountrySwitcher } from '@/components/CountrySwitcher';
import { Button, buttonVariants } from '@/components/ui/button';
import { useAuth } from '@/features/auth/AuthProvider';
import { useInstitutions } from '@/lib/queries';
import { cn } from '@/lib/utils';
import { env } from '@/lib/env';

function Logo({ light = true }: { light?: boolean }) {
  return (
    <Link viewTransition to="/" className={cn('group flex items-center gap-3', light ? 'text-ivory' : 'text-navy')}>
      {/* Monograma "MTI" da logo (gerado por scripts/preparar-logo.ps1). O nome vai em texto ao lado. */}
      <img src="/brand/monograma-escuro.png" alt="" width={44} height={44} className="size-11 shrink-0" />
      <span className="leading-none">
        <span className="block font-display text-[1.15rem] tracking-tight">Conecta MT–Índia</span>
        <span className="mt-1 block text-[0.6rem] font-semibold uppercase tracking-[0.28em] opacity-70">Mato Grosso · India</span>
      </span>
    </Link>
  );
}

function Header() {
  const { t } = useTranslation();
  const { user, profile, isStaff, isAdmin, signOut } = useAuth();
  const [open, setOpen] = React.useState(false);
  const navigate = useNavigate();

  const links = [
    { to: '/empresas', label: t('nav.companies') },
    { to: '/produtos', label: t('nav.products') },
    { to: '/zpe-caceres', label: t('nav.zpe') },
    { to: '/missao', label: t('nav.mission') },
  ];
  const areaLinks = user
    ? [
        ...(profile?.role === 'empresa' ? [{ to: '/painel', label: t('nav.panel') }] : []),
        ...(isStaff ? [{ to: '/gestao', label: t('nav.gestao') }] : []),
        ...(isAdmin ? [{ to: '/admin', label: t('nav.admin') }] : []),
      ]
    : [];

  async function logout() {
    await signOut();
    setOpen(false);
    navigate('/');
  }

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      'relative px-3 py-2 text-sm text-ivory/75 transition-colors duration-200 hover:text-ivory',
      'after:absolute after:inset-x-3 after:bottom-0 after:h-px after:origin-left after:scale-x-0 after:bg-gold after:transition-transform after:duration-300 hover:after:scale-x-100',
      isActive && 'text-ivory after:scale-x-100',
    );

  return (
    <header className="border-b border-white/10 bg-navy [view-transition-name:site-header]">
      <div className="mx-auto flex h-[4.5rem] max-w-6xl items-center justify-between gap-4 px-4">
        <Logo />
        <nav aria-label={t('nav.main')} className="hidden items-center gap-1 lg:flex">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} viewTransition className={linkClass}>
              {l.label}
            </NavLink>
          ))}
        </nav>
        <div className="hidden items-center gap-2 lg:flex">
          {areaLinks.map((l) => (
            <NavLink key={l.to} to={l.to} viewTransition className={linkClass}>
              {l.label}
            </NavLink>
          ))}
          {user ? (
            <Button variant="ghost" size="sm" className="text-ivory/80 hover:bg-white/5 hover:text-ivory" onClick={() => void logout()}>
              <LogOut aria-hidden /> {t('nav.logout')}
            </Button>
          ) : (
            <>
              <Link viewTransition to="/entrar" className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }), 'text-ivory/80 hover:bg-white/5 hover:text-ivory')}>
                {t('nav.login')}
              </Link>
              <Link viewTransition to="/cadastro" className={buttonVariants({ variant: 'yellow', size: 'sm' })}>
                {t('nav.signup')}
              </Link>
            </>
          )}
        </div>
        <button
          type="button"
          className="rounded-md p-2 text-ivory hover:bg-white/10 lg:hidden"
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? t('common.close') : t('nav.menu')}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>
      {open && (
        <nav id="mobile-menu" aria-label={t('nav.main')} className="animate-page-in border-t border-white/10 px-4 pb-4 lg:hidden">
          <div className="flex flex-col gap-1 pt-2" onClick={() => setOpen(false)}>
            {[...links, ...areaLinks].map((l) => (
              <NavLink key={l.to} to={l.to} viewTransition className={linkClass}>
                {l.label}
              </NavLink>
            ))}
            {user ? (
              <button type="button" className="px-3 py-2 text-left text-sm text-ivory/75 hover:text-ivory" onClick={() => void logout()}>
                {t('nav.logout')}
              </button>
            ) : (
              <div className="mt-2 flex gap-2">
                <Link viewTransition to="/entrar" className={buttonVariants({ variant: 'light', size: 'sm' })}>
                  {t('nav.login')}
                </Link>
                <Link viewTransition to="/cadastro" className={buttonVariants({ variant: 'yellow', size: 'sm' })}>
                  {t('nav.signup')}
                </Link>
              </div>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}

function Footer() {
  const { t } = useTranslation();
  const { data: institutions } = useInstitutions();
  return (
    <footer className="mt-24 bg-navy text-ivory/70">
      <div className="mx-auto max-w-6xl px-4 py-14">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
          <div>
            <Link viewTransition to="/" className="inline-block" aria-label="Conecta MT–Índia">
              <img src="/brand/emblema-escuro.png" alt="Conecta MT–Índia" width={180} height={180} loading="lazy" className="size-[180px]" />
            </Link>
            <p className="mt-5 max-w-sm text-sm leading-relaxed">{t('footer.tagline')}</p>
            <p className="eyebrow eyebrow-light mt-8">{t('footer.realization')}</p>
            <p className="mt-3 font-display text-lg text-ivory">Sistema FIEMT</p>
            <p className="text-xs text-ivory/55">Federação das Indústrias no Estado de Mato Grosso</p>
          </div>
          <div>
            <p className="eyebrow eyebrow-light">{t('footer.institutions')}</p>
            <ul className="mt-4 space-y-2 text-sm">
              {institutions?.map((i) => (
                <li key={i.id}>
                  {i.website ? (
                    <a href={i.website} target="_blank" rel="noreferrer" className="hover:text-ivory">
                      {i.name}
                    </a>
                  ) : (
                    i.name
                  )}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="eyebrow eyebrow-light">{t('footer.links')}</p>
            <ul className="mt-4 space-y-2 text-sm">
              <li><Link viewTransition to="/privacidade" className="hover:text-ivory">{t('footer.privacy')}</Link></li>
              <li><Link viewTransition to="/termos" className="hover:text-ivory">{t('footer.terms')}</Link></li>
              <li><a href={env.missionFormUrl} target="_blank" rel="noreferrer" className="hover:text-ivory">{t('footer.missionForm')}</a></li>
              <li><a href={env.zpeSiteUrl} target="_blank" rel="noreferrer" className="hover:text-ivory">{t('footer.zpeSite')}</a></li>
            </ul>
          </div>
          <div>
            <p className="eyebrow eyebrow-light">{t('footer.contact')}</p>
            {/* Dados da página oficial de contato da FIEMT (fiemt.ind.br/contato) */}
            <address className="mt-4 space-y-2 text-sm not-italic leading-relaxed">
              <p>
                Av. Historiador Rubens de Mendonça, 4.193
                <br />
                Centro Político Administrativo
                <br />
                Cuiabá – MT · CEP 78049-940
              </p>
              <p>
                <a href="tel:+556536111500" className="hover:text-ivory">+55 (65) 3611-1500</a>
              </p>
              <p>
                <a href="https://fiemt.ind.br/contato" target="_blank" rel="noreferrer" className="hover:text-ivory">fiemt.ind.br/contato</a>
              </p>
              <p className="text-xs text-ivory/50">{t('footer.hours')}</p>
            </address>
          </div>
        </div>
        <div className="mt-12 border-t border-white/10 pt-6 text-xs text-ivory/50">
          <p>{t('footer.credits')}</p>
        </div>
      </div>
    </footer>
  );
}

const HAS_VIEW_TRANSITIONS = typeof document !== 'undefined' && 'startViewTransition' in document;

export function RootLayout() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:p-2">
        {t('nav.skip')}
      </a>
      <div className="sticky top-0 z-40">
        <CountrySwitcher />
      </div>
      <Header />
      <main id="main" className="flex-1">
        {/* Com View Transitions, o navegador faz o esmaecimento entre páginas.
            Sem suporte, a chave reinicia a animação de entrada a cada troca de seção. */}
        <div key={pathname.split('/').slice(0, 2).join('/')} className={HAS_VIEW_TRANSITIONS ? undefined : 'animate-page-in'}>
          <Outlet />
        </div>
      </main>
      <Footer />
      <ScrollRestoration />
    </div>
  );
}

/** Página pública com largura padrão. */
export function Container({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn('mx-auto w-full max-w-6xl px-4 py-12', className)}>{children}</div>;
}

/** Layout das áreas logadas (empresa, gestão, admin): menu lateral + conteúdo. */
export function AreaLayout({ title, items }: { title: string; items: { to: string; label: string; end?: boolean }[] }) {
  return (
    <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-10 md:grid-cols-[220px_1fr]">
      <aside className="md:sticky md:top-12 md:self-start">
        <p className="eyebrow mb-4">{title}</p>
        <nav aria-label={title} className="flex gap-1 overflow-x-auto border-line md:flex-col md:border-l">
          {items.map((i) => (
            <NavLink
              key={i.to}
              to={i.to}
              end={i.end}
              className={({ isActive }) =>
                cn(
                  'whitespace-nowrap px-4 py-2 text-sm text-slate-600 transition-colors duration-200 hover:text-navy md:-ml-px md:border-l md:border-transparent',
                  isActive && 'font-semibold text-navy md:border-gold',
                )
              }
            >
              {i.label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <section className="min-w-0 animate-fade-up">
        <Outlet />
      </section>
    </div>
  );
}
