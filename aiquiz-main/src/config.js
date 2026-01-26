// API Configuration
// Automatically uses production URL when deployed, localhost during development

export const API_URL = import.meta.env.VITE_API_URL || 
  (import.meta.env.PROD 
    ? 'https://your-backend.railway.app' // Replace with your Railway backend URL
    : 'http://localhost:5000'
  );

export const IS_PRODUCTION = import.meta.env.PROD;
export const IS_DEVELOPMENT = import.meta.env.DEV;

// AI Configuration
export const AI_CONFIG = {
  enabled: true, // Set to false to disable AI chat
  provider: 'openai', // 'openai' | 'ollama' | 'disabled'
};
