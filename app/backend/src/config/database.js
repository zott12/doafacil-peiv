const { PrismaClient } = require('@prisma/client');

// Uma única instância do PrismaClient por processo (pool de conexões).
const prisma = new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
});

module.exports = prisma;
