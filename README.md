# DoaFácil — Plataforma Comunitária de Gestão de Doações

Repositório da disciplina **Prática Extensionista IV** — Unoesc, campus São Miguel do Oeste.

**Autor:** Gabriel Zocolotto ([@zott12](https://github.com/zott12))

<p align="justify">
<strong>Introdução</strong>: Instituições comunitárias — bancos de alimentos, ONGs, associações de bairro e paróquias — dependem de doações para atender famílias em situação de vulnerabilidade, mas normalmente controlam campanhas, itens recebidos e entregas em planilhas, cadernos e grupos de mensagens. Isso dificulta saber o que está faltando, prestar contas aos doadores e evitar desperdício. <strong>Objetivo</strong>: desenvolver o <em>DoaFácil</em>, uma aplicação web que conecta doadores às instituições da comunidade, permitindo que a instituição publique campanhas com os itens necessários, que o doador registre sua doação e agende a entrega, e que ambos acompanhem o status até o recebimento, com relatórios de transparência. <strong>Metodologia</strong>: levantamento de requisitos com a instituição parceira, desenvolvimento incremental com práticas DevOps (integração e entrega contínuas com GitHub Actions) e publicação em nuvem Microsoft Azure. <strong>Resultados esperados</strong>: redução do tempo de organização das campanhas, maior engajamento de doadores e prestação de contas pública das doações recebidas.
</p>

<strong>Palavras-chave</strong>: Doações. Extensão universitária. Aplicação web. PWA. API REST. Computação em nuvem.

---

## Entregas

| Entrega | Conteúdo | Onde está |
|---|---|---|
| **1** | Diagramas de pacotes, implantação e DevOps; escolha da nuvem | [doc/diagramas](doc/diagramas) · [PDF](doc/entregas/Entrega1_PEIV_DoaFacil.pdf) |
| **2** | Aplicação **responsiva**, versão mobile **PWA**, **API REST** e descrição da **infraestrutura** | [app/frontend](app/frontend) · [app/backend](app/backend) · [infra](infra) · [doc/infraestrutura.md](doc/infraestrutura.md) · [PDF](doc/entregas/Entrega2_PEIV_DoaFacil.pdf) |
| **A1** | Apresentação (slides e gravação) | [PPTX](doc/apresentacao/Apresentacao_PEIV_DoaFacil.pptx) · [PDF](doc/apresentacao/Apresentacao_PEIV_DoaFacil.pdf) · [Vídeo](doc/apresentacao/Apresentacao_PEIV_DoaFacil.mp4) |

**No ar (Microsoft Azure):** site/PWA https://lemon-ground-08ab9550f.5.azurestaticapps.net · API https://doafacil-api-prod-nujchmnbdzwmw.azurewebsites.net/api/docs

## Apresentação em vídeo

https://github.com/user-attachments/assets/d461d949-ec56-4ec1-9c5a-fd921965647d

Slides: [PPTX](doc/apresentacao/Apresentacao_PEIV_DoaFacil.pptx) · [PDF](doc/apresentacao/Apresentacao_PEIV_DoaFacil.pdf) · [baixar o vídeo](doc/apresentacao/Apresentacao_PEIV_DoaFacil.mp4)

![DoaFácil no celular: início, campanha, doação e modo offline](doc/prints/mobile-resumo.jpg)

## Funcionalidades

- Cadastro e login de doadores e instituições (JWT, perfis `DOADOR`, `INSTITUICAO`, `ADMIN`)
- Campanhas com itens e metas, busca e filtro, progresso por item (recebido × a caminho × falta)
- Registro de doação com agendamento de entrega ou coleta em casa
- Painel da instituição: confirmar agenda, marcar como recebida, cancelar, publicar/encerrar campanhas
- Relatório de transparência público (sem dados pessoais) e números gerais da plataforma
- PWA instalável, que abre offline com as últimas campanhas salvas e avisa quando há versão nova
- Notificações por e-mail (Azure Communication Services)

## Tecnologias

| Camada | Tecnologia |
|---|---|
| Frontend / PWA | React 18, Vite 5, React Router 6, Axios, vite-plugin-pwa (Workbox), CSS mobile-first |
| Backend (API) | Node.js 20, Express 4, Prisma 5, Zod, JWT, bcrypt, Helmet, Swagger UI (OpenAPI 3) |
| Banco de dados | PostgreSQL 16 |
| Testes | Jest + Supertest (API, 18 testes de integração), Vitest (front) |
| DevOps | Git/GitHub, GitHub Actions (CI/CD com OIDC), Dependabot |
| Nuvem | Microsoft Azure — Static Web Apps, App Service, PostgreSQL Flexible Server, Key Vault, Blob Storage, Application Insights — provisionada com **Bicep** |

## Estrutura do repositório

```
app/
  backend/            API REST (Express + Prisma)
    prisma/           schema.prisma, migrations e seed
    src/              routes · middlewares · controllers · services · repositories · integrations · config · docs (OpenAPI)
    tests/            testes de integração
  frontend/           PWA (React + Vite)
    public/           ícones, screenshots, staticwebapp.config.json
    src/              routes · pages · components · contexts · hooks · services · utils · styles
infra/                main.bicep + main.parameters.json (Azure)
.github/workflows/    ci.yml, cd.yml
doc/                  arquitetura, API, responsividade/PWA, infraestrutura, diagramas, prints, PDFs das entregas
docker-compose.yml    PostgreSQL para desenvolvimento
```

## Documentação

| Documento | Conteúdo |
|---|---|
| [doc/infraestrutura.md](doc/infraestrutura.md) | **Configuração da infraestrutura na Azure** (recursos, parâmetros, segurança, CI/CD, provisionamento, custos) |
| [doc/api.md](doc/api.md) | Endpoints, regras de negócio, erros e exemplos da API |
| [doc/responsividade-pwa.md](doc/responsividade-pwa.md) | Breakpoints, decisões de layout e como o PWA funciona offline |
| [doc/arquitetura.md](doc/arquitetura.md) | Onde cada pacote do diagrama está no código |
| `/api/docs` (com a API rodando) | Swagger UI interativo |

## Como executar localmente

**Windows, jeito mais rápido:** com Node.js 20+ instalado, dê dois cliques em [`iniciar-local.bat`](iniciar-local.bat). Ele instala as dependências, sobe um PostgreSQL 16 embutido (não precisa de Docker), aplica as migrations, carrega os dados de exemplo, inicia a API e o site e abre o navegador.

**Manual (qualquer sistema).** Pré-requisitos: Node.js 20+ e Docker — ou, sem Docker, rode `npm run banco` em `app/backend` numa janela separada (PostgreSQL embutido).

```bash
# 1) banco
docker compose up -d

# 2) API  -> http://localhost:8080  (Swagger em /api/docs)
cd app/backend
cp .env.example .env
npm install
npx prisma migrate dev
npm run seed          # dados de exemplo
npm run dev

# 3) PWA  -> http://localhost:5173
cd ../frontend
npm install
npm run dev
```

Usuários do seed (senha `doafacil123`): `doador@doafacil.app` (doador), `banco@doafacil.app` (instituição), `admin@doafacil.app`.

Para testar o PWA (service worker, instalação, offline): `npm run build && npm run preview` → http://localhost:4173.

Testes: `npm test` dentro de `app/backend` (precisa do banco) e de `app/frontend`.

## Fluxo Git

- `main` → produção (protegida, só via Pull Request com CI verde)
- `develop` → homologação
- `feature/*` → novas funcionalidades
- Push em `main` dispara o CD: staging → smoke test → aprovação manual → produção

## Diagramas (Entrega 1)

| Diagrama | Arquivo |
|---|---|
| UML de pacotes | [PNG](doc/diagramas/pacotes.png) · [SVG](doc/diagramas/pacotes.svg) |
| Implantação | [PNG](doc/diagramas/implantacao.png) · [SVG](doc/diagramas/implantacao.svg) |
| DevOps | [PNG](doc/diagramas/devops.png) · [SVG](doc/diagramas/devops.svg) |

![Diagrama de implantação](doc/diagramas/implantacao.png)
