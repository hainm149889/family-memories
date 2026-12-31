import { Setup } from "@features/drive";
import { Feed } from "@features/memories";
import { MediaViewer } from "@features/player";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import { AppScreen, type AuthStackParamList } from "./screen-types";

const AuthStack = createNativeStackNavigator<AuthStackParamList>();

export const AuthNavigation = () => {
  return (
    <AuthStack.Navigator
      screenOptions={{
        headerShown: false,
        animation: "fade",
      }}
    >
      <AuthStack.Screen name={AppScreen.Setup} component={Setup} />
      <AuthStack.Screen name={AppScreen.Feed} component={Feed} />
      <AuthStack.Screen
        name={AppScreen.MediaViewer}
        component={MediaViewer}
        options={{
          presentation: "fullScreenModal",
          animation: "fade",
        }}
      />
    </AuthStack.Navigator>
  );
};
