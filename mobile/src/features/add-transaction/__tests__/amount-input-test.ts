import {
  amountInputToPaise,
  applyKey,
  formatAmountInput,
  type KeypadKey,
} from "@/features/add-transaction/amount-input";

const type = (keys: string, start = "") =>
  [...keys].reduce(
    (value, key) => applyKey(value, (key === "<" ? "backspace" : key) as KeypadKey),
    start,
  );

describe("applyKey", () => {
  it("builds whole numbers", () => {
    expect(type("450")).toBe("450");
  });

  it("replaces a lone leading zero", () => {
    expect(type("05")).toBe("5");
    expect(type("000")).toBe("0");
  });

  it("starts with 0. when the dot comes first and ignores a second dot", () => {
    expect(type(".5")).toBe("0.5");
    expect(type("12.3.4")).toBe("12.34");
  });

  it("limits to two decimal places", () => {
    expect(type("9.999")).toBe("9.99");
  });

  it("limits the integer part to 9 digits", () => {
    expect(type("1234567890")).toBe("123456789");
  });

  it("deletes with backspace and is safe on empty input", () => {
    expect(type("12.5<<")).toBe("12");
    expect(type("<")).toBe("");
  });
});

describe("amountInputToPaise", () => {
  it.each([
    ["", 0],
    ["0", 0],
    ["450", 45000],
    ["450.", 45000],
    ["450.5", 45050],
    ["450.05", 45005],
    ["0.99", 99],
  ])("%p -> %p paise", (input, paise) => {
    expect(amountInputToPaise(input)).toBe(paise);
  });
});

describe("formatAmountInput", () => {
  it("groups the integer part Indian-style and keeps partial decimals", () => {
    expect(formatAmountInput("")).toBe("₹0");
    expect(formatAmountInput("129340")).toBe("₹1,29,340");
    expect(formatAmountInput("1250.")).toBe("₹1,250.");
    expect(formatAmountInput("1250.5")).toBe("₹1,250.5");
  });
});
