import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { criarAplicacao } from './app.js';

const host = process.env.HOST || '127.0.0.1';
const porta = Number(process.env.PORT || 3000);
if (!Number.isInteger(porta) || porta < 1 || porta > 65535) {
  throw new Error('PORT deve ser um número inteiro entre 1 e 65535.');
}

const caminhoBanco = process.env.DB_PATH
  ? resolve(process.env.DB_PATH)
  : fileURLToPath(new URL('../data/fundacoes.sqlite', import.meta.url));
mkdirSync(dirname(caminhoBanco), { recursive: true });

const servidor = criarAplicacao(caminhoBanco);
servidor.listen(porta, host, () => {
  const endereco = host.includes(':') ? `[${host}]` : host;
  console.log(`Cadastro de fundações disponível em http://${endereco}:${porta}`);
});
