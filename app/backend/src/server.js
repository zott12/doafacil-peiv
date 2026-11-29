const env = require('./config/env');
const logger = require('./config/logger');

// a telemetria precisa ser iniciada antes de carregar o express
const telemetria = logger.iniciarTelemetria();

const app = require('./app');
const prisma = require('./config/database');

const server = app.listen(env.PORT, () => {
  logger.info('DoaFácil API no ar', { porta: env.PORT, ambiente: env.NODE_ENV, telemetria });
});

// desligamento gracioso (o App Service manda SIGTERM ao reiniciar/trocar slot)
for (const sinal of ['SIGTERM', 'SIGINT']) {
  process.on(sinal, () => {
    logger.info('encerrando', { sinal });
    server.close(async () => {
      await prisma.$disconnect();
      process.exit(0);
    });
  });
}
