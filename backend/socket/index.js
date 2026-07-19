const socketio = require('socket.io');

const initSocket = (server) => {
  const io = socketio(server, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST'],
    },
  });

  io.on('connection', (socket) => {
    console.log(`New Socket Client Connected: ${socket.id}`);

    // Join doctor queue room
    socket.on('join_queue_room', ({ doctorId }) => {
      socket.join(`queue:${doctorId}`);
      console.log(`Socket ${socket.id} joined room: queue:${doctorId}`);
    });

    // Join individualized user room for notification alerts
    socket.on('join_user_room', ({ userId }) => {
      socket.join(`user:${userId}`);
      console.log(`Socket ${socket.id} joined room: user:${userId}`);
    });

    // Handle Doctor Online Status
    socket.on('doctor_online', ({ doctorId }) => {
      socket.join(`doctor:${doctorId}`);
      socket.broadcast.emit('doctor_status_changed', { doctorId, status: 'active' });
      console.log(`Doctor ${doctorId} is now online`);
    });

    socket.on('doctor_offline', ({ doctorId }) => {
      socket.broadcast.emit('doctor_status_changed', { doctorId, status: 'offline' });
      console.log(`Doctor ${doctorId} is now offline`);
    });

    socket.on('disconnect', () => {
      console.log(`Socket Client Disconnected: ${socket.id}`);
    });
  });

  return io;
};

module.exports = initSocket;
