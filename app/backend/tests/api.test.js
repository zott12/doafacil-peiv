// Testes de integração da API (Jest + Supertest) contra um PostgreSQL de teste.
// No CI o banco vem de um "service container" do GitHub Actions.
const request = require('supertest');
const app = require('../src/app');
const prisma = require('../src/config/database');

let tokenInst;
let tokenDoador;
let tokenOutroDoador;
let campanha;
let doacaoId;

const amanha = new Date(Date.now() + 86400000).toISOString();

beforeAll(async () => {
  await prisma.$transaction([
    prisma.itemDoacao.deleteMany(), prisma.agendamento.deleteMany(), prisma.doacao.deleteMany(),
    prisma.itemCampanha.deleteMany(), prisma.campanha.deleteMany(), prisma.instituicao.deleteMany(), prisma.usuario.deleteMany(),
  ]);
});

afterAll(() => prisma.$disconnect());

describe('health e docs', () => {
  it('GET /api/health responde ok com o banco conectado', async () => {
    const r = await request(app).get('/api/health');
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ status: 'ok', banco: 'ok' });
  });
  it('GET /api/docs/openapi.json expõe a especificação', async () => {
    const r = await request(app).get('/api/docs/openapi.json');
    expect(r.body.openapi).toBe('3.0.3');
  });
  it('rota inexistente devolve 404 em JSON', async () => {
    const r = await request(app).get('/api/v1/nao-existe');
    expect(r.status).toBe(404);
    expect(r.body.erro).toBeDefined();
  });
});

describe('auth', () => {
  it('cadastra uma instituição', async () => {
    const r = await request(app).post('/api/v1/auth/registrar').send({
      nome: 'Responsável Teste', email: 'inst@teste.com', senha: '123456', perfil: 'INSTITUICAO',
      instituicao: { nome: 'ONG Teste', descricao: 'Instituição usada nos testes', endereco: 'Rua A, 1', cidade: 'São Miguel do Oeste', uf: 'sc' },
    });
    expect(r.status).toBe(201);
    expect(r.body.usuario.instituicao.uf).toBe('SC');
    expect(r.body.usuario.senhaHash).toBeUndefined();
    tokenInst = r.body.token;
  });
  it('exige dados da instituição para o perfil INSTITUICAO', async () => {
    const r = await request(app).post('/api/v1/auth/registrar').send({ nome: 'Sem Inst', email: 'x@teste.com', senha: '123456', perfil: 'INSTITUICAO' });
    expect(r.status).toBe(400);
    expect(r.body.detalhes[0].campo).toBe('instituicao');
  });
  it('cadastra doadores e recusa e-mail repetido', async () => {
    const a = await request(app).post('/api/v1/auth/registrar').send({ nome: 'Doador Um', email: 'doador@teste.com', senha: '123456' });
    const b = await request(app).post('/api/v1/auth/registrar').send({ nome: 'Doador Dois', email: 'doador2@teste.com', senha: '123456' });
    const dup = await request(app).post('/api/v1/auth/registrar').send({ nome: 'Doador Um', email: 'DOADOR@teste.com', senha: '123456' });
    expect([a.status, b.status, dup.status]).toEqual([201, 201, 409]);
    tokenOutroDoador = b.body.token;
  });
  it('faz login e lê /auth/me', async () => {
    const login = await request(app).post('/api/v1/auth/login').send({ email: 'doador@teste.com', senha: '123456' });
    expect(login.status).toBe(200);
    tokenDoador = login.body.token;
    const me = await request(app).get('/api/v1/auth/me').set('Authorization', `Bearer ${tokenDoador}`);
    expect(me.body.perfil).toBe('DOADOR');
  });
  it('recusa senha errada e token inválido', async () => {
    const r = await request(app).post('/api/v1/auth/login').send({ email: 'doador@teste.com', senha: 'errada' });
    expect(r.status).toBe(401);
    const me = await request(app).get('/api/v1/auth/me').set('Authorization', 'Bearer abc');
    expect(me.status).toBe(401);
  });
});

