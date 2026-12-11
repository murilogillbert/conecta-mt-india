import * as React from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { MailCheck } from 'lucide-react';
import { Field } from '@/components/common';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox, Input } from '@/components/ui/input';
import { Captcha, useCaptcha } from './Captcha';
import { Flag } from '@/components/Flag';
import { useAuth } from './AuthProvider';
import { supabase } from '@/lib/supabase';
import { errorKey } from '@/lib/utils';
import i18n from '@/i18n';

/** Só aceita caminhos internos no ?next=, para não virar redirecionamento aberto. */
function safeNext(value: string | null) {
  return value && value.startsWith('/') && !value.startsWith('//') ? value : null;
}

function AuthCard({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  const { t } = useTranslation();
  return (
    <div className="grid min-h-[calc(100vh-7rem)] lg:grid-cols-2">
      {/* Painel com foto: só em telas largas */}
      <aside className="photo-navy grain hidden bg-navy p-12 text-ivory lg:flex lg:flex-col lg:justify-end">
        <img src="/images/hero-industria.webp" alt="" className="inset-0 h-full w-full object-cover" />
        <span aria-hidden className="mb-6 flex gap-2">
          <Flag country="BR" /> <Flag country="IN" />
        </span>
        <p className="max-w-md font-display text-3xl font-light leading-snug">{t('auth.sideQuote')}</p>
        <p className="mt-4 text-xs text-ivory/50">{t('footer.credits')}</p>
      </aside>
      <div className="flex items-center justify-center px-4 py-14">
        <Card className="w-full max-w-md animate-fade-up border-0 bg-transparent">
          <CardHeader className="px-0 pb-6">
            <span aria-hidden className="mb-4 block h-px w-12 bg-gold" />
            <CardTitle className="text-3xl font-normal">{title}</CardTitle>
            {subtitle && <p className="mt-2 text-sm text-slate-600">{subtitle}</p>}
          </CardHeader>
          <CardContent className="px-0">{children}</CardContent>
        </Card>
      </div>
    </div>
  );
}

function CheckEmail({ text }: { text: string }) {
  return (
    <div role="status" className="flex flex-col items-center gap-3 py-4 text-center">
      <MailCheck className="size-10 text-brand-green-strong" aria-hidden />
      <p className="text-slate-700">{text}</p>
    </div>
  );
}

const email = z.string().trim().email();

export function LoginPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { user, profile, loading } = useAuth();
  const captcha = useCaptcha();
  const [mode, setMode] = React.useState<'password' | 'magic'>('password');
  const [magicSent, setMagicSent] = React.useState(false);
  const next = safeNext(params.get('next'));

  const schema = z.object({
    email: email,
    password: mode === 'password' ? z.string().min(1) : z.string().optional(),
  });
  const form = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) });

  if (!loading && user && profile) {
    const home = profile.role === 'empresa' ? '/painel' : '/gestao';
    return <Navigate to={next ?? home} replace />;
  }

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      if (mode === 'password') {
        const { error } = await supabase.auth.signInWithPassword({
          email: values.email,
          password: values.password ?? '',
          options: { captchaToken: captcha.token },
        });
        if (error) throw error;
        // O redirecionamento acontece quando o profile carrega (acima).
        if (next) navigate(next, { replace: true });
      } else {
        const { error } = await supabase.auth.signInWithOtp({
          email: values.email,
          options: {
            shouldCreateUser: false,
            captchaToken: captcha.token,
            emailRedirectTo: `${window.location.origin}${next ?? '/painel'}`,
          },
        });
        if (error) throw error;
        setMagicSent(true);
      }
    } catch (e) {
      toast.error(t(errorKey(e)));
    } finally {
      captcha.reset();
    }
  });

  return (
    <AuthCard title={t('auth.loginTitle')} subtitle={t('auth.loginSubtitle')}>
      {magicSent ? (
        <CheckEmail text={t('auth.magicSent')} />
      ) : (
        <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
          <Field label={t('fields.email')} htmlFor="email" error={form.formState.errors.email && t('validation.email')}>
            <Input id="email" type="email" autoComplete="email" aria-invalid={!!form.formState.errors.email} {...form.register('email')} />
          </Field>
          {mode === 'password' && (
            <Field label={t('fields.password')} htmlFor="password" error={form.formState.errors.password && t('validation.required')}>
              <Input id="password" type="password" autoComplete="current-password" aria-invalid={!!form.formState.errors.password} {...form.register('password')} />
            </Field>
          )}
          <Captcha captcha={captcha} />
          <Button type="submit" size="lg" disabled={form.formState.isSubmitting || !captcha.ready}>
            {mode === 'password' ? t('auth.login') : t('auth.sendMagic')}
          </Button>
          <div className="flex flex-wrap justify-between gap-2 text-sm">
            <button type="button" className="text-brand-blue hover:underline" onClick={() => setMode(mode === 'password' ? 'magic' : 'password')}>
              {mode === 'password' ? t('auth.useMagic') : t('auth.usePassword')}
            </button>
            <Link to="/recuperar-senha" className="text-brand-blue hover:underline">{t('auth.forgot')}</Link>
          </div>
          <p className="text-center text-sm text-slate-600">
            {t('auth.noAccount')} <Link to="/cadastro" className="font-semibold text-brand-blue hover:underline">{t('nav.signup')}</Link>
          </p>
        </form>
      )}
    </AuthCard>
  );
}

