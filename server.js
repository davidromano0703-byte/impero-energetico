const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(__dirname));

let players = {};
let globalEnergy = 0;

function getGlobalMultiplier() {
  if (globalEnergy >= 1000000) return 5;
  if (globalEnergy >= 250000) return 3;
  if (globalEnergy >= 50000) return 2;
  return 1;
}

function broadcastState() {
  io.emit('stateUpdate', {
    players: Object.values(players),
    globalEnergy: Math.floor(globalEnergy),
    multiplier: getGlobalMultiplier()
  });
}

io.on('connection', (socket) => {
  players[socket.id] = { name: 'Player_' + socket.id.slice(0, 4), score: 0, pps: 0 };
  broadcastState();

  socket.on('setName', (name) => {
    if (players[socket.id] && typeof name === 'string' && name.trim()) {
      players[socket.id].name = name.trim().slice(0, 15);
      broadcastState();
    }
  });

  socket.on('updateStats', (data) => {
    if (players[socket.id]) {
      const diff = Math.max(0, (data.score || 0) - players[socket.id].score);
      globalEnergy += diff;
      players[socket.id].score = data.score || 0;
      players[socket.id].pps = data.pps || 0;
      broadcastState();
    }
  });

  socket.on('disconnect', () => {
    delete players[socket.id];
    broadcastState();
  });
});

server.listen(process.env.PORT || 3000, () => console.log('Online'));
