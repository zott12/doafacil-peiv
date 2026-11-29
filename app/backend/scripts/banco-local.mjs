// PostgreSQL 16 embutido para rodar o projeto sem Docker e sem instalar o Postgres.
// Uso: npm run banco   (deixe esta janela aberta; Ctrl+C para parar)
// Os dados ficam em app/backend/.pgdata (ignorado pelo Git).
import EmbeddedPostgres from 'embedded-postgres';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const pasta = join(dirname(fileURLToPath(import.meta.url)), '..', '.pgdata');
const porta = Number(process.env.PGPORT || 5432);
const jaExiste = existsSync(join(pasta, 'PG_VERSION'));

const pg = new EmbeddedPostgres({
  databaseDir: pasta,
  user: 'postgres',
  password: 'postgres',
  port: porta,
  persistent: true,
  onLog: () => {},
});

if (!jaExiste) {
  console.log('Criando o banco local pela primeira vez...');
  await pg.initialise();
}
await pg.start();
if (!jaExiste) {
  await pg.createDatabase('doafacil');
  await pg.createDatabase('doafacil_test');
}
console.log(`PostgreSQL 16 rodando em localhost:${porta} (usuário postgres / senha postgres)`);
console.log('Deixe esta janela aberta. Ctrl+C para parar.');

const parar = async () => {
  await pg.stop();
  process.exit(0);
};
process.on('SIGINT', parar);
process.on('SIGTERM', parar);
