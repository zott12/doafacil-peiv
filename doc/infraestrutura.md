# Infraestrutura do DoaFácil — configuração da nuvem (Microsoft Azure)

Este documento descreve **como a infraestrutura em nuvem do DoaFácil está configurada**: quais recursos existem, com quais planos e parâmetros, como eles se comunicam, como os segredos são protegidos, como é feito o deploy e como a operação é monitorada.

Toda a infraestrutura está descrita como código no arquivo [`infra/main.bicep`](../infra/main.bicep) (Azure Bicep), então o ambiente inteiro pode ser recriado com um único comando. A escolha da Azure e a comparação com outras nuvens e com self-host estão na Entrega 1 ([doc/entregas/Entrega1_PEIV_DoaFacil.pdf](entregas/Entrega1_PEIV_DoaFacil.pdf), seção 6).

---

## 1. Visão geral

| Item | Configuração |
|---|---|
| Provedor | Microsoft Azure — assinatura **Azure for Students** (US$ 100 de crédito, sem cartão) |
| Modelo | 100% **PaaS** (serviços gerenciados) — sem máquinas virtuais para manter |
| Região principal | **Brazil South** (São Paulo) — dados armazenados no Brasil (LGPD) |
| Resource Group | `rg-doafacil` |
| Infraestrutura como código | Bicep (`infra/main.bicep` + `infra/main.parameters.json`) |
| Ambientes | **staging** (homologação) e **prod** (produção), com o mesmo artefato |
| CI/CD | GitHub Actions (`.github/workflows/ci.yml` e `cd.yml`) com login OIDC |

### Fluxo de uma requisição

```
Celular / navegador (PWA instalado ou site)
   │  HTTPS (TLS 1.2+)
   ├──► Azure Static Web Apps ─── entrega index.html, JS, CSS, ícones, manifest e service worker (CDN global)
   │
   └──► Azure App Service (Linux B1, Node.js 20) ─── API REST /api/v1 (JWT)
           │  TCP 5432 + TLS obrigatório
           ├──► Azure Database for PostgreSQL – Flexible Server (PostgreSQL 16)
           │  Identidade gerenciada (sem senha)
           ├──► Azure Key Vault ─── JWT_SECRET e DATABASE_URL
           ├──► Azure Blob Storage ─── imagens e comprovantes
           │  Telemetria
           └──► Application Insights + Log Analytics ─── logs, métricas, alertas por e-mail
```

O diagrama UML de implantação completo está em [`doc/diagramas/implantacao.png`](diagramas/implantacao.png).

---

## 2. Recursos provisionados

Os nomes com `<sufixo>` recebem um código único gerado pelo Bicep (`uniqueString` do resource group), porque alguns serviços exigem nome único no mundo todo.

| # | Recurso | Nome | SKU / plano | Região | Função |
|---|---|---|---|---|---|
| 1 | Static Web App | `swa-doafacil` | Free | East US 2 (conteúdo servido por CDN global) | Hospeda o frontend React/PWA |
| 2 | App Service Plan | `asp-doafacil` | **B1 Linux** (1 vCPU, 1,75 GB) | Brazil South | Máquina gerenciada que roda as duas APIs |
| 3 | Web App (staging) | `doafacil-api-staging-<sufixo>` | no plano B1 | Brazil South | API de homologação |
| 4 | Web App (produção) | `doafacil-api-prod-<sufixo>` | no plano B1 | Brazil South | API de produção |
| 5 | PostgreSQL Flexible Server | `psql-doafacil-<sufixo>` | **Standard_B1ms** (Burstable), 32 GB | Brazil South | Banco relacional |
| 6 | Bancos de dados | `doafacil_db` e `doafacil_stg` | — | — | Produção e homologação no mesmo servidor |
| 7 | Key Vault | `kv-doafacil-<sufixo>` | Standard, modelo **RBAC** | Brazil South | Segredos da aplicação |
| 8 | Storage Account | `stdoafacil<sufixo>` | Standard_LRS, StorageV2, Hot | Brazil South | Containers `imagens` e `comprovantes` |
| 9 | Log Analytics | `log-doafacil` | PerGB2018, 30 dias, teto 1 GB/dia | Brazil South | Armazena logs e métricas |
| 10 | Application Insights | `appi-doafacil` | baseado em workspace | Brazil South | APM da API (requisições, erros, dependências) |
| 11 | Action Group | `ag-doafacil` | — | global | Envia os alertas por e-mail |
| 12 | Alertas de métrica | `alerta-api-prod-erros-5xx`, `alerta-api-prod-health-check`, `alerta-postgres-cpu` | — | global | Avisam quando algo sai do normal |

