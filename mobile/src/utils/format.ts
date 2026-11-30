import type { Paise } from "@/types/finance";

import { paiseToRupees } from "./money";

const inrFormatter = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

/**
 * Formats paise as rupees with Indian digit grouping.
 * 12934000 -> "₹1,29,340", -45050 -> "-₹450.5"
 */
export function formatMoney(amount: Paise): string {
  const sign = amount < 0 ? "-" : "";
  return `${sign}₹${inrFormatter.format(paiseToRupees(Math.abs(amount)))}`;
}

/** Like `formatMoney`, but always prefixes "+" for positive values (e.g. "+₹50,000"). */
export function formatSignedMoney(amount: Paise): string {
  return amount > 0 ? `+${formatMoney(amount)}` : formatMoney(amount);
}

/**
 * Short rupee amounts for tight spaces such as chart labels, using Indian
 * units: ₹850, ₹1.2k, ₹45k, ₹1.5L (lakh), ₹2.3Cr (crore).
 */
export function formatCompactMoney(amount: Paise): string {
  const rupees = Math.abs(paiseToRupees(amount));
  const sign = amount < 0 ? "-" : "";
  const units: [number, string][] = [
    [10_000_000, "Cr"],
    [100_000, "L"],
    [1_000, "k"],
  ];
  for (const [size, suffix] of units) {
    if (rupees >= size) {
      const value = rupees / size;
      const text = value >= 10 ? Math.round(value).toString() : value.toFixed(1).replace(/\.0$/, "");
      return `${sign}₹${text}${suffix}`;
    }
  }
  return `${sign}₹${Math.round(rupees)}`;
}
