import { useTranslation } from 'react-i18next';
import { Flag } from './Flag';
import { cn } from '@/lib/utils';
import { useAuth } from '@/features/auth/AuthProvider';
import { supabase } from '@/lib/supabase';
import type { Lang } from '@/i18n';

const OPTIONS: { lang: Lang; country: 'BR' | 'IN'; name: string; short: string }[] = [
  { lang: 'pt', country: 'BR', name: 'Brasil · Português', short: 'PT' },
  { lang: 'en', country: 'IN', name: 'India · English', short: 'EN' },
];

/** Barra fixa no topo com os botões Brasil/Índia. A troca é instantânea, sem recarregar. */
export function CountrySwitcher() {
  const { i18n, t } = useTranslation();
  const { user } = useAuth();

  async function choose(lang: Lang) {
    if (lang === i18n.language) return;
    await i18n.changeLanguage(lang);
    if (user) {
      await supabase.from('profiles').update({ locale: lang }).eq('id', user.id);
    }
  }

  return (
    <div className="border-b border-white/5 bg-[#071326] text-ivory">
      <div
        role="group"
        aria-label={t('switcher.label')}
        className="mx-auto flex h-9 max-w-6xl items-center justify-end gap-1 px-4"
      >
        {OPTIONS.map((o) => {
          const active = i18n.language === o.lang;
          return (
            <button
              key={o.lang}
              type="button"
              lang={o.lang === 'pt' ? 'pt-BR' : 'en'}
              aria-pressed={active}
              onClick={() => void choose(o.lang)}
              className={cn(
                'flex h-7 items-center gap-2 rounded-md px-2.5 text-xs font-semibold transition-colors',
                active ? 'bg-white/10 text-ivory ring-1 ring-gold/60' : 'text-ivory/60 hover:bg-white/5 hover:text-ivory',
              )}
            >
              <Flag country={o.country} />
              <span className="hidden sm:inline">{o.name}</span>
              <span className="sm:hidden">{o.short}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
