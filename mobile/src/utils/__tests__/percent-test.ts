import { clampPercent, formatPercentChange, shareOf } from "@/utils/percent";

describe("percent helpers", () => {
  it.each([
    [-10, 0],
    [42, 42],
    [140, 100],
  ])("clampPercent(%p) = %p", (value, expected) => {
    expect(clampPercent(value)).toBe(expected);
  });

  it("computes rounded shares and guards against division by zero", () => {
    expect(shareOf(1, 3)).toBe(33);
    expect(shareOf(2, 3)).toBe(67);
    expect(shareOf(5, 0)).toBe(0);
    expect(shareOf(-50, 100)).toBe(-50);
  });

  it("always shows the sign of a change", () => {
    expect(formatPercentChange(18)).toBe("+18%");
    expect(formatPercentChange(-5)).toBe("-5%");
    expect(formatPercentChange(0)).toBe("+0%");
  });
});
