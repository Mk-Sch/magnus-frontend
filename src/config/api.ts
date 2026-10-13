import axios from 'axios';
import { useAuthStore } from '../store/authStore';

// Creamos una instancia de axios configurada con la URL base de nuestro .env
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
});

// Interceptor: Se ejecuta automáticamente ANTES de que cualquier petición salga al backend
api.interceptors.request.use(
  (config) => {
    // Leemos el token directamente de nuestro gestor de estado (Zustand)
    const token = useAuthStore.getState().token;
    
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);