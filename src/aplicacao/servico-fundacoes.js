import { Cnpj } from '../dominio/cnpj.js';
import { Fundacao } from '../dominio/fundacao.js';
import { FundacaoNaoEncontradaError } from '../dominio/erros.js';

export class ServicoFundacoes {
  #repositorio;

  constructor(repositorio) {
    this.#repositorio = repositorio;
  }

  cadastrar(dados) {
    return this.#repositorio.inserir(new Fundacao(dados));
  }

  consultar(entrada) {
    const cnpj = new Cnpj(entrada);
    const fundacao = this.#repositorio.buscarPorCnpj(cnpj.valor);
    if (!fundacao) {
      throw new FundacaoNaoEncontradaError();
    }
    return fundacao;
  }

  alterar(id, dados) {
    const fundacao = this.#repositorio.atualizar(id, new Fundacao(dados));
    if (!fundacao) {
      throw new FundacaoNaoEncontradaError();
    }
    return fundacao;
  }

  excluir(id) {
    if (!this.#repositorio.excluir(id)) {
      throw new FundacaoNaoEncontradaError();
    }
  }
}
