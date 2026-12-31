import {
  CommonActions,
  createNavigationContainerRef,
  StackActions,
} from "@react-navigation/native";

import type {
  AuthStackParamList,
  RootStackParamList,
  UnauthStackParamList,
} from "./screen-types";

export type AppParamList = RootStackParamList & UnauthStackParamList & AuthStackParamList;

export const navigationRef = createNavigationContainerRef<AppParamList>();

export function navigate<RouteName extends keyof AppParamList>(
  ...args: undefined extends AppParamList[RouteName]
    ? [screen: RouteName] | [screen: RouteName, params: AppParamList[RouteName]]
    : [screen: RouteName, params: AppParamList[RouteName]]
): void {
  if (!navigationRef.isReady()) {
    return;
  }
  const [screen, params] = args;
  navigationRef.dispatch(CommonActions.navigate({ name: screen, params }));
}

export function replace<RouteName extends keyof AppParamList>(
  screen: RouteName,
  params?: AppParamList[RouteName],
): void {
  if (!navigationRef.isReady()) {
    return;
  }
  navigationRef.dispatch(StackActions.replace(screen, params));
}

export function goBack(): void {
  if (navigationRef.isReady() && navigationRef.canGoBack()) {
    navigationRef.goBack();
  }
}

export function popToTop(): void {
  if (navigationRef.isReady() && navigationRef.canGoBack()) {
    navigationRef.dispatch(StackActions.popToTop());
  }
}

export function reset(name: keyof RootStackParamList): void {
  if (!navigationRef.isReady()) {
    return;
  }
  navigationRef.dispatch(
    CommonActions.reset({
      index: 0,
      routes: [{ name }],
    }),
  );
}
