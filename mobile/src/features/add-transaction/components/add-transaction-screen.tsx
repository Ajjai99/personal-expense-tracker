import { useRouter } from "expo-router";
import { useReducer, useState } from "react";
import { Alert, ScrollView, StyleSheet, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import ScreenHeader, { useGoBack } from "@/components/layout/screen-header";
import FormError from "@/components/ui/form-error";
import GradientButton from "@/components/ui/gradient-button";
import OptionSheet from "@/components/ui/option-sheet";
import SegmentedControl, { type SegmentOption } from "@/components/ui/segmented-control";
import { toApiError } from "@/services/api-error";
import { useFinanceStore } from "@/store/finance-store";
import { Colors, FontSize, Spacing } from "@/theme";
import type { TransactionType } from "@/types/finance";
import { startOfDay } from "@/utils/date";

import {
  buildDateOptions,
  buildNewTransaction,
  canSubmitTransaction,
  categoriesForType,
  createInitialFormState,
  formatAccountLabel,
  formatSelectedDate,
  NOTE_MAX_LENGTH,
  transactionFormReducer,
} from "../transaction-form";
import AmountDisplay from "./amount-display";
import AmountKeypad from "./amount-keypad";
import CategoryPicker from "./category-picker";
import FormRow from "./form-row";
import QuickActions from "./quick-actions";

const TYPE_OPTIONS: SegmentOption<TransactionType>[] = [
  { label: "Expense", value: "expense", icon: "arrow-down" },
  { label: "Income", value: "income", icon: "arrow-up" },
  { label: "Transfer", value: "transfer", icon: "swap-horizontal" },
];

/** Screen title and submit button text per type. */
const TITLES: Record<TransactionType, string> = {
  expense: "Add Expense",
  income: "Add Income",
  transfer: "Add Transfer",
};

/** Which bottom-sheet picker is open, if any. */
type OpenSheet = "account" | "toAccount" | "date" | null;

/**
 * Add Expense / Income / Transfer screen (opened by the tab bar's + button).
 *
 * Form state and rules live in `transaction-form.ts`; this component only
 * renders them and dispatches user actions.
 */
export default function AddTransactionScreen() {
  const router = useRouter();
  const goBack = useGoBack();
  const categories = useFinanceStore((state) => state.categories);
  const accounts = useFinanceStore((state) => state.accounts);
  const addTransaction = useFinanceStore((state) => state.addTransaction);

  const [form, dispatch] = useReducer(transactionFormReducer, accounts, createInitialFormState);
  const [openSheet, setOpenSheet] = useState<OpenSheet>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  // Midnight today, fixed while the screen is open; anchors the date picker.
  const [today] = useState(() => startOfDay(new Date()));

  const isTransfer = form.type === "transfer";
  const account = accounts.find((a) => a.id === form.accountId);
  const toAccount = accounts.find((a) => a.id === form.toAccountId);
  const canSubmit = canSubmitTransaction(form, categories, accounts);

  const accountOptions = accounts.map((a) => ({ value: a.id, label: formatAccountLabel(a) }));
  const closeSheet = () => setOpenSheet(null);

  /** Saves to the server; closes the screen on success, shows the error otherwise. */
  async function handleSubmit() {
    if (!canSubmit || isSaving) return;
    setIsSaving(true);
    setSaveError(null);
    try {
      await addTransaction(
        buildNewTransaction(form, { categories, accounts, today, now: new Date() }),
      );
      goBack();
    } catch (error) {
      setSaveError(toApiError(error).message);
      setIsSaving(false);
    }
  }

  function handleQuickAction(_action: string, label: string) {
    Alert.alert(label, "This option will be available in a future release.");
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <ScreenHeader title={TITLES[form.type]} onBack={goBack} />

      {/* Scrollable form; the keypad below stays fixed */}
      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.formContent}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        showsVerticalScrollIndicator={false}
      >
        <SegmentedControl
          size="sm"
          options={TYPE_OPTIONS}
          value={form.type}
          onChange={(value) => dispatch({ type: "setType", value, categories })}
        />

        <AmountDisplay value={form.amount} />

        <QuickActions onPress={handleQuickAction} />

        {/* Transfers pick a destination account instead of a category. */}
        {isTransfer ? (
          <FormRow
            icon="arrow-forward-circle-outline"
            label="To"
            value={formatAccountLabel(toAccount)}
            onPress={() => setOpenSheet("toAccount")}
          />
        ) : (
          <CategoryPicker
            categories={categoriesForType(categories, form.type)}
            selectedId={form.categoryId}
            onSelect={(categoryId) => dispatch({ type: "selectCategory", categoryId })}
            // Opens Manage Categories with the "New category" form for this type.
            onCreate={() =>
              router.push({ pathname: "/categories", params: { create: form.type } })
            }
          />
        )}

        <View style={styles.rows}>
          <FormRow
            icon="wallet-outline"
            label={isTransfer ? "From" : "Account"}
            value={formatAccountLabel(account)}
            onPress={() => setOpenSheet("account")}
          />
          <FormRow
            icon="calendar-outline"
            label="Date"
            value={formatSelectedDate(today, form.daysAgo)}
            onPress={() => setOpenSheet("date")}
          />
          <FormRow icon="document-text-outline" label="Note">
            <TextInput
              value={form.note}
              onChangeText={(note) => dispatch({ type: "setNote", note })}
              placeholder="Add a note (optional)"
              placeholderTextColor={Colors.textMuted}
              accessibilityLabel="Note"
              style={styles.noteInput}
              returnKeyType="done"
              maxLength={NOTE_MAX_LENGTH}
            />
          </FormRow>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <AmountKeypad
          onKey={(key) => dispatch({ type: "pressKey", key })}
          onClear={() => dispatch({ type: "clearAmount" })}
        />
        <FormError message={saveError} />
        <GradientButton
          label={TITLES[form.type]}
          onPress={() => void handleSubmit()}
          disabled={!canSubmit}
          loading={isSaving}
        />
      </View>

      {/* Pickers (only one is visible at a time) */}
      <OptionSheet
        visible={openSheet === "account"}
        title={isTransfer ? "From account" : "Account"}
        options={accountOptions}
        selected={form.accountId}
        onSelect={(accountId) => dispatch({ type: "setAccount", accountId })}
        onClose={closeSheet}
      />
      <OptionSheet
        visible={openSheet === "toAccount"}
        title="To account"
        options={accountOptions.filter((option) => option.value !== form.accountId)}
        selected={form.toAccountId}
        onSelect={(accountId) => dispatch({ type: "setToAccount", accountId })}
        onClose={closeSheet}
      />
      <OptionSheet
        visible={openSheet === "date"}
        title="Date"
        options={buildDateOptions(today)}
        selected={String(form.daysAgo)}
        onSelect={(value) => dispatch({ type: "setDaysAgo", daysAgo: Number(value) })}
        onClose={closeSheet}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  formContent: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
    gap: Spacing.md,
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
    paddingVertical: Spacing.sm,
    gap: Spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.border,
    backgroundColor: Colors.background,
  },
});
