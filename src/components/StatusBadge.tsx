import { BadgeCheck, Clock, XCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Badge } from './ui/badge';
import type { Enums } from '@/lib/database.types';

export function StatusBadge({ status }: { status: Enums<'company_status'> }) {
  const { t } = useTranslation();
  if (status === 'verificada')
    return (
      <Badge variant="green">
        <BadgeCheck aria-hidden /> {t('status.verificada')}
      </Badge>
    );
  if (status === 'rejeitada')
    return (
      <Badge variant="red">
        <XCircle aria-hidden /> {t('status.rejeitada')}
      </Badge>
    );
  return (
    <Badge variant="yellow">
      <Clock aria-hidden /> {t('status.pendente')}
    </Badge>
  );
}
