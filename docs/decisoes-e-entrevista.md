# Decisões, arquitetura e roteiro de entrevista

## Como apresentar o projeto

> O projeto cadastra fundações de apoio e consulta os registros por CNPJ. Fiz a interface em HTML, CSS e JavaScript e o backend em Node.js. Separei as regras de cadastro, o tratamento HTTP e as operações do SQLite. O CNPJ é validado e normalizado antes da gravação. Uma restrição no banco garante que cada CNPJ pertença a um único cadastro.

## Como a página obtém os dados

A primeira visita carrega o HTML, o CSS e o JavaScript. Ao clicar em **Buscar**, o JavaScript envia uma requisição HTTP com `fetch` para `/api/fundacoes?cnpj=12ABC34501DE35`. O servidor consulta o banco e devolve JSON. JSON é texto estruturado em campos, como `nome` e `instituicao`. O JavaScript usa esses valores para preencher o painel de resultado na página que já está aberta. Quando o servidor responde `404`, a página mostra **Fundação não encontrada**.

Em um formulário renderizado no servidor, a submissão normalmente leva o navegador a carregar outra resposta HTML. O servidor reúne os dados e o modelo da página, preenche o HTML e o entrega pronto para o navegador exibir. Essa abordagem é suficiente quando as interações podem acontecer entre carregamentos de página. A API JSON se encaixa neste projeto porque cadastro, consulta e edição compartilham a mesma tela, com retorno logo abaixo da operação correspondente.

## Como o CNPJ é tratado

- **Formato.** O CNPJ tem 14 posições. No formato alfanumérico, as primeiras 12 podem conter letras e números. As duas últimas são dígitos numéricos. `12.ABC.345/01DE-35` é o exemplo do manual da Receita Federal. Os CNPJs numéricos também são aceitos. [Manual de cálculo dos dígitos verificadores](https://www.gov.br/receitafederal/pt-br/centrais-de-conteudo/publicacoes/documentos-tecnicos/cnpj/manual-dv-cnpj.pdf)
- **Normalização.** `12.ABC.345/01DE-35`, `12abc34501de35` e `12ABC34501DE35` representam o mesmo valor. O domínio aceita o formato compacto ou a máscara padrão, remove a pontuação e converte as letras para maiúsculas. O SQLite guarda `12ABC34501DE35` como `TEXT`, preservando letras e zeros iniciais.
- **Dígitos verificadores.** O domínio converte cada caractere pelo código ASCII menos 48, aplica pesos de 2 a 9 da direita para a esquerda e usa o resto da divisão por 11. Depois de calcular o primeiro dígito, inclui esse valor no cálculo do segundo. O mesmo algoritmo atende aos dois formatos porque os algarismos mantêm seu valor com a conversão. A verificação é estrutural e executada localmente. [Documentação técnica da Receita Federal](https://www.gov.br/receitafederal/pt-br/centrais-de-conteudo/publicacoes/documentos-tecnicos/cnpj)
- **Unicidade.** O SQLite aplica `UNIQUE` à coluna `cnpj` na criação e na alteração. Se duas requisições disputarem o mesmo CNPJ, a gravação que violar a restrição é rejeitada e a API retorna `409`. A tentativa de alteração que entra em conflito preserva todos os dados dos registros envolvidos.
- **Alteração.** O CNPJ pode ser corrigido no formulário. O `id` inteiro continua identificando o mesmo cadastro durante a alteração. Depois que o novo CNPJ é salvo, ele passa a ser a chave de consulta desse cadastro.

## Arquitetura

```mermaid
flowchart LR
    Navegador[HTML, CSS e JavaScript] -->|HTTP com JSON| HTTP[Servidor e controlador]
    HTTP --> Servico[Serviço de fundações]
    Servico --> Dominio[Fundação e CNPJ]
    Servico --> Repositorio[Repositório de fundações]
    Repositorio --> Banco[(SQLite)]
```

| Parte | Responsabilidade |
| --- | --- |
| `public/` | Campos, mensagens, consulta, edição e confirmação de exclusão no navegador |
| `src/http/` | Métodos e rotas, leitura de JSON, arquivos públicos e respostas HTTP |
| `src/aplicacao/` | Coordena os quatro casos de uso e recebe o repositório pelo construtor |
| `src/dominio/` | Valida os dados da fundação e encapsula a normalização e o cálculo do CNPJ |
| `src/infra/` | Cria a tabela, executa SQL parametrizado e traduz a violação de unicidade em erro da aplicação |
| `src/app.js` | Monta banco, repositório, serviço e controlador |
| `src/index.js` | Lê a configuração local e inicia o servidor |
| `test/` | Valida regras do CNPJ, contrato HTTP e comportamento do banco |

`Fundacao` concentra as regras dos campos usados nas gravações. `Cnpj` é um **objeto de valor** com um valor interno privado e uma representação canônica. `RepositorioFundacoes` implementa o padrão **Repository**, concentrando as operações de persistência. O serviço recebe o repositório por **injeção de dependência** no construtor. Os objetos do domínio ficam independentes das requisições HTTP e do SQL.

## Decisões para defender na entrevista

| Pergunta | Resposta curta |
| --- | --- |
| Por que Node.js com módulos nativos? | `node:http` fornece o servidor permitido pelo enunciado. Usar JavaScript nos dois lados reduz a quantidade de ferramentas e o npm centraliza os comandos de instalação, execução e teste. |
| Por que SQLite? | É relacional, cria o banco em um arquivo e aplica a unicidade no próprio banco. As operações deste cadastro são consultas indexadas e gravações pequenas. A conexão síncrona simplifica a implementação local. Com aumento de concorrência, vale medir o impacto no tempo de resposta e avaliar a estratégia de persistência. |
| Por que validar no servidor se o HTML também valida? | O HTML dá retorno imediato sobre o preenchimento. O servidor aplica as regras de domínio a toda requisição, inclusive quando a API é chamada diretamente. |
| Por que usar um `id` se o usuário busca pelo CNPJ? | O CNPJ é a chave de consulta e pode ser corrigido. O `id` permanece estável para identificar o registro ao salvar ou excluir, inclusive durante a troca de CNPJ. |
| Por que confiar a duplicidade ao banco? | Duas requisições podem tentar gravar o mesmo valor. Restringir a coluna protege o estado no momento da gravação. A API converte o conflito em uma mensagem que o usuário consegue resolver. |
| Como mostrar que o projeto funciona? | Cadastre o exemplo alfanumérico, consulte com letras minúsculas, tente cadastrar a mesma sequência sem máscara, altere o CNPJ e exclua. Termine com uma busca pelo registro removido. |

## O que os testes demonstram

- Os testes unitários conferem um CNPJ com zeros iniciais, o exemplo alfanumérico da Receita e a rejeição de entradas inválidas.
- Os testes de integração executam o CRUD pela API, conferem os dados exibíveis na consulta, verificam a rejeição de campos inválidos e exigem a mensagem exata para um CNPJ ausente.
- Dois cadastros com grafias diferentes do mesmo CNPJ resultam em um sucesso e um conflito. A tentativa de alterar um registro para o CNPJ de outro preserva ambos.
- Um teste reabre o mesmo arquivo SQLite em outro servidor e encontra o cadastro feito antes do reinício.

Para treinar a demonstração, siga o fluxo de exemplo no [guia de execução local](../README.md).
