// Configuração lida de variáveis de ambiente.
// Na Azure, os valores sensíveis vêm do Key Vault por referência
// (@Microsoft.KeyVault(SecretUri=...)) nas App Settings do App Service.
require('dotenv').config();

const env = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: Number(process.env.PORT || 8080),
  DATABASE_URL: process.env.DATABASE_URL,
  JWT_SECRET: process.env.JWT_SECRET || 'dev-secret-troque-em-producao',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '8h',
  CORS_ORIGINS: (process.env.CORS_ORIGINS || 'http://localhost:5173,http://localhost:4173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  APPLICATIONINSIGHTS_CONNECTION_STRING: process.env.APPLICATIONINSIGHTS_CONNECTION_STRING,
  ACS_CONNECTION_STRING: process.env.ACS_CONNECTION_STRING,
  ACS_SENDER: process.env.ACS_SENDER,
  APP_VERSION: process.env.APP_VERSION || require('../../package.json').version,
};

if (env.NODE_ENV === 'production' && env.JWT_SECRET.startsWith('dev-')) {
  throw new Error('JWT_SECRET precisa ser definido em produção (Key Vault).');
}

module.exports = env;
