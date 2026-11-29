# API REST do DoaFácil

* Código: [`app/backend`](../app/backend) — Node.js 20 + Express + Prisma + PostgreSQL 16
* Base: `/api/v1` · Formato: JSON · Autenticação: JWT (`Authorization: Bearer <token>`)
* Documentação interativa (Swagger UI): **`/api/docs`** · especificação OpenAPI 3: `/api/docs/openapi.json` ([arquivo](../app/backend/src/docs/openapi.json))
* Health-check: `GET /api/health` → `{"status":"ok","banco":"ok","versao":"1.0.0"}`

## Endpoints

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| POST | `/auth/registrar` | público | Cria conta de doador ou instituição (com os dados da instituição) |
| POST | `/auth/login` | público | Devolve `{ token, usuario }` |
| GET | `/auth/me` | logado | Dados do usuário do token |
| GET | `/instituicoes?cidade=` | público | Lista instituições e quantas campanhas ativas têm |
| GET | `/instituicoes/:id` | público | Instituição com suas campanhas ativas e progresso |
| GET | `/campanhas?busca=&cidade=&status=&pagina=&limite=` | público | Campanhas paginadas com % da meta por item |
| GET | `/campanhas/:id` | público | Detalhe: recebido, agendado e quanto falta de cada item |
| GET | `/campanhas/minhas` | INSTITUICAO | Campanhas da instituição (inclui rascunhos e encerradas) |
| POST | `/campanhas` | INSTITUICAO | Cria campanha com itens e metas |
| PUT | `/campanhas/:id` | dona / ADMIN | Edita título, descrição, imagem, data fim |
| PATCH | `/campanhas/:id/status` | dona / ADMIN | `RASCUNHO`, `ATIVA` ou `ENCERRADA` |
| POST | `/doacoes` | DOADOR | Registra doação (itens + agendamento de entrega ou coleta) |
| GET | `/doacoes/minhas` | DOADOR | Histórico do doador |
| GET | `/doacoes/recebidas?status=` | INSTITUICAO | Doações das campanhas da instituição |
| GET | `/doacoes/:id` | doador dono, instituição ou ADMIN | Detalhe |
| PATCH | `/doacoes/:id/status` | instituição: agenda/recebe/cancela · doador: só cancela | Muda o status |
| GET | `/relatorios/resumo` | público | Números gerais (campanhas, instituições, doações, itens) |
| GET | `/relatorios/campanhas/:id` | público | Relatório de transparência, **sem dados pessoais** |

## Regras de negócio implementadas

* Doação só para campanha `ATIVA`; itens precisam pertencer à campanha; agendamento só no futuro; coleta exige endereço.
* Fluxo de status: `PENDENTE → AGENDADA → RECEBIDA` (ou `CANCELADA`). O doador só cancela antes do recebimento.
* Progresso: soma das doações `RECEBIDA` (recebido) e `PENDENTE/AGENDADA` (a caminho) por item.
* Uma instituição só altera as próprias campanhas e doações.

## Erros

Formato único: `{ "erro": "mensagem", "detalhes": [{ "campo": "email", "mensagem": "E-mail inválido" }] }`

| Código | Quando |
|---|---|
| 400 | Dados inválidos (Zod) ou regra de negócio violada |
| 401 | Sem token, token inválido/expirado, login errado |
| 403 | Perfil sem permissão ou recurso de outra instituição |
| 404 | Recurso ou rota inexistente |
| 409 | E-mail/CNPJ já cadastrado |
| 429 | Muitas tentativas de login/cadastro |

## Exemplo rápido (curl)

```bash
API=http://localhost:8080/api/v1
TOKEN=$(curl -s -X POST $API/auth/login -H 'Content-Type: application/json' \
  -d '{"email":"doador@doafacil.app","senha":"doafacil123"}' | jq -r .token)

curl -s "$API/campanhas?busca=arroz" | jq '.dados[0].itens'

curl -s -X POST $API/doacoes -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"campanhaId":1,"itens":[{"itemCampanhaId":1,"quantidade":5}],
       "agendamento":{"tipo":"ENTREGA","dataHora":"2026-12-10T14:00:00-03:00"}}'
```

## Testes

`npm test` (Jest + Supertest) — 18 testes de integração contra um PostgreSQL real cobrindo autenticação, permissões por perfil, validação, fluxo completo da doação, progresso e relatório de transparência. No CI o banco é um service container `postgres:16`.
