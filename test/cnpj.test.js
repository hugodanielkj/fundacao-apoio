import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Cnpj } from '../src/dominio/cnpj.js';
import { ValidacaoError } from '../src/dominio/erros.js';

test('normaliza um CNPJ numérico com zeros à esquerda', () => {
  assert.equal(new Cnpj(' 04.252.011/0001-10 ').valor, '04252011000110');
});

test('aceita o exemplo alfanumérico oficial e normaliza letras minúsculas', () => {
  assert.equal(new Cnpj('12.abc.345/01de-35').valor, '12ABC34501DE35');
  assert.equal(new Cnpj('12ABC34501DE35').valor, '12ABC34501DE35');
});

test('rejeita CNPJs com dígitos verificadores incorretos', () => {
  for (const entrada of ['04.252.011/0001-11', '12.ABC.345/01DE-36', '00.000.000/0000-00']) {
    assert.throws(() => new Cnpj(entrada), { campo: 'cnpj' });
  }
});

test('rejeita tipo, comprimento, caracteres e pontuação fora dos formatos aceitos', () => {
  const entradas = [null, 12345678000195, '12ABC34501DE3', '12ABC34501DE3A', '12.AßC.345/01DE-35', '12*ABC34501DE35'];
  for (const entrada of entradas) {
    assert.throws(() => new Cnpj(entrada), ValidacaoError);
  }
});
