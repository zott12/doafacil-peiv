const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const swaggerUi = require('swagger-ui-express');
const env = require('./config/env');
const prisma = require('./config/database');
const routes = require('./routes');
const openapi = require('./docs/openapi.json');
const { tratadorDeErros, rotaNaoEncontrada } = require('./middlewares/tratadorDeErros');

const app = express();

app.disable('x-powered-by');
app.set('trust proxy', 1); // atrás do balanceador do App Service
app.use(helmet());
app.use(
  cors({
    origin: (origin, cb) => cb(null, !origin || env.CORS_ORIGINS.includes(origin) || env.CORS_ORIGINS.includes('*')),
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    maxAge: 600,
  }),
);
app.use(express.json({ limit: '100kb' }));

// health-check usado pelo App Service e pelo smoke test do pipeline de CD
app.get('/api/health', async (_req, res) => {
  let banco = 'ok';
  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch {
    banco = 'indisponivel';
  }
  res.status(banco === 'ok' ? 200 : 503).json({ status: banco === 'ok' ? 'ok' : 'degradado', banco, versao: env.APP_VERSION, ambiente: env.NODE_ENV });
});

// documentação interativa da API (OpenAPI 3)
app.get('/api/docs/openapi.json', (_req, res) => res.json(openapi));
app.use('/api/docs', helmet({ contentSecurityPolicy: false }), swaggerUi.serve, swaggerUi.setup(openapi, { customSiteTitle: 'DoaFácil API' }));

app.use('/api/v1', routes);
app.use(rotaNaoEncontrada);
app.use(tratadorDeErros);

module.exports = app;
