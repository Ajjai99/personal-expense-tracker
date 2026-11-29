import { formatMoney, formatSignedMoney } from "@/utils/format";
import { paiseToRupees, rupeesToPaise } from "@/utils/money";

describe("money conversion", () => {
  it("rounds rupees to whole paise without float drift", () => {
    expect(rupeesToPaise(0.1 + 0.2)).toBe(30);
    expect(rupeesToPaise(1250.5)).toBe(125050);
    expect(paiseToRupees(125050)).toBe(1250.5);
  });
});

describe("formatMoney", () => {
  it("uses Indian digit grouping", () => {
    expect(formatMoney(rupeesToPaise(129340))).toBe("₹1,29,340");
    expect(formatMoney(rupeesToPaise(1860000))).toBe("₹18,60,000");
  });

  it("shows paise only when present", () => {
    expect(formatMoney(45000)).toBe("₹450");
    expect(formatMoney(45050)).toBe("₹450.5");
    expect(formatMoney(45005)).toBe("₹450.05");
  });

  it("puts the minus sign before the currency symbol", () => {
    expect(formatMoney(-rupeesToPaise(6150))).toBe("-₹6,150");
  });

  it("adds + for positive signed amounts", () => {
    expect(formatSignedMoney(rupeesToPaise(50000))).toBe("+₹50,000");
    expect(formatSignedMoney(-45000)).toBe("-₹450");
    expect(formatSignedMoney(0)).toBe("₹0");
  });
});
