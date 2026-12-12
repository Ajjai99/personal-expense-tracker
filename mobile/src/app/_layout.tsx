import { SplashScreen, Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { useReducedMotion } from "react-native-reanimated";

import LaunchAnimation from "@/components/layout/launch-animation";
import AppDialog from "@/components/ui/app-dialog";
import Toast from "@/components/ui/toast";
import { useAuthStore } from "@/store/auth-store";
import { Colors } from "@/theme";

// Keep the native splash screen up until we know whether the user is signed in,
// so they never see the login screen flash before their dashboard.
void SplashScreen.preventAutoHideAsync();

/**
 * Root navigator.
 *
 * `Stack.Protected` decides which screens exist for the current auth state:
 * signed-out users can only reach (auth); a brand-new account only the welcome
 * setup (onboarding); everyone else the app.
 * Logging in or out flips the guards and Expo Router redirects automatically
 * to the first available screen, `index`, which then sends the user onwards.
 *
 * No `anchor` is set on purpose: an anchor keeps `index` permanently at the
 * bottom of the history, so Android's Back button on the Dashboard would land
 * on `index` and be redirected straight back, and the app could never be left.
 */
export default function RootLayout() {
  const status = useAuthStore((state) => state.status);
  // A new account sees the welcome setup until it's finished or skipped.
  const needsSetup = useAuthStore((state) => state.user?.onboardingCompleted === false);
  const restoreSession = useAuthStore((state) => state.restoreSession);
  // The wallet launch animation plays on every cold start, unless the phone
  // asks for reduced motion.
  const reduceMotion = useReducedMotion();
  const [showLaunch, setShowLaunch] = useState(!reduceMotion);

  useEffect(() => {
    void restoreSession();
  }, [restoreSession]);

  // Without the animation, keep the native splash until the session is known.
  useEffect(() => {
    if (!showLaunch && status !== "restoring") SplashScreen.hide();
  }, [showLaunch, status]);

  return (
    <>
      <StatusBar style="dark" />

      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: Colors.background },
        }}
      >
        {/* Always available: sends the user to login or the dashboard. */}
        <Stack.Screen name="index" />

        <Stack.Protected guard={status === "signedOut"}>
          <Stack.Screen name="(auth)" />
        </Stack.Protected>

        <Stack.Protected guard={status === "signedIn" && needsSetup}>
          <Stack.Screen name="onboarding" options={{ gestureEnabled: false }} />
        </Stack.Protected>

        <Stack.Protected guard={status === "signedIn" && !needsSetup}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="add-expense" options={{ animation: "slide_from_right" }} />
          <Stack.Screen name="transaction/[id]" options={{ animation: "slide_from_right" }} />
          <Stack.Screen name="budgets" />
          <Stack.Screen name="accounts" />
          <Stack.Screen name="categories" />
          <Stack.Screen name="edit-profile" />
          <Stack.Screen name="monthly-limit" />
          <Stack.Screen name="change-password" />
          <Stack.Screen name="delete-account" />
        </Stack.Protected>
      </Stack>

      {/* Short confirmations ("Account deleted") shown above every screen. */}
      <Toast />
      {/* Themed confirmation dialogs (showDialog), above everything else. */}
      <AppDialog />

      {/* Starts on the same frame as the native splash, which it then replaces. */}
      {showLaunch && (
        <LaunchAnimation
          ready={status !== "restoring"}
          onShown={() => SplashScreen.hide()}
          onFinish={() => setShowLaunch(false)}
        />
      )}
    </>
  );
}
