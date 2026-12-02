# Estoque e clientes

**Integrantes:** Leonardo Bezerra
## Sobre o projeto

Criei uma aplicação de terminal para organizar categorias e produtos, controlar o estoque, cadastrar clientes e registrar vendas. Ao concluir uma venda, o sistema confere e atualiza a quantidade disponível.

## Tecnologias

Usei JavaScript com Node.js e `prompt-sync`, MySQL como banco relacional e MongoDB como banco não relacional.

## Dados e conexão entre os bancos

No MySQL guardei categorias, produtos, vendas e itens de venda, que se relacionam por chaves. No MongoDB guardei os clientes como documentos. Essa divisão combina com o formato dos dados: estoque e vendas têm relações entre si; os dados de cada cliente ficam juntos em um documento.

Ao registrar uma venda, gravo em `vendas.cliente_mongo_id` o `_id` do cliente no MongoDB. Na consulta, junto a venda aos produtos no MySQL e uso esse ID para buscar o cliente no MongoDB. Assim, mostro os dados da venda e do cliente na mesma operação.

## Como executar

Precisamos ter Node.js, MySQL e MongoDB instalados e ativos.

1. Executamos `sql/schema.sql` no MySQL.
2. Executamos `mongo/init.js` no `mongosh`.
3. Copiamos `.env.example` para `.env` e configuramos o acesso ao MySQL.
4. No terminal, dentro da pasta do projeto, executamos:

   ```sh
   npm install
   npm start
   ```

## Modelo ER

O modelo das tabelas relacionais está em [modelo-er.md](modelo-er.md).
