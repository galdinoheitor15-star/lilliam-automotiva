import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
const caixa = new Map(), sessao = new Map();
const guarda = m => ({ getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) });
globalThis.localStorage = guarda(caixa); globalThis.sessionStorage = guarda(sessao);
const A = await import('../js/agenda.js');
const { LOJA } = await import('../js/config.js');
const cedo = new Date(2027, 0, 4, 0, 0); // segunda, 4 de janeiro de 2027
const SEG = '2027-01-11', SEX = '2027-01-15', SAB = '2027-01-16', DOM = '2027-01-17';
beforeEach(() => { caixa.clear(); sessao.clear(); });
const proximoDia = d => { let s = A.somaDias(A.iso(A.agora()), 1); while (A.deIso(s).getDay() !== d || !A.expediente(s)) s = A.somaDias(s, 1); return s; };
const cliente = { nome: 'Ana', whatsapp: '(11) 98888-7777', carro: 'Corolla 2023', obs: '' };

test('serviço curto começa e termina no mesmo dia', () => {
  assert.deepEqual(A.horariosLivres(SEG, ['lavagem'], [], cedo), ['08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00']);
  assert.deepEqual(A.horariosLivres(SAB, ['lavagem'], [], cedo), ['08:00', '09:00']);
});
test('serviço longo atravessa o fim de semana sem contar domingo', () => {
  assert.deepEqual(A.percurso(SEX, '08:00', 1080), [{ data: SEX, inicio: '08:00', fim: '17:00' }, { data: SAB, inicio: '08:00', fim: '12:00' }, { data: '2027-01-18', inicio: '08:00', fim: '13:00' }]);
});
test('serviço longo só entra até a hora limite', () => assert.deepEqual(A.horariosLivres(SEG, ['polimento'], [], cedo), ['08:00', '09:00', '10:00']));
test('domingo e data fechada não têm horário', () => {
  assert.deepEqual(A.horariosLivres(DOM, ['lavagem'], [], cedo), []);
  assert.deepEqual(A.horariosLivres('2027-01-01', ['lavagem'], [], cedo), []);
  assert.ok(A.percurso('2026-12-30', '08:00', 1080).every(f => !LOJA.fechado.includes(f.data)));
});
test('respeita a antecedência mínima', () => assert.equal(A.horariosLivres(SEG, ['lavagem'], [], new Date(2027, 0, 11, 8, 30))[0], '12:00'));
test('vagas: dois carros cabem, o terceiro não', () => {
  const f = { data: SEG, inicio: '08:00', fim: '17:00' };
  assert.ok(A.cabe([f], [f])); assert.ok(!A.cabe([f], [f, f]));
});
test('carros em horários separados usam a mesma vaga', () => {
  const dia = { data: SEG, inicio: '08:00', fim: '17:00' };
  assert.ok(A.cabe([dia], [{ data: SEG, inicio: '08:00', fim: '11:00' }, { data: SEG, inicio: '11:00', fim: '14:00' }]));
  assert.ok(!A.cabe([dia], [{ data: SEG, inicio: '08:00', fim: '12:00' }, { data: SEG, inicio: '11:00', fim: '14:00' }]));
});
test('bloqueio fecha o horário mesmo com vaga e também no meio de serviço longo', () => {
  const b = { data: '2027-01-12', inicio: '08:00', fim: '17:00', bloqueio: true };
  assert.deepEqual(A.horariosLivres(SEG, ['polimento'], [b], cedo), []);
  assert.equal(A.horariosLivres(SEG, ['lavagem'], [b], cedo).length, 7);
});
test('soma de serviços', () => assert.equal(A.totalMin(['polimento', 'vitrificacao', 'inexistente']), 2160));
test('agendar grava, ocupa a vaga e barra o terceiro carro', async () => {
  const data = proximoDia(2), p = { cliente, data, inicio: '08:00', servicos: ['higienizacao'] };
  const a = await A.agendar(p);
  assert.match(a.codigo, /^LA-[A-Z2-9]{4}$/); assert.equal(a.cliente.whatsapp, '11988887777');
  await A.agendar(p);
  await assert.rejects(A.agendar(p), /OCUPADO/);
  await A.mudarStatus(a.id, 'cancelado');
  await A.agendar(p);
});
test('recusa dados inválidos', async () => {
  const p = { cliente, data: proximoDia(2), inicio: '08:00', servicos: ['lavagem'] };
  await assert.rejects(A.agendar({ ...p, cliente: { ...cliente, nome: 'A' } }), /NOME/);
  await assert.rejects(A.agendar({ ...p, cliente: { ...cliente, whatsapp: '123' } }), /WHATSAPP/);
  await assert.rejects(A.agendar({ ...p, cliente: { ...cliente, carro: '' } }), /CARRO/);
  await assert.rejects(A.agendar({ ...p, servicos: [] }), /SERVICO/);
  await assert.rejects(A.agendar({ ...p, inicio: '03:00' }), /OCUPADO/);
  await assert.rejects(A.agendar({ ...p, data: '2020-01-06' }), /OCUPADO/);
});
test('registro estragado não derruba a agenda', async () => {
  caixa.set('lilliam_agendamentos', JSON.stringify([null, { data: 'x' }, { data: SEG, inicio: '08:00', cliente: {}, servicos: [], faixas: [{ data: SEG, inicio: '99:00', fim: '10:00' }] }]));
  assert.deepEqual(await A.ocupadas(), []);
});
test('carro entregue antes do prazo libera a vaga', async () => {
  const p = { cliente, data: proximoDia(2), inicio: '08:00', servicos: ['polimento'] };
  const a = await A.agendar(p); await A.agendar(p);
  await assert.rejects(A.agendar(p), /OCUPADO/);
  await A.mudarStatus(a.id, 'concluido');
  await A.agendar(p);
});
test('pedido com cliente incompleto não chega ao painel', () => {
  const f = [{ data: SEG, inicio: '08:00', fim: '10:00' }], b = { data: SEG, inicio: '08:00', servicos: ['lavagem'], faixas: f };
  caixa.set('lilliam_agendamentos', JSON.stringify([{ ...b, cliente: {} }, { ...b, cliente: { nome: 1, whatsapp: '1', carro: 'x' } }, { ...b, cliente: { nome: 'Ana', whatsapp: '1', carro: 'x' } }]));
  let l; A.ouvirPedidos('', x => { l = x; }); assert.equal(l.length, 1);
});
test('painel: senha errada é recusada', async () => { await assert.rejects(A.entrar('', '0000'), /SENHA/); await A.entrar('', LOJA.senhaDemo); });
test('mensagem traz entrega e retirada', async () => {
  const a = await A.agendar({ cliente: { ...cliente, obs: 'Risco na porta' }, data: proximoDia(1), inicio: '09:00', servicos: ['polimento'] });
  const t = decodeURIComponent(A.linkPedido(a));
  for (const x of ['5511966060298', 'Ana', 'Corolla 2023', 'Polimento técnico', 'segunda', 'às 9h', 'Previsão de retirada', 'Risco na porta', a.codigo]) assert.ok(t.includes(x), x);
});
