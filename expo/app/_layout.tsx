// Gesture handler must load before navigation modules (Expo Router requirement).
import { GestureHandlerRootView } from "react-native-gesture-handler";
import "../global.css";
import Constants from "expo-constants";
import { Stack, ThemeProvider } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { colorScheme } from "nativewind";
import { useLayoutEffect } from "react";
import { Platform } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { ApiGate } from "../components/api-gate";
import { SimulatorGuard } from "../components/simulator-guard";
import { platformStackOptions } from "../components/native/stackOptions";
import { OSBridge } from "../components/os/OSBridge";
import { ExpandHost } from "../components/ui/ExpandCard";
import { ReduceMotionSync, useEntranceReady } from "../lib/motion";
import { navigationThemes, useAppColorScheme } from "../lib/theme";
import { ToastHost } from "../components/ui/Toast";

// Only the web build has a document; the phone's type check has no DOM types.
declare const document: {
  documentElement: { classList: { toggle(token: string, force?: boolean): void } };
};

const userInterfaceStyle = Constants.expoConfig?.userInterfaceStyle ?? "light";

export default function RootLayout() {
  const scheme = useAppColorScheme();
  const entranceReady = useEntranceReady();

  useLayoutEffect(() => {
    // Native applies app.json's userInterfaceStyle itself; on web nothing reads it, so seed NativeWind's store.
    if (Platform.OS !== "web") return;
    colorScheme.set(userInterfaceStyle === "automatic" ? "system" : userInterfaceStyle);
  }, []);

  useLayoutEffect(() => {
    // NativeWind's web store follows the OS while unpinned but only toggles <html>'s `dark` class from set().
    if (Platform.OS !== "web") return;
    document.documentElement.classList.toggle("dark", scheme === "dark");
  }, [scheme]);

  // A few milliseconds on Android and web, while storage answers which screens have had their entrance.
  if (!entranceReady) return null;

  return (
    // Native gesture components need this root, and Expo Router does not provide it.
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
            <SimulatorGuard>
              <ThemeProvider value={navigationThemes[scheme]}>
                <ReduceMotionSync />
                <OSBridge />
                <StatusBar style="auto" />
                <ExpandHost>
                  <ApiGate>
                    <Stack
                      screenOptions={{
                        headerShown: false,
                        ...platformStackOptions,
                      }}
                    >
                      <Stack.Screen name="(tabs)" options={{ title: "Back" }} />
                      <Stack.Screen
                        name="add"
                        options={{
                          presentation: "formSheet",
                          sheetAllowedDetents: "fitToContents",
                          sheetGrabberVisible: true,
                          headerShown: true,
                          title: "Add meal",
                        }}
                      />
                      <Stack.Screen name="sign-in" options={{ presentation: "modal", headerShown: true, title: "Sign in" }} />
                      <Stack.Screen name="goals" options={{ presentation: "modal", headerShown: true, title: "Your goals" }} />
                      <Stack.Screen name="privacy" options={{ headerShown: true, title: "Privacy" }} />
                    </Stack>
                  </ApiGate>
                </ExpandHost>
                <ToastHost />
              </ThemeProvider>
            </SimulatorGuard>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
