import React, { createContext, useState, useEffect, useContext } from 'react';
import { useAuth } from './AuthContext';
import bannerApi from '../api/bannerApi';

const BannersContext = createContext({
  banners: [],
  loading: false,
  error: null,
});

export const BannersProvider = ({ children }) => {
  const { token, isAuthenticated, isLoading: authLoading } = useAuth();
  const [banners, setBanners] = useState([]);       // ← default []
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const loadBanners = async () => {
    if (!isAuthenticated || !token) {
      setBanners([]); 
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const result = await bannerApi.getAffiliateBanners();
      if (result.success) {
        setBanners(Array.isArray(result.data?.items) 
          ? result.data.items 
          : []
        );
      } else {
        setError(result.error);
        setBanners([]);
      }
    } catch (e) {
      setError(e.message);
      setBanners([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading) loadBanners();
  }, [token, isAuthenticated, authLoading]);

  return (
    <BannersContext.Provider value={{ banners, loading, error, loadBanners }}>
      {children}
    </BannersContext.Provider>
  );
};

export default BannersContext; 