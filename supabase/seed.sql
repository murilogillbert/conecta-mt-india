-- Conecta MT–Índia · dados iniciais (idempotente)
-- Instituições, setores e benefícios da ZPE. Empresas de demonstração ficam em seed_demo.sql.

insert into public.institutions (name, acronym, website, sort_order) values
  ('Federação das Indústrias no Estado de Mato Grosso', 'FIEMT', 'https://www.fiemt.ind.br/', 1),
  ('ZPE Cáceres', 'ZPE', 'https://zpematogrosso.com.br/', 2),
  ('Câmara de Comércio de Mato Grosso', 'CCMT', null, 3),
  ('Câmara de Comércio Índia Brasil', 'CCIB', null, 4)
on conflict (acronym) do nothing;

insert into public.sectors (id, name_pt, name_en, sort_order) values
  ('agro', 'Agronegócio', 'Agribusiness', 1),
  ('alimentos', 'Alimentos e bebidas', 'Food and beverages', 2),
  ('mineracao', 'Mineração', 'Mining', 3),
  ('farma', 'Farmacêutico e saúde', 'Pharma and health', 4),
  ('quimica', 'Química e fertilizantes', 'Chemicals and fertilizers', 5),
  ('textil', 'Têxtil e algodão', 'Textiles and cotton', 6),
  ('energia', 'Energia e biocombustíveis', 'Energy and biofuels', 7),
  ('maquinas', 'Máquinas e equipamentos', 'Machinery and equipment', 8),
  ('automotivo', 'Automotivo', 'Automotive', 9),
  ('construcao', 'Construção e infraestrutura', 'Construction and infrastructure', 10),
  ('ti', 'Tecnologia da informação', 'Information technology', 11),
  ('logistica', 'Logística e transporte', 'Logistics and transport', 12),
  ('servicos', 'Serviços', 'Services', 13),
  ('outros', 'Outros', 'Other', 99)
on conflict (id) do nothing;

-- Texto baseado na Lei 11.508/2007 (alterada pela Lei 14.184/2021) e na apresentação do MDIC.
-- PRECISA ser validado pela ZPE Cáceres antes do go-live (reforma tributária, LC 214/2025).
insert into public.zpe_benefits (title_pt, title_en, body_pt, body_en, icon, sort_order)
select * from (values
  ('Máquinas e equipamentos (CAPEX)', 'Machinery and equipment (CAPEX)',
   'Importação ou compra no mercado interno com suspensão de II, AFRMM, IPI, PIS e Cofins. II e AFRMM viram isenção após 5 anos; IPI, PIS e Cofins viram alíquota zero após 2 anos.',
   'Imports or domestic purchases with suspension of II, AFRMM, IPI, PIS and Cofins. II and AFRMM become exemptions after 5 years; IPI, PIS and Cofins drop to a zero rate after 2 years.',
   'factory', 1),
  ('Matérias-primas e insumos (OPEX)', 'Raw materials and inputs (OPEX)',
   'Matérias-primas, produtos intermediários e embalagens com suspensão dos mesmos tributos federais.',
   'Raw materials, intermediate goods and packaging with suspension of the same federal taxes.',
   'package', 2),
  ('Despacho aduaneiro na ZPE', 'Customs clearance on site',
   'O despacho aduaneiro é feito dentro da própria ZPE.',
   'Customs clearance takes place inside the ZPE itself.',
   'stamp', 3),
  ('Serviços também atendidos', 'Services are also eligible',
   'Empresas de serviços ligados à industrialização ou destinados ao exterior podem se instalar, conforme a Lei 14.184/2021.',
   'Service companies linked to manufacturing or aimed at exports can set up operations, under Law 14.184/2021.',
   'briefcase', 4),
  ('Localização estratégica', 'Strategic location',
   'No oeste de Mato Grosso, perto da fronteira com a Bolívia e da produção de grãos e minérios.',
   'In western Mato Grosso, close to the Bolivian border and to grain and mineral production.',
   'map-pin', 5)
) as v(title_pt, title_en, body_pt, body_en, icon, sort_order)
where not exists (select 1 from public.zpe_benefits);
