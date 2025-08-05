
import React, { createContext, useContext, useState, useEffect } from 'react';
import { SystemSettings } from '@/api/entities';
import { setGlobalTimeFormat } from '../utils/timeFormat';

const SystemSettingsContext = createContext();

export const SystemSettingsProvider = ({ children }) => {
  const [settings, setSettings] = useState({});
  const [originalSettings, setOriginalSettings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    setIsLoading(true);
    try {
      const settingsData = await SystemSettings.list();
      
      // Fix for potential duplicate keys
      const uniqueSettings = new Map();
      settingsData.forEach(s => uniqueSettings.set(s.setting_key, s));
      const cleanSettingsData = Array.from(uniqueSettings.values());
      
      setOriginalSettings(cleanSettingsData);
      
      const settingsMap = cleanSettingsData.reduce((acc, setting) => {
        acc[setting.setting_key] = setting.setting_value;
        return acc;
      }, {});
      
      setSettings(settingsMap);
      
      // Set global time format
      const timeFormat = settingsMap.time_format || '24h';
      setGlobalTimeFormat(timeFormat);
      
    } catch (error) {
      console.error('Error loading system settings:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const updateSetting = (key, value) => {
    setSettings(prev => ({ ...prev, [key]: value }));
    
    // Update global time format if changed
    if (key === 'time_format') {
      setGlobalTimeFormat(value);
    }
  };

  const value = {
    settings,
    originalSettings, // Expose original settings array
    isLoading,
    loadSettings, // Expose reload function
    updateSetting
  };

  return (
    <SystemSettingsContext.Provider value={value}>
      {children}
    </SystemSettingsContext.Provider>
  );
};

export const useSystemSettings = () => {
  const context = useContext(SystemSettingsContext);
  if (!context) {
    throw new Error('useSystemSettings must be used within a SystemSettingsProvider');
  }
  return context;
};
