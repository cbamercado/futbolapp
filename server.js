const express = require('express');
const bodyParser = require('body-parser');
const app = express();
const PORT = 3000;

app.use(bodyParser.json());
app.use(express.static('public')); // Sirve los archivos del frontend

// Base de datos en memoria (para simplicidad)
let players = {};
let currentConvocatoria = {
  status: 'closed',
  players: [],
  date: null
};

// --- Reglas y lógica del juego ---
const MAX_PLAYERS = 16;
const MAX_BAJAS_CONSECUTIVAS = 2;

// Simulación de cron job: abre la convocatoria cada viernes a las 10 a.m.
function openConvocatoria() {
  const today = new Date();
  // Este es el viernes a las 10 a.m. de Argentina.
  // La hora actual es Fri Aug 15 2025 10:16:10 GMT-0300.
  // En un entorno real, usarías un programador de tareas (como 'node-cron').
  if (today.getDay() === 5 && today.getHours() >= 10 && currentConvocatoria.status !== 'open') {
    currentConvocatoria.status = 'open';
    currentConvocatoria.players = [];
    currentConvocatoria.date = new Date(today.getTime() + (3 * 24 * 60 * 60 * 1000)); // Lunes siguiente
    console.log(`Convocatoria abierta para el partido del ${currentConvocatoria.date.toLocaleDateString('es-AR')}`);
  }
}

// Revisa el estado cada minuto
setInterval(openConvocatoria, 60000);

// --- Rutas de la API ---

// Ruta para obtener el estado de la convocatoria
app.get('/api/status', (req, res) => {
  res.json(currentConvocatoria);
});

// Ruta para inscribir a un jugador
app.post('/api/join', (req, res) => {
  const playerName = req.body.name;
  if (!playerName) {
    return res.status(400).send('El nombre es obligatorio.');
  }
  if (currentConvocatoria.status !== 'open') {
    return res.status(403).send('La convocatoria no está abierta.');
  }

  // Verifica las bajas consecutivas
  const player = players[playerName] || { consecutiveBajas: 0, lastJoined: null };
  if (player.consecutiveBajas >= MAX_BAJAS_CONSECUTIVAS) {
    return res.status(403).send('No puedes anotarte, te diste de baja dos lunes seguidos.');
  }
  
  // Si ya está anotado, no lo agregamos de nuevo
  if (currentConvocatoria.players.some(p => p.name === playerName)) {
      return res.status(409).send('Ya estás anotado.');
  }

  // Se une al partido
  currentConvocatoria.players.push({
    name: playerName,
    status: currentConvocatoria.players.length < MAX_PLAYERS ? 'titular' : 'suplente'
  });
  
  // Resetea el contador de bajas al anotarse
  players[playerName] = { consecutiveBajas: 0, lastJoined: new Date() };

  res.status(200).send('Te has anotado con éxito.');
});

// Ruta para darse de baja
app.post('/api/leave', (req, res) => {
  const playerName = req.body.name;
  if (!playerName) {
    return res.status(400).send('El nombre es obligatorio.');
  }

  const playerIndex = currentConvocatoria.players.findIndex(p => p.name === playerName);
  if (playerIndex === -1) {
    return res.status(404).send('No estás en la lista.');
  }

  const isTitular = playerIndex < MAX_PLAYERS;

  // Actualiza el contador de bajas
  if (isTitular) {
      players[playerName] = players[playerName] || { consecutiveBajas: 0, lastJoined: null };
      players[playerName].consecutiveBajas += 1;
  }
  
  // Remueve al jugador de la lista
  currentConvocatoria.players.splice(playerIndex, 1);
  
  // Si era titular, sube al primer suplente
  if (isTitular && currentConvocatoria.players.length >= MAX_PLAYERS) {
      const suplenteIndex = currentConvocatoria.players.findIndex(p => p.status === 'suplente');
      if (suplenteIndex !== -1) {
          currentConvocatoria.players[suplenteIndex].status = 'titular';
      }
  }

  res.status(200).send('Te has dado de baja.');
});

app.listen(PORT, () => {
  console.log(`Servidor escuchando en http://localhost:${PORT}`);
  openConvocatoria(); // Ejecuta al inicio para verificar si debe abrir la convocatoria
});
