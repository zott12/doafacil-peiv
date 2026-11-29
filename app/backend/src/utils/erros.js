class AppError extends Error {
  constructor(status, mensagem, detalhes) {
    super(mensagem);
    this.status = status;
    this.detalhes = detalhes;
  }
}

const naoEncontrado = (o = 'Recurso') => new AppError(404, `${o} não encontrado(a).`);
const proibido = (m = 'Você não tem permissão para esta ação.') => new AppError(403, m);
const invalido = (m, d) => new AppError(400, m, d);
const conflito = (m) => new AppError(409, m);

module.exports = { AppError, naoEncontrado, proibido, invalido, conflito };
