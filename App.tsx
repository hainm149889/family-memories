import "./src/theme/global.css";

import { LoadingOverlay } from "@components/loading-overlay";
import { GoogleOAuthBridge } from "@features/auth";
import { AppNavigation } from "@navigation/app-navigation";
import { AppQueryProvider } from "@services/query";
import { StatusBar } from "expo-status-bar";
import { HeroUINativeProvider } from "heroui-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaListener, SafeAreaProvider } from "react-native-safe-area-context";
import { Uniwind } from "uniwind";

const MyApp = () => {
  return (
    <SafeAreaProvider>
      <SafeAreaListener
        onChange={({ insets }) => {
          Uniwind.updateInsets(insets);
        }}
      >
        <GestureHandlerRootView style={{ flex: 1 }}>
          <HeroUINativeProvider>
            <AppQueryProvider>
              <GoogleOAuthBridge />
              <StatusBar style="auto" />
              <AppNavigation />
              <LoadingOverlay />
            </AppQueryProvider>
          </HeroUINativeProvider>
        </GestureHandlerRootView>
      </SafeAreaListener>
    </SafeAreaProvider>
  );
};

export default MyApp;
