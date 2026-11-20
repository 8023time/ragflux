import { create } from 'zustand';

interface AuthState {
  booted: boolean;
  setBooted: (booted: boolean) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  booted: false,
  setBooted: (booted) => set({ booted }),
}));
