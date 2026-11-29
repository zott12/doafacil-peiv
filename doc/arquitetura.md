# Arquitetura da aplicação

Estilo cliente-servidor em camadas: um **PWA** (SPA React) consome uma **API REST** (Express) que persiste no **PostgreSQL** via Prisma. O diagrama UML de pacotes está em [`diagramas/pacotes.png`](diagramas/pacotes.png); abaixo, onde cada pacote está no código.

## Frontend — `app/frontend/src`

| Pacote | Pasta | Conteúdo |
|---|---|---|
| routes | `routes/` | `AppRoutes`, `PrivateRoute` (exige login/perfil), `PublicRoute` |
| pages | `pages/` | Home, Campanhas, Detalhe da campanha, Login, Cadastro, Minhas doações, Painel da instituição, Nova campanha, Transparência, Conta |
| components | `components/` | Header, BottomNav, Footer, CardCampanha, BarraProgresso, FormDoacao, TabelaDoacoes, Modal, Alerta, BannerOffline, BotaoInstalar, AvisoAtualizacao |
| contexts & hooks | `contexts/`, `hooks/` | `AuthContext`, `useAuth`, `useCampanhas`, `useDoacoes`, `useAsync`, `useOnline`, `useInstalarApp` |
| services | `services/` | `api` (Axios + JWT), `authService`, `campanhaService`, `doacaoService`, `relatorioService` |
| utils | `utils/` | formatadores (data, número), validadores (e-mail, CNPJ), constantes |

## Backend — `app/backend/src`

| Pacote | Pasta | Conteúdo |
|---|---|---|
| routes | `routes/` | rotas de auth, instituições, campanhas, doações e relatórios + schemas Zod |
| middlewares | `middlewares/` | `autenticarJWT`, `autorizarPerfil`, `validarRequisicao`, `tratadorDeErros` |
| controllers | `controllers/` | Auth, Instituicao, Campanha, Doacao, Relatorio |
| services | `services/` | regras de negócio: auth, campanha (progresso), doação (transições de status), relatório |
| repositories | `repositories/` | acesso ao banco via Prisma Client |
| models | `../prisma/schema.prisma` | Usuario, Instituicao, Campanha, ItemCampanha, Doacao, ItemDoacao, Agendamento |
| integrations | `integrations/` | e-mail (Azure Communication Services) |
| config | `config/` | variáveis de ambiente, PrismaClient, logger/Application Insights |

As dependências vão sempre de cima para baixo (routes → controllers → services → repositories → models), sem ciclos.
