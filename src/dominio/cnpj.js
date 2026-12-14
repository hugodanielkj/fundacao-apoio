import { ValidacaoError } from './erros.js';

const SEM_MASCARA = /^[a-z0-9]{12}[0-9]{2}$/i;
const COM_MASCARA = /^[a-z0-9]{2}\.[a-z0-9]{3}\.[a-z0-9]{3}\/[a-z0-9]{4}-[0-9]{2}$/i;

export class Cnpj {
  #valor;

  constructor(entrada) {
    const texto = typeof entrada === 'string' ? entrada.trim() : '';
    if (!SEM_MASCARA.test(texto) && !COM_MASCARA.test(texto)) {
      throw new ValidacaoError('cnpj', 'Informe um CNPJ válido com 14 caracteres.');
    }

    const valor = texto.replace(/[.\/-]/g, '').toUpperCase();
    if (/^(\d)\1{13}$/.test(valor)) {
      throw new ValidacaoError('cnpj', 'Informe um CNPJ válido.');
    }

    const base = valor.slice(0, 12);
    const primeiroDigito = Cnpj.#calcularDigito(base);
    const segundoDigito = Cnpj.#calcularDigito(base + primeiroDigito);
    if (valor !== `${base}${primeiroDigito}${segundoDigito}`) {
      throw new ValidacaoError('cnpj', 'Os dígitos verificadores do CNPJ são inválidos.');
    }

    this.#valor = valor;
  }

  get valor() {
    return this.#valor;
  }

  static #calcularDigito(base) {
    let soma = 0;
    let peso = 2;
    for (let indice = base.length - 1; indice >= 0; indice -= 1) {
      // Os algarismos mantêm seu valor e A–Z passam a valer de 17 a 42.
      soma += (base.charCodeAt(indice) - 48) * peso;
      peso = peso === 9 ? 2 : peso + 1;
    }

    const resto = soma % 11;
    return resto < 2 ? 0 : 11 - resto;
  }
}
