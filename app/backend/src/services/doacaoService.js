const { CampanhaRepository, DoacaoRepository } = require('../repositories');
const { naoEncontrado, proibido, invalido } = require('../utils/erros');
const email = require('../integrations/emailService');

// Transições permitidas: quem pode mover a doação de um status para outro
const TRANSICOES = {
  INSTITUICAO: {
    PENDENTE: ['AGENDADA', 'RECEBIDA', 'CANCELADA'],
    AGENDADA: ['RECEBIDA', 'CANCELADA'],
  },
  DOADOR: {
    PENDENTE: ['CANCELADA'],
    AGENDADA: ['CANCELADA'],
  },
};

async function registrar({ campanhaId, itens, agendamento, observacao }, usuario) {
  const campanha = await CampanhaRepository.buscarPorId(campanhaId);
  if (!campanha) throw naoEncontrado('Campanha');
  if (campanha.status !== 'ATIVA') throw invalido('Esta campanha não está recebendo doações.');

  const idsValidos = new Set(campanha.itens.map((i) => i.id));
  const invalidos = itens.filter((i) => !idsValidos.has(i.itemCampanhaId));
  if (invalidos.length) throw invalido('Há itens que não pertencem a esta campanha.');

  if (agendamento && new Date(agendamento.dataHora) < new Date()) {
    throw invalido('A data do agendamento precisa ser no futuro.');
  }

  const doacao = await DoacaoRepository.criar({
    campanhaId,
    doadorId: usuario.id,
    observacao,
    itens,
    agendamento,
  });

  email.enviar({
    para: doacao.doador.email,
    assunto: `DoaFácil — doação #${doacao.id} registrada`,
    texto: `Obrigado! Sua doação para "${campanha.titulo}" foi registrada e a instituição vai confirmar o recebimento.`,
  });

  return doacao;
}

async function buscar(id, usuario) {
  const d = await DoacaoRepository.buscarPorId(id);
  if (!d) throw naoEncontrado('Doação');
  const ehDoador = d.doador.id === usuario.id;
  const ehInstituicao = d.campanha.instituicao.id === usuario.instituicaoId;
  if (!ehDoador && !ehInstituicao && usuario.perfil !== 'ADMIN') throw proibido();
  return d;
}

const minhas = (usuario) => DoacaoRepository.listarDoDoador(usuario.id);
const recebidas = (usuario, status) => DoacaoRepository.listarDaInstituicao(usuario.instituicaoId, status);

async function alterarStatus(id, { status, dataHora }, usuario) {
  const d = await buscar(id, usuario);
  const papel = d.doador.id === usuario.id ? 'DOADOR' : 'INSTITUICAO';
  const permitidos = (TRANSICOES[papel] || {})[d.status] || [];
  if (usuario.perfil !== 'ADMIN' && !permitidos.includes(status)) {
    throw invalido(`Não é possível mudar de ${d.status} para ${status}.`);
  }
  const dados = { status };
  if (status === 'AGENDADA' && dataHora) {
    dados.agendamento = d.agendamento
      ? { update: { dataHora: new Date(dataHora) } }
      : { create: { tipo: 'ENTREGA', dataHora: new Date(dataHora) } };
  }
  const atualizada = await DoacaoRepository.atualizar(id, dados);

  if (papel === 'INSTITUICAO') {
    email.enviar({
      para: atualizada.doador.email,
      assunto: `DoaFácil — doação #${id}: ${status.toLowerCase()}`,
      texto: `A instituição ${atualizada.campanha.instituicao.nome} atualizou sua doação para ${status}.`,
    });
  }
  return atualizada;
}

module.exports = { registrar, buscar, minhas, recebidas, alterarStatus };
