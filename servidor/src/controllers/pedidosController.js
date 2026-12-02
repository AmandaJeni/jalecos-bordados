const repo = require('../repositories/PedidoRepository');

const SITUACOES = ['Aberto', 'Em producao', 'Pronto',
  'Enviado', 'Entregue', 'Cancelado'];

function idValido(valor) {
  const n = Number(valor);
  return Number.isSafeInteger(n) && n > 0 ? n: null;
}

//validacoes
function dataValidadeOuNula(valor){
  return valor == undefined || valor == null ||
   /^\d{4}-\d{2}-\d{2}$/.test(valor);
}

// aceita: não enviado, null, ou texto
function textOuNulo(valor) {
  return valor === undefined || valor === null || typeof valor === 'string';
}

// um item precisa de produto, quantidade > 0 e preço >= 0
function itemValido(item) {
  return item && idValido(item.produtoCodigo) &&
    Number.isInteger(item.quantidade) && item.quantidade > 0 &&
    typeof item.unitario === 'number' && item.unitario >= 0;
}

// o pedido precisa de cliente e de PELO MENOS um item válido
function pedidoValido(corpo = {}) {
  return idValido(corpo.clienteId) &&
    dataValidadeOuNula(corpo.dataEntrega) &&
    textOuNulo(corpo.origem) && textOuNulo(corpo.observacao) &&
    Array.isArray(corpo.itens) && corpo.itens.length > 0 &&
    corpo.itens.every(itemValido);
}

//listar os pedidos
async function listarPedidos(req, res){
  const situacao = req.query.situacao ?? null;
  if(situacao != null && !SITUACOES.includes(situacao)) {
    return res.status(400).json({erro: 'Situacao inválida' });
  }
  return res.json(await repo.listarPedidos(situacao));
}

//buscar os pedidos
async function buscarPedido(req, res){
  const id = idValido(req.params.id);
  if(!id) return res.status(400).json({ erro: 'ID inválido'});

  const pedido = await repo.buscarPedido(id);
  if(!pedido){
    return res.status(404).json({ erro: 'Pedido não encontrado' });
  }
  return res.json(pedido);
}

//put
async function atualizarPedido(req, res){
  const id = idValido(req.params.id);
  const b = req.body || {};
  if(!id || !idValido(b.clientId) ||
     !dataValidadeOuNula(b.dataEntrega) ||
     !textOuNulo(b.origem) || !textOuNulo(b.observacao)){
      return res.status(400).json ({ erro: 'ID ou dados inválidos' });
  }
  if(!(await repo.atualizarPedido(id, b))) {
    return res.status(404).json({ erro: 'Pedido não encontrado' });
  }
  return res.json(await repo.buscarPedido(id));
}

// POST: cadastrar
async function InserirPedido(req, res) {
  if (!pedidoValido(req.body)) {
    return res.status(400).json({ erro: 'Dados inválidos' });
  }
  const id = await repo.InserirPedido(req.body);
  return res.status(201).json(await repo.buscarPedido(id));   // 201 = criado
}

// PATCH: mudar só a situação
async function atualizarSituacao(req, res) {
  const id = idValido(req.params.id);
  const { situacao } = req.body || {};
  if (!id || !SITUACOES.includes(situacao)) {
    return res.status(400).json({ erro: 'ID ou situação inválida' });
  }
  if (!(await repo.atualizarSituacao(id, situacao))) {
    return res.status(404).json({ erro: 'Pedido não encontrado' });
  }
  return res.json(await repo.buscarPedido(id));
}

// DELETE: excluir
async function excluirPedido(req, res) {
  const id = idValido(req.params.id);
  if (!id) return res.status(400).json({ erro: 'ID inválido' });

  if (!(await repo.excluirPedido(id))) {
    return res.status(404).json({ erro: 'Pedido não encontrado' });
  }
  return res.status(204).send();   // 204 = deu certo, sem corpo
}

module.exports = {
  listarPedidos, buscarPedido, InserirPedido,
  atualizarPedido, atualizarSituacao, excluirPedido
};