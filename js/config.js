// Lilliam Automotiva: contatos, horários, vagas e serviços. O site e o painel leem deste arquivo.
export const LOJA = {
  nome: 'Lilliam Automotiva',
  whatsapp: '5511966060298', // (11) 96606-0298, da ficha do Google
  fuso: 'America/Sao_Paulo',

  // 0 = domingo ... 6 = sábado. null = fechado. Fonte: ficha do Google em 18/12/2026.
  horarios: { 0: null, 1: ['08:00', '17:00'], 2: ['08:00', '17:00'], 3: ['08:00', '17:00'], 4: ['08:00', '17:00'], 5: ['08:00', '17:00'], 6: ['08:00', '12:00'] },
  // Sem agendamento pelo site nestas datas. CONFIRMAR com a loja.
  fechado: ['2026-12-24', '2026-12-25', '2026-12-26', '2026-12-31', '2027-01-01', '2027-01-02'],

  vagas: 2, // ESTIMATIVA: carros atendidos ao mesmo tempo. CONFIRMAR com a loja.
  intervaloMin: 60, // de quanto em quanto tempo um carro pode ser entregue
  entregaLongaAte: '10:00', // serviço de um dia ou mais: o carro entra até esta hora
  antecedenciaHoras: 3,
  diasAFrente: 60,

  // min = tempo de trabalho em minutos. Um dia de semana tem 540. ESTIMATIVAS: CONFIRMAR com a loja.
  servicos: [
    { id: 'lavagem', nome: 'Lavagem técnica', min: 180 },
    { id: 'higienizacao', nome: 'Higienização interna', min: 540 },
    { id: 'polimento', nome: 'Polimento técnico', min: 1080 },
    { id: 'vitrificacao', nome: 'Vitrificação de pintura', min: 1080 },
    { id: 'ppf', nome: 'PPF em soleiras e portas', min: 240 },
    { id: 'pelicula', nome: 'Insulfilm', min: 240 },
    { id: 'antivandalismo', nome: 'Película antivandalismo', min: 540 },
  ],

  // Agenda compartilhada. Enquanto for null, o site roda em demonstração (veja FIREBASE.md).
  firebase: null,
  appCheck: '', // chave de site do reCAPTCHA v3, contra pedidos feitos por robôs (FIREBASE.md, passo 8)
  senhaDemo: '1234', // senha do painel no modo demonstração
};
export const SERVICO = Object.fromEntries(LOJA.servicos.map(s => [s.id, s]));
