import { describeTransaction } from "@/features/activity/describe-transaction";
import { Colors } from "@/theme";
import type { Category, Transaction } from "@/types/finance";

const dining: Category = {
  id: "dining",
  name: "Dining",
  icon: "restaurant-outline",
  color: "#A855F7",
};

const base: Transaction = {
  id: "t1",
  amount: 45000,
  categoryId: "dining",
  accountId: "everyday",
  merchant: "Starbucks Coffee",
  date: new Date(2026, 10, 29, 10, 24).toISOString(),
  isRecurring: false,
};

describe("describeTransaction", () => {
  it("describes an expense with its category and an unsigned amount", () => {
    expect(describeTransaction(base, { category: dining })).toEqual({
      icon: "restaurant-outline",
      color: "#A855F7",
      subtitle: "Dining · 10:24 AM",
      amountText: "₹450",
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
