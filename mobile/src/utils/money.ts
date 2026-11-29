import type { Paise } from "@/types/finance";

const PAISE_PER_RUPEE = 100;

/** Converts a rupee amount (possibly fractional, e.g. user input) to integer paise. */
export function rupeesToPaise(rupees: number): Paise {
  return Math.round(rupees * PAISE_PER_RUPEE);
}

export function paiseToRupees(paise: Paise): number {
  return paise / PAISE_PER_RUPEE;
}