describe('campanhas', () => {
  it('somente instituição cria campanha', async () => {
    const payload = { titulo: 'Campanha de teste', descricao: 'Arrecadação para os testes', itens: [{ nome: 'Arroz', unidade: 'kg', meta: 10 }, { nome: 'Feijão', meta: 5 }] };
    const negado = await request(app).post('/api/v1/campanhas').set('Authorization', `Bearer ${tokenDoador}`).send(payload);
    expect(negado.status).toBe(403);
    const r = await request(app).post('/api/v1/campanhas').set('Authorization', `Bearer ${tokenInst}`).send(payload);
    expect(r.status).toBe(201);
    expect(r.body.itens).toHaveLength(2);
    expect(r.body.percentual).toBe(0);
    campanha = r.body;
  });
  it('lista e busca campanhas publicamente', async () => {
    const r = await request(app).get('/api/v1/campanhas?busca=feij');
    expect(r.body.paginacao.total).toBe(1);
    const nada = await request(app).get('/api/v1/campanhas?busca=inexistente');
    expect(nada.body.dados).toHaveLength(0);
    const det = await request(app).get(`/api/v1/campanhas/${campanha.id}`);
    expect(det.body.instituicao.nome).toBe('ONG Teste');
  });
  it('valida parâmetros', async () => {
    const r = await request(app).get('/api/v1/campanhas/abc');
    expect(r.status).toBe(400);
  });
});

describe('doações e transparência', () => {
  it('doador registra doação com agendamento', async () => {
    const r = await request(app).post('/api/v1/doacoes').set('Authorization', `Bearer ${tokenDoador}`).send({
      campanhaId: campanha.id,
      itens: [{ itemCampanhaId: campanha.itens[0].id, quantidade: 4 }],
      agendamento: { tipo: 'ENTREGA', dataHora: amanha },
    });
    expect(r.status).toBe(201);
    expect(r.body.status).toBe('PENDENTE');
    doacaoId = r.body.id;
  });
  it('recusa item de outra campanha e data no passado', async () => {
    const r1 = await request(app).post('/api/v1/doacoes').set('Authorization', `Bearer ${tokenDoador}`)
      .send({ campanhaId: campanha.id, itens: [{ itemCampanhaId: 999999, quantidade: 1 }] });
    const r2 = await request(app).post('/api/v1/doacoes').set('Authorization', `Bearer ${tokenDoador}`)
      .send({ campanhaId: campanha.id, itens: [{ itemCampanhaId: campanha.itens[0].id, quantidade: 1 }], agendamento: { tipo: 'ENTREGA', dataHora: '2020-01-01T10:00:00Z' } });
    expect([r1.status, r2.status]).toEqual([400, 400]);
  });
  it('outro doador não vê a doação', async () => {
    const r = await request(app).get(`/api/v1/doacoes/${doacaoId}`).set('Authorization', `Bearer ${tokenOutroDoador}`);
    expect(r.status).toBe(403);
  });
  it('instituição vê a doação recebida e confirma o recebimento', async () => {
    const lista = await request(app).get('/api/v1/doacoes/recebidas').set('Authorization', `Bearer ${tokenInst}`);
    expect(lista.body).toHaveLength(1);
    const r = await request(app).patch(`/api/v1/doacoes/${doacaoId}/status`).set('Authorization', `Bearer ${tokenInst}`).send({ status: 'RECEBIDA' });
    expect(r.status).toBe(200);
    expect(r.body.status).toBe('RECEBIDA');
  });
  it('doador não pode cancelar doação já recebida', async () => {
    const r = await request(app).patch(`/api/v1/doacoes/${doacaoId}/status`).set('Authorization', `Bearer ${tokenDoador}`).send({ status: 'CANCELADA' });
    expect(r.status).toBe(400);
  });
  it('progresso e relatório de transparência refletem o recebimento', async () => {
    const det = await request(app).get(`/api/v1/campanhas/${campanha.id}`);
    expect(det.body.itens[0]).toMatchObject({ recebido: 4, percentual: 40 });
    const rel = await request(app).get(`/api/v1/relatorios/campanhas/${campanha.id}`);
    expect(rel.body.doacoesPorStatus.RECEBIDA).toBe(1);
    expect(JSON.stringify(rel.body)).not.toContain('doador@teste.com');
    const resumo = await request(app).get('/api/v1/relatorios/resumo');
    expect(resumo.body).toMatchObject({ doacoesRecebidas: 1, itensArrecadados: 4 });
  });
  it('campanha encerrada não recebe doações', async () => {
    await request(app).patch(`/api/v1/campanhas/${campanha.id}/status`).set('Authorization', `Bearer ${tokenInst}`).send({ status: 'ENCERRADA' });
    const r = await request(app).post('/api/v1/doacoes').set('Authorization', `Bearer ${tokenDoador}`)
      .send({ campanhaId: campanha.id, itens: [{ itemCampanhaId: campanha.itens[0].id, quantidade: 1 }] });
    expect(r.status).toBe(400);
  });
});
