import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { criarAplicacao } from '../src/app.js';

const API = '/api/fundacoes';
const NUMERICO = '04.252.011/0001-10';
const ALFANUMERICO = '12.ABC.345/01DE-35';
const DADOS = {
  nome: 'Fundação de Pesquisa Exemplo',
  cnpj: NUMERICO,
  email: 'contato@example.org',
  telefone: '+55 (81) 98888-1234',
  instituicao: 'Universidade Federal Exemplo',
};

test('cadastro, consulta, alteração do CNPJ e exclusão pela API', async (contexto) => {
  const { cadastrar, consultar, alterar, requisitar } = await emMemoria(contexto);

  const cadastro = await cadastrar({ ...DADOS, nome: ` ${DADOS.nome} ` });
  assert.equal(cadastro.status, 201);
  const fundacao = await cadastro.json();
  assert.ok(Number.isSafeInteger(fundacao.id));
  assert.deepEqual(fundacao, { ...DADOS, id: fundacao.id, cnpj: '04252011000110' });

  const consulta = await consultar(NUMERICO);
  assert.equal(consulta.status, 200);
  assert.deepEqual(await consulta.json(), fundacao);

  const alteracao = await alterar(fundacao.id, {
    ...DADOS, cnpj: ALFANUMERICO, instituicao: 'Instituto Federal Exemplo',
  });
  assert.equal(alteracao.status, 200);
  const atualizada = await alteracao.json();
  assert.deepEqual(atualizada, {
    ...fundacao, cnpj: '12ABC34501DE35', instituicao: 'Instituto Federal Exemplo',
  });

  await verificarAusencia(await consultar(NUMERICO));
  const novaConsulta = await consultar('12abc34501de35');
  assert.equal(novaConsulta.status, 200);
  assert.deepEqual(await novaConsulta.json(), atualizada);

  const exclusao = await requisitar(`${API}/${fundacao.id}`, { method: 'DELETE' });
  assert.equal(exclusao.status, 204);
  assert.equal(await exclusao.text(), '');
  await verificarAusencia(await consultar(ALFANUMERICO));
  await verificarAusencia(await requisitar(`${API}/${fundacao.id}`, { method: 'DELETE' }));
});

test('duas requisições para o mesmo CNPJ cadastram somente uma fundação', async (contexto) => {
  const { cadastrar, consultar } = await emMemoria(contexto);
  const respostas = await Promise.all([
    cadastrar({ ...DADOS, cnpj: ALFANUMERICO }),
    cadastrar({ ...DADOS, cnpj: '12abc34501de35', nome: 'Outra fundação' }),
  ]);

  assert.deepEqual(respostas.map((resposta) => resposta.status).sort(), [201, 409]);
  const fundacao = await respostas.find((resposta) => resposta.status === 201).json();
  await verificarDuplicidade(respostas.find((resposta) => resposta.status === 409));
  assert.deepEqual(await (await consultar(ALFANUMERICO)).json(), fundacao);
});

test('alteração para um CNPJ ocupado preserva ambos os registros', async (contexto) => {
  const { cadastrar, consultar, alterar } = await emMemoria(contexto);
  const primeira = await (await cadastrar(DADOS)).json();
  const segunda = await (await cadastrar({ ...DADOS, cnpj: ALFANUMERICO, nome: 'Outra fundação' })).json();

  const conflito = await alterar(primeira.id, { ...DADOS, cnpj: ALFANUMERICO, nome: 'Novo nome' });
  await verificarDuplicidade(conflito);
  assert.deepEqual(await (await consultar(NUMERICO)).json(), primeira);
  assert.deepEqual(await (await consultar(ALFANUMERICO)).json(), segunda);

  const alteracao = await alterar(primeira.id, { ...DADOS, nome: 'Novo nome' });
  assert.equal(alteracao.status, 200);
  assert.equal((await alteracao.json()).nome, 'Novo nome');
});

test('CNPJ válido ausente e alteração de um ID inexistente retornam 404', async (contexto) => {
  const { consultar, alterar } = await emMemoria(contexto);
  await verificarAusencia(await consultar(NUMERICO));
  await verificarAusencia(await alterar(999, DADOS));
});

test('API valida campos obrigatórios e rejeita e-mail, telefone e CNPJ inválidos', async (contexto) => {
  const { cadastrar, consultar } = await emMemoria(contexto);
  const valoresInvalidos = { nome: '  ', cnpj: '04252011000111', email: 'sem-arroba', telefone: '123', instituicao: '' };
  for (const [campo, valor] of Object.entries(valoresInvalidos)) {
    const resposta = await cadastrar({ ...DADOS, [campo]: valor });
    assert.equal(resposta.status, 400);
    assert.equal((await resposta.json()).campo, campo);
  }

  const consultaInvalida = await consultar('123');
  assert.equal(consultaInvalida.status, 400);
  assert.equal((await consultaInvalida.json()).campo, 'cnpj');
  await verificarAusencia(await consultar(NUMERICO));
});

