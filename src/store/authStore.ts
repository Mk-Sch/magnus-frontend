import { create } from 'zustand';

interface AuthState {
  token: string | null;
  refreshToken: string | null;
  setTokens: (token: string, refreshToken: string) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  token: localStorage.getItem('magnus_token'),
  refreshToken: localStorage.getItem('magnus_refresh_token'),
  
  setTokens: (token: string, refreshToken: string) => {
    localStorage.setItem('magnus_token', token);
    localStorage.setItem('magnus_refresh_token', refreshToken);
    set({ token, refreshToken });
  },
  
  logout: () => {
    localStorage.removeItem('magnus_token');
    localStorage.removeItem('magnus_refresh_token');
    set({ token: null, refreshToken: null });
  },
}));