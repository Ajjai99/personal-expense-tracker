import { useState } from "react";
import { ScrollView, StyleSheet, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import ScreenHeader from "@/components/layout/screen-header";
import { useGoHome } from "@/hooks/use-go-home";
import { useFinanceStore } from "@/store/finance-store";
import { Colors, FontSize, Spacing } from "@/theme";
import type { Account } from "@/types/finance";

import { accountMoveTargets, countAccountUsage, describeUsage } from "../manage-logic";
import { useDeleteWithMove } from "../use-delete-with-move";
import AccountFormSheet from "./account-form-sheet";
import AddButton from "./add-button";
import ManageRow from "./manage-row";

/** Which form is open: a new account, an existing one, or none. */
type Editor = { account?: Account } | null;

/**
 * Manage Accounts (from Profile): list, add, rename, set last 4 digits, delete.
 * Deleting an account that has transactions moves them to another account first.
 * After an edit or delete the user is taken to the Dashboard with a confirmation.
 */
export default function AccountsScreen() {
  const accounts = useFinanceStore((state) => state.accounts);
  const transactions = useFinanceStore((state) => state.transactions);
  const removeAccount = useFinanceStore((state) => state.removeAccount);
  const goHome = useGoHome();

  const [editor, setEditor] = useState<Editor>(null);
  // Bumped on every open so the form starts fresh (see AccountFormSheet).
  const [editorKey, setEditorKey] = useState(0);

  const { startDelete, picker } = useDeleteWithMove<Account>({
    noun: "account",
    countUsage: (account) => countAccountUsage(transactions, account.id),
    moveTargets: (account) => accountMoveTargets(accounts, account),
    remove: removeAccount,
    onDeleted: (account) => goHome(`"${account.name}" deleted`),
  });

  function openEditor(account?: Account) {
    setEditorKey((key) => key + 1);
    setEditor({ account });
  }

  function subtitleFor(account: Account): string {
    const usage = describeUsage(countAccountUsage(transactions, account.id));
    return account.mask ? `··${account.mask} · ${usage}` : usage;
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <ScreenHeader title="Accounts" />

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.hint}>
          Accounts are how you pay or get paid, such as a bank account, a card or cash.
        </Text>

        {accounts.map((account) => (
          <ManageRow
            key={account.id}
            icon={account.name.toLowerCase().includes("cash") ? "cash-outline" : "card-outline"}
            color={Colors.primaryLight}
            title={account.name}
            subtitle={subtitleFor(account)}
            onPress={() => openEditor(account)}
          />
        ))}

        <AddButton label="Add account" onPress={() => openEditor()} />
      </ScrollView>

      {editor && (
        <AccountFormSheet
          key={editorKey}
          visible
          account={editor.account}
          onClose={() => setEditor(null)}
          // Edits finish on the Dashboard; adding keeps you here to add more.
          onSaved={(mode) => {
            if (mode === "updated") goHome("Account updated");
          }}
          onDelete={(account) => {
            setEditor(null);
            startDelete(account);
          }}
        />
      )}
      {picker}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xl,
    gap: Spacing.sm,
  },
  hint: {
    color: Colors.textSecondary,
    fontSize: FontSize.md,
    marginBottom: Spacing.sm,
  },
});
