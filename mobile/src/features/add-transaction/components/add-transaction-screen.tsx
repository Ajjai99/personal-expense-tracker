import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import Chip from "@/components/ui/chip";
import GradientButton from "@/components/ui/gradient-button";
import OptionSheet, { type SheetOption } from "@/components/ui/option-sheet";
import SegmentedControl, { type SegmentOption } from "@/components/ui/segmented-control";
import { useFinanceStore } from "@/store/finance-store";
import { Colors, FontSize, Radius, Spacing } from "@/theme";
import type { Account, IconName, TransactionType } from "@/types/finance";
import { addDays, formatFullDate, formatRelativeDay, startOfDay } from "@/utils/date";

import {
  amountInputToPaise,
  applyKey,
  formatAmountInput,
  type KeypadKey,
} from "../amount-input";
import AmountKeypad from "./amount-keypad";
import FormRow from "./form-row";

const typeOptions: SegmentOption<TransactionType>[] = [
  { label: "Expense", value: "expense", icon: "arrow-down" },
  { label: "Income", value: "income", icon: "arrow-up" },
  { label: "Transfer", value: "transfer", icon: "swap-horizontal" },
];

const titles: Record<TransactionType, string> = {
  expense: "Add Expense",
  income: "Add Income",
  transfer: "Add Transfer",
};

const quickActions: { label: string; icon: IconName }[] = [
  { label: "Scan Receipt", icon: "scan-outline" },
  { label: "Voice", icon: "mic-outline" },
  { label: "Upload", icon: "image-outline" },
];

/** How many past days the date picker offers (today included). */
const DATE_CHOICES = 7;

type Sheet = "account" | "toAccount" | "date" | null;

function accountLabel(account: Account | undefined) {
  if (!account) return "";
  return account.mask ? `${account.name} ··${account.mask}` : account.name;
}

