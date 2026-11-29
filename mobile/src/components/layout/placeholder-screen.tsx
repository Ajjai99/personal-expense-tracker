import { StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import EmptyState from "@/components/ui/empty-state";
import { Colors } from "@/theme";
import type { IconName } from "@/types/finance";

import ScreenHeader from "./screen-header";

interface PlaceholderScreenProps {
  title: string;
  icon?: IconName;
  subtitle?: string;
  /**
   * Show a back button. Needed for stack screens (e.g. Budgets) that hide the
   * native header; tabs don't need one.
   */
  showBack?: boolean;
}

/** Temporary body for screens that are routed but not designed or built yet. */
export default function PlaceholderScreen({
  title,
  icon = "construct-outline",
  subtitle = "This screen is coming soon.",
  showBack = false,
}: PlaceholderScreenProps) {
  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      {showBack && <ScreenHeader title={title} />}
      <View style={styles.body}>
        <EmptyState icon={icon} title={title} message={subtitle} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  body: {
    flex: 1,
  },
});
