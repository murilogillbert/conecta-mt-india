// Números públicos usados na home, com fonte. Revisar a cada atualização do ComexStat.
// Os textos (rótulos) ficam no i18n; aqui ficam só valores, datas e links das fontes.

export const FONTES = {
  observatorio: {
    nome: 'Observatório de Mato Grosso · Sistema FIEMT, com dados do ComexStat/MDIC',
    url: 'https://fiemt.ind.br/institucional/noticias',
  },
  sedec: {
    nome: 'Secex/MDIC, compilado pelo DataHub da Sedec-MT (via g1, jan/2026)',
    url: 'https://g1.globo.com/mt/mato-grosso/noticia/2026/01/29/mato-grosso-esta-entre-os-5-estados-que-mais-exportaram-em-2025.ghtml',
  },
  comexPaises: {
    nome: 'ComexStat/MDIC (via g1, fev/2026)',
    url: 'https://g1.globo.com/mt/mato-grosso/noticia/2026/02/22/mato-grosso-ganha-15-novos-mercados-internacionais-em-2-anos.ghtml',
  },
  mapa: {
    nome: 'Ministério da Agricultura e Pecuária',
    url: 'https://www.gov.br/agricultura/pt-br/assuntos/inovacao/mapaconecta/ecossistemas/matogrosso/detalhes-do-ecossistema/agro-mt',
  },
  bilateral: {
    nome: 'Exame, com dados de comércio exterior de 2025',
    url: 'https://exame.com/esferabrasil/cooperacao-bilateral-entre-brasil-e-india-se-fortalece-com-acordos-comerciais/',
  },
  cni: {
    nome: 'CNI, Indústria no Mundo nº 1 (ago/2026)',
    url: 'https://static.portaldaindustria.com.br/media/filer_public/37/c2/37c25d7a-ff5e-499a-8de6-02c1ebd5a682/industria_no_mundo_-_analise_no1_agosto.pdf',
  },
} as const;

/** Exportações de Mato Grosso para a Índia, valor FOB em US$ milhões (Observatório de MT / ComexStat). */
export const EXPORTACOES_MT_INDIA = [
  { ano: '2021', valor: 123 },
  { ano: '2022', valor: 280 },
  { ano: '2023', valor: 1075 },
  { ano: '2024', valor: 392 },
  { ano: '2025', valor: 774 },
  { ano: '2026*', valor: 730, parcial: true }, // jan–out/2026
];

/** Pauta MT → Índia, participação no valor (Observatório de MT / ComexStat 2026). */
export const PAUTA_MT_INDIA = [
  { chave: 'algodao', pct: 35 },
  { chave: 'ouro', pct: 17 },
  { chave: 'feijoes', pct: 16 },
  { chave: 'oleoSoja', pct: 16 },
  { chave: 'gergelim', pct: 7 },
  { chave: 'madeira', pct: 7 },
] as const;

export const NUMEROS = {
  exportacoesMt2025: 30.1, // US$ bilhões (Secex/MDIC, Sedec-MT)
  paisesCompradores2025: 164, // ComexStat
  mtIndia2025: 774, // US$ milhões
  crescimentoMtIndia: 6.3, // 774 / 123 ≈ 6,3× desde 2021
  brasilParaIndia2025: 7.0, // US$ bilhões
  indiaParaBrasil2025: 8.5, // US$ bilhões (aprox.)
  foraDoAcordo: 84.6, // % das exportações BR → IN fora do acordo Mercosul–Índia (CNI)
};
