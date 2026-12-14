import { CnpjDuplicadoError } from '../dominio/erros.js';

const SQLITE_CONSTRAINT_UNIQUE = 2067;

export class RepositorioFundacoes {
  #inserir;
  #buscarPorCnpj;
  #atualizar;
  #excluir;

  constructor(banco) {
    banco.exec(`
      PRAGMA busy_timeout = 5000;

      CREATE TABLE IF NOT EXISTS fundacoes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nome TEXT NOT NULL,
        cnpj TEXT NOT NULL UNIQUE,
        email TEXT NOT NULL,
        telefone TEXT NOT NULL,
        instituicao TEXT NOT NULL
      ) STRICT;
    `);

    this.#inserir = banco.prepare(`
      INSERT INTO fundacoes (nome, cnpj, email, telefone, instituicao)
      VALUES (?, ?, ?, ?, ?)
      RETURNING id, nome, cnpj, email, telefone, instituicao
    `);
    this.#buscarPorCnpj = banco.prepare(`
      SELECT id, nome, cnpj, email, telefone, instituicao
      FROM fundacoes WHERE cnpj = ?
    `);
    this.#atualizar = banco.prepare(`
      UPDATE fundacoes SET nome = ?, cnpj = ?, email = ?, telefone = ?, instituicao = ?
      WHERE id = ?
      RETURNING id, nome, cnpj, email, telefone, instituicao
    `);
    this.#excluir = banco.prepare('DELETE FROM fundacoes WHERE id = ?');
  }

  inserir({ nome, cnpj, email, telefone, instituicao }) {
    return gravar(this.#inserir, nome, cnpj, email, telefone, instituicao);
  }

  buscarPorCnpj(cnpj) {
    return this.#buscarPorCnpj.get(cnpj);
  }

  atualizar(id, { nome, cnpj, email, telefone, instituicao }) {
    return gravar(this.#atualizar, nome, cnpj, email, telefone, instituicao, id);
  }

  excluir(id) {
    return this.#excluir.run(id).changes === 1;
  }
}

function gravar(comando, ...parametros) {
  try {
    return comando.get(...parametros);
  } catch (erro) {
    if (erro.code === 'ERR_SQLITE_ERROR' && erro.errcode === SQLITE_CONSTRAINT_UNIQUE) {
      throw new CnpjDuplicadoError();
    }
    throw erro;
  }
}
