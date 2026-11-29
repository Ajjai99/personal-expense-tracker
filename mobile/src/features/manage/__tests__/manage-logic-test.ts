import {
  accountMoveTargets,
  categoryMoveTargets,
  countAccountUsage,
  countCategoryUsage,
  describeUsage,
  validateMask,
  validateName,
} from "@/features/manage/manage-logic";
import { makeTransaction, testAccounts, testCategories } from "@/test-utils/fixtures";

const transactions = [
  makeTransaction({ categoryId: "dining", accountId: "everyday" }),
  makeTransaction({ categoryId: "dining", accountId: "cash" }),
  makeTransaction({
    type: "transfer",
    categoryId: undefined,
    accountId: "everyday",
    toAccountId: "savings",
  }),
];

describe("usage counts", () => {
  it("counts transactions per category", () => {
    expect(countCategoryUsage(transactions, "dining")).toBe(2);
    expect(countCategoryUsage(transactions, "health")).toBe(0);
  });

  it("counts both sides of transfers for accounts", () => {
    expect(countAccountUsage(transactions, "everyday")).toBe(2);
    expect(countAccountUsage(transactions, "savings")).toBe(1);
    expect(countAccountUsage(transactions, "cash")).toBe(1);
  });

  it("describes counts in words", () => {
    expect(describeUsage(1)).toBe("1 transaction");
    expect(describeUsage(4)).toBe("4 transactions");
  });
});

describe("move targets", () => {
  it("offers only other categories of the same kind", () => {
    const dining = testCategories.find((c) => c.id === "dining")!;
    const targets = categoryMoveTargets(testCategories, dining).map((c) => c.id);
    expect(targets).toEqual(["groceries", "health"]);
  });

  it("offers every other account", () => {
    expect(accountMoveTargets(testAccounts, testAccounts[0]).map((a) => a.id)).toEqual([
      "savings",
      "cash",
    ]);
  });
});

describe("validation", () => {
  it.each([
    ["Travel", null],
    ["   ", "Please enter a name."],
    ["x".repeat(51), "Names can be at most 50 characters."],
  ])("validateName(%p)", (name, expected) => {
    expect(validateName(name)).toBe(expected);
  });

  it.each([
    ["", null],
    ["4021", null],
    ["402", "Last 4 digits must be exactly 4 numbers."],
    ["40a1", "Last 4 digits must be exactly 4 numbers."],
  ])("validateMask(%p)", (mask, expected) => {
    expect(validateMask(mask)).toBe(expected);
  });
});