> **Por que o Static Web App fica em East US 2?** O Static Web Apps não é oferecido na região Brazil South. Isso não afeta o usuário: os arquivos do site são distribuídos por uma CDN global e servidos do ponto mais próximo. Nenhum dado pessoal fica no Static Web App — só arquivos estáticos. Os dados ficam todos no PostgreSQL em São Paulo.

---

## 3. Configuração de cada serviço

### 3.1 Frontend — Azure Static Web Apps (Free)

* **Conteúdo publicado:** pasta `app/frontend/dist` gerada pelo `vite build` (HTML, JS, CSS, ícones, `manifest.webmanifest`, `sw.js`).
* **HTTPS:** certificado gerenciado e renovado automaticamente pela Azure.
* **Ambientes de pré-visualização:** `stagingEnvironmentPolicy: Enabled` (cada Pull Request pode ganhar uma URL temporária).
* **Arquivo de configuração:** [`app/frontend/public/staticwebapp.config.json`](../app/frontend/public/staticwebapp.config.json):

| Configuração | Valor | Motivo |
|---|---|---|
| `navigationFallback` | reescreve para `/index.html` (exceto assets) | O React Router cuida das rotas (`/campanhas/3`, `/painel`…) no navegador |
| Cache de `/sw.js`, `/index.html`, manifest | `no-cache` | Garante que uma nova versão do PWA seja detectada logo |
| Cache de `/assets/*` | `max-age=31536000, immutable` | Os arquivos têm hash no nome, podem ficar em cache por 1 ano |
| MIME `.webmanifest` | `application/manifest+json` | Exigido para o navegador reconhecer o PWA |
| `Content-Security-Policy` | `default-src 'self'`, `connect-src` só para `*.azurewebsites.net` | Bloqueia scripts e conexões de terceiros |
| Outros cabeçalhos | `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` | Endurecimento básico de segurança |

* **Variável de build:** `VITE_API_URL=https://doafacil-api-prod-<sufixo>.azurewebsites.net/api/v1` (definida no pipeline).

### 3.2 Backend — Azure App Service (Linux, plano B1)

Um único **App Service Plan B1** hospeda as duas web apps (staging e produção), o que mantém o custo em um só plano.

| Configuração (`siteConfig`) | Valor | Motivo |
|---|---|---|
| Runtime | `NODE|20-lts` | Mesma versão usada no desenvolvimento e no CI |
| Comando de inicialização | `npm run start:azure` → `prisma migrate deploy && node src/server.js` | Aplica as migrations pendentes do banco antes de subir a API |
| Porta | `PORT=8080` / `WEBSITES_PORT=8080` | Porta interna que o App Service encaminha |
| `httpsOnly` | `true` | Redireciona HTTP para HTTPS |
| `minTlsVersion` | `1.2` | Recusa TLS antigo |
| `ftpsState` | `Disabled` | Deploy só pelo pipeline, nunca por FTP |
| `alwaysOn` | `true` | A API não "dorme" (problema dos planos gratuitos de outros provedores) |
| `http20Enabled` | `true` | HTTP/2 |
| `healthCheckPath` | `/api/health` | A Azure testa a API a cada minuto e reinicia a instância se falhar |
| `clientAffinityEnabled` | `false` | A API é stateless (JWT), não precisa de sessão fixa |
| CORS | origem do Static Web App (+ `origensExtras`) | Só o próprio frontend pode chamar a API pelo navegador |
| Identidade | **System-Assigned Managed Identity** | A API acessa Key Vault e Storage sem senha |
| `SCM_DO_BUILD_DURING_DEPLOYMENT` | `false` | O zip já chega pronto do CI (com `node_modules` e Prisma Client gerado) |

