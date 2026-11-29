const { prisma, DoacaoRepository } = require('../repositories');
const campanhaService = require('./campanhaService');

// Relatório de transparência: público, sem dados pessoais dos doadores.
async function transparenciaCampanha(id) {
  const campanha = await campanhaService.buscar(id);
  const porStatus = await DoacaoRepository.contarPorStatus(id);
  const doacoesPorStatus = Object.fromEntries(porStatus.map((s) => [s.status, s._count._all]));
  const recebidas = await prisma.doacao.findMany({
    where: { campanhaId: id, status: 'RECEBIDA' },
    select: { atualizadoEm: true, itens: { select: { quantidade: true, itemCampanha: { select: { nome: true, unidade: true } } } } },
    orderBy: { atualizadoEm: 'desc' },
    take: 20,
  });
  return {
    campanha: {
      id: campanha.id,
      titulo: campanha.titulo,
      status: campanha.status,
      instituicao: campanha.instituicao.nome,
      percentual: campanha.percentual,
    },
    itens: campanha.itens.map(({ id: itemId, nome, unidade, meta, recebido, prometido, percentual }) => ({
      id: itemId, nome, unidade, meta, recebido, prometido, percentual,
    })),
    doacoesPorStatus,
    ultimasEntregas: recebidas.map((r) => ({ data: r.atualizadoEm, itens: r.itens.map((i) => `${i.quantidade} ${i.itemCampanha.unidade} de ${i.itemCampanha.nome}`) })),
    geradoEm: new Date().toISOString(),
  };
}

async function resumoGeral() {
  const [instituicoes, campanhasAtivas, doacoesRecebidas, itens] = await Promise.all([
    prisma.instituicao.count(),
    prisma.campanha.count({ where: { status: 'ATIVA' } }),
    prisma.doacao.count({ where: { status: 'RECEBIDA' } }),
    prisma.itemDoacao.aggregate({ _sum: { quantidade: true }, where: { doacao: { status: 'RECEBIDA' } } }),
  ]);
  return { instituicoes, campanhasAtivas, doacoesRecebidas, itensArrecadados: itens._sum.quantidade || 0 };
}

module.exports = { transparenciaCampanha, resumoGeral };