export default function AddTransactionScreen() {
  const router = useRouter();
  const categories = useFinanceStore((state) => state.categories);
  const accounts = useFinanceStore((state) => state.accounts);
  const addTransaction = useFinanceStore((state) => state.addTransaction);

  const [today] = useState(() => startOfDay(new Date()));
  const [type, setType] = useState<TransactionType>("expense");
  const [amount, setAmount] = useState("");
  const [categoryId, setCategoryId] = useState<string | undefined>();
  const [accountId, setAccountId] = useState(accounts[0]?.id ?? "");
  const [toAccountId, setToAccountId] = useState(accounts[1]?.id ?? "");
  const [daysAgo, setDaysAgo] = useState(0);
  const [note, setNote] = useState("");
  const [sheet, setSheet] = useState<Sheet>(null);

  const isTransfer = type === "transfer";
  const visibleCategories = categories.filter((category) => category.kind === type);
  const category = categories.find((c) => c.id === categoryId);
  const account = accounts.find((a) => a.id === accountId);
  const toAccount = accounts.find((a) => a.id === toAccountId);
  const selectedDay = addDays(today, -daysAgo);
  const amountInPaise = amountInputToPaise(amount);

  const canSubmit =
    amountInPaise > 0 &&
    Boolean(account) &&
    (isTransfer ? Boolean(toAccount) && toAccountId !== accountId : Boolean(category));

  const accountOptions: SheetOption<string>[] = accounts.map((a) => ({
    value: a.id,
    label: accountLabel(a),
  }));

  const dateOptions: SheetOption<string>[] = Array.from({ length: DATE_CHOICES }, (_, i) => {
    const day = addDays(today, -i);
    return { value: String(i), label: formatRelativeDay(day, today), description: formatFullDate(day) };
  });

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/(tabs)/dashboard");
  };

  const handleTypeChange = (next: TransactionType) => {
    setType(next);
    // Categories differ per type; clear a selection that no longer applies.
    if (!categories.some((c) => c.id === categoryId && c.kind === next)) {
      setCategoryId(undefined);
    }
  };

  const handleFromAccount = (id: string) => {
    // Keep the two transfer accounts different by swapping them.
    if (id === toAccountId) setToAccountId(accountId);
    setAccountId(id);
  };

  const handleSubmit = () => {
    if (!canSubmit) return;

    // Keep the current time of day so the new entry sorts sensibly within its day.
    const now = new Date();
    const date = new Date(selectedDay);
    date.setHours(now.getHours(), now.getMinutes(), now.getSeconds(), now.getMilliseconds());

    const trimmedNote = note.trim();
    const merchant = isTransfer
      ? `Transfer to ${toAccount?.name ?? "account"}`
      : trimmedNote || category?.name || "Transaction";

    addTransaction({
      type,
      amount: amountInPaise,
      categoryId: isTransfer ? undefined : categoryId,
      accountId,
      toAccountId: isTransfer ? toAccountId : undefined,
      merchant,
      note: trimmedNote && trimmedNote !== merchant ? trimmedNote : undefined,
      date: date.toISOString(),
      isRecurring: false,
    });

    goBack();
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          hitSlop={10}
          onPress={goBack}
          style={styles.backButton}
        >
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </Pressable>
        <Text style={styles.headerTitle}>{titles[type]}</Text>
      </View>

      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        showsVerticalScrollIndicator={false}
      >
        <SegmentedControl size="sm" options={typeOptions} value={type} onChange={handleTypeChange} />

        {/* Amount */}
        <View style={styles.amountSection} accessible accessibilityLabel={`Amount ${formatAmountInput(amount)}`}>
          <View style={styles.amountRow}>
            <Text
              style={[styles.amountText, !amount && styles.amountPlaceholder]}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {formatAmountInput(amount)}
            </Text>
            <View style={styles.cursor} />
          </View>
          <Text style={styles.amountHint}>Enter amount</Text>
        </View>

        {/* Quick actions (not yet available) */}
        <View style={styles.quickActions}>
          {quickActions.map((action) => (
            <Pressable
              key={action.label}
              accessibilityRole="button"
              onPress={() =>
                Alert.alert(action.label, "This option will be available in a future release.")
              }
              style={({ pressed }) => [styles.quickAction, pressed && styles.pressed]}
            >
              <Ionicons name={action.icon} size={20} color={Colors.text} />
              <Text style={styles.quickActionText}>{action.label}</Text>
            </Pressable>
          ))}
        </View>

        {/* Category or transfer destination */}
        {isTransfer ? (
          <FormRow
            icon="arrow-forward-circle-outline"
            label="To"
            value={accountLabel(toAccount)}
            onPress={() => setSheet("toAccount")}
          />
        ) : (
          <>
            <Text style={styles.sectionLabel}>Category</Text>
            <View style={styles.chips}>
              {visibleCategories.map((c) => (
                <Chip
                  key={c.id}
                  label={c.name}
                  icon={c.icon}
                  selected={c.id === categoryId}
                  onPress={() => setCategoryId(c.id)}
                />
              ))}
            </View>
          </>
        )}

        <View style={styles.rows}>
          <FormRow
            icon="wallet-outline"
            label={isTransfer ? "From" : "Account"}
            value={accountLabel(account)}
            onPress={() => setSheet("account")}
          />
          <FormRow
            icon="calendar-outline"
            label="Date"
            value={
              daysAgo === 0
                ? `Today, ${formatFullDate(selectedDay)}`
                : formatFullDate(selectedDay)
            }
            onPress={() => setSheet("date")}
          />
          <FormRow icon="document-text-outline" label="Note">
            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder="Add a note (optional)"
              placeholderTextColor={Colors.textMuted}
              style={styles.noteInput}
              returnKeyType="done"
              maxLength={80}
            />
          </FormRow>
        </View>
      </ScrollView>

      {/* Keypad + submit stay pinned to the bottom */}
      <View style={styles.footer}>
        <AmountKeypad
          onKey={(key: KeypadKey) => setAmount((current) => applyKey(current, key))}
          onClear={() => setAmount("")}
        />
        <GradientButton label={titles[type]} onPress={handleSubmit} disabled={!canSubmit} />
      </View>

      <OptionSheet
        visible={sheet === "account"}
        title={isTransfer ? "From account" : "Account"}
        options={accountOptions}
        selected={accountId}
        onSelect={handleFromAccount}
        onClose={() => setSheet(null)}
      />
      <OptionSheet
        visible={sheet === "toAccount"}
        title="To account"
        options={accountOptions.filter((option) => option.value !== accountId)}
        selected={toAccountId}
        onSelect={setToAccountId}
        onClose={() => setSheet(null)}
      />
      <OptionSheet
        visible={sheet === "date"}
        title="Date"
        options={dateOptions}
        selected={String(daysAgo)}
        onSelect={(value) => setDaysAgo(Number(value))}
        onClose={() => setSheet(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  pressed: {
    opacity: 0.75,
  },
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
  },
  backButton: {
    padding: 2,
  },
  headerTitle: {
    color: Colors.text,
    fontSize: FontSize.xl,
    fontWeight: "700",
  },
  scrollContent: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
    gap: Spacing.md,
  },

  // Amount
  amountSection: {
    alignItems: "center",
    paddingVertical: Spacing.sm,
  },
  amountRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    maxWidth: "100%",
  },
  amountText: {
    color: Colors.text,
    fontSize: 40,
    fontWeight: "800",
    letterSpacing: -1,
    flexShrink: 1,
  },
  amountPlaceholder: {
    color: Colors.textSecondary,
  },
  cursor: {
    width: 2,
    height: 38,
    borderRadius: 1,
    backgroundColor: Colors.primary,
  },
  amountHint: {
    color: Colors.textSecondary,
    fontSize: FontSize.md,
    marginTop: 2,
  },

  // Quick actions
  quickActions: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  quickAction: {
    flex: 1,
    height: 60,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  quickActionText: {
    color: Colors.text,
    fontSize: FontSize.sm,
  },

  // Category
  sectionLabel: {
    color: Colors.text,
    fontSize: FontSize.base,
    fontWeight: "700",
    marginBottom: -Spacing.xs,
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
  },

  rows: {
    gap: Spacing.sm,
  },
  noteInput: {
    flex: 1,
    height: "100%",
    textAlign: "right",
    color: Colors.text,
    fontSize: FontSize.md,
  },

  footer: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.sm,
    gap: Spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.border,
    backgroundColor: Colors.background,
  },
});