**App Settings (variáveis de ambiente) de cada web app:**

| Variável | Valor | Origem |
|---|---|---|
| `NODE_ENV` | `staging` / `production` | fixo |
| `DATABASE_URL` | `@Microsoft.KeyVault(VaultName=kv-doafacil-…;SecretName=DATABASE-URL-PROD)` | **referência ao Key Vault** |
| `JWT_SECRET` | `@Microsoft.KeyVault(VaultName=kv-doafacil-…;SecretName=JWT-SECRET)` | **referência ao Key Vault** |
| `JWT_EXPIRES_IN` | `8h` | fixo |
| `CORS_ORIGINS` | `https://<swa>.azurestaticapps.net` | saída do Static Web App |
| `APPLICATIONINSIGHTS_CONNECTION_STRING` | connection string do App Insights | saída do App Insights |
| `AZURE_STORAGE_ACCOUNT` | nome da Storage Account | saída do Storage |

Com as referências `@Microsoft.KeyVault(...)`, o valor real do segredo **nunca aparece** no portal, no repositório nem no pipeline: o App Service busca o segredo no Key Vault usando a identidade gerenciada.

**Desligamento gracioso:** quando a Azure reinicia ou troca a instância, envia `SIGTERM`; a API (`src/server.js`) para de aceitar conexões, termina as requisições em andamento e fecha o pool do Prisma.

### 3.3 Banco — Azure Database for PostgreSQL – Flexible Server

| Configuração | Valor |
|---|---|
| Versão | PostgreSQL **16** |
| Computação | Standard_**B1ms** (Burstable — 1 vCore, 2 GB RAM) |
| Armazenamento | 32 GB, `autoGrow` desligado (evita custo surpresa) |
| Backup | automático, **retenção de 7 dias**, restauração para qualquer ponto no tempo (PITR) |
| Alta disponibilidade | desligada (custo); o SLA do B1ms é suficiente para o projeto |
| TLS | `require_secure_transport = ON` — conexões sem TLS são recusadas |
| Autenticação | usuário e senha; senha informada só na hora do deploy (`@secure()`) |
| Firewall | regra `AllowAzureServices` (0.0.0.0) — só serviços da Azure conectam; o IP do desenvolvedor é liberado temporariamente quando precisa |
| Bancos | `doafacil_db` (produção) e `doafacil_stg` (homologação), UTF-8 |
| String de conexão | `postgresql://…@psql-…postgres.database.azure.com:5432/doafacil_db?sslmode=require&connection_limit=5` |
| Esquema | gerenciado pelo **Prisma Migrate** (`app/backend/prisma/migrations`) |

O `connection_limit=5` limita o pool de cada API para que staging + produção juntas fiquem bem abaixo do limite de conexões do B1ms.

### 3.4 Segredos — Azure Key Vault

| Configuração | Valor |
|---|---|
| Modelo de permissão | **RBAC** (`enableRbacAuthorization: true`) |
| Soft delete | ligado, 7 dias (segredo apagado por engano pode ser recuperado) |
| Segredos | `JWT-SECRET`, `DATABASE-URL-STAGING`, `DATABASE-URL-PROD` |
| Quem lê | identidade gerenciada de cada web app, com o papel **Key Vault Secrets User** (só leitura de segredos) |

### 3.5 Arquivos — Azure Blob Storage

