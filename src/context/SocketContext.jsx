import React, { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';

const SocketContext = createContext(null);

export const useSocket = () => {
  return useContext(SocketContext);
};

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const { user } = useAuth();

  useEffect(() => {
    let socketUrl;
    if (import.meta.env.VITE_SOCKET_URL) {
      socketUrl = import.meta.env.VITE_SOCKET_URL;
    } else if (window.location.port) {
      socketUrl = `${window.location.protocol}//${window.location.hostname}:${window.location.port}`;
    } else {
      socketUrl = `${window.location.protocol}//${window.location.hostname}`;
    }
    
    const newSocket = io(socketUrl, {
      transports: ['websocket', 'polling'],
      path: '/socket.io'
    });

    newSocket.on('connect', () => {
      console.log('Socket connected');
      if (user) {
        newSocket.emit('authenticate', { user_id: user.id });
      }
    });

    newSocket.on('sos_alert', (data) => {
      console.log('SOS Alert received:', data);
      setNotifications(prev => [...prev, { type: 'sos', data }]);
      
      if (Notification.permission === 'granted') {
        new Notification('SOS Alert!', {
          body: data.message,
          icon: '/pwa-192x192.png'
        });
      }
    });

    newSocket.on('disconnect', () => {
      console.log('Socket disconnected');
    });

    setSocket(newSocket);

    return () => {
      newSocket.close();
    };
  }, [user]);

  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  const clearNotification = (index) => {
    setNotifications(prev => prev.filter((_, i) => i !== index));
  };

  return (
    <SocketContext.Provider value={{ socket, notifications, clearNotification }}>
      {children}
    </SocketContext.Provider>
  );
};
