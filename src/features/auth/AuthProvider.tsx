import * as React from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import type { Tables } from '@/lib/database.types';
import i18n from '@/i18n';

type AuthState = {
  session: Session | null;
  user: User | null;
  profile: Tables<'profiles'> | null;
  company: Tables<'companies'> | null;
  loading: boolean;
  isStaff: boolean;
  isAdmin: boolean;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = React.createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = React.useState<Session | null>(null);
  const [ready, setReady] = React.useState(false);
  const queryClient = useQueryClient();

  React.useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      setReady(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const user = session?.user ?? null;

  const profileQuery = useQuery({
    queryKey: ['me', 'profile', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user!.id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const companyQuery = useQuery({
    queryKey: ['me', 'company', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('companies')
        .select('*')
        .eq('owner_id', user!.id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  // Usuário logado: o idioma salvo no perfil vale quando não há escolha explícita na URL.
  const profileLocale = profileQuery.data?.locale;
  React.useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get('lang');
    if (profileLocale && !fromUrl && profileLocale !== i18n.language) {
      void i18n.changeLanguage(profileLocale);
    }
  }, [profileLocale]);

  const role = profileQuery.data?.role;
  const value: AuthState = {
    session,
    user,
    profile: profileQuery.data ?? null,
    company: companyQuery.data ?? null,
    loading: !ready || (!!user && (profileQuery.isPending || companyQuery.isPending)),
    isStaff: role === 'admin' || role === 'gestao',
    isAdmin: role === 'admin',
    refresh: async () => {
      await queryClient.invalidateQueries({ queryKey: ['me'] });
    },
    signOut: async () => {
      await supabase.auth.signOut();
      queryClient.clear();
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = React.useContext(AuthContext);
  if (!ctx) throw new Error('useAuth precisa estar dentro de AuthProvider');
  return ctx;
}
