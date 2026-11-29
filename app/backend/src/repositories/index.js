// Camada "repositories": único ponto que conversa com o Prisma.
const prisma = require('../config/database');

const usuarioSelect = { id: true, nome: true, email: true, telefone: true, perfil: true, criadoEm: true };

const UsuarioRepository = {
  buscarPorEmail: (email) => prisma.usuario.findUnique({ where: { email }, include: { instituicao: true } }),
  buscarPorId: (id) =>
    prisma.usuario.findUnique({ where: { id }, select: { ...usuarioSelect, instituicao: true } }),
  criar: (dados) => prisma.usuario.create({ data: dados, include: { instituicao: true } }),
};

const InstituicaoRepository = {
  listar: ({ cidade }) =>
    prisma.instituicao.findMany({
      where: cidade ? { cidade: { equals: cidade, mode: 'insensitive' } } : undefined,
      orderBy: { nome: 'asc' },
      include: { _count: { select: { campanhas: { where: { status: 'ATIVA' } } } } },
    }),
  buscarPorId: (id) =>
    prisma.instituicao.findUnique({
      where: { id },
      include: { campanhas: { where: { status: 'ATIVA' }, orderBy: { criadoEm: 'desc' }, include: { itens: { orderBy: { id: 'asc' } } } } },
    }),
};

const campanhaInclude = {
  instituicao: { select: { id: true, nome: true, cidade: true, uf: true, endereco: true, telefone: true } },
  itens: { orderBy: { id: 'asc' } },
};

const CampanhaRepository = {
  async listar({ busca, cidade, status, instituicaoId, pagina, limite }) {
    const where = {
      ...(status ? { status } : {}),
      ...(instituicaoId ? { instituicaoId } : {}),
      ...(cidade ? { instituicao: { cidade: { equals: cidade, mode: 'insensitive' } } } : {}),
      ...(busca
        ? {
            OR: [
              { titulo: { contains: busca, mode: 'insensitive' } },
              { descricao: { contains: busca, mode: 'insensitive' } },
              { itens: { some: { nome: { contains: busca, mode: 'insensitive' } } } },
            ],
          }
        : {}),
    };
    const [total, dados] = await prisma.$transaction([
      prisma.campanha.count({ where }),
      prisma.campanha.findMany({
        where,
        include: campanhaInclude,
        orderBy: [{ dataFim: { sort: 'asc', nulls: 'last' } }, { criadoEm: 'desc' }],
        skip: (pagina - 1) * limite,
        take: limite,
      }),
    ]);
    return { total, dados };
  },
  buscarPorId: (id) => prisma.campanha.findUnique({ where: { id }, include: campanhaInclude }),
  criar: (dados, itens) =>
    prisma.campanha.create({ data: { ...dados, itens: { create: itens } }, include: campanhaInclude }),
  atualizar: (id, dados) => prisma.campanha.update({ where: { id }, data: dados, include: campanhaInclude }),
  // Soma das quantidades doadas por item, separadas por status da doação
  totaisPorItem: (campanhaIds) =>
    prisma.$queryRaw`
      SELECT idc."itemCampanhaId" AS "itemId",
             COALESCE(SUM(CASE WHEN d.status = 'RECEBIDA' THEN idc.quantidade END), 0)::int AS recebido,
             COALESCE(SUM(CASE WHEN d.status IN ('PENDENTE','AGENDADA') THEN idc.quantidade END), 0)::int AS prometido
      FROM "ItemDoacao" idc
      JOIN "Doacao" d ON d.id = idc."doacaoId"
      WHERE d."campanhaId" = ANY(${campanhaIds})
      GROUP BY idc."itemCampanhaId"`,
};

const doacaoInclude = {
  itens: { include: { itemCampanha: { select: { id: true, nome: true, unidade: true } } } },
  agendamento: true,
  campanha: { select: { id: true, titulo: true, instituicao: { select: { id: true, nome: true, endereco: true, cidade: true } } } },
  doador: { select: { id: true, nome: true, email: true, telefone: true } },
};

const DoacaoRepository = {
  criar: ({ campanhaId, doadorId, observacao, itens, agendamento }) =>
    prisma.doacao.create({
      data: {
        campanhaId,
        doadorId,
        observacao,
        itens: { create: itens },
        ...(agendamento ? { agendamento: { create: agendamento } } : {}),
      },
      include: doacaoInclude,
    }),
  buscarPorId: (id) => prisma.doacao.findUnique({ where: { id }, include: doacaoInclude }),
  listarDoDoador: (doadorId) =>
    prisma.doacao.findMany({ where: { doadorId }, include: doacaoInclude, orderBy: { criadoEm: 'desc' } }),
  listarDaInstituicao: (instituicaoId, status) =>
    prisma.doacao.findMany({
      where: { campanha: { instituicaoId }, ...(status ? { status } : {}) },
      include: doacaoInclude,
      orderBy: { criadoEm: 'desc' },
    }),
  atualizar: (id, dados) => prisma.doacao.update({ where: { id }, data: dados, include: doacaoInclude }),
  contarPorStatus: (campanhaId) =>
    prisma.doacao.groupBy({ by: ['status'], where: campanhaId ? { campanhaId } : undefined, _count: { _all: true } }),
};

module.exports = { prisma, UsuarioRepository, InstituicaoRepository, CampanhaRepository, DoacaoRepository };
