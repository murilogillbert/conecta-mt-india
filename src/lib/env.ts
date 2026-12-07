const DEFAULT_MISSION_FORM_URL =
  'https://forms.cloud.microsoft/pages/responsepage.aspx?id=JPDkgv2oEkeXN09sQGivVavYsFLkxwFKkzH4TJvubK5UNTc2U0pKNUhFRE9UMUdNU0wyM1QwOElKMy4u&route=shorturl';

export const env = {
  supabaseUrl: import.meta.env.VITE_SUPABASE_URL ?? 'http://localhost:54321',
  supabaseAnonKey: import.meta.env.VITE_SUPABASE_ANON_KEY ?? 'missing-anon-key',
  turnstileSiteKey: (import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined) || '',
  missionFormUrl:
    (import.meta.env.VITE_MISSION_FORM_URL as string | undefined) || DEFAULT_MISSION_FORM_URL,
  zpeSiteUrl:
    (import.meta.env.VITE_ZPE_SITE_URL as string | undefined) || 'https://zpematogrosso.com.br/',
};

if (!import.meta.env.VITE_SUPABASE_URL || !import.meta.env.VITE_SUPABASE_ANON_KEY) {
  console.warn('VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY não configuradas. Veja .env.example.');
}
