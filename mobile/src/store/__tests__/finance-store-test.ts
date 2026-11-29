import { generateMockTransactions } from "@/data/mock-transactions";
import { useFinanceStore } from "@/store/finance-store";

describe("generateMockTransactions", () => {
  const now = new Date(2026, 10, 29, 14, 0);
  const transactions = generateMockTransactions(now);

  it("is deterministic for the same date", () => {
    expect(generateMockTransactions(now)).toEqual(transactions);
  });

  it("never creates future transactions and is sorted newest first", () => {
    const times = transactions.map((t) => new Date(t.date).getTime());
    expect(Math.max(...times)).toBeLessThanOrEqual(now.getTime());
    expect([...times].sort((a, b) => b - a)).toEqual(times);
  });

  it("stores whole-paise, positive amounts and valid transfer shapes", () => {
    for (const t of transactions) {
      expect(Number.isInteger(t.amount)).toBe(true);
      expect(t.amount).toBeGreaterThan(0);
      if (t.type === "transfer") {
        expect(t.toAccountId).toBeDefined();
        expect(t.categoryId).toBeUndefined();
      } else {
        expect(t.categoryId).toBeDefined();
      }
    }
  });

  it("covers last year so year-over-year comparisons have data", () => {
    expect(transactions.some((t) => new Date(t.date).getFullYear() === 2025)).toBe(true);
  });
});

describe("useFinanceStore", () => {
  it("adds, updates and deletes transactions, keeping newest first", () => {
    const { addTransaction, updateTransaction, deleteTransaction } =
      useFinanceStore.getState();
    const futureDate = new Date(Date.now() + 60_000).toISOString();

    const created = addTransaction({
      type: "expense",
      amount: 45000,
      categoryId: "dining",
      accountId: "everyday",
      merchant: "Starbucks Coffee",
      date: futureDate,
      isRecurring: false,
    });

    expect(useFinanceStore.getState().transactions[0]).toEqual(created);

    updateTransaction(created.id, { amount: 50000 });
    expect(useFinanceStore.getState().transactions[0].amount).toBe(50000);

    deleteTransaction(created.id);
    expect(
      useFinanceStore.getState().transactions.some((t) => t.id === created.id),
    ).toBe(false);
  });
});
