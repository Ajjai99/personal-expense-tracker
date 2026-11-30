import { useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { StyleSheet } from "react-native";

import ScreenHeader from "@/components/layout/screen-header";
import EmptyState from "@/components/ui/empty-state";
import TransactionFormScreen from "@/features/add-transaction/components/transaction-form-screen";
import { useFinanceStore } from "@/store/finance-store";
import { Colors } from "@/theme";

/** /transaction/<id>: edit (or delete) one transaction, opened from Activity. */
export default function EditTransactionRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const transaction = useFinanceStore((state) => state.transactions.find((tx) => tx.id === id));

  // E.g. deleted on another device and the list hasn't refreshed yet.
  if (!transaction) {
    return (
      <SafeAreaView style={styles.safeArea} edges={["top"]}>
        <ScreenHeader title="Transaction" />
        <EmptyState
          icon="alert-circle-outline"
          title="Transaction not found"
          message="It may have been deleted. Pull down on Activity to refresh."
        />
      </SafeAreaView>
    );
  }

  // `key` gives each transaction a fresh form state.
  return <TransactionFormScreen key={transaction.id} transaction={transaction} />;
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
});
