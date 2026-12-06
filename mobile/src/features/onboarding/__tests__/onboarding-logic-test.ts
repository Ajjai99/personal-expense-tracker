import {
  mergeSuggestions,
  roundSuggestion,
  suggestBudgets,
} from "@/features/onboarding/onboarding-logic";
import type { Category } from "@/types/finance";
import { paiseToInput, parseRupeesInput } from "@/utils/rupee-input";

const categories: Category[] = [
  { id: "dining", name: "Dining", icon: "restaurant-outline", color: "#1" },
  { id: "groceries", name: "Groceries", icon: "cart-outline", color: "#2" },
  { id: "housing", name: "Housing", icon: "home-outline", color: "#3" },
  { id: "pets", name: "Pets", icon: "paw-outline", color: "#4" },
];

describe("suggestBudgets", () => {
  it("pre-fills and ticks guide categories from the monthly limit, biggest first", () => {
    const rows = suggestBudgets(categories, [], 3_000_000); // ₹30,000 a month

    expect(rows.map((r) => [r.name, r.limitText, r.selected])).toEqual([
      ["Housing", "12000", true], // 40%
      ["Groceries", "4500", true], // 15%
      ["Dining", "3000", true], // 10%
      ["Pets", "", false], // not in the guide: left for the user
    ]);
  });

  it("leaves everything empty and unticked when the limit was skipped", () => {
    const rows = suggestBudgets(categories, [], null);
    expect(rows.every((r) => r.limitText === "" && !r.selected)).toBe(true);
  });

  it("skips categories that already have a budget", () => {
    const rows = suggestBudgets(
      categories,
      [{ id: "b1", categoryId: "housing", limit: 100 }],
      3_000_000,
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
    const first = suggestBudgets(categories, [], 3_000_000); // ₹30,000
    const edited = first.map((row) =>
      row.categoryId === "groceries" ? { ...row, limitText: "7000", edited: true } : row,
    );
    const fresh = suggestBudgets(categories, [], 6_000_000); // went back: ₹60,000

    const merged = mergeSuggestions(edited, fresh);

    expect(merged.map((r) => [r.name, r.limitText])).toEqual([
      ["Housing", "24000"], // refreshed (40%)
      ["Groceries", "7000"], // the user's own value is kept
      ["Dining", "6000"], // refreshed (10%)
      ["Pets", ""],
    ]);
  });

  it("returns the fresh suggestions when nothing was edited yet", () => {
    const fresh = suggestBudgets(categories, [], 3_000_000);
    expect(mergeSuggestions([], fresh)).toEqual(fresh);
  });
});

describe("parseRupeesInput", () => {
  it.each([
    ["50000", { paise: 5_000_000 }],
    ["₹50,000.50", { paise: 5_000_050 }],
    ["", { error: "Please enter a limit." }],
    ["0", { error: "The amount must be more than ₹0." }],
    ["5,00,00,000", { error: "That amount is too large." }],
    ["fifty", { error: "Enter an amount like 20000 or 1500.50." }],
  ])("parses %p", (text, expected) => {
    expect(parseRupeesInput(text, "Please enter a limit.")).toEqual(expected);
  });

  it("formats paise back for inputs", () => {
    expect(paiseToInput(5_000_000)).toBe("50000");
    expect(paiseToInput(5_000_050)).toBe("50000.50");
  });
});
