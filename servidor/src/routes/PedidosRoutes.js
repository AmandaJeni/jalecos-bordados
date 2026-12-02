const express = require('express');
const controller = require('../controllers/pedidosController');
const router = express.Router();

router.get('/', controller.listarPedidos);
router.get('/:id', controller.buscarPedido);
router.post('/', controller.InserirPedido);
router.put('/:id', controller.atualizarPedido);
router.patch('/:id', controller.atualizarSituacao);
router.delete('/:id', controller.excluirPedido);

module.exports = router;
