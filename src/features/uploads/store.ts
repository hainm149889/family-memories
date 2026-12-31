import { create } from "zustand";

import type { UploadItem } from "./types";

interface UploadStoreState {
  items: UploadItem[];
  enqueue: (newItems: UploadItem[]) => void;
  updateItem: (id: string, patch: Partial<UploadItem>) => void;
  removeItem: (id: string) => void;
  clearFinished: () => void;
  clearAll: () => void;
}

export const useUploadStore = create<UploadStoreState>((set) => ({
  items: [],
  enqueue: (newItems) =>
    set((state) => ({
      items: [...newItems, ...state.items],
    })),
  updateItem: (id, patch) =>
    set((state) => ({
      items: state.items.map((item) =>
        item.id === id ? { ...item, ...patch } : item,
      ),
    })),
  removeItem: (id) =>
    set((state) => ({
      items: state.items.filter((item) => item.id !== id),
    })),
  clearFinished: () =>
    set((state) => ({
      items: state.items.filter(
        (item) =>
          item.status === "queued" ||
          item.status === "checking_duplicate" ||
          item.status === "uploading",
      ),
    })),
  clearAll: () => set({ items: [] }),
}));
