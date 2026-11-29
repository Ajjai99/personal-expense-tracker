import { Redirect } from "expo-router";

import { useAuthStore } from "@/store/auth-store";

/**
 * Entry route. Shows nothing while the saved session is checked (the splash
 * screen is still visible), then sends the user to the right place.
 */
export default function Index() {
  const status = useAuthStore((state) => state.status);

  if (status === "restoring") return null;
  return <Redirect href={status === "signedIn" ? "/(tabs)/dashboard" : "/(auth)/login"} />;
}
