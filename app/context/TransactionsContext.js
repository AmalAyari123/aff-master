import React, { createContext, useState, useEffect, useContext } from 'react';
import { useAuth } from './AuthContext';
import campaignApi from '../api/campaignApi';

const TransactionsContext = createContext({
  transactions: [],
  loading: false,
  error: null,
});

export const TransactionsProvider = ({ children }) => {
  const { token, isAuthenticated, isLoading: authLoading } = useAuth();
  const [transactions, setTransactions] = useState([]);       // ← default []
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const loadTransactions = async () => {
    if (!isAuthenticated || !token) {
      setTransactions([]); 
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const result = await campaignApi.getAffiliateTransactions();
      if (result.success) {
        setTransactions(Array.isArray(result.data?.items) 
          ? result.data.items 
          : []
        );
      } else {
        setError(result.error);
        setTransactions([]);
      }
    } catch (e) {
      setError(e.message);
      setTransactions([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading) loadTransactions();
  }, [token, isAuthenticated, authLoading]);

  return (
    <TransactionsContext.Provider value={{ transactions, loading, error, loadTransactions }}>
      {children}
    </TransactionsContext.Provider>
  );
};

export default TransactionsContext; 