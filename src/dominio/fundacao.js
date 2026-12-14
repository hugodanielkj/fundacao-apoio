import { Cnpj } from './cnpj.js';
import { ValidacaoError } from './erros.js';

export class Fundacao {
  constructor(dados) {
    this.nome = textoObrigatorio(dados.nome, 'nome', 'o nome da fundação', 150);
    this.cnpj = new Cnpj(dados.cnpj).valor;
    this.email = textoObrigatorio(dados.email, 'email', 'o e-mail', 254);
    this.telefone = textoObrigatorio(dados.telefone, 'telefone', 'o telefone', 30);
    this.instituicao = textoObrigatorio(dados.instituicao, 'instituicao', 'a instituição apoiada', 150);

    if (!/^[^\s@<>]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(this.email)) {
      throw new ValidacaoError('email', 'Informe um e-mail válido.');
    }

    const quantidadeDigitos = this.telefone.replace(/\D/g, '').length;
    if (!/^\+?[0-9(). -]+$/.test(this.telefone) || quantidadeDigitos < 8 || quantidadeDigitos > 15) {
      throw new ValidacaoError('telefone', 'Informe um telefone com 8 a 15 dígitos, incluindo o DDD quando aplicável.');
    }

    Object.freeze(this);
  }
}

function textoObrigatorio(entrada, campo, rotulo, limite) {
  const valor = typeof entrada === 'string' ? entrada.trim() : '';
  if (!valor) {
    throw new ValidacaoError(campo, `Informe ${rotulo}.`);
  }
  if (valor.length > limite) {
    throw new ValidacaoError(campo, `Use até ${limite} caracteres neste campo.`);
  }
  if (/[\u0000-\u001f\u007f]/.test(valor)) {
    throw new ValidacaoError(campo, 'Remova quebras de linha e caracteres de controle deste campo.');
  }
  return valor;
}
