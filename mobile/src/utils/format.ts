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
