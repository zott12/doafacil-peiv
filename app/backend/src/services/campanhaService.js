const { CampanhaRepository } = require('../repositories');
const { naoEncontrado, proibido } = require('../utils/erros');

// Acrescenta a cada item o quanto já foi recebido/prometido e o % da meta.
async function comProgresso(campanhas) {
  if (campanhas.length === 0) return [];
  const totais = await CampanhaRepository.totaisPorItem(campanhas.map((c) => c.id));
  const porItem = new Map(totais.map((t) => [t.itemId, t]));
  return campanhas.map((c) => {
    let somaMeta = 0;
    let somaRecebido = 0;
    const itens = c.itens.map((i) => {
      const t = porItem.get(i.id) || { recebido: 0, prometido: 0 };
      somaMeta += i.meta;
      somaRecebido += Math.min(t.recebido, i.meta);
      return {
        ...i,
        recebido: t.recebido,
        prometido: t.prometido,
        faltam: Math.max(i.meta - t.recebido - t.prometido, 0),
        percentual: i.meta ? Math.min(Math.round((t.recebido / i.meta) * 100), 100) : 0,
      };
    });
    return { ...c, itens, percentual: somaMeta ? Math.round((somaRecebido / somaMeta) * 100) : 0 };
  });
}

async function listar(filtros) {
  const { total, dados } = await CampanhaRepository.listar(filtros);
  return {
    dados: await comProgresso(dados),
    paginacao: { pagina: filtros.pagina, limite: filtros.limite, total, paginas: Math.ceil(total / filtros.limite) },
  };
}

async function buscar(id) {
  const c = await CampanhaRepository.buscarPorId(id);
  if (!c) throw naoEncontrado('Campanha');
  const [comProg] = await comProgresso([c]);
  return comProg;
}

async function garantirDono(id, usuario) {
  const c = await CampanhaRepository.buscarPorId(id);
  if (!c) throw naoEncontrado('Campanha');
  if (usuario.perfil !== 'ADMIN' && c.instituicaoId !== usuario.instituicaoId) {
    throw proibido('Esta campanha pertence a outra instituição.');
  }
  return c;
}

async function criar(dados, usuario) {
  const { itens, ...campanha } = dados;
  const c = await CampanhaRepository.criar({ ...campanha, instituicaoId: usuario.instituicaoId }, itens);
  return buscar(c.id);
}

async function atualizar(id, dados, usuario) {
  await garantirDono(id, usuario);
  await CampanhaRepository.atualizar(id, dados);
  return buscar(id);
}

async function alterarStatus(id, status, usuario) {
  await garantirDono(id, usuario);
  await CampanhaRepository.atualizar(id, { status });
  return buscar(id);
}

module.exports = { listar, buscar, criar, atualizar, alterarStatus, comProgresso };
