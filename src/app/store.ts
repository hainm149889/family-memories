import { create } from "zustand";

interface AppStoreState {
  isSplashMounted: boolean;
  setSplashMounted: (value: boolean) => void;
}

export const useAppStore = create<AppStoreState>()((set) => ({
  isSplashMounted: false,
  setSplashMounted: (value) => set({ isSplashMounted: value }),
}));
