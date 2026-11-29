const { Router } = require('express');
const rateLimit = require('express-rate-limit');
const s = require('./schemas');
const v = require('../middlewares/validarRequisicao');
const { autenticarJWT: auth, autorizarPerfil: perfil } = require('../middlewares/autenticacao');
const {
  AuthController, InstituicaoController, CampanhaController, DoacaoController, RelatorioController,
} = require('../controllers');

const router = Router();

// limita tentativas de login/cadastro por IP (proteção contra força bruta)
const limiteAuth = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: process.env.NODE_ENV === 'test' ? 1000 : 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { erro: 'Muitas tentativas. Aguarde alguns minutos.' },
});

// ---- auth.routes
router.post('/auth/registrar', limiteAuth, v({ body: s.registrar }), AuthController.registrar);
router.post('/auth/login', limiteAuth, v({ body: s.login }), AuthController.login);
router.get('/auth/me', auth, AuthController.me);

// ---- instituicao.routes
router.get('/instituicoes', v({ query: s.filtroInstituicoes }), InstituicaoController.listar);
router.get('/instituicoes/:id', v({ params: s.id }), InstituicaoController.buscar);

// ---- campanha.routes
router.get('/campanhas', v({ query: s.filtroPublico }), CampanhaController.listar);
router.get('/campanhas/minhas', auth, perfil('INSTITUICAO'), v({ query: s.filtroCampanhas }), CampanhaController.minhas);
router.get('/campanhas/:id', v({ params: s.id }), CampanhaController.buscar);
router.post('/campanhas', auth, perfil('INSTITUICAO'), v({ body: s.campanha }), CampanhaController.criar);
router.put('/campanhas/:id', auth, perfil('INSTITUICAO', 'ADMIN'), v({ params: s.id, body: s.campanhaUpdate }), CampanhaController.atualizar);
router.patch('/campanhas/:id/status', auth, perfil('INSTITUICAO', 'ADMIN'), v({ params: s.id, body: s.statusCampanha }), CampanhaController.alterarStatus);

// ---- doacao.routes
router.post('/doacoes', auth, perfil('DOADOR'), v({ body: s.doacao }), DoacaoController.registrar);
router.get('/doacoes/minhas', auth, perfil('DOADOR'), DoacaoController.minhas);
router.get('/doacoes/recebidas', auth, perfil('INSTITUICAO'), v({ query: s.filtroDoacoes }), DoacaoController.recebidas);
router.get('/doacoes/:id', auth, v({ params: s.id }), DoacaoController.buscar);
router.patch('/doacoes/:id/status', auth, v({ params: s.id, body: s.statusDoacao }), DoacaoController.alterarStatus);

// ---- relatorio.routes (transparência — público)
router.get('/relatorios/resumo', RelatorioController.resumo);
router.get('/relatorios/campanhas/:id', v({ params: s.id }), RelatorioController.campanha);

module.exports = router;
