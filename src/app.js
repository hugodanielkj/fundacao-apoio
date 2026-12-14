import { DatabaseSync } from 'node:sqlite';
import { ServicoFundacoes } from './aplicacao/servico-fundacoes.js';
import { ControladorFundacoes } from './http/controlador-fundacoes.js';
import { criarServidor } from './http/servidor.js';
import { RepositorioFundacoes } from './infra/repositorio-fundacoes.js';

export function criarAplicacao(caminhoBanco) {
  const banco = new DatabaseSync(caminhoBanco);
  try {
    const repositorio = new RepositorioFundacoes(banco);
    const servico = new ServicoFundacoes(repositorio);
    const servidor = criarServidor(new ControladorFundacoes(servico));
    servidor.once('close', () => banco.close());
    return servidor;
  } catch (erro) {
    banco.close();
    throw erro;
  }
}
