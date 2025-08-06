const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const bodyParser = require('body-parser');
const config = require('./config.json');
const app = express();
const db = new sqlite3.Database('./whitelist.db');

app.use(cors());
app.use(bodyParser.json());

app.get('/whitelist', (req, res) => {
  const token = req.headers['authorization'];
  if (token !== config.adminPanelPassword) return res.status(403).send('Não autorizado.');

  db.all('SELECT * FROM whitelist ORDER BY id DESC', [], (err, rows) => {
    if (err) return res.status(500).json({ error: 'Erro ao buscar whitelist' });
    res.json(rows);
  });
});

app.listen(3000, () => console.log('Painel Web: http://localhost:3000'));