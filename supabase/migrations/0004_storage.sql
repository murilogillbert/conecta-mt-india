-- Conecta MT–Índia · 0004 · Storage para logos
-- Caminho dos arquivos: <company_id>/<nome-do-arquivo>
-- SVG fica de fora de propósito: pode conter scripts.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('logos', 'logos', true, 1048576, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do nothing;

create function public.can_manage_company_files(folder text) returns boolean
language sql stable security definer set search_path = '' as $$
  select case
    when folder ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      then public.owns_company(folder::uuid) or public.is_staff()
    else false
  end
$$;
grant execute on function public.can_manage_company_files to authenticated;

create policy "logos public read" on storage.objects for select
  using (bucket_id = 'logos');

create policy "logos owner insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'logos' and public.can_manage_company_files((storage.foldername(name))[1]));

create policy "logos owner update" on storage.objects for update to authenticated
  using (bucket_id = 'logos' and public.can_manage_company_files((storage.foldername(name))[1]))
  with check (bucket_id = 'logos' and public.can_manage_company_files((storage.foldername(name))[1]));

create policy "logos owner delete" on storage.objects for delete to authenticated
  using (bucket_id = 'logos' and public.can_manage_company_files((storage.foldername(name))[1]));
