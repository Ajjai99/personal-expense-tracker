import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import type { BottomTabBarProps } from "expo-router/js-tabs";
import type { ComponentProps } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Colors, FontSize, Gradients } from "@/theme";

type IconName = ComponentProps<typeof Ionicons>["name"];

interface TabItem {
  /** Must match the route file name inside `src/app/(tabs)/`. */
  name: string;
  label: string;
  icon: IconName;
  activeIcon: IconName;
}

const leftTabs: TabItem[] = [
  { name: "dashboard", label: "Home", icon: "home-outline", activeIcon: "home" },
  {
    name: "activity",
    label: "Activity",
    icon: "document-text-outline",
    activeIcon: "document-text",
  },
];

const rightTabs: TabItem[] = [
  {
    name: "insights",
    label: "Insights",
    icon: "stats-chart-outline",
    activeIcon: "stats-chart",
  },
  { name: "profile", label: "Profile", icon: "person-outline", activeIcon: "person" },
];

export default function CustomTabBar({
  state,
  emitter,
  navigateToTab,
  insets,
}: BottomTabBarProps) {
  const router = useRouter();

  const renderTab = (item: TabItem) => {
    const route = state.routes.find((r) => r.name === item.name);
    if (!route) return null;

    const isFocused = state.routes[state.index]?.key === route.key;

    const handlePress = () => {
      const event = emitter.emit({
        type: "tabPress",
        target: route.key,
        canPreventDefault: true,
      });

      if (!isFocused && !event.defaultPrevented) {
        navigateToTab(route.key);
      }
    };

    return (
      <Pressable
        key={item.name}
        accessibilityRole="tab"
        accessibilityState={{ selected: isFocused }}
        accessibilityLabel={item.label}
        onPress={handlePress}
        style={({ pressed }) => [styles.tabItem, pressed && styles.pressed]}
      >
        <Ionicons
          name={isFocused ? item.activeIcon : item.icon}
          size={21}
          color={isFocused ? Colors.primaryLight : Colors.textMuted}
        />
        <Text style={[styles.tabLabel, isFocused && styles.activeTabLabel]}>
          {item.label}
        </Text>
      </Pressable>
    );
  };

  return (
    <View style={[styles.container, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      <View style={styles.row}>
        {leftTabs.map(renderTab)}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add transaction"
          onPress={() => router.push("/add-expense")}
          style={({ pressed }) => [styles.addButtonWrapper, pressed && styles.pressed]}
        >
          <LinearGradient
            colors={Gradients.primary}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.addButton}
          >
            <Ionicons name="add" size={34} color={Colors.text} />
          </LinearGradient>
        </Pressable>

        {rightTabs.map(renderTab)}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.tabBar,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: 8,
  },
  row: {
    height: 57,
    flexDirection: "row",
    alignItems: "center",
  },
  tabItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  pressed: {
    opacity: 0.75,
  },
  tabLabel: {
    color: Colors.textMuted,
    fontSize: FontSize.xxs,
    fontWeight: "500",
  },
  activeTabLabel: {
    color: Colors.primaryLight,
    fontWeight: "700",
  },
  addButtonWrapper: {
    width: 61,
    alignItems: "center",
    justifyContent: "center",
    marginTop: -22,
  },
  addButton: {
    width: 55,
    height: 55,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#D3B3FF",
    elevation: 10,
    shadowColor: Colors.primary,
    shadowOpacity: 0.5,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
  },
});
