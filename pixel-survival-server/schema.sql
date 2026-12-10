-- PIXEL SURVIVAL · Esquema MySQL 8
-- Crear la base de datos con:  mysql -u root -p < schema.sql

CREATE DATABASE IF NOT EXISTS pixel_survival
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE pixel_survival;

-- Un usuario por dispositivo (anónimo, sin contraseña).
-- device_id lo genera el juego y se guarda en localStorage (psv5_device_id).
CREATE TABLE IF NOT EXISTS users (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  device_id  VARCHAR(64) UNIQUE NOT NULL,
  username   VARCHAR(32) NOT NULL,
  first_seen DATETIME DEFAULT CURRENT_TIMESTAMP,
  last_seen  DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Una fila por partida terminada.
CREATE TABLE IF NOT EXISTS scores (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  user_id    INT NOT NULL,
  mode       ENUM('normal','infinito','jefe','2jugadores') NOT NULL,
  level      INT,
  score      INT NOT NULL,
  kills      INT DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  INDEX idx_mode_score (mode, score DESC)
);
