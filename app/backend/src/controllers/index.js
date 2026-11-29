// Controllers: recebem a requisição já validada, chamam o service e respondem.
const authService = require('../services/authService');
const campanhaService = require('../services/campanhaService');
const doacaoService = require('../services/doacaoService');
const relatorioService = require('../services/relatorioService');
const { InstituicaoRepository } = require('../repositories');
const { naoEncontrado } = require('../utils/erros');

// envolve funções async para mandar erros ao tratadorDeErros
const h = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

const AuthController = {
  registrar: h(async (req, res) => res.status(201).json(await authService.registrar(req.body))),
  login: h(async (req, res) => res.json(await authService.login(req.body))),
  me: h(async (req, res) => res.json(await authService.perfil(req.usuario.id))),
};

const InstituicaoController = {
  listar: h(async (req, res) => res.json(await InstituicaoRepository.listar(req.consulta))),
  buscar: h(async (req, res) => {
    const inst = await InstituicaoRepository.buscarPorId(req.params.id);
    if (!inst) throw naoEncontrado('Instituição');
    inst.campanhas = await campanhaService.comProgresso(inst.campanhas);
    res.json(inst);
  }),
};

const CampanhaController = {
  listar: h(async (req, res) => res.json(await campanhaService.listar(req.consulta))),
  minhas: h(async (req, res) =>
    res.json(await campanhaService.listar({ ...req.consulta, instituicaoId: req.usuario.instituicaoId })),
  ),
  buscar: h(async (req, res) => res.json(await campanhaService.buscar(req.params.id))),
  criar: h(async (req, res) => res.status(201).json(await campanhaService.criar(req.body, req.usuario))),
  atualizar: h(async (req, res) => res.json(await campanhaService.atualizar(req.params.id, req.body, req.usuario))),
  alterarStatus: h(async (req, res) =>
    res.json(await campanhaService.alterarStatus(req.params.id, req.body.status, req.usuario)),
  ),
};

const DoacaoController = {
  registrar: h(async (req, res) => res.status(201).json(await doacaoService.registrar(req.body, req.usuario))),
  minhas: h(async (req, res) => res.json(await doacaoService.minhas(req.usuario))),
  recebidas: h(async (req, res) => res.json(await doacaoService.recebidas(req.usuario, req.consulta.status))),
  buscar: h(async (req, res) => res.json(await doacaoService.buscar(req.params.id, req.usuario))),
  alterarStatus: h(async (req, res) => res.json(await doacaoService.alterarStatus(req.params.id, req.body, req.usuario))),
};

const RelatorioController = {
  campanha: h(async (req, res) => res.json(await relatorioService.transparenciaCampanha(req.params.id))),
  resumo: h(async (_req, res) => res.json(await relatorioService.resumoGeral())),
};

module.exports = { AuthController, InstituicaoController, CampanhaController, DoacaoController, RelatorioController };
