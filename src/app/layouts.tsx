import * as React from 'react';
import { Link, NavLink, Outlet, ScrollRestoration, useLocation, useNavigate } from 'react-router';
import { BubbleBackground } from '@/components/effects';
import { useTranslation } from 'react-i18next';
import { LogOut, Menu, X } from 'lucide-react';
import { CountrySwitcher } from '@/components/CountrySwitcher';
import { Button, buttonVariants } from '@/components/ui/button';
import { useAuth } from '@/features/auth/AuthProvider';
import { useInstitutions } from '@/lib/queries';
import { cn } from '@/lib/utils';
import { env } from '@/lib/env';

function Logo() {
  return (
    <Link to="/" className="group flex items-center gap-2 font-bold text-white">
      <svg viewBox="0 0 32 32" className="size-9 transition-transform duration-300 group-hover:rotate-[-8deg] group-hover:scale-110" aria-hidden>
        <rect width="32" height="32" rx="9" fill="#fff" fillOpacity=".14" />
        <path d="M6 22c5-10 15-10 20 0" fill="none" stroke="url(#logo-route)" strokeWidth="3" strokeLinecap="round" />
        <defs>
          <linearGradient id="logo-route" x1="0" x2="1">
            <stop offset="0" stopColor="#F5C400" />
            <stop offset="1" stopColor="#FF8C1A" />
          </linearGradient>
        </defs>
        <circle cx="6" cy="22" r="3.2" fill="#3ddc84" />
        <circle cx="26" cy="22" r="3.2" fill="#FF8C1A" />
      </svg>
      <span className="tracking-tight">
        Conecta <span className="text-gradient">MT–Índia</span>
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
      'relative rounded-lg px-3 py-2 text-sm font-medium text-blue-50 transition-colors duration-200 hover:bg-white/10 hover:text-white',
      'after:absolute after:inset-x-3 after:-bottom-0.5 after:h-0.5 after:origin-left after:scale-x-0 after:rounded-full after:bg-linear-to-r after:from-brand-yellow after:to-brand-orange after:transition-transform after:duration-300',
      isActive && 'text-white after:scale-x-100',
    );

  return (
    <header className="relative overflow-hidden bg-linear-to-r from-brand-blue-deep via-brand-blue to-[#0a5a7a] bg-[length:200%_100%] shadow-lg shadow-blue-950/20 animate-gradient">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
        <Logo />
        <nav aria-label={t('nav.main')} className="hidden items-center gap-1 lg:flex">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} className={linkClass}>
              {l.label}
            </NavLink>
          ))}
        </nav>
        <div className="hidden items-center gap-2 lg:flex">
          {areaLinks.map((l) => (
            <NavLink key={l.to} to={l.to} className={linkClass}>
              {l.label}
            </NavLink>
          ))}
          {user ? (
            <Button variant="ghost" size="sm" className="text-white hover:bg-white/10" onClick={() => void logout()}>
              <LogOut aria-hidden /> {t('nav.logout')}
            </Button>
          ) : (
            <>
              <Link to="/entrar" className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }), 'text-white hover:bg-white/10')}>
                {t('nav.login')}
              </Link>
              <Link to="/cadastro" className={cn(buttonVariants({ variant: 'yellow', size: 'sm' }), 'shimmer')}>
                {t('nav.signup')}
              </Link>
            </>
          )}
        </div>
        <button
          type="button"
          className="rounded-md p-2 text-white hover:bg-white/10 lg:hidden"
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
              <NavLink key={l.to} to={l.to} className={linkClass}>
                {l.label}
              </NavLink>
            ))}
            {user ? (
              <button type="button" className="rounded-md px-3 py-2 text-left text-sm font-medium text-blue-50 hover:bg-white/10" onClick={() => void logout()}>
                {t('nav.logout')}
              </button>
            ) : (
              <div className="mt-2 flex gap-2">
                <Link to="/entrar" className={buttonVariants({ variant: 'outline', size: 'sm' })}>
                  {t('nav.login')}
                </Link>
                <Link to="/cadastro" className={buttonVariants({ variant: 'yellow', size: 'sm' })}>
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
    <footer className="relative mt-16 overflow-hidden bg-brand-blue-deep text-slate-300">
      <div aria-hidden className="h-1 w-full bg-linear-to-r from-brand-green via-brand-yellow to-brand-orange" />
      <BubbleBackground className="opacity-60" />
      <div className="relative mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:grid-cols-3">
        <div>
          <p className="text-lg font-bold text-white">
            Conecta <span className="text-gradient">MT–Índia</span>
          </p>
          <p className="mt-2 text-sm">{t('footer.tagline')}</p>
        </div>
        <div>
          <p className="font-semibold text-white">{t('footer.institutions')}</p>
          <ul className="mt-2 space-y-1 text-sm">
            {institutions?.map((i) => (
              <li key={i.id}>
                {i.website ? (
                  <a href={i.website} target="_blank" rel="noreferrer" className="hover:text-white hover:underline">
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
          <p className="font-semibold text-white">{t('footer.links')}</p>
          <ul className="mt-2 space-y-1 text-sm">
            <li><Link to="/privacidade" className="hover:text-white hover:underline">{t('footer.privacy')}</Link></li>
            <li><Link to="/termos" className="hover:text-white hover:underline">{t('footer.terms')}</Link></li>
            <li><a href={env.missionFormUrl} target="_blank" rel="noreferrer" className="hover:text-white hover:underline">{t('footer.missionForm')}</a></li>
            <li><a href={env.zpeSiteUrl} target="_blank" rel="noreferrer" className="hover:text-white hover:underline">{t('footer.zpeSite')}</a></li>
          </ul>
        </div>
      </div>
    </footer>
  );
}

export function RootLayout() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  return (
    <div className="relative isolate flex min-h-screen flex-col">
      {/* Fundo fixo: pontos + bolhas coloridas que flutuam devagar */}
      <div aria-hidden className="dot-grid pointer-events-none fixed inset-0 -z-10">
        <BubbleBackground />
      </div>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:p-2">
        {t('nav.skip')}
      </a>
      <div className="sticky top-0 z-40">
        <CountrySwitcher />
      </div>
      <Header />
      <main id="main" className="flex-1">
        {/* A chave reinicia a animação de entrada a cada troca de página */}
        <div key={pathname.split('/').slice(0, 2).join('/')} className="animate-page-in">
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
  return <div className={cn('mx-auto w-full max-w-6xl px-4 py-8', className)}>{children}</div>;
}

/** Layout das áreas logadas (empresa, gestão, admin): menu lateral + conteúdo. */
export function AreaLayout({ title, items }: { title: string; items: { to: string; label: string; end?: boolean }[] }) {
  return (
    <div className="mx-auto grid w-full max-w-6xl gap-6 px-4 py-8 md:grid-cols-[230px_1fr]">
      <aside className="md:sticky md:top-12 md:self-start">
        <div className="glass rounded-2xl border border-white/70 p-3 shadow-lg shadow-blue-950/5">
        <p className="mb-2 flex items-center gap-2 px-3 pt-1 text-xs font-bold uppercase tracking-wider text-brand-blue">
          <span aria-hidden className="size-2 rounded-full bg-linear-to-r from-brand-green to-brand-orange" />
          {title}
        </p>
        <nav aria-label={title} className="flex gap-1 overflow-x-auto md:flex-col">
          {items.map((i) => (
            <NavLink
              key={i.to}
              to={i.to}
              end={i.end}
              className={({ isActive }) =>
                cn(
                  'whitespace-nowrap rounded-xl px-3 py-2 text-sm font-medium text-slate-700 transition-all duration-200 hover:translate-x-0.5 hover:bg-blue-50 hover:text-brand-blue',
                  isActive && 'bg-linear-to-r from-brand-blue to-[#0a5a7a] text-white shadow-md shadow-blue-900/25 hover:bg-transparent hover:text-white',
                )
              }
            >
              {i.label}
            </NavLink>
          ))}
        </nav>
        </div>
      </aside>
      <section className="min-w-0 animate-fade-up">
        <Outlet />
      </section>
    </div>
  );
}
