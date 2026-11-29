const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { UsuarioRepository } = require('../repositories');
const { AppError, conflito } = require('../utils/erros');

function gerarToken(usuario) {
  return jwt.sign(
    { sub: usuario.id, perfil: usuario.perfil, instituicaoId: usuario.instituicao?.id ?? null },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN },
  );
}

function semSenha(u) {
  // eslint-disable-next-line no-unused-vars
  const { senhaHash, ...resto } = u;
  return resto;
}

async function registrar({ nome, email, senha, telefone, perfil, instituicao }) {
  const existente = await UsuarioRepository.buscarPorEmail(email);
  if (existente) throw conflito('Já existe uma conta com este e-mail.');

  const senhaHash = await bcrypt.hash(senha, 10);
  const usuario = await UsuarioRepository.criar({
    nome,
    email,
    telefone,
    senhaHash,
    perfil,
    ...(perfil === 'INSTITUICAO' ? { instituicao: { create: instituicao } } : {}),
  });
  return { token: gerarToken(usuario), usuario: semSenha(usuario) };
}

async function login({ email, senha }) {
  const usuario = await UsuarioRepository.buscarPorEmail(email);
  const ok = usuario && (await bcrypt.compare(senha, usuario.senhaHash));
  if (!ok) throw new AppError(401, 'E-mail ou senha incorretos.');
  return { token: gerarToken(usuario), usuario: semSenha(usuario) };
}

async function perfil(id) {
  const u = await UsuarioRepository.buscarPorId(id);
  if (!u) throw new AppError(401, 'Usuário não existe mais.');
  return u;
}

module.exports = { registrar, login, perfil };
