import { Ionicons } from "@expo/vector-icons";
import { useEffect, useRef, useState } from "react";
import {
  BackHandler,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ErrorState, LoadingState } from "@/components/ui/data-state";
import FormError from "@/components/ui/form-error";
import GradientButton from "@/components/ui/gradient-button";
import OptionSheet from "@/components/ui/option-sheet";
import { toApiError } from "@/services/api-error";
import type { ProfileChanges } from "@/services/auth-api";
import { useAuthStore } from "@/store/auth-store";
import { useFinanceStore } from "@/store/finance-store";
import { useToastStore } from "@/store/toast-store";
import { Colors, FontSize, Spacing } from "@/theme";
import type { Paise } from "@/types/finance";
import { parseRupeesInput } from "@/utils/rupee-input";

import {
  type BudgetSuggestion,
  mergeSuggestions,
  paydayLabel,
  salaryDateThisMonth,
  suggestBudgets,
} from "../onboarding-logic";
import BudgetsStep from "./budgets-step";
import IncomeStep from "./income-step";
import ThisMonthStep from "./this-month-step";

const STEP_TITLES = ["Your income", "Monthly budgets", "This month"] as const;
type Step = 0 | 1 | 2;

const PAYDAY_OPTIONS = Array.from({ length: 31 }, (_, i) => ({
  value: String(i + 1),
  label: paydayLabel(i + 1),
}));

/**
 * Welcome setup, shown once after registering (see the guards in app/_layout.tsx).
 * Three skippable steps: income & payday → suggested budgets → this month's
 * salary. "Back" (and Android's back button) returns to the previous step with
 * everything entered so far kept. Nothing is saved until the end; then budgets and the salary are
 * created, and the profile is marked as set up, which moves the user to the
 * Dashboard automatically.
 */
