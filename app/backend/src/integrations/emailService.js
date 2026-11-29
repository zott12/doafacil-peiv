// Integração com o Azure Communication Services (Email).
// Sem ACS_CONNECTION_STRING (dev/teste), apenas registra o e-mail no log.
const env = require('../config/env');
const logger = require('../config/logger');

let cliente = null;
function getCliente() {
  if (cliente || !env.ACS_CONNECTION_STRING) return cliente;
  try {
    const { EmailClient } = require('@azure/communication-email');
    cliente = new EmailClient(env.ACS_CONNECTION_STRING);
  } catch (e) {
    logger.warn('ACS indisponível', { erro: e.message });
  }
  return cliente;
}

async function enviar({ para, assunto, texto }) {
  const c = getCliente();
  if (!c || !env.ACS_SENDER) {
    logger.info('email (simulado)', { para, assunto });
    return { simulado: true };
  }
  try {
    const poller = await c.beginSend({
      senderAddress: env.ACS_SENDER,
      recipients: { to: [{ address: para }] },
      content: { subject: assunto, plainText: texto },
    });
    return await poller.pollUntilDone();
  } catch (e) {
    // e-mail nunca derruba a requisição principal
    logger.error('falha ao enviar e-mail', { para, erro: e.message });
    return { erro: e.message };
  }
}

module.exports = { enviar };
