// app/hooks/useLanguage.js
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Localization from 'expo-localization';

export const useLanguage = () => {
  const [currentLanguage, setCurrentLanguage] = useState('en');
  
  // Safely get i18n instance
  let i18n;
  try {
    const { i18n: i18nInstance } = useTranslation();
    i18n = i18nInstance;
  } catch (error) {
    // Fallback if i18n context is not available
    console.warn('i18n context not available, using fallback');
    return {
      currentLanguage: 'en',
      changeLanguage: async () => {},
      isRTL: false,
    };
  }

  useEffect(() => {
    (async () => {
      const saved = await AsyncStorage.getItem('userLanguage');
      let lang = saved;
      if (!lang || !['en','fr','ar'].includes(lang)) {
        const raw = Localization.locale || 'en-US';
        lang = raw.split('-')[0];
        if (!['en','fr','ar'].includes(lang)) lang = 'en';
      }
      setCurrentLanguage(lang);
      if (i18n) {
        i18n.changeLanguage(lang);
      }
    })();
  }, [i18n]);

  const changeLanguage = async (lang) => {
    await AsyncStorage.setItem('userLanguage', lang);
    setCurrentLanguage(lang);
    if (i18n) {
      i18n.changeLanguage(lang);
    }
  };

  return {
    currentLanguage,
    changeLanguage,
    isRTL: currentLanguage === 'ar',
  };
};

export default useLanguage;
