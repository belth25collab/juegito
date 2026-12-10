# PIXEL SURVIVAL · Servidor de ranking mundial

Servidor Node.js + Express + MySQL 8 para el ranking mundial del juego: cantidad de jugadores, partidas y los mejores puntajes por modo (normal, infinito, jefe, 2 jugadores).

## Archivos

- `schema.sql` — crea la base de datos `pixel_survival` y las tablas `users` (un usuario por dispositivo) y `scores` (una fila por partida terminada).
- `server.js` — la API (Express + mysql2). No necesita nada más que Node.js y MySQL.
- `package.json` — dependencias: `express`, `mysql2`, `cors`.
- `.env.example` — ejemplo de variables de entorno. Copiar a `.env` y poner los datos reales.

## Cómo ponerlo en marcha (en tu PC o en un VPS)

1. Crear la base de datos:
   ```bash
   mysql -u root -p < schema.sql
   ```
2. Instalar dependencias:
   ```bash
   npm install
   ```
3. Configurar la conexión: copiar `.env.example` a `.env` y poner `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` y `PORT`.
4. Arrancar el servidor:
   ```bash
   npm start
   ```
5. Comprobar que responde: abrir `http://localhost:3000/api/health` — debe devolver `{"ok":true,"game":"PIXEL SURVIVAL"}`.

## Endpoints

| Método | Ruta | Qué hace |
|---|---|---|
| GET | `/api/health` | Comprueba que el servidor está vivo. |
| POST | `/api/scores` | Guarda un puntaje. Body JSON: `{"device_id":"...","username":"Belth25","score":1495,"level":3,"mode":"normal","kills":12,"date":"..."}`. Devuelve `{"ok":true}`. |
| GET | `/api/ranking?mode=normal&limit=10` | Top de jugadores de ese modo (mejor puntaje de cada usuario). |
| GET | `/api/stats` | `{"total_users":12,"total_games":87}`. |

Ejemplo de ranking:
```bash
curl "http://localhost:3000/api/ranking?mode=infinito&limit=10"
```

## Cómo desplegarlo para que lo usen todos

Cualquier host con Node.js y MySQL sirve: un VPS, Railway o Render. En el host se pone el MySQL (o se usa su base de datos gestionada), se sube esta carpeta, se configura el `.env` con los datos de esa base y se arranca con `npm start`. El servidor debe ser accesible por HTTPS desde internet (en Railway/Render ya viene con HTTPS).

## Conectar el juego con el servidor

En el archivo del juego (`PIXEL_SURVIVAL_corregido.html`) hay una constante al principio del script:

```js
const API_URL='https://TU-SERVIDOR/api';
```

Buscar `API_URL` en el HTML y reemplazar `https://TU-SERVIDOR/api` por la URL real del servidor, por ejemplo `https://mi-servidor.com:3000/api` (sin barra al final). Mientras siga el texto `TU-SERVIDOR`, el juego no intenta enviar nada y el ranking muestra los récords locales, así que el juego nunca se rompe por falta de servidor.
