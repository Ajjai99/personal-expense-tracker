import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import type { BottomTabBarProps } from "expo-router/js-tabs";
import type { ComponentProps } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

import { Colors, FontSize, Shadow } from "@/theme";
import { selectionFeedback, tapFeedback } from "@/utils/haptics";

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
  { name: "activity", label: "Transactions", icon: "list-outline", activeIcon: "list" },
];

const rightTabs: TabItem[] = [
  {
    name: "insights",
    label: "Insights",
    icon: "stats-chart-outline",
    activeIcon: "stats-chart",
  },
  { name: "profile", label: "Account", icon: "person-outline", activeIcon: "person" },
];

/** White bar with rounded top corners and a raised lemon "+" in the middle. */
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
        selectionFeedback();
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
          size={22}
          color={isFocused ? Colors.primaryLight : Colors.textMuted}
        />
        <Text
          style={[styles.tabLabel, isFocused && styles.activeTabLabel]}
          numberOfLines={1}
        >
          {item.label}
        </Text>
      </Pressable>
    );
  };

  return (
    <View style={[styles.container, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      <View style={styles.row}>
        {leftTabs.map(renderTab)}
        <AddButton
          onPress={() => {
            tapFeedback();
            router.push("/add-expense");
          }}
        />
        {rightTabs.map(renderTab)}
      </View>
    </View>
  );
}

/** Lemon circle that springs down a little while pressed. */
function AddButton({ onPress }: { onPress: () => void }) {
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  return (
    <View style={styles.addSlot}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Add transaction"
        onPress={onPress}
        onPressIn={() => {
          scale.set(withSpring(0.9, { damping: 15, stiffness: 300 }));
        }}
        onPressOut={() => {
          scale.set(withSpring(1, { damping: 12, stiffness: 250 }));
        }}
      >
        <Animated.View style={[styles.addButton, animatedStyle]}>
          <Ionicons name="add" size={32} color={Colors.charcoal} />
        </Animated.View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.tabBar,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: 10,
    shadowColor: Colors.charcoal,
    shadowOpacity: 0.08,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: -6 },
    elevation: 12,
  },
  row: {
    height: 54,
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
    opacity: 0.7,
  },
  tabLabel: {
    color: Colors.textMuted,
    fontSize: FontSize.xs,
    fontWeight: "600",
  },
  activeTabLabel: {
    color: Colors.primaryLight,
    fontWeight: "700",
  },
  addSlot: {
    width: 72,
    alignItems: "center",
  },
  addButton: {
    width: 62,
    height: 62,
    marginTop: -36,
    borderRadius: 31,
    borderWidth: 5,
    borderColor: Colors.background,
    backgroundColor: Colors.lemon,
    alignItems: "center",
    justifyContent: "center",
    ...Shadow.raised,
  },
});
