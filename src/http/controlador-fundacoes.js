import { lerJson, responderJson } from './json.js';

const ROTA = '/api/fundacoes';
const ROTA_REGISTRO = /^\/api\/fundacoes\/([1-9][0-9]*)$/;

export class ControladorFundacoes {
  #servico;

  constructor(servico) {
    this.#servico = servico;
  }

  async atender(requisicao, resposta, url) {
    const metodo = requisicao.method;
    if (url.pathname === ROTA) {
      if (metodo === 'GET') {
        const fundacao = this.#servico.consultar(url.searchParams.get('cnpj'));
        responderJson(resposta, 200, fundacao);
      } else if (metodo === 'POST') {
        const fundacao = this.#servico.cadastrar(await lerJson(requisicao));
        responderJson(resposta, 201, fundacao);
      } else {
        responderMetodoNaoPermitido(resposta, 'GET, POST');
      }
      return;
    }

    const correspondencia = url.pathname.match(ROTA_REGISTRO);
    const id = Number(correspondencia?.[1]);
    if (!Number.isSafeInteger(id)) {
      responderJson(resposta, 404, { mensagem: 'Rota não encontrada.' });
      return;
    }

    if (metodo === 'PUT') {
      const fundacao = this.#servico.alterar(id, await lerJson(requisicao));
      responderJson(resposta, 200, fundacao);
    } else if (metodo === 'DELETE') {
      this.#servico.excluir(id);
      resposta.writeHead(204);
      resposta.end();
    } else {
      responderMetodoNaoPermitido(resposta, 'PUT, DELETE');
    }
  }
}

function responderMetodoNaoPermitido(resposta, metodos) {
  resposta.setHeader('Allow', metodos);
  responderJson(resposta, 405, { mensagem: 'Método não permitido.' });
}