export default function OnboardingScreen() {
  const user = useAuthStore((state) => state.user);
  const updateProfile = useAuthStore((state) => state.updateProfile);
  const showToast = useToastStore((state) => state.show);
  const status = useFinanceStore((state) => state.status);
  const loadError = useFinanceStore((state) => state.error);
  const load = useFinanceStore((state) => state.load);
  const categories = useFinanceStore((state) => state.categories);
  const accounts = useFinanceStore((state) => state.accounts);
  const budgets = useFinanceStore((state) => state.budgets);
  const addBudget = useFinanceStore((state) => state.addBudget);
  const addTransaction = useFinanceStore((state) => state.addTransaction);

  const [step, setStep] = useState<Step>(0);
  const [incomeText, setIncomeText] = useState("");
  const [income, setIncome] = useState<Paise | null>(null);
  const [payday, setPayday] = useState(1);
  const [rows, setRows] = useState<BudgetSuggestion[]>([]);
  // The income the budget rows were suggested for (undefined = not built yet).
  const [suggestedFor, setSuggestedFor] = useState<Paise | null | undefined>(undefined);
  // "Skip" on the budgets step: remembered as a flag so going back restores the rows.
  const [budgetsSkipped, setBudgetsSkipped] = useState(false);
  const [addSalary, setAddSalary] = useState(true);
  const [paydaySheetOpen, setPaydaySheetOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [now] = useState(() => new Date());
  // Survives a failed finish, so retrying never adds the salary twice.
  const salaryAdded = useRef(false);

  // Categories and accounts are needed for the budget and salary steps.
  useEffect(() => {
    if (status === "idle") void load();
  }, [status, load]);

  // Android's back button goes to the previous step (on step 1 it does the usual thing).
  useEffect(() => {
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      if (step === 0) return false;
      setError(null);
      setStep((current) => (current - 1) as Step);
      return true;
    });
    return () => subscription.remove();
  }, [step]);

  if (status === "error") {
    return (
      <SafeAreaView style={styles.safeArea}>
        <ErrorState message={loadError ?? ""} onRetry={() => void load()} />
      </SafeAreaView>
    );
  }
  if (status !== "ready") return <LoadingState label="Getting things ready…" />;

  const salaryDate = salaryDateThisMonth(payday, now);
  const isLastStep = step === 2;

  function goTo(next: Step) {
    setError(null);
    setStep(next);
  }

  /** Previous step; everything entered so far is kept. */
  function goBack() {
    if (step > 0) goTo((step - 1) as Step);
  }

  /**
   * Builds the budget rows for an income. Re-entering the same income keeps the
   * rows exactly as left; a different income refreshes the suggestions but keeps
   * any row the user edited (see mergeSuggestions).
   */
  function prepareBudgetRows(forIncome: Paise | null) {
    if (forIncome === suggestedFor) return;
    setRows((current) => mergeSuggestions(current, suggestBudgets(categories, budgets, forIncome)));
    setSuggestedFor(forIncome);
  }

  // --- Step navigation --------------------------------------------------------

  function continueFromIncome() {
    const parsed = parseRupeesInput(incomeText, "Enter your monthly income, or tap Skip.");
    if ("error" in parsed) {
      setError(parsed.error);
      return;
    }
    setIncome(parsed.paise);
    prepareBudgetRows(parsed.paise);
    goTo(1);
  }

  function skipIncome() {
    setIncome(null);
    prepareBudgetRows(null);
    goTo(1);
  }

  function continueFromBudgets() {
    for (const row of rows.filter((r) => r.selected)) {
      const parsed = parseRupeesInput(row.limitText, `Enter a limit for ${row.name} or untick it.`);
      if ("error" in parsed) {
        setError(`${row.name}: ${parsed.error}`);
        return;
      }
    }
    setBudgetsSkipped(false);
    goTo(2);
  }

  function skipBudgets() {
    setBudgetsSkipped(true);
    goTo(2);
  }

  // --- Saving -----------------------------------------------------------------

  /** Creates what the user chose, then marks the setup as done (→ Dashboard). */
  async function finish({ includeSalary }: { includeSalary: boolean }) {
    setIsSaving(true);
    setError(null);
    try {
      // Budgets: skip any that already exist (e.g. created by an earlier, failed attempt).
      const existing = new Set(useFinanceStore.getState().budgets.map((b) => b.categoryId));
      for (const row of budgetsSkipped ? [] : rows) {
        if (!row.selected || existing.has(row.categoryId)) continue;
        const parsed = parseRupeesInput(row.limitText, "");
        if ("paise" in parsed) await addBudget(row.categoryId, parsed.paise);
      }

      const salaryCategory = categories.find((c) => c.kind === "income" && c.name === "Salary")
        ?? categories.find((c) => c.kind === "income");
      const account = accounts[0];
      if (includeSalary && income !== null && salaryDate && salaryCategory && account && !salaryAdded.current) {
        await addTransaction({
          type: "income",
          amount: income,
          categoryId: salaryCategory.id,
          accountId: account.id,
          merchant: "Salary",
          date: salaryDate.toISOString(),
          isRecurring: true,
        });
        salaryAdded.current = true;
      }

      const changes: ProfileChanges = { onboardingCompleted: true };
      if (income !== null) Object.assign(changes, { monthlyIncome: income, payday });
      // Flips the route guard: the app shows the Dashboard from here.
      await updateProfile(changes);
      showToast("You're all set!");
    } catch (saveError) {
      setError(toApiError(saveError).message);
      setIsSaving(false);
    }
  }

  /** "Skip all": nothing is saved; the setup just won't be shown again. */
  async function skipAll() {
    setIsSaving(true);
    try {
      await updateProfile({ onboardingCompleted: true });
    } catch (skipError) {
      setError(toApiError(skipError).message);
      setIsSaving(false);
    }
  }

  // --- Layout -----------------------------------------------------------------

  const primary = [
    { label: "Continue", onPress: continueFromIncome },
    { label: "Continue", onPress: continueFromBudgets },
    { label: "Finish", onPress: () => void finish({ includeSalary: addSalary }) },
  ][step];
  const skip = [skipIncome, skipBudgets, () => void finish({ includeSalary: false })][step];

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <View>
          {step > 0 && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Back"
              accessibilityHint="Go to the previous step"
              disabled={isSaving}
              hitSlop={10}
              onPress={goBack}
              style={styles.back}
            >
              <Ionicons name="chevron-back" size={18} color={Colors.primaryLight} />
              <Text style={styles.backText}>Back</Text>
            </Pressable>
          )}
          <Text style={styles.stepCount}>Step {step + 1} of 3</Text>
          <Text style={styles.title} accessibilityRole="header">
            {STEP_TITLES[step]}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Skip all"
          disabled={isSaving}
          hitSlop={10}
          onPress={() => void skipAll()}
        >
          <Text style={styles.skipAll}>Skip all</Text>
        </Pressable>
      </View>

      <View style={styles.progress} accessibilityElementsHidden importantForAccessibility="no">
        {[0, 1, 2].map((index) => (
          <View key={index} style={[styles.dot, index <= step && styles.dotActive]} />
        ))}
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {step === 0 && (
            <IncomeStep
              userName={user?.name ?? ""}
              incomeText={incomeText}
              onIncomeChange={(text) => {
                setIncomeText(text);
                setError(null);
              }}
              payday={payday}
              onPaydayPress={() => setPaydaySheetOpen(true)}
            />
          )}
          {step === 1 && (
            <BudgetsStep
              rows={rows}
              monthlyIncome={income}
              onToggle={(id) => {
                setError(null);
                setRows((current) =>
                  current.map((row) =>
                    row.categoryId === id ? { ...row, selected: !row.selected, edited: true } : row,
                  ),
                );
              }}
              onLimitChange={(id, text) => {
                setError(null);
                setRows((current) =>
                  current.map((row) =>
                    // Typing an amount ticks the row, since that's clearly the intent.
                    row.categoryId === id
                      ? { ...row, limitText: text, selected: text.trim() !== "", edited: true }
                      : row,
                  ),
                );
              }}
            />
          )}
          {step === 2 && (
            <ThisMonthStep
              monthlyIncome={income}
              salaryDate={salaryDate}
              addSalary={addSalary}
              onToggleSalary={() => setAddSalary((value) => !value)}
            />
          )}
        </ScrollView>

        <View style={styles.footer}>
          <FormError message={error} />
          <GradientButton label={primary.label} onPress={primary.onPress} loading={isSaving} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={isLastStep ? "Skip and finish" : "Skip this step"}
            disabled={isSaving}
            onPress={skip}
            style={styles.skip}
          >
            <Text style={styles.skipText}>{isLastStep ? "Skip and finish" : "Skip"}</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>

      <OptionSheet
        visible={paydaySheetOpen}
        title="When are you paid?"
        options={PAYDAY_OPTIONS}
        selected={String(payday)}
        onSelect={(value) => setPayday(Number(value))}
        onClose={() => setPaydaySheetOpen(false)}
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
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
  },
  back: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    marginBottom: Spacing.xs,
    marginLeft: -4,
  },
  backText: {
    color: Colors.primaryLight,
    fontSize: FontSize.base,
    fontWeight: "600",
  },
  stepCount: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    fontWeight: "600",
  },
  title: {
    color: Colors.text,
    fontSize: 26,
    fontWeight: "800",
    marginTop: 2,
  },
  skipAll: {
    color: Colors.primaryLight,
    fontSize: FontSize.base,
    fontWeight: "600",
    paddingTop: Spacing.xs,
  },
  progress: {
    flexDirection: "row",
    gap: Spacing.xs,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
  },
  dot: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.progressTrack,
  },
  dotActive: {
    backgroundColor: Colors.primaryLight,
  },
  content: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.lg,
  },
  footer: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.sm,
    gap: Spacing.sm,
  },
  skip: {
    alignItems: "center",
    paddingVertical: Spacing.sm,
  },
  skipText: {
    color: Colors.textSecondary,
    fontSize: FontSize.base,
    fontWeight: "600",
  },
});
