-- Conecta MT–Índia · empresas de DEMONSTRAÇÃO
-- Rode manualmente (SQL Editor) só para apresentações. Todas usam o prefixo "[DEMO]".
-- Para remover antes do go-live:
--   delete from public.companies where name like '[DEMO]%';

with c as (
  insert into public.companies (name, trade_name, country, state, city, tax_id, sector_id, size,
                                description, description_en, website, wants_zpe, status, source)
  values
    ('[DEMO] Grãos do Cerrado Ltda', 'Grãos do Cerrado', 'BR', 'MT', 'Sorriso', '00000000000191', 'agro', 'grande',
     'Produtora e exportadora de soja e milho.', 'Soybean and corn producer and exporter.',
     'https://example.com', false, 'verificada', 'mapeada'),
    ('[DEMO] Algodão Pantanal S.A.', 'Algodão Pantanal', 'BR', 'MT', 'Cáceres', '00000000000272', 'textil', 'media',
     'Pluma de algodão certificada.', 'Certified cotton lint.',
     'https://example.com', false, 'verificada', 'mapeada'),
    ('[DEMO] Mumbai Agro Foods Pvt Ltd', 'Mumbai Agro Foods', 'IN', 'Maharashtra', 'Mumbai', 'U01100MH2010PTC000001', 'alimentos', 'grande',
     'Processadora de óleos vegetais.', 'Edible oil processor looking for soybean suppliers.',
     'https://example.com', true, 'verificada', 'mapeada'),
    ('[DEMO] Gujarat Textiles Ltd', 'Gujarat Textiles', 'IN', 'Gujarat', 'Ahmedabad', 'L17110GJ2005PLC000002', 'textil', 'grande',
     'Fiação e tecelagem.', 'Spinning and weaving mill interested in Brazilian cotton and a ZPE plant.',
     'https://example.com', true, 'verificada', 'mapeada')
  returning id, name
)
insert into public.products (company_id, kind, name, hs_code, sector_id, volume, unit, frequency)
select c.id, p.kind::public.product_kind, p.name, p.hs, p.sector, p.volume, p.unit, p.freq
from c join (values
  ('[DEMO] Grãos do Cerrado Ltda', 'oferta', 'Soja em grão', '1201', 'agro', '50000', 't', 'anual'),
  ('[DEMO] Grãos do Cerrado Ltda', 'oferta', 'Milho', '1005', 'agro', '30000', 't', 'anual'),
  ('[DEMO] Algodão Pantanal S.A.', 'oferta', 'Pluma de algodão', '5201', 'textil', '8000', 't', 'anual'),
  ('[DEMO] Mumbai Agro Foods Pvt Ltd', 'demanda', 'Soybeans', '1201', 'agro', '20000', 't', 'yearly'),
  ('[DEMO] Gujarat Textiles Ltd', 'demanda', 'Raw cotton', '5201', 'textil', '5000', 't', 'yearly')
) as p(company, kind, name, hs, sector, volume, unit, freq) on p.company = c.name;

insert into public.interests (company_id, kind, description)
select id, 'instalacao_zpe', 'Avaliando unidade de fiação na ZPE de Cáceres.'
from public.companies where name = '[DEMO] Gujarat Textiles Ltd';
