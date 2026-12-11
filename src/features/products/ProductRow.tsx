import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Flag } from '@/components/Flag';
import { Badge } from '@/components/ui/badge';
import { useSectorName } from '@/lib/queries';
import type { Tables } from '@/lib/database.types';

export type ProductWithCompany = Tables<'products'> & {
  company: Pick<Tables<'companies'>, 'id' | 'name' | 'trade_name' | 'country'> | null;
};

export function ProductRow({ product, showKind = false }: { product: ProductWithCompany; showKind?: boolean }) {
  const { t } = useTranslation();
  const sectorName = useSectorName();
  const volume = [product.volume, product.unit, product.frequency].filter(Boolean).join(' ');
  return (
    <li className="flex flex-col gap-1 py-3">
      <div className="flex flex-wrap items-center gap-2">
        {showKind && (
          <Badge variant={product.kind === 'oferta' ? 'green' : 'orange'}>{t(`productKind.${product.kind}`)}</Badge>
        )}
        <span className="font-medium">{product.name}</span>
        {product.hs_code && <Badge variant="blue">HS {product.hs_code}</Badge>}
        {product.sector_id && <Badge>{sectorName(product.sector_id)}</Badge>}
      </div>
      {product.description && <p className="line-clamp-2 text-sm text-slate-600">{product.description}</p>}
      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
        {product.company && (
          <Link viewTransition to={`/empresas/${product.company.id}`} className="flex items-center gap-1.5 font-medium text-brand-blue hover:underline">
            <Flag country={product.company.country} />
            {product.company.trade_name || product.company.name}
          </Link>
        )}
        {volume && <span>· {volume}</span>}
      </div>
    </li>
  );
}
