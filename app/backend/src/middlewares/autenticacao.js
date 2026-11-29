const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { AppError } = require('../utils/erros');

// autenticarJWT: exige header "Authorization: Bearer <token>"
function autenticarJWT(req, _res, next) {
  const header = req.headers.authorization || '';
  const [tipo, token] = header.split(' ');
  if (tipo !== 'Bearer' || !token) return next(new AppError(401, 'Token ausente.'));
  try {
    const payload = jwt.verify(token, env.JWT_SECRET);
    req.usuario = { id: payload.sub, perfil: payload.perfil, instituicaoId: payload.instituicaoId ?? null };
    return next();
  } catch {
    return next(new AppError(401, 'Token inválido ou expirado.'));
  }
}

// autorizarPerfil('INSTITUICAO', 'ADMIN')
function autorizarPerfil(...perfis) {
  return (req, _res, next) => {
    if (!req.usuario || !perfis.includes(req.usuario.perfil)) {
      return next(new AppError(403, `Ação permitida apenas para: ${perfis.join(', ')}.`));
    }
    return next();
  };
}

module.exports = { autenticarJWT, autorizarPerfil };
