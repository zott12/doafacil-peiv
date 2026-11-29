// Dados de exemplo para desenvolvimento/homologação.
// Uso: npm run seed   (senha de todos os usuários: doafacil123)
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();
const dias = (n) => new Date(Date.now() + n * 86400000);

async function main() {
  // limpa tudo e reinicia a numeração dos ids
  await prisma.$executeRawUnsafe(
    'TRUNCATE "ItemDoacao", "Agendamento", "Doacao", "ItemCampanha", "Campanha", "Instituicao", "Usuario" RESTART IDENTITY CASCADE',
  );
  const senhaHash = await bcrypt.hash('doafacil123', 10);

  await prisma.usuario.create({ data: { nome: 'Administrador', email: 'admin@doafacil.app', senhaHash, perfil: 'ADMIN' } });

  const banco = await prisma.usuario.create({
    data: {
      nome: 'Marta Reginatto', email: 'banco@doafacil.app', senhaHash, perfil: 'INSTITUICAO', telefone: '(49) 3622-0000',
      instituicao: { create: { nome: 'Banco de Alimentos Solidário', descricao: 'Recebe e distribui alimentos para famílias cadastradas nos bairros de São Miguel do Oeste.', endereco: 'Rua Duque de Caxias, 500 — Centro', cidade: 'São Miguel do Oeste', uf: 'SC', telefone: '(49) 3622-0000' } },
    },
    include: { instituicao: true },
  });
  const associacao = await prisma.usuario.create({
    data: {
      nome: 'Carlos Bertoldi', email: 'associacao@doafacil.app', senhaHash, perfil: 'INSTITUICAO',
      instituicao: { create: { nome: 'Associação de Moradores do Bairro Agostini', descricao: 'Projetos sociais com crianças e idosos do bairro, incluindo reforço escolar e oficinas.', endereco: 'Rua Willy Barth, 120 — Agostini', cidade: 'São Miguel do Oeste', uf: 'SC' } },
    },
    include: { instituicao: true },
  });
  const paroquia = await prisma.usuario.create({
    data: {
      nome: 'Irmã Lúcia', email: 'paroquia@doafacil.app', senhaHash, perfil: 'INSTITUICAO',
      instituicao: { create: { nome: 'Pastoral Social Paroquial', descricao: 'Campanhas de agasalho e enxoval para gestantes atendidas pela pastoral.', endereco: 'Av. Getúlio Vargas, 1000', cidade: 'Guaraciaba', uf: 'SC' } },
    },
    include: { instituicao: true },
  });

  const c1 = await prisma.campanha.create({
    data: {
      titulo: 'Cesta básica de dezembro', descricao: 'Meta de montar 120 cestas básicas para entregar às famílias cadastradas antes do Natal.',
      dataFim: dias(20), instituicaoId: banco.instituicao.id,
      itens: { create: [
        { nome: 'Arroz 5 kg', unidade: 'pct', meta: 120 }, { nome: 'Feijão 1 kg', unidade: 'pct', meta: 240 },
        { nome: 'Óleo de soja 900 ml', unidade: 'un', meta: 120 }, { nome: 'Leite longa vida', unidade: 'L', meta: 360 },
      ] },
    },
    include: { itens: true },
  });
  const c2 = await prisma.campanha.create({
    data: {
      titulo: 'Material escolar 2027', descricao: 'Kits de material escolar para as crianças do reforço escolar começarem o ano letivo.',
      dataFim: dias(60), instituicaoId: associacao.instituicao.id,
      itens: { create: [
        { nome: 'Caderno 96 folhas', unidade: 'un', meta: 150 }, { nome: 'Lápis e borracha (kit)', unidade: 'kit', meta: 80 },
        { nome: 'Mochila', unidade: 'un', meta: 40 },
      ] },
    },
    include: { itens: true },
  });
  await prisma.campanha.create({
    data: {
      titulo: 'Enxoval para gestantes', descricao: 'Fraldas, roupinhas e itens de higiene para gestantes acompanhadas pela pastoral.',
      dataFim: dias(45), instituicaoId: paroquia.instituicao.id,
      itens: { create: [
        { nome: 'Pacote de fraldas RN/P', unidade: 'pct', meta: 60 }, { nome: 'Body de algodão', unidade: 'un', meta: 100 },
        { nome: 'Kit higiene do bebê', unidade: 'kit', meta: 30 },
      ] },
    },
  });
  await prisma.campanha.create({
    data: {
      titulo: 'Campanha do agasalho 2026', descricao: 'Campanha de inverno encerrada — obrigado a todos que doaram!', status: 'ENCERRADA',
      dataInicio: dias(-150), dataFim: dias(-90), instituicaoId: paroquia.instituicao.id,
      itens: { create: [{ nome: 'Cobertor', unidade: 'un', meta: 80 }] },
    },
  });

  const doadores = await Promise.all(
    [['Ana Paula Schmitt', 'doador@doafacil.app'], ['Rafael Dalla Costa', 'rafael@doafacil.app'], ['Juliana Fachini', 'juliana@doafacil.app']].map(([nome, email]) =>
      prisma.usuario.create({ data: { nome, email, senhaHash, perfil: 'DOADOR' } })),
  );

  const doar = (campanha, doador, status, itens, ag) =>
    prisma.doacao.create({
      data: {
        campanhaId: campanha.id, doadorId: doador.id, status,
        itens: { create: itens.map(([idx, quantidade]) => ({ itemCampanhaId: campanha.itens[idx].id, quantidade })) },
        ...(ag ? { agendamento: { create: ag } } : {}),
      },
    });

  await doar(c1, doadores[0], 'RECEBIDA', [[0, 30], [1, 60]]);
  await doar(c1, doadores[1], 'RECEBIDA', [[2, 40], [3, 120]]);
  await doar(c1, doadores[2], 'AGENDADA', [[0, 20], [3, 60]], { tipo: 'ENTREGA', dataHora: dias(2) });
  await doar(c1, doadores[0], 'PENDENTE', [[1, 30]], { tipo: 'COLETA', dataHora: dias(4), endereco: 'Rua Marcílio Dias, 88 — Centro' });
  await doar(c2, doadores[1], 'RECEBIDA', [[0, 50], [1, 20]]);
  await doar(c2, doadores[2], 'PENDENTE', [[2, 5]], { tipo: 'ENTREGA', dataHora: dias(3) });

  console.log('Seed concluído. Usuários: admin@, banco@, associacao@, paroquia@, doador@, rafael@, juliana@doafacil.app — senha doafacil123');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
