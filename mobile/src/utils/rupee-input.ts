import type { Paise } from "@/types/finance";

import { rupeesToPaise } from "./money";

/** Largest amount accepted from a typed field: ₹1 crore. */
export const MAX_INPUT_RUPEES = 10_000_000;

/**
 * Parses an amount the user typed ("20,000", "₹1500.50") into paise, or returns
 * a user-facing error. `emptyMessage` is shown when nothing was entered.
 */
export function parseRupeesInput(
  text: string,
  emptyMessage: string,
): { paise: Paise } | { error: string } {
  const cleaned = text.replace(/[₹,\s]/g, "");
  if (!cleaned) return { error: emptyMessage };
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return { error: "Enter an amount like 20000 or 1500.50." };

  const rupees = Number(cleaned);
  if (rupees <= 0) return { error: "The amount must be more than ₹0." };
  if (rupees > MAX_INPUT_RUPEES) return { error: "That amount is too large." };
  return { paise: rupeesToPaise(rupees) };
}

/** Shows stored paise in an input without trailing ".00", e.g. 2000000 → "20000". */
export function paiseToInput(paise: Paise): string {
  const rupees = paise / 100;
  return Number.isInteger(rupees) ? String(rupees) : rupees.toFixed(2);
}
