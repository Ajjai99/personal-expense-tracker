import {
  mergeSuggestions,
  paydayLabel,
  roundSuggestion,
  salaryDateThisMonth,
  suggestBudgets,
} from "@/features/onboarding/onboarding-logic";
import type { Category } from "@/types/finance";
import { paiseToInput, parseRupeesInput } from "@/utils/rupee-input";

const categories: Category[] = [
  { id: "dining", name: "Dining", icon: "restaurant-outline", color: "#1", kind: "expense" },
  { id: "groceries", name: "Groceries", icon: "cart-outline", color: "#2", kind: "expense" },
  { id: "housing", name: "Housing", icon: "home-outline", color: "#3", kind: "expense" },
  { id: "pets", name: "Pets", icon: "paw-outline", color: "#4", kind: "expense" },
  { id: "salary", name: "Salary", icon: "briefcase-outline", color: "#5", kind: "income" },
];

describe("suggestBudgets", () => {
  it("pre-fills and ticks guide categories from the income, biggest first", () => {
    const rows = suggestBudgets(categories, [], 5_000_000); // ₹50,000 a month

    expect(rows.map((r) => [r.name, r.limitText, r.selected])).toEqual([
      ["Housing", "15000", true], // 30%
      ["Groceries", "5000", true], // 10%
      ["Dining", "4000", true], // 8%
      ["Pets", "", false], // not in the guide: left for the user
    ]);
  });

  it("leaves everything empty and unticked when income was skipped", () => {
    const rows = suggestBudgets(categories, [], null);
    expect(rows.every((r) => r.limitText === "" && !r.selected)).toBe(true);
  });

  it("skips categories that already have a budget, and income categories", () => {
    const rows = suggestBudgets(
      categories,
      [{ id: "b1", categoryId: "housing", limit: 100 }],
      5_000_000,
    );
    expect(rows.map((r) => r.categoryId)).toEqual(["groceries", "dining", "pets"]);
  });

  it("rounds suggestions to a friendly ₹100", () => {
    expect(roundSuggestion(1_234_567)).toBe(1_230_000); // ₹12,345.67 → ₹12,300
    expect(roundSuggestion(4_000)).toBe(10_000); // never below ₹100
  });
});

describe("mergeSuggestions", () => {
  it("keeps rows the user edited and refreshes the untouched ones", () => {
    const first = suggestBudgets(categories, [], 5_000_000); // ₹50,000
    const edited = first.map((row) =>
      row.categoryId === "groceries" ? { ...row, limitText: "7000", edited: true } : row,
    );
    const fresh = suggestBudgets(categories, [], 10_000_000); // went back: ₹1,00,000

    const merged = mergeSuggestions(edited, fresh);

    expect(merged.map((r) => [r.name, r.limitText])).toEqual([
      ["Housing", "30000"], // refreshed (30%)
      ["Groceries", "7000"], // the user's own value is kept
      ["Dining", "8000"], // refreshed (8%)
      ["Pets", ""],
    ]);
  });

  it("returns the fresh suggestions when nothing was edited yet", () => {
    const fresh = suggestBudgets(categories, [], 5_000_000);
    expect(mergeSuggestions([], fresh)).toEqual(fresh);
  });
});

describe("payday", () => {
  it.each([
    [1, "1st of the month"],
    [2, "2nd of the month"],
    [3, "3rd of the month"],
    [11, "11th of the month"],
    [21, "21st of the month"],
    [23, "23rd of the month"],
    [31, "Last day of the month"],
  ])("paydayLabel(%p) = %p", (day, label) => {
    expect(paydayLabel(day)).toBe(label);
  });

  it("finds this month's payday if it has passed", () => {
    const now = new Date(2026, 10, 20, 15);
    expect(salaryDateThisMonth(1, now)).toEqual(new Date(2026, 10, 1, 9));
    expect(salaryDateThisMonth(25, now)).toBeNull(); // still ahead
  });

  it("clamps the last day to short months", () => {
    expect(salaryDateThisMonth(31, new Date(2026, 10, 30, 18))).toEqual(new Date(2026, 10, 30, 9));
  });
});

describe("parseRupeesInput", () => {
  it.each([
    ["50000", { paise: 5_000_000 }],
    ["₹50,000.50", { paise: 5_000_050 }],
    ["", { error: "Please enter your income." }],
    ["0", { error: "The amount must be more than ₹0." }],
    ["5,00,00,000", { error: "That amount is too large." }],
    ["fifty", { error: "Enter an amount like 20000 or 1500.50." }],
  ])("parses %p", (text, expected) => {
    expect(parseRupeesInput(text, "Please enter your income.")).toEqual(expected);
  });

  it("formats paise back for inputs", () => {
    expect(paiseToInput(5_000_000)).toBe("50000");
    expect(paiseToInput(5_000_050)).toBe("50000.50");
  });
});
