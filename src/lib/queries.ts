import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { supabase } from './supabase';
import type { Enums } from './database.types';
import { pick, type Lang } from '@/i18n';

const STATIC = { staleTime: 10 * 60 * 1000 };

export const COUNTRIES: Enums<'country_code'>[] = ['BR', 'IN'];
export const PRODUCT_KINDS: Enums<'product_kind'>[] = ['oferta', 'demanda'];
export const COMPANY_SIZES: Enums<'company_size'>[] = ['micro', 'pequena', 'media', 'grande'];
export const COMPANY_STATUSES: Enums<'company_status'>[] = ['pendente', 'verificada', 'rejeitada'];
export const INTEREST_KINDS: Enums<'interest_kind'>[] = [
  'investimento',
  'joint_venture',
  'importacao',
  'exportacao',
  'instalacao_zpe',
  'tecnologia',
  'distribuicao',
];
export const BR_STATES = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA',
  'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
];

export function useSectors() {
  return useQuery({
    queryKey: ['sectors'],
    ...STATIC,
    queryFn: async () => {
      const { data, error } = await supabase.from('sectors').select('*').order('sort_order');
      if (error) throw error;
      return data;
    },
  });
}

/** Nome do setor no idioma atual. */
export function useSectorName() {
  const { i18n } = useTranslation();
  const { data } = useSectors();
  return (id: string | null | undefined) => {
    if (!id) return '';
    const s = data?.find((x) => x.id === id);
    return s ? pick(s, 'name', i18n.language as Lang) : id;
  };
}

export function useInstitutions() {
  return useQuery({
    queryKey: ['institutions'],
    ...STATIC,
    queryFn: async () => {
      const { data, error } = await supabase.from('institutions').select('*').order('sort_order');
      if (error) throw error;
      return data;
    },
  });
}

export function useZpeBenefits() {
  return useQuery({
    queryKey: ['zpe_benefits'],
    ...STATIC,
    queryFn: async () => {
      const { data, error } = await supabase.from('zpe_benefits').select('*').order('sort_order');
      if (error) throw error;
      return data;
    },
  });
}

function useSiteTexts() {
  return useQuery({
    queryKey: ['site_texts'],
    ...STATIC,
    queryFn: async () => {
      const { data, error } = await supabase.from('site_texts').select('*');
      if (error) throw error;
      return data;
    },
  });
}

/** Texto editável pelo admin: usa site_texts quando existe, senão a tradução padrão. */
export function useSiteText() {
  const { t, i18n } = useTranslation();
  const { data } = useSiteTexts();
  return (key: string) => {
    const row = data?.find((r) => r.key === key);
    return row ? pick(row, 'value', i18n.language as Lang) : t(key);
  };
}

export type PublicStats = {
  companies_br: number;
  companies_in: number;
  offers: number;
  demands: number;
  interests: number;
  interests_by_kind: Partial<Record<Enums<'interest_kind'>, number>>;
};

export function usePublicStats() {
  return useQuery({
    queryKey: ['public_stats'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('public_stats');
      if (error) throw error;
      return data as unknown as PublicStats;
    },
  });
}

/** Upload de logo em logos/<company_id>/..., devolve a URL pública. */
export async function uploadLogo(companyId: string, file: File) {
  const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
  const path = `${companyId}/logo-${Date.now()}.${ext}`;
  const { error } = await supabase.storage
    .from('logos')
    .upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw error;
  return supabase.storage.from('logos').getPublicUrl(path).data.publicUrl;
}
