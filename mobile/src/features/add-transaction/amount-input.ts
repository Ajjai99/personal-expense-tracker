import type { Paise } from "@/types/finance";

/**
 * The amount being typed on the keypad is kept as a plain string such as
 * "", "450", "1250." or "1250.5" so partial input (a trailing dot) survives.
 */

export type KeypadKey =
  | "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9"
  | "."
  | "backspace";

/** Up to ₹99,99,99,999, well beyond any personal transaction. */
export const MAX_INTEGER_DIGITS = 9;
const MAX_DECIMAL_DIGITS = 2;

export function applyKey(value: string, key: KeypadKey): string {
  if (key === "backspace") return value.slice(0, -1);

  if (key === ".") {
    if (value.includes(".")) return value;
    return value === "" ? "0." : `${value}.`;
  }

  const [integerPart, decimalPart] = value.split(".");

  if (decimalPart !== undefined) {
    return decimalPart.length >= MAX_DECIMAL_DIGITS ? value : value + key;
  }

  // Replace a lone leading zero instead of producing "05".
  if (integerPart === "0") return key;
  if (integerPart.length >= MAX_INTEGER_DIGITS) return value;
  return value + key;
}

export function amountInputToPaise(value: string): Paise {
  if (value === "") return 0;
  const [integerPart, decimalPart = ""] = value.split(".");
  const rupees = Number(integerPart || "0");
  const paise = Number(decimalPart.padEnd(MAX_DECIMAL_DIGITS, "0"));
  return rupees * 100 + paise;
}

const groupingFormatter = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

/** Display form of the raw input with Indian grouping, keeping a typed trailing dot: "1,250." */
export function formatAmountInput(value: string): string {
  const [integerPart, decimalPart] = value.split(".");
  const grouped = groupingFormatter.format(Number(integerPart || "0"));
  return decimalPart === undefined ? `₹${grouped}` : `₹${grouped}.${decimalPart}`;
}