| Configuração | Valor |
|---|---|
| Tipo | StorageV2, Standard_LRS, camada Hot |
| Containers | `imagens` (fotos das campanhas) e `comprovantes` — ambos **privados** |
| Acesso público a blobs | **desabilitado** |
| Chave compartilhada | **desabilitada** (`allowSharedKeyAccess: false`) — acesso só por identidade |
| Permissão da API | papel **Storage Blob Data Contributor** para a identidade gerenciada |
| Proteção | soft delete de blobs por 7 dias; TLS 1.2; somente HTTPS |

### 3.6 E-mail — Azure Communication Services

As notificações ("sua doação foi registrada", "a instituição confirmou o recebimento") são enviadas pelo módulo `src/integrations/emailService.js`. O recurso de e-mail do Communication Services é criado manualmente (precisa de um domínio verificado) e a API passa a usá-lo quando `ACS_CONNECTION_STRING` e `ACS_SENDER` estão configurados. Sem essas variáveis, o envio é apenas registrado no log — a doação nunca falha por causa do e-mail.

### 3.7 Observabilidade — Application Insights, Log Analytics e alertas

* **Application Insights** coleta automaticamente: requisições (tempo de resposta, código HTTP), exceções, chamadas ao banco e o `console` da API.
* **Diagnostic settings** enviam `AppServiceConsoleLogs`, `AppServiceHTTPLogs` e todas as métricas das duas web apps para o **Log Analytics** (retenção de 30 dias, teto de 1 GB/dia para não consumir o crédito).
* **Alertas** (todos avisam por e-mail pelo Action Group `ag-doafacil`):

| Alerta | Condição | Severidade |
|---|---|---|
| `alerta-api-prod-health-check` | health check da produção < 100% na janela de 5 min | 1 (crítico) |
| `alerta-api-prod-erros-5xx` | mais de 5 respostas HTTP 5xx em 5 min | 2 |
| `alerta-postgres-cpu` | CPU do banco > 80% por 15 min | 3 |

Os alertas viram issues no GitHub Projects, fechando o ciclo DevOps descrito no diagrama da Entrega 1.

---

## 4. Segurança — resumo

| Camada | Controle |
|---|---|
| Transporte | HTTPS obrigatório em todos os serviços, TLS ≥ 1.2, TLS obrigatório no PostgreSQL |
| Segredos | Key Vault + referências nas App Settings; nada de senha no Git ou no pipeline |
| Identidade | Managed Identity nas APIs; RBAC com o menor papel necessário |
| Deploy | GitHub Actions com **OIDC** (federated credential) — não existe senha/chave de deploy guardada |
| API | JWT com expiração de 8 h, senhas com bcrypt, validação de toda entrada com Zod, `helmet`, CORS restrito, limite de 30 tentativas de login/cadastro a cada 15 min por IP |
| Banco | firewall só para serviços Azure, backup com PITR de 7 dias |
| Frontend | Content-Security-Policy, `nosniff`, `Referrer-Policy`, `Permissions-Policy` |
| LGPD | dados em São Paulo; relatório de transparência público sem nenhum dado pessoal de doador |

---

## 5. Pipeline de CI/CD (configuração)

| Arquivo | Gatilho | O que faz |
|---|---|---|
| `.github/workflows/ci.yml` | Pull Request para `main`/`develop`, push em `develop` | Sobe um PostgreSQL 16 de teste (service container), aplica migrations, ESLint, testes Jest + Supertest com cobertura (API), ESLint + Vitest + build (PWA), gera os artefatos `doafacil-api.zip` e `doafacil-web` |
| `.github/workflows/cd.yml` | push em `main` (ou manual) | Reaproveita o CI → deploy na **staging** → smoke test em `/api/health` → **aprovação manual** (environment `production`) → deploy da API de produção → health-check → deploy do PWA no Static Web Apps |
| `.github/dependabot.yml` | semanal | PRs automáticos de atualização de dependências npm e das actions |

**Configuração necessária no GitHub** (*Settings → Secrets and variables → Actions*):

