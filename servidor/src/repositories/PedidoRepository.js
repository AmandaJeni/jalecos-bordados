const pool = require('../database/connections');

const COLUNAS = `
    p.NumeroPedido AS id,
    CONCAT(YEAR(p.DataPedido), '-',
        LPAD(p.NumeroPedido, 6, '0')) AS numero,
    IF(p.Status = 'Aberto', 'Em aberto', 'Fechado') AS estado,
    c.Nome AS cliente,
    p.Origem AS origem,
    DATE_FORMAT(p.DataEntrega, '%Y-%m-%d' AS entrega,
    p.ValorTotal AS valor,
    p.Status AS situacao)`;

//join
const JOIN = `
    FROM Pedido p
    INNER JOIN Clientes c
    ON c.IdCliente = p.fk_Cliente_IdCliente`;

//Buscar o ID, o pedido com os itens
async function buscarPedido(id) {
    const [rows] = await pool.execute(
        `SELECT ${COLUNAS}, c.Telefone AS contato
            ${JOIN} WHERE p.NumeroPedido = ?`, [id]);
    if (!rows[0]) return null;

    const [itens] = await pool.execute(
        `SELECT i.NUmeroItem AS id, pr.Nome AS produto,
            pr.Codigo AS sku, b.TipoBordado AS bordado,
            i.Quantidade AS quantidade, i.PrecoUnitario AS unitario
            FROM ItemPedido i
            INNER JOIN Produto pr 
            ON pr.Codigo = i.fk_Produto_Codigo
            LEFT JOIN Bordado b 
            ON b.IdBordado = i.fk_Bordado_IdBordado
            WHERE i.fk_Pedido_NumeroPedido = ?
            ORDER BY i.NumeroItem`, [id]);

    return { ...rows[0], desconto: 0, itens, pagamentos: [] };
}

//listar
async function listarPedidos(situacao = null) {
    // sem filtro → '' ; com filtro → ' WHERE p.Status = ?'
    const filtro = situacao === null ? '' : ' WHERE p.Status = ?';
    const parametros = situacao === null ? [] : [situacao];

    const [rows] = await pool.execute(
        `SELECT ${COLUNAS} ${JOIN}${filtro}
         ORDER BY p.NumeroPedido DESC`,
        parametros);
    return rows;
}

//put
async function atualizarPedido(id, { clienteId, dataEntrega, origem, observacao }) {
    const [result] = await pool.execute(
        `UPDATE Pedido SET fk_Cliente_IdCliente = ?,
           DataEntrega = ?, Origem = ?, Observacao = ?
         WHERE NumeroPedido = ?`,
        [clienteId, dataEntrega ?? null, origem ?? null,
         observacao ?? null, id]);
    return result.affectedRows;   // 0 = não achou → 404
}

//patch
async function atualizarSituacao(id, situacao) {
    const [result] = await pool.execute(
        'UPDATE Pedido SET Status = ? WHERE NumeroPedido = ?',
        [situacao, id]);
    return result.affectedRows;
}

//EXCLUIR() MODULE.EXPORTS

async function excluirPedido(id) {
    const [result] = await pool.execute(
        'DELETE FROM Pedido WHERE NumeroPedido = ?', [id]);
    return result.affectedRows;
}


//CRIAR()
async function InserirPedido({ ClientId, dataEntrega, origem,
    observacao, itens }) {

    //reduce percorre todos os itens do meu pedido e soma para achar o valor total
    const total = itens.reduce(
        (soma, item) => soma + item.quantidade * item.unitario, 0);

    const conexao = await pool.getConnection();
    try {
        await conexao.beginTransaction();

        const [result] = await conexao.execute(
            `INSERT INTO Pedido (DataPedido, DataEntrega, ValorTotal,
            Origem, Observacao, fk_Cliente_IdCluente)
            VALUES (CURDATE(), ?, ?, ?, ?, ?)`, //CURDATE PEGA A DATA DE HOJE
            [dataEntrega ?? null, total, origem ?? null,
            observacao ?? null, ClienteId]);

        const numeroPedido = result.InserirId;

        // grava cada item, usando o número do pedido
        for (const [indice, item] of itens.entries()) {
            await conexao.execute(
                `INSERT INTO ItemPedido (NumeroItem, Quantidade, PrecoUnitario,
                   ValorTotal, fk_Produto_Codigo, fk_Pedido_NumeroPedido)
                 VALUES (?, ?, ?, ?, ?, ?)`,
                [indice + 1, item.quantidade, item.unitario,
                 item.quantidade * item.unitario,
                 item.produtoCodigo, numeroPedido]);
        }

        await conexao.commit();     // deu tudo certo: grava de vez
        return numeroPedido;
    }catch (erro) {
        await conexao.rollback();   // deu errado: desfaz tudo
        throw erro;                 // avisa o middleware de erros

    } finally {
        conexao.release();          // devolve a conexão ao pool, SEMPRE
    }
}

module.exports = {
    listarPedidos, buscarPedido, InserirPedido, atualizarPedido, atualizarSituacao, excluirPedido
};