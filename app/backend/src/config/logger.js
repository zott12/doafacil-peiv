// Logger simples em JSON (lido pelo App Service / Log Analytics).
// Se APPLICATIONINSIGHTS_CONNECTION_STRING existir, liga o SDK do
// Application Insights, que coleta requisições, dependências e exceções.
const env = require('./env');

function iniciarTelemetria() {
  if (!env.APPLICATIONINSIGHTS_CONNECTION_STRING) return false;
  try {
    const appInsights = require('applicationinsights');
    appInsights.setup(env.APPLICATIONINSIGHTS_CONNECTION_STRING).setAutoCollectConsole(true, true).start();
    return true;
  } catch (e) {
    console.warn('[logger] applicationinsights não disponível:', e.message);
    return false;
  }
}

function log(level, msg, extra = {}) {
  if (env.NODE_ENV === 'test') return;
  const linha = { ts: new Date().toISOString(), level, msg, ...extra };
  (level === 'error' ? console.error : console.log)(JSON.stringify(linha));
}

module.exports = {
  iniciarTelemetria,
  info: (m, e) => log('info', m, e),
  warn: (m, e) => log('warn', m, e),
  error: (m, e) => log('error', m, e),
};
