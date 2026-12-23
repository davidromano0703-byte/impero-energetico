const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(__dirname));

let players = {};
let orbs = [];

for (let i = 0; i < 18; i++) {
  orbs.push({ id: i, x: (Math.random() - 0.5) * 34, z: (Math.random() - 0.5) * 34 });
}

io.on('connection', (socket) => {
  players[socket.id] = {
    id: socket.id,
    name: 'Player_' + socket.id.slice(0, 4),
    x: (Math.random() - 0.5) * 12,
    z: (Math.random() - 0.5) * 12,
    ry: 0,
    color: [0.25, 0.72, 0.31],
    score: 0
  };

  socket.emit('init', { id: socket.id, players, orbs });
  socket.broadcast.emit('playerJoined', players[socket.id]);

  socket.on('move', (d) => {
    const p = players[socket.id];
    if (!p) return;
    p.x = d.x; p.z = d.z; p.ry = d.ry;
    orbs.forEach((o) => {
      if (Math.hypot(p.x - o.x, p.z - o.z) < 1.3) {
        p.score += 10;
        o.x = (Math.random() - 0.5) * 34;
        o.z = (Math.random() - 0.5) * 34;
        io.emit('orbCollected', { orb: o, id: socket.id, score: p.score });
      }
    });
    socket.broadcast.emit('playerMoved', { id: socket.id, x: p.x, z: p.z, ry: p.ry });
  });

  socket.on('shoot', (d) => {
    socket.broadcast.emit('playerShot', { id: socket.id, x: d.x, z: d.z, ry: d.ry });
  });

  socket.on('hit', (targetId) => {
    if (players[targetId] && players[socket.id]) {
      players[targetId].score = Math.max(0, players[targetId].score - 15);
      players[socket.id].score += 15;
      io.emit('scoresUpdated', players);
    }
  });

  socket.on('updateProfile', (d) => {
    const p = players[socket.id];
    if (!p) return;
    if (d.name && typeof d.name === 'string') p.name = d.name.trim().slice(0, 14);
    if (Array.isArray(d.color)) p.color = d.color;
    io.emit('profileUpdated', { id: socket.id, name: p.name, color: p.color });
  });

  socket.on('disconnect', () => {
    delete players[socket.id];
    io.emit('playerLeft', socket.id);
  });
});

server.listen(process.env.PORT || 3000, () => console.log('Cyber Arena 3D Online'));
