import { createBrowserRouter } from 'react-router';
import { useTranslation } from 'react-i18next';
import { AreaLayout, RootLayout } from './layouts';
import { RequireRole } from '@/features/auth/RequireRole';
import { HomePage } from '@/features/home/HomePage';
import { CompaniesPage } from '@/features/companies/CompaniesPage';
import { CompanyPage } from '@/features/companies/CompanyPage';
import { ProductsPage } from '@/features/products/ProductsPage';
import { ZpePage } from '@/features/zpe/ZpePage';
import { MissionPage } from '@/features/mission/MissionPage';
import { LegalPage, NotFoundPage } from '@/features/legal/LegalPage';

// Telas de login e áreas logadas carregadas sob demanda: a área pública fica mais leve
// (formulários, zod e react-hook-form saem do bundle inicial).
const auth = () => import('@/features/auth/AuthPages');
const panel = () => import('@/features/panel/PanelPages');
const gestao = () => import('@/features/gestao/GestaoPages');
const admin = () => import('@/features/admin/AdminPages');

function PanelLayout() {
  const { t } = useTranslation();
  return (
    <AreaLayout
      title={t('nav.panel')}
      items={[
        { to: '/painel', label: t('panel.nav.dashboard'), end: true },
        { to: '/painel/perfil', label: t('panel.nav.profile') },
        { to: '/painel/produtos', label: t('panel.nav.products') },
        { to: '/painel/interesses', label: t('panel.nav.interests') },
        { to: '/painel/contatos', label: t('panel.nav.contacts') },
        { to: '/painel/oportunidades', label: t('panel.nav.opportunities') },
        { to: '/painel/conexoes', label: t('panel.nav.connections') },
      ]}
    />
  );
}

function GestaoLayout() {
  const { t } = useTranslation();
  return (
    <AreaLayout
      title={t('nav.gestao')}
      items={[
        { to: '/gestao', label: t('gestao.nav.home'), end: true },
        { to: '/gestao/empresas', label: t('gestao.nav.companies') },
        { to: '/gestao/oportunidades', label: t('gestao.nav.opportunities') },
        { to: '/gestao/conexoes', label: t('gestao.nav.connections') },
      ]}
    />
  );
}

function AdminLayout() {
  const { t } = useTranslation();
  return (
    <AreaLayout
      title={t('nav.admin')}
      items={[
        { to: '/admin', label: t('admin.nav.users'), end: true },
        { to: '/admin/instituicoes', label: t('admin.nav.institutions') },
        { to: '/admin/setores', label: t('admin.nav.sectors') },
        { to: '/admin/zpe', label: t('admin.nav.zpe') },
        { to: '/admin/textos', label: t('admin.nav.texts') },
        { to: '/admin/auditoria', label: t('admin.nav.audit') },
      ]}
    />
  );
}

export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'empresas', element: <CompaniesPage /> },
      { path: 'empresas/:id', element: <CompanyPage /> },
      { path: 'produtos', element: <ProductsPage /> },
      { path: 'zpe-caceres', element: <ZpePage /> },
      { path: 'missao', element: <MissionPage /> },
      { path: 'entrar', lazy: async () => ({ Component: (await auth()).LoginPage }) },
      { path: 'cadastro', lazy: async () => ({ Component: (await auth()).SignupPage }) },
      { path: 'recuperar-senha', lazy: async () => ({ Component: (await auth()).ForgotPasswordPage }) },
      { path: 'redefinir-senha', lazy: async () => ({ Component: (await auth()).ResetPasswordPage }) },
      { path: 'privacidade', element: <LegalPage kind="privacy" /> },
      { path: 'termos', element: <LegalPage kind="terms" /> },
      {
        element: <RequireRole roles={['empresa']} />,
        children: [
          {
            path: 'painel',
            element: <PanelLayout />,
            children: [
              { index: true, lazy: async () => ({ Component: (await panel()).DashboardPage }) },
              { path: 'perfil', lazy: async () => ({ Component: (await panel()).ProfilePage }) },
              { path: 'produtos', lazy: async () => ({ Component: (await panel()).PanelProductsPage }) },
              { path: 'interesses', lazy: async () => ({ Component: (await panel()).PanelInterestsPage }) },
              { path: 'contatos', lazy: async () => ({ Component: (await panel()).PanelContactsPage }) },
              { path: 'oportunidades', lazy: async () => ({ Component: (await panel()).PanelOpportunitiesPage }) },
              { path: 'conexoes', lazy: async () => ({ Component: (await panel()).PanelConnectionsPage }) },
            ],
          },
        ],
      },
      {
        element: <RequireRole roles={['admin', 'gestao']} />,
        children: [
          {
            path: 'gestao',
            element: <GestaoLayout />,
            children: [
              { index: true, lazy: async () => ({ Component: (await gestao()).GestaoHomePage }) },
              { path: 'empresas', lazy: async () => ({ Component: (await gestao()).GestaoCompaniesPage }) },
              { path: 'empresas/:id', lazy: async () => ({ Component: (await gestao()).GestaoCompanyEditPage }) },
              { path: 'oportunidades', lazy: async () => ({ Component: (await gestao()).GestaoOpportunitiesPage }) },
              { path: 'conexoes', lazy: async () => ({ Component: (await gestao()).GestaoConnectionsPage }) },
            ],
          },
        ],
      },
      {
        element: <RequireRole roles={['admin']} />,
        children: [
          {
            path: 'admin',
            element: <AdminLayout />,
            children: [
              { index: true, lazy: async () => ({ Component: (await admin()).AdminUsersPage }) },
              { path: 'instituicoes', lazy: async () => ({ Component: (await admin()).AdminInstitutionsPage }) },
              { path: 'setores', lazy: async () => ({ Component: (await admin()).AdminSectorsPage }) },
              { path: 'zpe', lazy: async () => ({ Component: (await admin()).AdminZpePage }) },
              { path: 'textos', lazy: async () => ({ Component: (await admin()).AdminTextsPage }) },
              { path: 'auditoria', lazy: async () => ({ Component: (await admin()).AdminAuditPage }) },
            ],
          },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
