import * as React from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { ExternalLink, Globe, Handshake, Lock } from 'lucide-react';
import { Container } from '@/app/layouts';
import { EmptyState, ErrorState, Spinner } from '@/components/common';
import { Flag } from '@/components/Flag';
import { StatusBadge } from '@/components/StatusBadge';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Textarea, Label } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CompanyLogo, companyDescription } from './CompanyCard';
import { ContactList } from '@/features/contacts/ContactList';
import { ProductRow } from '@/features/products/ProductRow';
import { useAuth } from '@/features/auth/AuthProvider';
import { supabase } from '@/lib/supabase';
import { useSectorName } from '@/lib/queries';
import { cn, errorKey, safeUrl } from '@/lib/utils';
import { BubbleBackground } from '@/components/effects';

export function useCompanyDetails(id: string | undefined) {
  return useQuery({
    queryKey: ['company', id],
    enabled: !!id,
    queryFn: async () => {
      const [company, products, interests] = await Promise.all([
        supabase.from('companies').select('*').eq('id', id!).maybeSingle(),
        supabase.from('products').select('*').eq('company_id', id!).order('kind').order('name'),
        supabase.from('interests').select('*').eq('company_id', id!).order('created_at'),
      ]);
      if (company.error) throw company.error;
      if (products.error) throw products.error;
      if (interests.error) throw interests.error;
      return { company: company.data, products: products.data, interests: interests.data };
    },
  });
}

