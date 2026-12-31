import { Login } from "@features/auth";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import { AppScreen, type UnauthStackParamList } from "./screen-types";

const UnauthStack = createNativeStackNavigator<UnauthStackParamList>();

export const UnauthNavigation = () => {
  return (
    <UnauthStack.Navigator
      screenOptions={{
        headerShown: false,
        animation: "fade",
      }}
    >
      <UnauthStack.Screen name={AppScreen.Login} component={Login} />
    </UnauthStack.Navigator>
  );
};
