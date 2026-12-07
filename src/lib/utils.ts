import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Converte string vazia em null antes de gravar no banco. */
export function emptyToNull<T extends Record<string, unknown>>(values: T): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(values)) out[k] = v === '' ? null : v;
  return out as T;
}

/** Mensagem de erro do Supabase/Postgres traduzível: devolve a chave i18n quando conhecida. */
export function errorKey(error: unknown): string {
  const message =
    typeof error === 'object' && error && 'message' in error
      ? String((error as { message: unknown }).message)
      : String(error);
  const code =
    typeof error === 'object' && error && 'code' in error
      ? String((error as { code: unknown }).code)
      : '';
  const known = [
    'tax_id_mapped',
    'rejection_reason_required',
    'connection_already_answered',
    'user_not_found',
    'user_has_company',
    'forbidden',
    // erros devolvidos pelas Pages Functions
    'already_registered',
    'cnpj_not_found',
    'institution_required',
    'cannot_change_self',
    'invalid_email',
    'unauthorized',
  ];
  const hit = known.find((k) => message.includes(k));
  if (hit) return `errors.${hit}`;
  if (code === '23505') return 'errors.duplicate';
  if (code === '42501') return 'errors.forbidden';
  if (/captcha/i.test(message)) return 'errors.captcha';
  if (/Invalid login credentials/i.test(message)) return 'errors.invalid_login';
  if (/Email not confirmed/i.test(message)) return 'errors.email_not_confirmed';
  if (/already registered/i.test(message)) return 'errors.already_registered';
  return 'errors.generic';
}

export function formatDate(value: string | null | undefined, lang: string) {
  if (!value) return '';
  return new Date(value).toLocaleDateString(lang === 'en' ? 'en-IN' : 'pt-BR');
}

export function whatsappLink(phone: string) {
  return `https://wa.me/${phone.replace(/\D/g, '')}`;
}

/** Garante que URLs digitadas pelas empresas tenham protocolo http(s). */
export function safeUrl(url: string | null | undefined) {
  if (!url) return null;
  const withProtocol = /^https?:\/\//i.test(url) ? url : `https://${url}`;
  try {
    const parsed = new URL(withProtocol);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed.toString() : null;
  } catch {
    return null;
  }
}
