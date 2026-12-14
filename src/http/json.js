const LIMITE_CORPO = 8 * 1024;

export class ErroHttp extends Error {
  constructor(status, mensagem) {
    super(mensagem);
    this.status = status;
  }
}

export async function lerJson(requisicao) {
  const tipo = requisicao.headers['content-type']?.split(';')[0].trim().toLowerCase();
  if (tipo !== 'application/json') {
    throw new ErroHttp(415, 'Envie os dados no formato JSON.');
  }

  const partes = [];
  let tamanho = 0;
  if (Number(requisicao.headers['content-length']) > LIMITE_CORPO) {
    throw new ErroHttp(413, 'O conteúdo enviado excede o limite de 8 KiB.');
  }

  for await (const parte of requisicao.iterator({ destroyOnReturn: false })) {
    tamanho += parte.length;
    if (tamanho > LIMITE_CORPO) {
      throw new ErroHttp(413, 'O conteúdo enviado excede o limite de 8 KiB.');
    }
    partes.push(parte);
  }

  let dados;
  try {
    const texto = new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(partes));
    dados = JSON.parse(texto);
  } catch {
    throw new ErroHttp(400, 'O conteúdo enviado não é um JSON válido.');
  }

  if (dados === null || typeof dados !== 'object' || Array.isArray(dados)) {
    throw new ErroHttp(400, 'Envie os dados da fundação em um objeto JSON.');
  }
  return dados;
}

export function responderJson(resposta, status, dados) {
  resposta.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  resposta.end(JSON.stringify(dados));
}
