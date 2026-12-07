import { useTranslation } from 'react-i18next';
import { Mail, MessageCircle, Phone } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { whatsappLink } from '@/lib/utils';
import type { Tables } from '@/lib/database.types';

export function ContactList({ contacts }: { contacts: Tables<'contacts'>[] }) {
  const { t } = useTranslation();
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {contacts.map((c) => (
        <li key={c.id} className="rounded-lg border border-slate-200 p-4">
          <p className="flex flex-wrap items-center gap-2 font-medium">
            {c.name}
            {c.is_primary && <Badge variant="blue">{t('contacts.primary')}</Badge>}
          </p>
          {c.position && <p className="text-sm text-slate-600">{c.position}</p>}
          <div className="mt-2 flex flex-col gap-1 text-sm">
            {c.email && (
              <a href={`mailto:${c.email}`} className="flex items-center gap-2 text-brand-blue hover:underline">
                <Mail className="size-4" aria-hidden /> {c.email}
              </a>
            )}
            {c.phone && (
              <a href={`tel:${c.phone}`} className="flex items-center gap-2 text-brand-blue hover:underline">
                <Phone className="size-4" aria-hidden /> {c.phone}
              </a>
            )}
            {c.whatsapp && (
              <a href={whatsappLink(c.whatsapp)} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-brand-blue hover:underline">
                <MessageCircle className="size-4" aria-hidden /> WhatsApp {c.whatsapp}
              </a>
            )}
          </div>
          {c.languages.length > 0 && (
            <p className="mt-2 text-xs text-slate-600">
              {t('fields.languages')}: {c.languages.join(', ')}
            </p>
          )}
        </li>
      ))}
    </ul>
  );
}
