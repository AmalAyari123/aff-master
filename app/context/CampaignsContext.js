import React, { createContext, useState, useEffect, useContext } from 'react';
import { useAuth } from './AuthContext';
import campaignApi from '../api/campaignApi';

const CampaignsContext = createContext({
  campaigns: [],
  loading: false,
  error: null,
});

export const CampaignsProvider = ({ children }) => {
  const { token, isAuthenticated, isLoading: authLoading } = useAuth();
  const [campaigns, setCampaigns] = useState([]);       // ← default []
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const loadCampaigns = async () => {
    if (!isAuthenticated || !token) {
      setCampaigns([]); 
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const result = await campaignApi.getAffiliateCampaigns();
      if (result.success) {
        setCampaigns(Array.isArray(result.data?.items) 
          ? result.data.items 
          : []
        );
      } else {
        setError(result.error);
        setCampaigns([]);
      }
    } catch (e) {
      setError(e.message);
      setCampaigns([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading) loadCampaigns();
  }, [token, isAuthenticated, authLoading]);

  return (
    <CampaignsContext.Provider value={{ campaigns, loading, error, loadCampaigns }}>
      {children}
    </CampaignsContext.Provider>
  );
};

export default CampaignsContext; 