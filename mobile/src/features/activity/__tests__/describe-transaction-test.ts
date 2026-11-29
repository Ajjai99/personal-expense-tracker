import { describeTransaction } from "@/features/activity/describe-transaction";
import { Colors } from "@/theme";
import type { Account, Category, Transaction } from "@/types/finance";

const dining: Category = {
  id: "dining",
  name: "Dining",
  icon: "restaurant-outline",
  color: "#A855F7",
  kind: "expense",
};
const everyday: Account = { id: "everyday", name: "Everyday" };
const savings: Account = { id: "savings", name: "Savings" };

const base: Transaction = {
  id: "t1",
  type: "expense",
  amount: 45000,
  categoryId: "dining",
  accountId: "everyday",
  merchant: "Starbucks Coffee",
  date: new Date(2026, 10, 29, 10, 24).toISOString(),
  isRecurring: false,
};

describe("describeTransaction", () => {
  it("describes an expense with its category", () => {
    expect(describeTransaction(base, { category: dining, account: everyday })).toEqual({
      icon: "restaurant-outline",
      color: "#A855F7",
      subtitle: "Dining · 10:24 AM",
      amountText: "-₹450",
      tone: "expense",
    });
  });

  it("signs income positively", () => {
    const income = { ...base, type: "income" as const, amount: 5_000_000 };
    expect(describeTransaction(income, {})).toMatchObject({
      amountText: "+₹50,000",
      tone: "income",
    });
  });

  it("shows the accounts for a transfer and leaves the amount unsigned", () => {
    const transfer = { ...base, type: "transfer" as const, categoryId: undefined };
    expect(
      describeTransaction(transfer, { account: everyday, toAccount: savings }),
    ).toMatchObject({
      icon: "swap-horizontal",
      subtitle: "Everyday → Savings · 10:24 AM",
      amountText: "₹450",
      tone: "neutral",
    });
  });

  it("falls back gracefully when the category is missing", () => {
    expect(describeTransaction(base, {})).toMatchObject({
      icon: "pricetag-outline",
      color: Colors.lavender,
      subtitle: "Uncategorised · 10:24 AM",
    });
  });
});
