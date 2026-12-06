import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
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
import { toApiError } from "@/services/api-error";
import type { ProfileChanges } from "@/services/auth-api";
import { useAuthStore } from "@/store/auth-store";
import { useFinanceStore } from "@/store/finance-store";
import { useToastStore } from "@/store/toast-store";
import { Colors, FontSize, Spacing } from "@/theme";
import type { Paise } from "@/types/finance";
import { parseRupeesInput } from "@/utils/rupee-input";

import { type BudgetSuggestion, mergeSuggestions, suggestBudgets } from "../onboarding-logic";
import BudgetsStep from "./budgets-step";
import LimitStep from "./limit-step";

const STEP_TITLES = ["Monthly limit", "Category budgets"] as const;
type Step = 0 | 1;

/**
 * Welcome setup, shown once after registering (see the guards in app/_layout.tsx).
 * Two skippable steps: monthly spending limit → suggested category budgets.
 * "Back" (and Android's back button) returns to the limit step with everything
 * entered so far kept. Nothing is saved until the end; then the budgets are created and the profile
 * is marked as set up, which moves the user to the Dashboard automatically.
 */
export default function OnboardingScreen() {
  const user = useAuthStore((state) => state.user);
  const updateProfile = useAuthStore((state) => state.updateProfile);
  const showToast = useToastStore((state) => state.show);
  const status = useFinanceStore((state) => state.status);
  const loadError = useFinanceStore((state) => state.error);
  const load = useFinanceStore((state) => state.load);
  const categories = useFinanceStore((state) => state.categories);
  const budgets = useFinanceStore((state) => state.budgets);
  const addBudget = useFinanceStore((state) => state.addBudget);

  const [step, setStep] = useState<Step>(0);
  const [limitText, setLimitText] = useState("");
  const [limit, setLimit] = useState<Paise | null>(null);
  const [rows, setRows] = useState<BudgetSuggestion[]>([]);
  // The limit the budget rows were suggested for (undefined = not built yet).
  const [suggestedFor, setSuggestedFor] = useState<Paise | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Categories are needed for the budget step.
  useEffect(() => {
    if (status === "idle") void load();
  }, [status, load]);

  // Android's back button goes to the previous step (on step 1 it does the usual thing).
  useEffect(() => {
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      if (step === 0) return false;
      setError(null);
      setStep(0);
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

  const isLastStep = step === 1;

  function goTo(next: Step) {
    setError(null);
    setStep(next);
  }

  /**
   * Builds the budget rows for a limit. Re-entering the same limit keeps the rows
   * exactly as left; a different limit refreshes the suggestions but keeps any
   * row the user edited (see mergeSuggestions).
   */
  function prepareBudgetRows(forLimit: Paise | null) {
    if (forLimit === suggestedFor) return;
    setRows((current) => mergeSuggestions(current, suggestBudgets(categories, budgets, forLimit)));
    setSuggestedFor(forLimit);
  }

  // --- Step navigation --------------------------------------------------------

  function continueFromLimit() {
    const parsed = parseRupeesInput(limitText, "Enter a monthly limit, or tap Skip.");
    if ("error" in parsed) {
      setError(parsed.error);
      return;
    }
    setLimit(parsed.paise);
    prepareBudgetRows(parsed.paise);
    goTo(1);
  }

  function skipLimit() {
    setLimit(null);
    prepareBudgetRows(null);
    goTo(1);
  }

  function finishWithBudgets() {
    for (const row of rows.filter((r) => r.selected)) {
      const parsed = parseRupeesInput(row.limitText, `Enter a limit for ${row.name} or untick it.`);
      if ("error" in parsed) {
        setError(`${row.name}: ${parsed.error}`);
        return;
      }
    }
    void finish({ includeBudgets: true });
  }

  // --- Saving -----------------------------------------------------------------

  /** Creates what the user chose, then marks the setup as done (→ Dashboard). */
  async function finish({ includeBudgets }: { includeBudgets: boolean }) {
    setIsSaving(true);
    setError(null);
    try {
      // Budgets: skip any that already exist (e.g. created by an earlier, failed attempt).
      const existing = new Set(useFinanceStore.getState().budgets.map((b) => b.categoryId));
      for (const row of includeBudgets ? rows : []) {
        if (!row.selected || existing.has(row.categoryId)) continue;
        const parsed = parseRupeesInput(row.limitText, "");
        if ("paise" in parsed) await addBudget(row.categoryId, parsed.paise);
      }

      const changes: ProfileChanges = { onboardingCompleted: true };
      if (limit !== null) changes.monthlyLimit = limit;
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
    { label: "Continue", onPress: continueFromLimit },
    { label: "Finish", onPress: finishWithBudgets },
  ][step];
  const skip = [skipLimit, () => void finish({ includeBudgets: false })][step];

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
              onPress={() => goTo(0)}
              style={styles.back}
            >
              <Ionicons name="chevron-back" size={18} color={Colors.primaryLight} />
              <Text style={styles.backText}>Back</Text>
            </Pressable>
          )}
          <Text style={styles.stepCount}>Step {step + 1} of {STEP_TITLES.length}</Text>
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
        {STEP_TITLES.map((_, index) => (
          <View key={index} style={[styles.dot, index <= step && styles.dotActive]} />
        ))}
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {step === 0 && (
            <LimitStep
              userName={user?.name ?? ""}
              limitText={limitText}
              onLimitChange={(text) => {
                setLimitText(text);
                setError(null);
              }}
            />
          )}
          {step === 1 && (
            <BudgetsStep
              rows={rows}
              monthlyLimit={limit}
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
