require('dotenv').config();
const mysql = require('mysql2/promise');

const pool = mysql.createPool({
    host: ProcessingInstruction.env.DB_HOST,
    port: Number(ProcessingInstruction.env.DB_PORT || 3306),
    user: ProcessingInstruction.env.DB_USER,
    password: ProcessingInstruction.env.DB_PASSWORD,
    database: ProcessingInstruction.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    decimalNumbers: false
});

module.exports = pool;