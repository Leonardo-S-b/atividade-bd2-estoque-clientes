const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const { MongoClient, ObjectId } = require('mongodb');
const prompt = require('prompt-sync')({ sigint: true });

// Carrega variáveis do .env sem adicionar outra dependência ao projeto.
function carregarEnv() {
  const arquivo = path.join(__dirname, '..', '.env');
  if (!fs.existsSync(arquivo)) return;
  for (const linha of fs.readFileSync(arquivo, 'utf8').split(/\r?\n/)) {
    const limpa = linha.trim();
    if (!limpa || limpa.startsWith('#')) continue;
    const posicao = limpa.indexOf('=');
    if (posicao < 0) continue;
    const chave = limpa.slice(0, posicao).trim();
    const valor = limpa.slice(posicao + 1).trim();
    if (process.env[chave] === undefined) process.env[chave] = valor;
  }
}

carregarEnv();
const perguntar = (texto) => prompt(texto).trim();
const numero = (texto) => Number(perguntar(texto));
const dinheiro = (valor) => `R$ ${Number(valor).toFixed(2)}`;
const pausa = () => perguntar('\nPressione Enter para continuar...');

async function iniciar() {
  const sql = await mysql.createConnection({
    host: process.env.MYSQL_HOST || 'localhost',
    port: Number(process.env.MYSQL_PORT || 3306),
    user: process.env.MYSQL_USER || 'root',
    password: process.env.MYSQL_PASSWORD || '',
    database: process.env.MYSQL_DATABASE || 'bd2_estoque'
  });
  const mongoClient = new MongoClient(process.env.MONGO_URI || 'mongodb://localhost:27017');
  await mongoClient.connect();
  const mongo = mongoClient.db(process.env.MONGO_DATABASE || 'bd2_estoque');
  const clientes = mongo.collection('clientes');

  async function listarCategorias() {
    const [linhas] = await sql.execute('SELECT id, nome FROM categorias ORDER BY nome');
    linhas.forEach((linha) => console.log(`${linha.id} - ${linha.nome}`));
    return linhas;
  }

  async function listarProdutos() {
    const [linhas] = await sql.execute(
      `SELECT p.id, p.nome, p.preco, p.estoque, c.nome AS categoria
       FROM produtos p JOIN categorias c ON c.id = p.categoria_id
       ORDER BY p.id`
    );
    if (!linhas.length) console.log('Nenhum produto cadastrado.');
    linhas.forEach((p) => console.log(`${p.id} - ${p.nome} | ${p.categoria} | ${dinheiro(p.preco)} | estoque: ${p.estoque}`));
    return linhas;
  }

  async function menuCategorias() {
    console.log('\nCATEGORIAS: 1 listar | 2 cadastrar | 3 alterar | 4 excluir | 0 voltar');
    const opcao = perguntar('Opção: ');
    if (opcao === '1') await listarCategorias();
    if (opcao === '2') {
      const nome = perguntar('Nome: ');
      await sql.execute('INSERT INTO categorias (nome) VALUES (?)', [nome]);
      console.log('Categoria cadastrada.');
    }
    if (opcao === '3') {
      const id = numero('ID da categoria: ');
      const nome = perguntar('Novo nome: ');
      const [r] = await sql.execute('UPDATE categorias SET nome = ? WHERE id = ?', [nome, id]);
      console.log(r.affectedRows ? 'Categoria alterada.' : 'Categoria não encontrada.');
    }
    if (opcao === '4') {
      const id = numero('ID da categoria: ');
      const [r] = await sql.execute('DELETE FROM categorias WHERE id = ?', [id]);
      console.log(r.affectedRows ? 'Categoria excluída.' : 'Categoria não encontrada. Se tiver produtos, não pode ser excluída.');
    }
  }

  async function menuProdutos() {
    console.log('\nPRODUTOS: 1 listar | 2 cadastrar | 3 alterar | 4 excluir | 0 voltar');
    const opcao = perguntar('Opção: ');
    if (opcao === '1') await listarProdutos();
    if (opcao === '2') {
      const nome = perguntar('Nome: ');
      const preco = numero('Preço: ');
      const estoque = numero('Quantidade em estoque: ');
      console.log('Categorias:');
      await listarCategorias();
      const categoria = numero('ID da categoria: ');
      await sql.execute('INSERT INTO produtos (nome, preco, estoque, categoria_id) VALUES (?, ?, ?, ?)', [nome, preco, estoque, categoria]);
      console.log('Produto cadastrado.');
    }
    if (opcao === '3') {
      const id = numero('ID do produto: ');
      const nome = perguntar('Novo nome: ');
      const preco = numero('Novo preço: ');
      const estoque = numero('Novo estoque: ');
      await listarCategorias();
      const categoria = numero('ID da categoria: ');
      const [r] = await sql.execute('UPDATE produtos SET nome = ?, preco = ?, estoque = ?, categoria_id = ? WHERE id = ?', [nome, preco, estoque, categoria, id]);
      console.log(r.affectedRows ? 'Produto alterado.' : 'Produto não encontrado.');
    }
    if (opcao === '4') {
      const id = numero('ID do produto: ');
      const [r] = await sql.execute('DELETE FROM produtos WHERE id = ?', [id]);
      console.log(r.affectedRows ? 'Produto excluído.' : 'Produto não encontrado. Produtos vendidos não podem ser excluídos.');
    }
  }

  async function menuClientes() {
    console.log('\nCLIENTES: 1 listar | 2 cadastrar | 3 alterar | 4 excluir | 0 voltar');
    const opcao = perguntar('Opção: ');
    if (opcao === '1') {
      const lista = await clientes.find().sort({ nome: 1 }).toArray();
      if (!lista.length) console.log('Nenhum cliente cadastrado.');
      lista.forEach((c) => console.log(`${c._id} - ${c.nome} | ${c.email} | ${c.telefone}`));
    }
    if (opcao === '2') {
      const cliente = { nome: perguntar('Nome: '), email: perguntar('Email: '), telefone: perguntar('Telefone (DDD + números): ') };
      await clientes.insertOne(cliente);
      console.log(`Cliente cadastrado. ID: ${cliente._id}`);
    }
    if (opcao === '3') {
      const id = perguntar('ID do cliente: ');
      if (!ObjectId.isValid(id)) return console.log('ID inválido.');
      const alteracoes = { nome: perguntar('Novo nome: '), email: perguntar('Novo email: '), telefone: perguntar('Novo telefone (DDD + números): ') };
      const r = await clientes.updateOne({ _id: new ObjectId(id) }, { $set: alteracoes });
      console.log(r.matchedCount ? 'Cliente alterado.' : 'Cliente não encontrado.');
    }
    if (opcao === '4') {
      const id = perguntar('ID do cliente: ');
      if (!ObjectId.isValid(id)) return console.log('ID inválido.');
      const r = await clientes.deleteOne({ _id: new ObjectId(id) });
      console.log(r.deletedCount ? 'Cliente excluído.' : 'Cliente não encontrado.');
    }
  }

  async function registrarVenda() {
    const idCliente = perguntar('ID do cliente (MongoDB): ');
    if (!ObjectId.isValid(idCliente)) return console.log('ID inválido.');
    const cliente = await clientes.findOne({ _id: new ObjectId(idCliente) });
    if (!cliente) return console.log('Cliente não encontrado no MongoDB.');
    await listarProdutos();
    const idProduto = numero('ID do produto: ');
    const quantidade = numero('Quantidade: ');
    if (!Number.isInteger(quantidade) || quantidade < 1) return console.log('Quantidade deve ser um inteiro positivo.');

    await sql.beginTransaction();
    try {
      const [produtos] = await sql.execute('SELECT id, nome, preco, estoque FROM produtos WHERE id = ? FOR UPDATE', [idProduto]);
      const produto = produtos[0];
      if (!produto) throw new Error('Produto não encontrado.');
      if (produto.estoque < quantidade) throw new Error('Estoque insuficiente.');
      const total = Number(produto.preco) * quantidade;
      const [venda] = await sql.execute('INSERT INTO vendas (cliente_mongo_id, total) VALUES (?, ?)', [idCliente, total]);
      await sql.execute('INSERT INTO itens_venda (venda_id, produto_id, quantidade, preco_unitario) VALUES (?, ?, ?, ?)', [venda.insertId, idProduto, quantidade, produto.preco]);
      await sql.execute('UPDATE produtos SET estoque = estoque - ? WHERE id = ?', [quantidade, idProduto]);
      await sql.commit();
      console.log(`Venda ${venda.insertId} registrada para ${cliente.nome}. Total: ${dinheiro(total)}.`);
    } catch (erro) {
      await sql.rollback();
      throw erro;
    }
  }

  async function consultarVendas() {
    const [vendas] = await sql.execute('SELECT id, cliente_mongo_id, data_venda, total FROM vendas ORDER BY id');
    if (!vendas.length) return console.log('Nenhuma venda cadastrada.');
    for (const venda of vendas) {
      const cliente = ObjectId.isValid(venda.cliente_mongo_id)
        ? await clientes.findOne({ _id: new ObjectId(venda.cliente_mongo_id) })
        : null;
      const [itens] = await sql.execute(
        `SELECT p.nome, iv.quantidade, iv.preco_unitario
         FROM itens_venda iv JOIN produtos p ON p.id = iv.produto_id
         WHERE iv.venda_id = ?`, [venda.id]
      );
      console.log(`\nVenda ${venda.id} | ${venda.data_venda} | Cliente: ${cliente ? cliente.nome : '(cliente não encontrado)'} | Total: ${dinheiro(venda.total)}`);
      itens.forEach((i) => console.log(`  ${i.nome} x${i.quantidade} — ${dinheiro(i.preco_unitario)}`));
    }
  }

  async function demonstrarValidacao() {
    try {
      await clientes.insertOne({ nome: 'X', email: 'email-invalido', telefone: 'abc' });
      console.log('O MongoDB aceitou o documento. Confira se mongo/init.js foi executado.');
    } catch (erro) {
      console.log('Documento inválido rejeitado pelo MongoDB, como esperado.');
      console.log(erro.message.split('\n')[0]);
    }
  }

  try {
    let opcao = '';
    while (opcao !== '0') {
      console.log('\n=== ESTOQUE E CLIENTES ===');
      console.log('1 Produtos | 2 Categorias | 3 Clientes | 4 Registrar venda | 5 Consultar vendas | 6 Demonstrar validação MongoDB | 0 Sair');
      opcao = perguntar('Opção: ');
      try {
        if (opcao === '1') await menuProdutos();
        else if (opcao === '2') await menuCategorias();
        else if (opcao === '3') await menuClientes();
        else if (opcao === '4') await registrarVenda();
        else if (opcao === '5') await consultarVendas();
        else if (opcao === '6') await demonstrarValidacao();
        else if (opcao !== '0') console.log('Opção inválida.');
      } catch (erro) {
        console.log(`Erro: ${erro.message}`);
      }
      if (opcao !== '0') pausa();
    }
  } finally {
    await sql.end();
    await mongoClient.close();
  }
}

iniciar().catch((erro) => {
  console.error(`Não foi possível iniciar: ${erro.message}`);
  console.error('Confira se MySQL e MongoDB estão ativos e se o arquivo .env está correto.');
  process.exitCode = 1;
});
