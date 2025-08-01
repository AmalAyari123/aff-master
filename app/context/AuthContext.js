import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { isTokenValid, logout } from '../api/authApi';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [token, setToken] = useState(null);

  useEffect(() => {
    checkAuthStatus();
  }, []);

  const checkAuthStatus = async () => {
    try {
      const tokenValidation = await isTokenValid();
      
      setIsAuthenticated(tokenValidation.valid);
      if (tokenValidation.valid) {
        const storedToken = await AsyncStorage.getItem('userToken');
        setToken(storedToken);
      } else {
        setToken(null);
      }
    } catch (error) {
      console.error('Error checking auth status:', error);
      setIsAuthenticated(false);
      setToken(null);
    } finally {
      setIsLoading(false);
    }
  };

  const signIn = async (userToken) => {
    try {
      await AsyncStorage.setItem('userToken', userToken);
      setIsAuthenticated(true);
      setToken(userToken);
    } catch (error) {
      console.error('Error storing token:', error);
      throw error;
    }
  };

  const signOut = async () => {
    try {
      await logout();
      setIsAuthenticated(false);
      setToken(null);
    } catch (error) {
      console.error('Error during logout:', error);
      // Even if logout fails, clear the local state
      setIsAuthenticated(false);
      setToken(null);
    }
  };

  const value = {
    isAuthenticated,
    isLoading,
    token,
    signIn,
    signOut,
    checkAuthStatus,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}; 