export function SignupPage() {
  const { t } = useTranslation();
  const captcha = useCaptcha();
  const [sent, setSent] = React.useState(false);
  const schema = z.object({
    full_name: z.string().trim().min(2),
    email,
    password: z.string().min(8),
    accept: z.literal(true),
  });
  const form = useForm<z.input<typeof schema>>({ resolver: zodResolver(schema) });
  const errors = form.formState.errors;

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      const { error } = await supabase.auth.signUp({
        email: values.email,
        password: values.password,
        options: {
          captchaToken: captcha.token,
          emailRedirectTo: `${window.location.origin}/painel/perfil`,
          data: { full_name: values.full_name, locale: i18n.language },
        },
      });
      if (error) throw error;
      setSent(true);
    } catch (e) {
      toast.error(t(errorKey(e)));
    } finally {
      captcha.reset();
    }
  });

  return (
    <AuthCard title={t('auth.signupTitle')} subtitle={t('auth.signupSubtitle')}>
      {sent ? (
        <CheckEmail text={t('auth.confirmSent')} />
      ) : (
        <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
          <Field label={t('fields.fullName')} htmlFor="full_name" error={errors.full_name && t('validation.required')}>
            <Input id="full_name" autoComplete="name" aria-invalid={!!errors.full_name} {...form.register('full_name')} />
          </Field>
          <Field label={t('fields.email')} htmlFor="email" error={errors.email && t('validation.email')}>
            <Input id="email" type="email" autoComplete="email" aria-invalid={!!errors.email} {...form.register('email')} />
          </Field>
          <Field label={t('fields.password')} htmlFor="password" hint={t('auth.passwordHint')} error={errors.password && t('validation.password')}>
            <Input id="password" type="password" autoComplete="new-password" aria-invalid={!!errors.password} {...form.register('password')} />
          </Field>
          <div>
            <label className="flex items-start gap-2 text-sm text-slate-700">
              <Checkbox className="mt-0.5" {...form.register('accept')} aria-invalid={!!errors.accept} />
              <span>
                {t('auth.acceptPrefix')} <Link to="/termos" target="_blank" className="text-brand-blue underline">{t('footer.terms')}</Link>{' '}
                {t('auth.acceptAnd')} <Link to="/privacidade" target="_blank" className="text-brand-blue underline">{t('footer.privacy')}</Link>.
              </span>
            </label>
            {errors.accept && <p role="alert" className="mt-1 text-xs text-red-700">{t('validation.accept')}</p>}
          </div>
          <Captcha captcha={captcha} />
          <Button type="submit" size="lg" disabled={form.formState.isSubmitting || !captcha.ready}>{t('auth.signup')}</Button>
          <p className="text-center text-sm text-slate-600">
            {t('auth.hasAccount')} <Link to="/entrar" className="font-semibold text-brand-blue hover:underline">{t('nav.login')}</Link>
          </p>
        </form>
      )}
    </AuthCard>
  );
}

export function ForgotPasswordPage() {
  const { t } = useTranslation();
  const captcha = useCaptcha();
  const [sent, setSent] = React.useState(false);
  const schema = z.object({ email });
  const form = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) });

  const onSubmit = form.handleSubmit(async ({ email }) => {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        captchaToken: captcha.token,
        redirectTo: `${window.location.origin}/redefinir-senha`,
      });
      if (error) throw error;
      setSent(true);
    } catch (e) {
      toast.error(t(errorKey(e)));
    } finally {
      captcha.reset();
    }
  });

  return (
    <AuthCard title={t('auth.forgotTitle')} subtitle={t('auth.forgotSubtitle')}>
      {sent ? <CheckEmail text={t('auth.resetSent')} /> : (
        <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
          <Field label={t('fields.email')} htmlFor="email" error={form.formState.errors.email && t('validation.email')}>
            <Input id="email" type="email" autoComplete="email" {...form.register('email')} />
          </Field>
          <Captcha captcha={captcha} />
          <Button type="submit" disabled={form.formState.isSubmitting || !captcha.ready}>{t('auth.sendReset')}</Button>
        </form>
      )}
    </AuthCard>
  );
}

/** Página aberta pelo link de recuperação: o Supabase já criou a sessão a partir da URL. */
export function ResetPasswordPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const schema = z.object({ password: z.string().min(8) });
  const form = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) });

  const onSubmit = form.handleSubmit(async ({ password }) => {
    const { error } = await supabase.auth.updateUser({ password });
    if (error) return toast.error(t(errorKey(error)));
    toast.success(t('auth.passwordUpdated'));
    navigate('/painel');
  });

  if (!loading && !user) {
    return <AuthCard title={t('auth.resetTitle')}><p className="text-sm text-slate-600">{t('auth.resetInvalid')}</p></AuthCard>;
  }

  return (
    <AuthCard title={t('auth.resetTitle')}>
      <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
        <Field label={t('fields.newPassword')} htmlFor="password" hint={t('auth.passwordHint')} error={form.formState.errors.password && t('validation.password')}>
          <Input id="password" type="password" autoComplete="new-password" {...form.register('password')} />
        </Field>
        <Button type="submit" disabled={form.formState.isSubmitting}>{t('auth.savePassword')}</Button>
      </form>
    </AuthCard>
  );
}
