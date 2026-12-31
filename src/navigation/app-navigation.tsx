import { Splash } from "@app/screens/splash";
import { useAppStore } from "@app/store";
import { useAuthStore } from "@core/session";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { NotFound } from "@shared/screens/not-found";
import { Keyboard } from "react-native";

import { AuthNavigation } from "./auth-navigation";
import { navigationRef } from "./navigation-service";
import { AppScreen, type RootStackParamList } from "./screen-types";
import { UnauthNavigation } from "./unauth-navigation";

const RootStack = createNativeStackNavigator<RootStackParamList>();

export const AppNavigation = () => {
  const isAuthenticated = useAuthStore(
    (state) => state.authState.status === "authenticated",
  );
  const isSplashMounted = useAppStore((state) => state.isSplashMounted);

  if (!isSplashMounted) {
    return <Splash />;
  }

  return (
    <NavigationContainer
      ref={navigationRef}
      onStateChange={() => {
        Keyboard.dismiss();
      }}
    >
      <RootStack.Navigator
        screenOptions={{
          headerShown: false,
          keyboardHandlingEnabled: true,
          animation: "none",
        }}
      >
        {isAuthenticated ? (
          <RootStack.Screen
            name={AppScreen.AuthNavigation}
            component={AuthNavigation}
          />
        ) : (
          <RootStack.Screen
            name={AppScreen.UnauthNavigation}
            component={UnauthNavigation}
          />
        )}
        <RootStack.Screen name={AppScreen.NotFound} component={NotFound} />
      </RootStack.Navigator>
    </NavigationContainer>
  );
};
