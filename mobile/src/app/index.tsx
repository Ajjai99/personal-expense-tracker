import { Redirect } from "expo-router";

import { useAuthStore } from "@/store/auth-store";

/**
 * Entry route. Shows nothing while the saved session is checked (the splash
 * screen is still visible), then sends the user to Login, the welcome setup
 * (new accounts) or the Dashboard.
 */
export default function Index() {
  const status = useAuthStore((state) => state.status);
  const needsSetup = useAuthStore((state) => state.user?.onboardingCompleted === false);

  if (status === "restoring") return null;
  if (status === "signedOut") return <Redirect href="/(auth)/login" />;
  return <Redirect href={needsSetup ? "/onboarding" : "/(tabs)/dashboard"} />;
}
