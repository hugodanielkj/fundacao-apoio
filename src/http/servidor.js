import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import {
  CnpjDuplicadoError,
  FundacaoNaoEncontradaError,
  ValidacaoError,
} from '../dominio/erros.js';
import { ErroHttp, responderJson } from './json.js';

const ARQUIVOS_PUBLICOS = new Map([
  ['/', carregarArquivo('index.html', 'text/html; charset=utf-8')],
  ['/estilos.css', carregarArquivo('estilos.css', 'text/css; charset=utf-8')],
  ['/app.js', carregarArquivo('app.js', 'text/javascript; charset=utf-8')],
]);

export function criarServidor(controlador) {
  return createServer(async (requisicao, resposta) => {
    resposta.setHeader('Cache-Control', 'no-store');
    resposta.setHeader('X-Content-Type-Options', 'nosniff');
    resposta.setHeader('Referrer-Policy', 'no-referrer');
    resposta.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
    );

    try {
      const url = new URL(requisicao.url, 'http://localhost');
      if (url.pathname.startsWith('/api/')) {
        await controlador.atender(requisicao, resposta, url);
        return;
      }

      const arquivo = ARQUIVOS_PUBLICOS.get(url.pathname);
      if (!arquivo) {
        responderJson(resposta, 404, { mensagem: 'Página não encontrada.' });
        return;
      }

      if (requisicao.method !== 'GET' && requisicao.method !== 'HEAD') {
        resposta.setHeader('Allow', 'GET, HEAD');
        responderJson(resposta, 405, { mensagem: 'Método não permitido.' });
        return;
      }

      resposta.writeHead(200, {
        'Content-Type': arquivo.tipo,
        'Content-Length': arquivo.conteudo.length,
      });
      resposta.end(requisicao.method === 'HEAD' ? undefined : arquivo.conteudo);
    } catch (erro) {
      requisicao.resume();
      if (!resposta.destroyed) {
        responderErro(resposta, erro);
      }
    }
  });
}

function carregarArquivo(nome, tipo) {
  const conteudo = readFileSync(new URL(`../../public/${nome}`, import.meta.url));
  return { conteudo, tipo };
}

function responderErro(resposta, erro) {
  const mensagem = erro.message;
  if (erro instanceof ValidacaoError) {
    responderJson(resposta, 400, { mensagem, campo: erro.campo });
  } else if (erro instanceof FundacaoNaoEncontradaError) {
    responderJson(resposta, 404, { mensagem });
  } else if (erro instanceof CnpjDuplicadoError) {
    responderJson(resposta, 409, { mensagem, campo: 'cnpj' });
  } else if (erro instanceof ErroHttp) {
    responderJson(resposta, erro.status, { mensagem });
  } else {
    console.error(erro);
    responderJson(resposta, 500, { mensagem: 'Não foi possível concluir a operação.' });
  }
}