function ConnectBox({ companyId, companyName }: { companyId: string; companyName: string }) {
  const { t } = useTranslation();
  const { user, company: mine } = useAuth();
  const location = useLocation();
  const queryClient = useQueryClient();
  const [open, setOpen] = React.useState(false);
  const [message, setMessage] = React.useState('');

  const existing = useQuery({
    queryKey: ['connection', mine?.id, companyId],
    enabled: !!mine,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('connection_requests')
        .select('*')
        .or(
          `and(from_company.eq.${mine!.id},to_company.eq.${companyId}),and(from_company.eq.${companyId},to_company.eq.${mine!.id})`,
        )
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const send = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from('connection_requests')
        .insert({ from_company: mine!.id, to_company: companyId, message: message.trim() || null });
      if (error) throw error;
    },
    onSuccess: async () => {
      toast.success(t('connect.sent'));
      setOpen(false);
      await queryClient.invalidateQueries({ queryKey: ['connection'] });
      await queryClient.invalidateQueries({ queryKey: ['connections'] });
    },
    onError: (e) => toast.error(t(errorKey(e))),
  });

  if (!user) {
    return (
      <Link to={`/entrar?next=${encodeURIComponent(location.pathname)}`} className={buttonVariants({ size: 'lg' })}>
        <Handshake aria-hidden /> {t('connect.button')}
      </Link>
    );
  }
  if (!mine) return <p className="text-sm text-slate-600">{t('connect.needCompany')}</p>;
  if (mine.id === companyId) return <Badge variant="blue">{t('connect.yours')}</Badge>;
  if (mine.status !== 'verificada') return <p className="text-sm text-slate-600">{t('connect.needVerified')}</p>;
  if (existing.isPending) return null;
  if (existing.data) {
    return <Badge variant={existing.data.status === 'aceito' ? 'green' : 'default'}>{t(`connection.${existing.data.status}`)}</Badge>;
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Button size="lg" onClick={() => setOpen(true)}>
        <Handshake aria-hidden /> {t('connect.button')}
      </Button>
      <DialogContent title={t('connect.title', { name: companyName })} description={t('connect.description')}>
        <form
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            send.mutate();
          }}
        >
          <Label htmlFor="connect-message">{t('connect.message')}</Label>
          <Textarea id="connect-message" maxLength={2000} value={message} onChange={(e) => setMessage(e.target.value)} />
          <Button type="submit" disabled={send.isPending}>{t('connect.send')}</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ContactsSection({ companyId }: { companyId: string }) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const contacts = useQuery({
    queryKey: ['contacts', companyId],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from('contacts').select('*').eq('company_id', companyId).order('is_primary', { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  return (
    <Card>
      <CardHeader><CardTitle>{t('company.contacts')}</CardTitle></CardHeader>
      <CardContent>
        {contacts.data && contacts.data.length > 0 ? (
          <ContactList contacts={contacts.data} />
        ) : (
          <p className="flex items-center gap-2 text-sm text-slate-600">
            <Lock className="size-4" aria-hidden /> {t('company.contactsLocked')}
          </p>
        )}
      </CardContent>
    </Card>
  );
}

export function CompanyPage() {
  const { id } = useParams();
  const { t, i18n } = useTranslation();
  const sectorName = useSectorName();
  const { data, isPending, error } = useCompanyDetails(id);

  if (isPending) return <Spinner className="py-24" />;
  if (error) return <Container><ErrorState error={error} /></Container>;
  if (!data.company) return <Container><EmptyState>{t('company.notFound')}</EmptyState></Container>;

  const c = data.company;
  const website = safeUrl(c.website);
  const offers = data.products.filter((p) => p.kind === 'oferta');
  const demands = data.products.filter((p) => p.kind === 'demanda');
  const description = companyDescription(c, i18n.language);

  return (
    <Container className="flex flex-col gap-6">
      <div className="animate-fade-up relative overflow-hidden rounded-3xl border border-slate-200/80 bg-white/90 shadow-lg shadow-blue-950/5">
        <div
          aria-hidden
          className={cn(
            'relative h-28 overflow-hidden bg-linear-to-r bg-[length:200%_100%] animate-gradient',
            c.country === 'BR' ? 'from-brand-green-strong via-brand-blue to-[#0a5a7a]' : 'from-brand-orange-strong via-brand-orange to-brand-green-strong',
          )}
        >
          <BubbleBackground intense />
        </div>
      <div className="relative flex flex-col gap-4 p-6 pt-0 sm:flex-row sm:items-start">
        {/* Só o logo sobe sobre a faixa; nome e dados ficam no fundo branco (contraste) */}
        <div className="-mt-12 self-start rounded-2xl bg-white p-1.5 shadow-lg">
          <CompanyLogo url={c.logo_url} name={c.name} size={88} />
        </div>
        <div className="min-w-0 flex-1 sm:pt-4">
          <h1 className="text-2xl font-extrabold sm:text-3xl">{c.trade_name || c.name}</h1>
          {c.trade_name && <p className="text-sm text-slate-600">{c.name}</p>}
          <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-700">
            <Flag country={c.country} /> {t(`country.${c.country}`)}
            {(c.city || c.state) && <span>· {[c.city, c.state].filter(Boolean).join(', ')}</span>}
          </p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            <StatusBadge status={c.status} />
            {c.sector_id && <Badge>{sectorName(c.sector_id)}</Badge>}
            {c.size && <Badge>{t(`size.${c.size}`)}</Badge>}
            {c.wants_zpe && <Badge variant="orange">{t('company.wantsZpeBadge')}</Badge>}
          </div>
          {website && (
            <a href={website} target="_blank" rel="noreferrer nofollow" className="mt-3 inline-flex items-center gap-1.5 text-sm text-brand-blue hover:underline">
              <Globe className="size-4" aria-hidden /> {c.website} <ExternalLink className="size-3" aria-hidden />
            </a>
          )}
        </div>
        <div className="sm:text-right">
          <ConnectBox companyId={c.id} companyName={c.trade_name || c.name} />
        </div>
      </div>
      </div>

      {description && (
        <Card>
          <CardHeader><CardTitle>{t('company.about')}</CardTitle></CardHeader>
          <CardContent><p className="whitespace-pre-line text-slate-700">{description}</p></CardContent>
        </Card>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>{t('company.offers')}</CardTitle></CardHeader>
          <CardContent>
            {offers.length ? (
              <ul className="divide-y divide-slate-100">{offers.map((p) => <ProductRow key={p.id} product={{ ...p, company: null }} />)}</ul>
            ) : <p className="text-sm text-slate-600">{t('company.none')}</p>}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>{t('company.demands')}</CardTitle></CardHeader>
          <CardContent>
            {demands.length ? (
              <ul className="divide-y divide-slate-100">{demands.map((p) => <ProductRow key={p.id} product={{ ...p, company: null }} />)}</ul>
            ) : <p className="text-sm text-slate-600">{t('company.none')}</p>}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle>{t('company.interests')}</CardTitle></CardHeader>
        <CardContent>
          {data.interests.length ? (
            <ul className="grid gap-3 sm:grid-cols-2">
              {data.interests.map((i) => (
                <li key={i.id} className="rounded-lg border border-slate-200 p-3">
                  <Badge variant="blue">{t(`interest.${i.kind}`)}</Badge>
                  {i.description && <p className="mt-2 text-sm text-slate-700">{i.description}</p>}
                  {i.ticket_range && <p className="mt-1 text-xs text-slate-600">{t('fields.ticketRange')}: {i.ticket_range}</p>}
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-slate-600">{t('company.none')}</p>}
        </CardContent>
      </Card>

      <ContactsSection companyId={c.id} />
    </Container>
  );
}
