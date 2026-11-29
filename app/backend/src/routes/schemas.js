// Schemas Zod usados pelo middleware validarRequisicao
const { z } = require('zod');

const id = z.object({ id: z.coerce.number().int().positive() });

const registrar = z
  .object({
    nome: z.string().trim().min(3, 'Informe o nome completo'),
    email: z.string().trim().toLowerCase().email('E-mail inválido'),
    senha: z.string().min(6, 'A senha precisa ter pelo menos 6 caracteres'),
    telefone: z.string().trim().max(20).optional(),
    perfil: z.enum(['DOADOR', 'INSTITUICAO']).default('DOADOR'),
    instituicao: z
      .object({
        nome: z.string().trim().min(3),
        cnpj: z.string().trim().regex(/^\d{14}$/, 'CNPJ deve ter 14 dígitos').optional(),
        descricao: z.string().trim().min(10),
        endereco: z.string().trim().min(5),
        cidade: z.string().trim().min(2),
        uf: z.string().trim().length(2).toUpperCase(),
        telefone: z.string().trim().max(20).optional(),
      })
      .optional(),
  })
  .refine((d) => d.perfil !== 'INSTITUICAO' || d.instituicao, {
    message: 'Dados da instituição são obrigatórios para o perfil INSTITUICAO',
    path: ['instituicao'],
  });

const login = z.object({
  email: z.string().trim().toLowerCase().email(),
  senha: z.string().min(1),
});

const filtroCampanhas = z.object({
  busca: z.string().trim().max(80).optional(),
  cidade: z.string().trim().max(60).optional(),
  status: z.enum(['RASCUNHO', 'ATIVA', 'ENCERRADA']).optional(),
  pagina: z.coerce.number().int().min(1).default(1),
  limite: z.coerce.number().int().min(1).max(50).default(12),
});

const filtroPublico = filtroCampanhas.transform((f) => ({ ...f, status: f.status === 'RASCUNHO' ? 'ATIVA' : f.status ?? 'ATIVA' }));

const item = z.object({
  nome: z.string().trim().min(2),
  unidade: z.string().trim().min(1).max(15).default('un'),
  meta: z.coerce.number().int().positive(),
});

const campanha = z.object({
  titulo: z.string().trim().min(5).max(120),
  descricao: z.string().trim().min(10).max(2000),
  imagemUrl: z.string().url().optional(),
  dataFim: z.coerce.date().optional(),
  status: z.enum(['RASCUNHO', 'ATIVA']).default('ATIVA'),
  itens: z.array(item).min(1, 'Informe pelo menos um item'),
});

const campanhaUpdate = campanha.omit({ itens: true, status: true }).partial();

const statusCampanha = z.object({ status: z.enum(['RASCUNHO', 'ATIVA', 'ENCERRADA']) });

const doacao = z.object({
  campanhaId: z.coerce.number().int().positive(),
  observacao: z.string().trim().max(500).optional(),
  itens: z
    .array(z.object({ itemCampanhaId: z.coerce.number().int().positive(), quantidade: z.coerce.number().int().positive() }))
    .min(1, 'Escolha pelo menos um item'),
  agendamento: z
    .object({
      tipo: z.enum(['ENTREGA', 'COLETA']),
      dataHora: z.coerce.date(),
      endereco: z.string().trim().max(200).optional(),
    })
    .refine((a) => a.tipo !== 'COLETA' || a.endereco, { message: 'Endereço obrigatório para coleta', path: ['endereco'] })
    .optional(),
});

const statusDoacao = z.object({
  status: z.enum(['AGENDADA', 'RECEBIDA', 'CANCELADA']),
  dataHora: z.coerce.date().optional(),
});

const filtroDoacoes = z.object({ status: z.enum(['PENDENTE', 'AGENDADA', 'RECEBIDA', 'CANCELADA']).optional() });
const filtroInstituicoes = z.object({ cidade: z.string().trim().max(60).optional() });

module.exports = {
  id, registrar, login, filtroCampanhas, filtroPublico, campanha, campanhaUpdate, statusCampanha,
  doacao, statusDoacao, filtroDoacoes, filtroInstituicoes,
};
