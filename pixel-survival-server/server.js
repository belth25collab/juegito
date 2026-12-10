// PIXEL SURVIVAL · Servidor de ranking mundial (Node.js + Express + MySQL)
// Ejecutar con:  npm install  y luego  npm start
// Variables de entorno en .env (ver .env.example).

const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');
require('dotenv').config(); // carga las variables de .env (DB_PASSWORD, etc.)

const app = express();
app.use(cors()); // el juego (APK / WebView) llama desde cualquier origen
app.use(express.json({ limit: '64kb' }));

const pool = process.env.MYSQL_URL || process.env.MYSQL_PUBLIC_URL
  ? mysql.createPool(process.env.MYSQL_URL || process.env.MYSQL_PUBLIC_URL)
  : mysql.createPool({
  host: process.env.DB_HOST || process.env.MYSQLHOST || 'localhost',
  port: Number(process.env.DB_PORT || process.env.MYSQLPORT || 3306),
  user: process.env.DB_USER || process.env.MYSQLUSER || 'root',
  password: process.env.DB_PASSWORD || process.env.MYSQLPASSWORD || '',
  database: process.env.DB_NAME || process.env.MYSQLDATABASE || 'pixel_survival',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

const MODES = ['normal', 'infinito', 'jefe', '2jugadores'];

app.get('/api/health', (req, res) => {
  res.json({ ok: true, game: 'PIXEL SURVIVAL' });
});

// Guardar el puntaje de una partida terminada.
// Body: {device_id, username, score, level, mode, kills, date}
app.post('/api/scores', async (req, res) => {
  try {
    const { device_id, username, score, level, mode, kills } = req.body || {};
    if (!device_id || typeof device_id !== 'string' || device_id.length > 64) {
      return res.status(400).json({ ok: false, error: 'device_id inválido' });
    }
    const name = String(username || 'ANONIMO').slice(0, 32);
    const pts = Number(score);
    if (!Number.isFinite(pts) || pts < 0 || pts > 10000000) {
      return res.status(400).json({ ok: false, error: 'score inválido' });
    }
    if (!MODES.includes(mode)) {
      return res.status(400).json({ ok: false, error: 'mode inválido' });
    }
    const lvl = level == null ? null : Number(level);
    const k = Number(kills) || 0;

    // Upsert del usuario por device_id (un usuario por dispositivo).
    await pool.execute(
      `INSERT INTO users (device_id, username) VALUES (?, ?)
       ON DUPLICATE KEY UPDATE username = VALUES(username), last_seen = NOW()`,
      [device_id, name]
    );
    const [rows] = await pool.execute(
      'SELECT id FROM users WHERE device_id = ?',
      [device_id]
    );
    const userId = rows[0].id;

    await pool.execute(
      'INSERT INTO scores (user_id, mode, level, score, kills) VALUES (?, ?, ?, ?, ?)',
      [userId, mode, Number.isFinite(lvl) ? lvl : null, pts, k]
    );
    res.json({ ok: true });
  } catch (err) {
    console.error('POST /api/scores', err);
    res.status(500).json({ ok: false, error: 'error del servidor' });
  }
});

// Ranking mundial: mejor puntaje de cada usuario en ese modo.
// GET /api/ranking?mode=normal&limit=10
app.get('/api/ranking', async (req, res) => {
  try {
    const mode = MODES.includes(req.query.mode) ? req.query.mode : 'normal';
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 50);
    const [rows] = await pool.query(
      `SELECT u.username AS username, MAX(s.score) AS score,
              MAX(s.level) AS level, MAX(s.created_at) AS date
       FROM scores s
       JOIN users u ON u.id = s.user_id
       WHERE s.mode = ?
       GROUP BY s.user_id, u.username
       ORDER BY score DESC
       LIMIT ?`,
      [mode, limit]
    );
    res.json(rows);
  } catch (err) {
    console.error('GET /api/ranking', err);
    res.status(500).json({ ok: false, error: 'error del servidor' });
  }
});

// Estadísticas globales: jugadores y partidas totales.
app.get('/api/stats', async (req, res) => {
  try {
    const [[u]] = await pool.query('SELECT COUNT(*) AS total_users FROM users');
    const [[g]] = await pool.query('SELECT COUNT(*) AS total_games FROM scores');
    res.json({ total_users: u.total_users, total_games: g.total_games });
  } catch (err) {
    console.error('GET /api/stats', err);
    res.status(500).json({ ok: false, error: 'error del servidor' });
  }
});

const PORT = process.env.PORT || 3000;

// Crear las tablas si no existen (para Railway, donde la base empieza vacia).
async function initDB() {
  try {
    await pool.query(`CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      device_id VARCHAR(64) UNIQUE NOT NULL,
      username VARCHAR(32) NOT NULL,
      first_seen DATETIME DEFAULT CURRENT_TIMESTAMP,
      last_seen DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )`);
    await pool.query(`CREATE TABLE IF NOT EXISTS scores (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      mode ENUM('normal','infinito','jefe','2jugadores') NOT NULL,
      level INT,
      score INT NOT NULL,
      kills INT DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id),
      INDEX idx_mode_score (mode, score DESC)
    )`);
    console.log('Tablas users/scores listas');
  } catch (err) {
    console.error('initDB error (revisa las variables de MySQL):', err);
    console.error('DB config usada: host=' + (process.env.DB_HOST || process.env.MYSQLHOST) + ' port=' + (process.env.DB_PORT || process.env.MYSQLPORT) + ' user=' + (process.env.DB_USER || process.env.MYSQLUSER) + ' db=' + (process.env.DB_NAME || process.env.MYSQLDATABASE) + ' mysql_url_set=' + Boolean(process.env.MYSQL_URL || process.env.MYSQL_PUBLIC_URL));
  }
}

initDB().then(() => {
  app.listen(PORT, () => {
    console.log('PIXEL SURVIVAL ranking API en puerto ' + PORT);
  });
});
