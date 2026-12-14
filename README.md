# Cadastro de fundações de apoio

Aplicação web para cadastrar fundações, consultar por CNPJ, alterar os dados e excluir registros. Usa Node.js, SQLite e JavaScript no navegador, sem frameworks e sem dependências externas.

## Executar localmente

Instale o **Node.js 24 ou superior** com npm. Execute os comandos abaixo no terminal, a partir da pasta do projeto.

```sh
npm ci
npm start
```

Abra [http://127.0.0.1:3000](http://127.0.0.1:3000). O primeiro início cria o arquivo `data/fundacoes.sqlite` e a tabela de fundações. Os dados permanecem no arquivo entre execuções. Para interromper o servidor, pressione `Ctrl+C`.

| Variável de ambiente | Valor padrão | Finalidade |
| --- | --- | --- |
| `PORT` | `3000` | Porta do servidor |
| `HOST` | `127.0.0.1` | Endereço em que o servidor escuta |
| `DB_PATH` | `data/fundacoes.sqlite` | Caminho do banco. Um caminho relativo fornecido na variável parte da pasta atual. |

## Experimentar o fluxo

1. Preencha o cadastro com o nome `Fundação Exemplo`, CNPJ `12.ABC.345/01DE-35`, e-mail `contato@example.org`, telefone `(81) 98888-1234` e instituição `Universidade Federal Exemplo`.
2. Clique em **Cadastrar fundação**. A página exibe a confirmação do cadastro.
3. Busque por `12abc34501de35` no painel de consulta. A página exibe os cinco campos da fundação.
4. Clique em **Alterar**, atualize um campo e salve. Para testar a alteração do CNPJ, use `12.345.678/0001-95` e consulte pelo novo valor.
5. Clique em **Excluir** e confirme. Uma nova busca pelo CNPJ do registro removido exibe **Fundação não encontrada**.

Para verificar a duplicidade, repita o cadastro com o mesmo CNPJ em outra grafia antes de excluí-lo. A aplicação informa que já existe uma fundação com aquele CNPJ.

## Testes automatizados

```sh
npm test
```

O `node:test` roda testes unitários do CNPJ e testes de integração com a API HTTP e o SQLite. Cada teste de integração usa um banco isolado e uma porta local temporária. O teste de persistência reabre um arquivo próprio para conferir o cadastro após reiniciar o servidor.

## API

| Método e caminho | Operação | Sucesso |
| --- | --- | --- |
| `POST /api/fundacoes` | Cadastrar | `201` com o registro |
| `GET /api/fundacoes?cnpj=12ABC34501DE35` | Consultar por CNPJ | `200` com o registro |
| `PUT /api/fundacoes/{id}` | Alterar os cinco campos do registro | `200` com o registro atualizado |
| `DELETE /api/fundacoes/{id}` | Excluir | `204` sem corpo |

O `POST` e o `PUT` recebem `application/json` com `nome`, `cnpj`, `email`, `telefone` e `instituicao` como textos. O `id` retornado no cadastro e na consulta identifica o registro nas operações de alteração e exclusão. As respostas de erro incluem `mensagem` e, quando aplicável, `campo`. A API responde com `400` para dados inválidos, `404` para um registro ausente e `409` para CNPJ duplicado.

As decisões de implementação e o roteiro de entrevista estão no [guia de decisões e arquitetura](docs/decisoes-e-entrevista.md).
