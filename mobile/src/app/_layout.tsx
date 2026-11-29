import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";

import { Colors } from "@/theme";

export default function RootLayout() {
  return (
    <>
      <StatusBar style="light" />

      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: Colors.background },
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="add-expense" options={{ animation: "slide_from_right" }} />
        <Stack.Screen name="budgets" />
      </Stack>
    </>
  );
}
