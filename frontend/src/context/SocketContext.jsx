import React, { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';

const SocketContext = createContext();

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const { user } = useAuth();

  useEffect(() => {
    if (!user) {
      if (socket) {
        socket.disconnect();
        setSocket(null);
      }
      return;
    }

    const socketUrl = 'http://localhost:5000';
    console.log('Connecting to Socket.io server at:', socketUrl);
    const socketInstance = io(socketUrl);
    setSocket(socketInstance);

    // Join personalized room
    socketInstance.emit('join_user_room', { userId: user.id });

    if (user.role === 'doctor') {
      socketInstance.emit('doctor_online', { doctorId: user.id });
    }

    socketInstance.on('connect', () => {
      console.log('Socket.io client connected with ID:', socketInstance.id);
    });

    return () => {
      if (user.role === 'doctor') {
        socketInstance.emit('doctor_offline', { doctorId: user.id });
      }
      socketInstance.disconnect();
    };
  }, [user]);

  return (
    <SocketContext.Provider value={socket}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);
