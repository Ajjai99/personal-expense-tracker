import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useReducer, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Switch, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import ScreenHeader, { useGoBack } from "@/components/layout/screen-header";
import DatePickerSheet from "@/components/ui/date-picker-sheet";
import FormError from "@/components/ui/form-error";
import GradientButton from "@/components/ui/gradient-button";
import OptionSheet from "@/components/ui/option-sheet";
import SegmentedControl, { type SegmentOption } from "@/components/ui/segmented-control";
import { toApiError } from "@/services/api-error";
import { showDialog } from "@/store/dialog-store";
import { useFinanceStore } from "@/store/finance-store";
import { useToastStore } from "@/store/toast-store";
import { Colors, FontSize, Spacing } from "@/theme";
import type { Transaction, TransactionType } from "@/types/finance";
import { startOfDay } from "@/utils/date";

import {
  buildNewTransaction,
  canSubmitTransaction,
  categoriesForType,
  createInitialFormState,
  formatAccountLabel,
  formatSelectedDate,
  formStateFromTransaction,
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

/** Screen title (and submit button text when adding) per type. */
const ADD_TITLES: Record<TransactionType, string> = {
  expense: "Add Expense",
  income: "Add Income",
  transfer: "Add Transfer",
};
const EDIT_TITLES: Record<TransactionType, string> = {
  expense: "Edit Expense",
  income: "Edit Income",
  transfer: "Edit Transfer",
};

/** Which picker is open, if any. */
type OpenSheet = "account" | "toAccount" | "date" | null;

interface TransactionFormScreenProps {
  /** The transaction to edit; omit to add a new one. */
  transaction?: Transaction;
}

/**
 * Add or edit an expense, income or transfer.
 * - Add: opened by the tab bar's + button.
 * - Edit: opened by tapping a row in Activity; has a delete button and
 *   returns to Activity with a confirmation after saving or deleting.
 *
 * Form state and rules live in `transaction-form.ts`; this component only
 * renders them and dispatches user actions.
 */
export default function TransactionFormScreen({ transaction }: TransactionFormScreenProps) {
  const router = useRouter();
  const goBack = useGoBack();
  const showToast = useToastStore((state) => state.show);
  const categories = useFinanceStore((state) => state.categories);
  const accounts = useFinanceStore((state) => state.accounts);
  const addTransaction = useFinanceStore((state) => state.addTransaction);
  const updateTransaction = useFinanceStore((state) => state.updateTransaction);
  const deleteTransaction = useFinanceStore((state) => state.deleteTransaction);

  const isEditing = transaction !== undefined;
  // Midnight today, fixed while the screen is open; the latest selectable date.
  const [today] = useState(() => startOfDay(new Date()));
  const [form, dispatch] = useReducer(transactionFormReducer, undefined, () =>
    transaction
      ? formStateFromTransaction(transaction, accounts, categories)
      : createInitialFormState(accounts, today),
  );
  const [openSheet, setOpenSheet] = useState<OpenSheet>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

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
      const input = buildNewTransaction(form, {
        categories,
        accounts,
        now: new Date(),
        originalDate: transaction ? new Date(transaction.date) : undefined,
      });
      if (transaction) {
        await updateTransaction(transaction.id, input);
        showToast("Transaction updated");
      } else {
        await addTransaction(input);
      }
      goBack();
    } catch (error) {
      setSaveError(toApiError(error).message);
      setIsSaving(false);
    }
  }

  /** Edit only: confirm, delete, and return to Activity. */
  function confirmDelete() {
    if (!transaction) return;
    showDialog(transaction.merchant, "Delete this transaction? This can't be undone.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => {
          deleteTransaction(transaction.id)
            .then(() => {
              showToast("Transaction deleted");
              goBack();
            })
            .catch((error) => setSaveError(toApiError(error).message));
        },
      },
    ]);
  }

  function handleQuickAction(_action: string, label: string) {
    showDialog(label, "This option will be available in a future release.");
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <ScreenHeader
        title={(isEditing ? EDIT_TITLES : ADD_TITLES)[form.type]}
        onBack={goBack}
        right={
          isEditing ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Delete transaction"
              hitSlop={10}
              onPress={confirmDelete}
            >
              <Ionicons name="trash-outline" size={22} color={Colors.danger} />
            </Pressable>
          ) : undefined
        }
      />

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

        {/* Scan/voice/upload only make sense when starting a new transaction. */}
        {!isEditing && <QuickActions onPress={handleQuickAction} />}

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
            value={formatSelectedDate(form.date, today)}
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
          {/* A label for regular payments (rent, salary, subscriptions); it doesn't auto-repeat. */}
          <FormRow icon="repeat-outline" label="Recurring">
            <View style={styles.switchSpacer} />
            <Switch
              value={form.isRecurring}
              onValueChange={() => dispatch({ type: "toggleRecurring" })}
              accessibilityLabel="Recurring"
              trackColor={{ true: Colors.primary, false: Colors.progressTrack }}
              thumbColor={Colors.text}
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
          label={isEditing ? "Save changes" : ADD_TITLES[form.type]}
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
      <DatePickerSheet
        visible={openSheet === "date"}
        value={form.date}
        maximumDate={today}
        onChange={(date) => dispatch({ type: "setDate", date })}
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
  switchSpacer: {
    flex: 1,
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
