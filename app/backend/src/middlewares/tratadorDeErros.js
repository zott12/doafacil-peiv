const { Prisma } = require('@prisma/client');
const logger = require('../config/logger');
const { AppError } = require('../utils/erros');

// eslint-disable-next-line no-unused-vars
function tratadorDeErros(err, req, res, _next) {
  if (err instanceof AppError) {
    return res.status(err.status).json({ erro: err.message, detalhes: err.detalhes });
  }
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') return res.status(409).json({ erro: 'Registro já existe (valor único duplicado).' });
    if (err.code === 'P2025') return res.status(404).json({ erro: 'Registro não encontrado.' });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ erro: 'JSON malformado.' });
  }
  logger.error('erro não tratado', { path: req.path, erro: err.message, stack: err.stack });
  return res.status(500).json({ erro: 'Erro interno. Tente novamente.' });
}

function rotaNaoEncontrada(req, res) {
  res.status(404).json({ erro: `Rota ${req.method} ${req.path} não existe.` });
}

module.exports = { tratadorDeErros, rotaNaoEncontrada };
