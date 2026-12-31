import type { MemoryItem } from "@features/memories";

export enum AppScreen {
  Splash = "Splash",
  AuthNavigation = "AuthNavigation",
  UnauthNavigation = "UnauthNavigation",
  NotFound = "NotFound",

  // Unauthenticated screens
  Login = "Login",

  // Authenticated screens
  Setup = "Setup",
  Feed = "Feed",
  MediaViewer = "MediaViewer",
}

export type RootStackParamList = {
  [AppScreen.Splash]: undefined;
  [AppScreen.AuthNavigation]: undefined;
  [AppScreen.UnauthNavigation]: undefined;
  [AppScreen.NotFound]: undefined;
};

export type UnauthStackParamList = {
  [AppScreen.Login]: undefined;
};

export type AuthStackParamList = {
  [AppScreen.Setup]: undefined;
  [AppScreen.Feed]: undefined;
  [AppScreen.MediaViewer]: {
    initialItem: MemoryItem;
    items?: readonly MemoryItem[];
  };
};