| Tipo | Nome | Conteúdo |
|---|---|---|
| Secret | `AZURE_CLIENT_ID`, `AZURE_TENANT_ID`, `AZURE_SUBSCRIPTION_ID` | App registration com *federated credential* para `repo:zott12/doafacil-peiv:environment:staging` e `…:environment:production`, papel **Website Contributor** no resource group |
| Secret | `SWA_TOKEN` | Token de implantação do Static Web App |
| Variable | `API_STAGING_NAME`, `API_PROD_NAME` | Nomes das web apps (saídas do Bicep) |
| Variable | `API_STAGING_URL`, `API_PROD_URL` | URLs das APIs (saídas do Bicep) |
| Environment | `production` | *Required reviewers* = responsável pelo projeto (aprovação manual) |

**Rollback:** reexecutar o workflow CD a partir do commit/tag da versão anterior (o mesmo artefato é publicado de novo). Para o banco, restauração PITR do PostgreSQL.

---

## 6. Como provisionar do zero

Pré-requisitos: Azure CLI (`az`) logada na assinatura Azure for Students.

```bash
# 1) Resource group em São Paulo
az group create --name rg-doafacil --location brazilsouth

# 2) Toda a infraestrutura (≈ 10 minutos)
az deployment group create \
  --resource-group rg-doafacil \
  --template-file infra/main.bicep \
  --parameters infra/main.parameters.json \
  --parameters postgresAdminPassword='<senha-forte>' jwtSecret='<segredo-longo>'

# 3) Ver as saídas (URLs e nomes para configurar o GitHub)
az deployment group show -g rg-doafacil -n main --query properties.outputs

# 4) Token de deploy do Static Web App -> secret SWA_TOKEN
az staticwebapp secrets list -n swa-doafacil --query properties.apiKey -o tsv

# 5) Identidade do GitHub Actions (OIDC)
az ad app create --display-name gh-doafacil-peiv
az ad sp create --id <appId>
az role assignment create --assignee <appId> --role "Website Contributor" \
  --scope $(az group show -n rg-doafacil --query id -o tsv)
az ad app federated-credential create --id <appId> --parameters '{
  "name": "gh-production", "issuer": "https://token.actions.githubusercontent.com",
  "subject": "repo:zott12/doafacil-peiv:environment:production", "audiences": ["api://AzureADTokenExchange"] }'
#   (repetir para environment:staging)

# 6) Dados de exemplo na homologação (opcional, com o IP liberado no firewall)
cd app/backend && DATABASE_URL='<url do doafacil_stg>' npm run seed
```

Depois disso, cada `git push` na `main` publica tudo automaticamente.

> O parâmetro `jwtSecret` deve ser informado sempre com o mesmo valor; se for omitido, o Bicep gera um novo a cada deploy e todos os usuários precisam entrar de novo.

---

## 7. Ambiente local (desenvolvimento)

| Serviço | Como sobe | Endereço |
|---|---|---|
| PostgreSQL 16 | `docker compose up -d` (arquivo `docker-compose.yml`) | `localhost:5432` |
| API | `cd app/backend && cp .env.example .env && npm i && npx prisma migrate dev && npm run seed && npm run dev` | `http://localhost:8080` (docs em `/api/docs`) |
| PWA | `cd app/frontend && npm i && npm run dev` | `http://localhost:5173` (proxy de `/api` para a API) |

Para testar o service worker e a instalação localmente: `npm run build && npm run preview` (`http://localhost:4173`).

---

## 8. Custos mensais estimados

| Recurso | US$/mês (aprox.) |
|---|---|
| Static Web Apps Free | 0 |
| App Service Plan B1 Linux (staging + produção no mesmo plano) | ~13 |
| PostgreSQL Flexible B1ms + 32 GB | ~15 (pode entrar na oferta gratuita de 12 meses, se elegível) |
| Key Vault, Blob Storage, Log Analytics (≤ 1 GB/dia), App Insights, e-mail | < 3 |
| **Total** | **~31 — coberto pelo crédito do Azure for Students** |

Para economizar fora do período de avaliação: `az webapp stop` na staging e `az postgres flexible-server stop` (o servidor pode ficar parado por até 7 dias).
