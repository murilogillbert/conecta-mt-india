import * as React from 'react';
import { Turnstile } from '@marsidev/react-turnstile';
import { useTranslation } from 'react-i18next';
import { env } from '@/lib/env';

/**
 * Cloudflare Turnstile. Com o captcha ativo no Supabase Auth, cadastro, login,
 * link mágico e recuperação de senha precisam do token. Sem site key (dev), não renderiza.
 */
export function useCaptcha() {
  const [token, setToken] = React.useState<string | undefined>();
  const [round, setRound] = React.useState(0);
  const enabled = !!env.turnstileSiteKey;

  // Tokens do Turnstile são de uso único: depois de cada tentativa o widget é recriado.
  const reset = React.useCallback(() => {
    setToken(undefined);
    setRound((r) => r + 1);
  }, []);

  return { token, setToken, reset, round, enabled, ready: !enabled || !!token };
}

export function Captcha({ captcha }: { captcha: ReturnType<typeof useCaptcha> }) {
  const { i18n } = useTranslation();
  const { enabled, round, setToken } = captcha;
  if (!enabled) return null;
  return (
    <Turnstile
      key={`${round}-${i18n.language}`}
      siteKey={env.turnstileSiteKey}
      options={{ language: i18n.language === 'pt' ? 'pt-br' : 'en', size: 'flexible' }}
      onSuccess={setToken}
      onExpire={() => setToken(undefined)}
      onError={() => setToken(undefined)}
    />
  );
}
