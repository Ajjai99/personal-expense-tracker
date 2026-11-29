import { Stack } from "expo-router";

import { Colors } from "@/theme";

export default function AuthLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: Colors.background },
        // Smooth transition between Login and Register
        animation: "fade",
        animationDuration: 250,
        animationTypeForReplace: "push",
      }}
    />
  );
}
