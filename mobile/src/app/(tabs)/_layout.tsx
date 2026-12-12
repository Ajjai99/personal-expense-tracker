import { Tabs } from "expo-router/js-tabs";
import { useEffect } from "react";

import CustomTabBar from "@/components/layout/custom-tab-bar";
import { useFinanceStore } from "@/store/finance-store";
import { Colors } from "@/theme";

export default function TabLayout() {
  const status = useFinanceStore((state) => state.status);
  const load = useFinanceStore((state) => state.load);

  // Load the user's data the first time the app opens after signing in.
  useEffect(() => {
    if (status === "idle") void load();
  }, [status, load]);

  return (
    <Tabs
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: Colors.background },
      }}
    >
      <Tabs.Screen name="dashboard" options={{ title: "Home" }} />
      <Tabs.Screen name="activity" options={{ title: "Transactions" }} />
      <Tabs.Screen name="insights" options={{ title: "Insights" }} />
      <Tabs.Screen name="profile" options={{ title: "Account" }} />
    </Tabs>
  );
}
