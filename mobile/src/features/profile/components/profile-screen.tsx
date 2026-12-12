import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState, type ReactNode } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import HeaderBackdrop from "@/components/layout/header-backdrop";
import { useAuthStore } from "@/store/auth-store";
import { showDialog } from "@/store/dialog-store";
import { useFinanceStore } from "@/store/finance-store";
import { Colors, FontSize, Radius, Shadow, Spacing } from "@/theme";
import type { IconName } from "@/types/finance";
import { formatMoney } from "@/utils/format";

/** "1 account" / "3 accounts" */
function plural(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

/**
 * Account tab: who is signed in (tap to edit), spending settings (monthly
 * limit, budgets, categories, accounts paid from) and security (password,
 * log out, delete account).
 */
export default function ProfileScreen() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const budgetCount = useFinanceStore((state) => state.budgets.length);
  const categoryCount = useFinanceStore((state) => state.categories.length);
  const accountCount = useFinanceStore((state) => state.accounts.length);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const initial = user?.name.trim().charAt(0).toUpperCase() || "?";

  function confirmLogout() {
    showDialog("Log out", "You'll need to log in again to see your data.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Log out",
        style: "destructive",
        onPress: () => {
          setIsLoggingOut(true);
          // The route guards send the user to Login once the session is cleared.
          void logout();
        },
      },
    ]);
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <HeaderBackdrop height={300} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.title} accessibilityRole="header">
          Account
        </Text>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Edit profile, ${user?.name ?? ""}, ${user?.email ?? ""}`}
          onPress={() => router.push("/edit-profile")}
          style={({ pressed }) => [styles.userCard, pressed && styles.pressed]}
        >
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initial}</Text>
          </View>
          <View style={styles.userText}>
            <Text style={styles.name} numberOfLines={1}>
              {user?.name}
            </Text>
            <Text style={styles.email} numberOfLines={1}>
              {user?.email}
            </Text>
          </View>
          <View style={styles.editButton}>
            <Ionicons name="pencil" size={17} color={Colors.onCharcoal} />
          </View>
        </Pressable>

        <Group title="Spending">
          <Row
            icon="flag-outline"
            title="Monthly limit"
            value={user?.monthlyLimit ? formatMoney(user.monthlyLimit) : "Not set"}
            onPress={() => router.push("/monthly-limit")}
          />
          <Row
            icon="pie-chart-outline"
            title="Budgets"
            value={`${budgetCount} active`}
            onPress={() => router.push("/budgets")}
          />
          <Row
            icon="pricetags-outline"
            title="Categories"
            value={String(categoryCount)}
            onPress={() => router.push("/categories")}
          />
          <Row
            icon="card-outline"
            title="Paid from"
            value={plural(accountCount, "account")}
            onPress={() => router.push("/accounts")}
            last
          />
        </Group>

        <Group title="Security">
          <Row
            icon="key-outline"
            title="Change password"
            onPress={() => router.push("/change-password")}
          />
          <Row
            icon="log-out-outline"
            title="Log out"
            onPress={confirmLogout}
            busy={isLoggingOut}
            chevron={false}
          />
          <Row
            icon="trash-outline"
            title="Delete account"
            hint="Opens a screen to permanently delete your account and data"
            onPress={() => router.push("/delete-account")}
            danger
            chevron={false}
            last
          />
        </Group>
      </ScrollView>
    </SafeAreaView>
  );
}

/** Small uppercase heading followed by a white card of rows. */
function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.group}>
      <Text style={styles.groupTitle} accessibilityRole="header">
        {title}
      </Text>
      <View style={styles.groupCard}>{children}</View>
    </View>
  );
}

interface RowProps {
  icon: IconName;
  title: string;
  /** Right-aligned current value, e.g. "₹30,000". */
  value?: string;
  hint?: string;
  onPress: () => void;
  /** Red text and icon, for destructive actions. */
  danger?: boolean;
  busy?: boolean;
  chevron?: boolean;
  /** The last row has no divider under it. */
  last?: boolean;
}

/** One settings row: charcoal tile with a lemon icon, title, value and chevron. */
function Row({
  icon,
  title,
  value,
  hint,
  onPress,
  danger = false,
  busy = false,
  chevron = true,
  last = false,
}: RowProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={value ? `${title}, ${value}` : title}
      accessibilityHint={hint}
      accessibilityState={{ busy }}
      disabled={busy}
      onPress={onPress}
      style={({ pressed }) => [styles.row, !last && styles.rowDivider, pressed && styles.pressed]}
    >
      <View style={[styles.rowIcon, danger && styles.rowIconDanger]}>
        <Ionicons name={icon} size={18} color={danger ? Colors.danger : Colors.lemon} />
      </View>
      <Text style={[styles.rowTitle, danger && styles.rowTitleDanger]}>{title}</Text>
      {busy ? (
        <ActivityIndicator color={Colors.textMuted} />
      ) : (
        <>
          {value && <Text style={styles.rowValue}>{value}</Text>}
          {chevron && <Ionicons name="chevron-forward" size={18} color={Colors.icon} />}
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    paddingHorizontal: 20,
    paddingBottom: Spacing.xl,
    gap: Spacing.xl,
  },
  title: {
    color: Colors.text,
    fontSize: 28,
    fontWeight: "800",
    letterSpacing: -0.5,
    paddingTop: Spacing.md,
    marginBottom: -Spacing.xs,
  },
  pressed: {
    opacity: 0.8,
  },
  userCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: Spacing.lg,
    borderRadius: Radius.xxl,
    backgroundColor: Colors.charcoal,
    ...Shadow.raised,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.lemon,
    borderWidth: 3,
    borderColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    color: Colors.charcoal,
    fontSize: FontSize.xl,
    fontWeight: "800",
  },
  userText: {
    flex: 1,
    minWidth: 0,
  },
  name: {
    color: Colors.onCharcoal,
    fontSize: FontSize.lg + 1,
    fontWeight: "800",
  },
  email: {
    color: Colors.onCharcoalMuted,
    fontSize: FontSize.base - 1,
    marginTop: 2,
  },
  editButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  group: {
    gap: 10,
  },
  groupTitle: {
    color: Colors.textMuted,
    fontSize: FontSize.md,
    fontWeight: "700",
    letterSpacing: 0.6,
    textTransform: "uppercase",
    marginLeft: Spacing.xs,
  },
  groupCard: {
    borderRadius: 22,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.xs,
    backgroundColor: Colors.surface,
    ...Shadow.card,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    minHeight: 54,
  },
  rowDivider: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  rowIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: Colors.charcoal,
    alignItems: "center",
    justifyContent: "center",
  },
  rowIconDanger: {
    backgroundColor: Colors.dangerTint,
  },
  rowTitle: {
    flex: 1,
    color: Colors.text,
    fontSize: FontSize.base,
    fontWeight: "600",
  },
  rowTitleDanger: {
    color: Colors.danger,
  },
  rowValue: {
    color: Colors.textSecondary,
    fontSize: FontSize.base - 1,
  },
});
