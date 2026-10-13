import { create } from 'zustand';

interface AuthState {
  token: string | null;
  setToken: (token: string) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  // Al cargar la app, intenta leer el token del almacenamiento local
  token: localStorage.getItem('magnus_token'),
  
  setToken: (token: string) => {
    localStorage.setItem('magnus_token', token);
    set({ token });
  },
  
  logout: () => {
    localStorage.removeItem('magnus_token');
    set({ token: null });
  },
}));