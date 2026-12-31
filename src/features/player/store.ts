import { create } from "zustand";

import type { PlayerState } from "./types";

interface PlayerStore {
  state: PlayerState;
  activeStopFileId: string | null;
  activeStopCallback: (() => void) | null;
  setState: (state: PlayerState) => void;
  registerStopCallback: (fileId: string, callback: () => void) => void;
  unregisterStopCallback: (fileId: string) => void;
  stopActivePlayback: (exceptFileId?: string) => void;
}

export const usePlayerStore = create<PlayerStore>((set, get) => ({
  state: { status: "idle" },
  activeStopFileId: null,
  activeStopCallback: null,

  setState: (state) => {
    set({ state });
  },

  registerStopCallback: (fileId, callback) => {
    const current = get();
    if (
      current.activeStopFileId &&
      current.activeStopFileId !== fileId &&
      current.activeStopCallback
    ) {
      try {
        current.activeStopCallback();
      } catch {
        // Ignore stop error from previous player
      }
    }
    set({ activeStopFileId: fileId, activeStopCallback: callback });
  },

  unregisterStopCallback: (fileId) => {
    const current = get();
    if (current.activeStopFileId === fileId) {
      set({ activeStopFileId: null, activeStopCallback: null });
    }
  },

  stopActivePlayback: (exceptFileId) => {
    const current = get();
    if (exceptFileId && current.activeStopFileId === exceptFileId) {
      return;
    }

    if (current.activeStopCallback) {
      try {
        current.activeStopCallback();
      } catch {
        // Ignore playback stop errors
      }
    }

    set({
      state: { status: "idle" },
      activeStopFileId: null,
      activeStopCallback: null,
    });
  },
}));
