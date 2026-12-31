import {
  focusManager,
  MutationCache,
  QueryCache,
  QueryClient,
} from "@tanstack/react-query";
import { AppState, type AppStateStatus } from "react-native";

function onAppStateChange(status: AppStateStatus) {
  focusManager.setFocused(status === "active");
}

AppState.addEventListener("change", onAppStateChange);

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60 * 1000,
      gcTime: 10 * 60 * 1000,
      retry: false,
      refetchOnWindowFocus: true,
      refetchOnReconnect: true,
    },
    mutations: {
      retry: 0,
    },
  },
  queryCache: new QueryCache({
    onError: (error) => {
      if (__DEV__) {
        console.warn("[TanStack Query - Query Error]:", error);
      }
    },
  }),
  mutationCache: new MutationCache({
    onError: (error) => {
      if (__DEV__) {
        console.warn("[TanStack Query - Mutation Error]:", error);
      }
    },
  }),
});
