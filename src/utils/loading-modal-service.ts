import { create } from "zustand";

export type LoadingOverlayMode = "loading" | "error";

export interface LoadingOverlayState {
  visible: boolean;
  mode: LoadingOverlayMode;
  title?: string;
  subtitle?: string;
  errorMessage?: string;
  dismissable: boolean;
  onDismiss?: () => void;
}

interface LoadingOverlayStore extends LoadingOverlayState {
  show: (options?: { title?: string; subtitle?: string }) => void;
  showError: (options: {
    title?: string;
    message: string;
    dismissable?: boolean;
    onDismiss?: () => void;
  }) => void;
  hide: () => void;
}

const INITIAL_STATE: LoadingOverlayState = {
  visible: false,
  mode: "loading",
  title: undefined,
  subtitle: undefined,
  errorMessage: undefined,
  dismissable: false,
  onDismiss: undefined,
};

export const useLoadingOverlayStore = create<LoadingOverlayStore>()((set) => ({
  ...INITIAL_STATE,
  show: (options) =>
    set({
      visible: true,
      mode: "loading",
      title: options?.title,
      subtitle: options?.subtitle,
      errorMessage: undefined,
      dismissable: false,
      onDismiss: undefined,
    }),
  showError: (options) =>
    set({
      visible: true,
      mode: "error",
      title: options.title ?? "Đã xảy ra lỗi",
      subtitle: undefined,
      errorMessage: options.message,
      dismissable: options.dismissable ?? true,
      onDismiss: options.onDismiss,
    }),
  hide: () => set(INITIAL_STATE),
}));

export const LoadingModalService = {
  show: (options?: { title?: string; subtitle?: string }) => {
    useLoadingOverlayStore.getState().show(options);
  },
  showError: (options: {
    title?: string;
    message: string;
    dismissable?: boolean;
    onDismiss?: () => void;
  }) => {
    useLoadingOverlayStore.getState().showError(options);
  },
  hide: () => {
    useLoadingOverlayStore.getState().hide();
  },
};