test('API rejeita JSON malformado, tipo incorreto e corpo acima do limite', async (contexto) => {
  const { requisitar } = await emMemoria(contexto);
  const cabecalhoJson = { 'Content-Type': 'application/json' };
  const tipoIncorreto = await requisitar(API, { method: 'POST', body: 'texto' });
  assert.equal(tipoIncorreto.status, 415);

  for (const body of ['{', 'null', '[]', '"texto"']) {
    const resposta = await requisitar(API, { method: 'POST', headers: cabecalhoJson, body });
    assert.equal(resposta.status, 400);
  }

  const grande = await requisitar(API, {
    method: 'POST', headers: cabecalhoJson, body: JSON.stringify({ texto: 'x'.repeat(8192) }),
  });
  assert.equal(grande.status, 413);

  const fluxo = new ReadableStream({
    start(controle) {
      controle.enqueue(Buffer.alloc(4096));
      controle.enqueue(Buffer.alloc(4097));
      controle.close();
    },
  });
  const fluxoGrande = await requisitar(API, {
    method: 'POST', headers: cabecalhoJson, duplex: 'half', body: fluxo,
  });
  assert.equal(fluxoGrande.status, 413);
});

test('servidor entrega a interface e seus arquivos públicos', async (contexto) => {
  const { requisitar } = await emMemoria(contexto);
  const pagina = await requisitar('/');
  assert.equal(pagina.status, 200);
  assert.match(pagina.headers.get('content-type'), /^text\/html/);
  assert.match(await pagina.text(), /Cadastro de fundações/);

  assert.match((await requisitar('/estilos.css')).headers.get('content-type'), /^text\/css/);
  assert.match((await requisitar('/app.js')).headers.get('content-type'), /^text\/javascript/);
  assert.equal((await requisitar('/package.json')).status, 404);
});

test('cadastro é recuperado no SQLite após reiniciar o servidor', async (contexto) => {
  const pasta = await mkdtemp(join(tmpdir(), 'fundacoes-teste-'));
  contexto.after(() => rm(pasta, { recursive: true, force: true }));
  const caminho = join(pasta, 'fundacoes.sqlite');

  const primeiro = await iniciar(caminho);
  let fundacao;
  try {
    const cadastro = await primeiro.cadastrar(DADOS);
    assert.equal(cadastro.status, 201);
    fundacao = await cadastro.json();
  } finally {
    await primeiro.fechar();
  }

  const segundo = await iniciar(caminho);
  try {
    const consulta = await segundo.consultar(NUMERICO);
    assert.equal(consulta.status, 200);
    assert.deepEqual(await consulta.json(), fundacao);
  } finally {
    await segundo.fechar();
  }
});

async function verificarAusencia(resposta) {
  assert.equal(resposta.status, 404);
  assert.deepEqual(await resposta.json(), { mensagem: 'Fundação não encontrada' });
}

async function verificarDuplicidade(resposta) {
  assert.equal(resposta.status, 409);
  assert.deepEqual(await resposta.json(), {
    mensagem: 'Já existe uma fundação cadastrada com este CNPJ.', campo: 'cnpj',
  });
}

async function emMemoria(contexto) {
  const aplicacao = await iniciar(':memory:');
  contexto.after(aplicacao.fechar);
  return aplicacao;
}

async function iniciar(caminhoBanco) {
  const servidor = criarAplicacao(caminhoBanco).listen(0, '127.0.0.1');
  await once(servidor, 'listening');
  const endereco = `http://127.0.0.1:${servidor.address().port}`;

  function requisitar(caminho, opcoes) {
    return fetch(endereco + caminho, opcoes);
  }

  function enviar(caminho, method, dados) {
    return requisitar(caminho, {
      method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(dados),
    });
  }

  return {
    requisitar,
    cadastrar: (dados) => enviar(API, 'POST', dados),
    consultar: (cnpj) => requisitar(`${API}?${new URLSearchParams({ cnpj })}`),
    alterar: (id, dados) => enviar(`${API}/${id}`, 'PUT', dados),
    fechar: () => new Promise((resolve, reject) => {
      servidor.close((erro) => erro ? reject(erro) : resolve());
    }),
  };
}
