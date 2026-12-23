const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(__dirname));

let players = {};
let orbs = [];

for (let i = 0; i < 15; i++) {
  orbs.push({
    id: i,
    x: (Math.random() - 0.5) * 34,
    z: (Math.random() - 0.5) * 34
  });
}

io.on('connection', (socket) => {
  const colors = [0x3fb950, 0x58a6ff, 0xf78166, 0xd2a8ff, 0xe3b341, 0x39c5cf];
  players[socket.id] = {
    id: socket.id,
    name: 'Player_' + socket.id.slice(0, 4),
    x: (Math.random() - 0.5) * 10,
    z: (Math.random() - 0.5) * 10,
    ry: 0,
    color: colors[Math.floor(Math.random() * colors.length)],
    score: 0
  };

  socket.emit('init', { id: socket.id, players, orbs });
  socket.broadcast.emit('playerJoined', players[socket.id]);

  socket.on('move', (data) => {
    const p = players[socket.id];
    if (!p) return;
    p.x = data.x;
    p.z = data.z;
    p.ry = data.ry;

    orbs.forEach((orb) => {
      if (Math.hypot(p.x - orb.x, p.z - orb.z) < 1.3) {
        p.score += 10;
        orb.x = (Math.random() - 0.5) * 34;
        orb.z = (Math.random() - 0.5) * 34;
        io.emit('orbCollected', { orb, playerId: socket.id, score: p.score });
      }
    });

    socket.broadcast.emit('playerMoved', { id: socket.id, x: p.x, z: p.z, ry: p.ry });
  });

  socket.on('setName', (name) => {
    if (players[socket.id] && typeof name === 'string' && name.trim()) {
      players[socket.id].name = name.trim().slice(0, 14);
      io.emit('nameUpdated', { id: socket.id, name: players[socket.id].name });
    }
  });

  socket.on('disconnect', () => {
    delete players[socket.id];
    io.emit('playerLeft', socket.id);
  });
});

server.listen(process.env.PORT || 3000, () => console.log('Arena 3D Online'));
