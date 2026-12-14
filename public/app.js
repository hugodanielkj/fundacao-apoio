const API = '/api/fundacoes';

const formulario = document.querySelector('#formulario');
const consulta = document.querySelector('#consulta');
const campoConsulta = document.querySelector('#cnpj-consulta');
const mensagemFormulario = document.querySelector('#mensagem-formulario');
const mensagemConsulta = document.querySelector('#mensagem-consulta');
const tituloFormulario = document.querySelector('#titulo-formulario');
const botaoSalvar = document.querySelector('#salvar');
const botaoCancelar = document.querySelector('#cancelar-edicao');
const resultado = document.querySelector('#resultado');
const nomeResultado = document.querySelector('#resultado-nome');
const confirmacao = document.querySelector('#confirmacao');
const textoConfirmacao = document.querySelector('#texto-confirmacao');
const botoes = document.querySelectorAll('main button');
const campos = document.querySelectorAll('main input');

let editandoId = null;
let fundacaoConsultada = null;
let ocupado = false;

formulario.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  const id = editandoId;
  const dados = Object.fromEntries(new FormData(formulario));
  const erro = await executar(mensagemFormulario, async () => {
    const fundacao = id === null
      ? await requisitar(API, 'POST', dados)
      : await requisitar(`${API}/${id}`, 'PUT', dados);

    if (fundacaoConsultada?.id === fundacao.id) {
      campoConsulta.value = formatarCnpj(fundacao.cnpj);
      mostrarResultado(fundacao);
    }
    encerrarEdicao();
    mostrarMensagem(
      mensagemFormulario,
      id === null ? 'Fundação cadastrada com sucesso!' : 'Fundação alterada com sucesso!',
    );
  });

  if (erro?.campo) {
    formulario.elements.namedItem(erro.campo)?.focus();
  }
});

consulta.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  const erro = await executar(mensagemConsulta, async () => {
    mostrarResultado(null);
    const parametros = new URLSearchParams({ cnpj: campoConsulta.value });
    const fundacao = await requisitar(`${API}?${parametros}`);
    campoConsulta.value = formatarCnpj(fundacao.cnpj);
    mostrarResultado(fundacao);
    nomeResultado.focus();
  });

  if (erro?.campo === 'cnpj') {
    campoConsulta.focus();
  }
});

document.querySelector('#alterar').addEventListener('click', () => {
  const { id, nome, cnpj, email, telefone, instituicao } = fundacaoConsultada;
  editandoId = id;
  formulario.elements.nome.value = nome;
  formulario.elements.cnpj.value = formatarCnpj(cnpj);
  formulario.elements.email.value = email;
  formulario.elements.telefone.value = telefone;
  formulario.elements.instituicao.value = instituicao;
  tituloFormulario.textContent = 'Alterar fundação';
  botaoSalvar.textContent = 'Salvar alterações';
  botaoCancelar.hidden = false;
  mostrarMensagem(mensagemFormulario);
  formulario.elements.nome.focus();
});

botaoCancelar.addEventListener('click', () => {
  encerrarEdicao();
  mostrarMensagem(mensagemFormulario);
  formulario.elements.nome.focus();
});

document.querySelector('#excluir').addEventListener('click', () => {
  textoConfirmacao.textContent = `O cadastro de ${fundacaoConsultada.nome} será removido permanentemente.`;
  confirmacao.showModal();
});

confirmacao.querySelector('form').addEventListener('submit', async (evento) => {
  if (evento.submitter?.value !== 'excluir') {
    return;
  }

  evento.preventDefault();
  const { id } = fundacaoConsultada;
  confirmacao.close();
  const erro = await executar(mensagemConsulta, async () => {
    await requisitar(`${API}/${id}`, 'DELETE');
    mostrarMensagem(mensagemConsulta, 'Fundação excluída com sucesso!');
  });

  if (!erro || erro.status === 404) {
    if (editandoId === id) {
      encerrarEdicao();
      mostrarMensagem(mensagemFormulario);
    }
    mostrarResultado(null);
    campoConsulta.focus();
  }
});

function encerrarEdicao() {
  editandoId = null;
  formulario.reset();
  tituloFormulario.textContent = 'Nova fundação';
  botaoSalvar.textContent = 'Cadastrar fundação';
  botaoCancelar.hidden = true;
}

function mostrarResultado(fundacao) {
  fundacaoConsultada = fundacao;
  resultado.hidden = fundacao === null;
  if (fundacao) {
    nomeResultado.textContent = fundacao.nome;
    document.querySelector('#resultado-cnpj').textContent = formatarCnpj(fundacao.cnpj);
    document.querySelector('#resultado-instituicao').textContent = fundacao.instituicao;
    document.querySelector('#resultado-email').textContent = fundacao.email;
    document.querySelector('#resultado-telefone').textContent = fundacao.telefone;
  }
}

function formatarCnpj(cnpj) {
  return `${cnpj.slice(0, 2)}.${cnpj.slice(2, 5)}.${cnpj.slice(5, 8)}/${cnpj.slice(8, 12)}-${cnpj.slice(12)}`;
}

function mostrarMensagem(elemento, texto = '', tipo = 'sucesso') {
  elemento.dataset.tipo = tipo;
  elemento.textContent = texto;
}

async function executar(mensagem, operacao) {
  if (ocupado) {
    return;
  }

  definirOcupacao(true);
  mostrarMensagem(mensagem);
  try {
    await operacao();
  } catch (erro) {
    mostrarMensagem(mensagem, erro.message, 'erro');
    return erro;
  } finally {
    definirOcupacao(false);
  }
}

function definirOcupacao(estado) {
  ocupado = estado;
  botoes.forEach((botao) => { botao.disabled = estado; });
  campos.forEach((campo) => { campo.readOnly = estado; });
}

async function requisitar(url, metodo = 'GET', dados) {
  const opcoes = { method: metodo };
  if (dados) {
    opcoes.headers = { 'Content-Type': 'application/json' };
    opcoes.body = JSON.stringify(dados);
  }

  let resposta;
  try {
    resposta = await fetch(url, opcoes);
  } catch {
    throw new Error('Não foi possível conectar ao servidor. Tente novamente.');
  }

  if (resposta.status === 204) {
    return;
  }
  const conteudo = await resposta.json().catch(() => null);
  if (!resposta.ok || !conteudo) {
    const erro = new Error(conteudo?.mensagem ?? 'Não foi possível concluir a operação.');
    erro.status = resposta.status;
    erro.campo = conteudo?.campo;
    throw erro;
  }
  return conteudo;
}
