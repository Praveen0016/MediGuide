import React, { createContext, useState, useEffect, useContext } from 'react';
import axios from 'axios';

// Configure default base URL
axios.defaults.baseURL = 'http://localhost:5000';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token') || null);
  const [loading, setLoading] = useState(true);

  // Set auth header helper
  const setAuthHeader = (jwtToken) => {
    if (jwtToken) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${jwtToken}`;
    } else {
      delete axios.defaults.headers.common['Authorization'];
    }
  };

  useEffect(() => {
    const bootstrapAuth = async () => {
      if (token) {
        setAuthHeader(token);
        try {
          const res = await axios.get('/api/auth/profile');
          if (res.data.success) {
            setUser(res.data.data.user);
            setProfile(res.data.data.profile);
          } else {
            handleLogout();
          }
        } catch (error) {
          console.error('Bootstrap authentication failed:', error.message);
          handleLogout();
        }
      }
      setLoading(false);
    };

    bootstrapAuth();
  }, [token]);

  const handleLogin = (jwtToken, userData) => {
    localStorage.setItem('token', jwtToken);
    setToken(jwtToken);
    setUser(userData);
    setAuthHeader(jwtToken);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
    setProfile(null);
    setAuthHeader(null);
  };

  return (
    <AuthContext.Provider value={{ user, profile, token, loading, handleLogin, handleLogout, setProfile }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
