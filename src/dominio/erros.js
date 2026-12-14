export class ValidacaoError extends Error {
  constructor(campo, mensagem) {
    super(mensagem);
    this.campo = campo;
  }
}

export class CnpjDuplicadoError extends Error {
  constructor() {
    super('Já existe uma fundação cadastrada com este CNPJ.');
  }
}

export class FundacaoNaoEncontradaError extends Error {
  constructor() {
    super('Fundação não encontrada');
  }
}
