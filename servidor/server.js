//dotenv faz com que o servidor node leia o arquivo de texto .env
require('dotenv').config();
const express = require('express');
const pool = require('./src/database/connections');
const pedidosRoutes = require('./src/routes/PedidosRoutes');

const app = express ();

//cors deixa o react chamar a api
app.use((req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods',
        'GET, POST, PUT, PATCH, DELETE, OPTIONS' );
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    if(req.method == 'OPTIONS') return res.status(204).end();
    next()
});

app.use(express.json()); //interpreta o corpo do json (transforma ele em req.body)

//log
app.use((req, res, next) => {
    console.log(`${req.method} ${req.url}`);
    next();
});


//rota de teste verifica se esta funcionando port 3000
app.get('/', (req, res) =>{
    return res.status(200).json({mensagem: 'API Jalecos esta no ar.'});
});

//entrega o arquivo de rotas
app.use('/pedidos', pedidosRoutes);

//nenhuma rota respondeu -> 404
app.use((req, res,) => {
    return res.status(404).json({ erro: 'Rota não encontrada'});
});


//tratamento de erros 4 parametros
app.use((err, req, res, next) =>{
    console.error(err);


if(err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'JSON inválido.'});
}
//erros do mysql
if(err.code == 'ER_NO_REFERENCED_ROW_2') {
    return res.status(400).json({ erro: 'Cliente ou produto informado não existe '});
}

if(err.code === 'ER_ROW_IS_REFERENCED_2') {
    return res.status(409).json({ erro: 'Registro possui vínculos' });
}

if(err.errno === 3819) {
    return res.status(400).json({ erro: 'Dados violam uma regra do banco (CHECK)'});
}
return res.status(500).json({ error: 'Erro interno do servidor'});
});


//ligar o servidor
async function iniciar() {
    await pool.query('SELECT 1');
    const PORT = Number(process.env.PORT || 3000);
    app.listen(PORT, () => {
        console.log(`API em http://localhost:${PORT}`);
    });
}

iniciar().catch((err) => {
    console.error('Falha ao inserir: ', err.message);
    process.exit(1);
});