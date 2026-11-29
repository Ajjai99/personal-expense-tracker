const inrFormatter = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });

/** Formats a rupee amount with Indian digit grouping, e.g. 129340 -> "₹1,29,340". */
export function formatAmount(value: number): string {
  const sign = value < 0 ? "-" : "";
  return `${sign}₹${inrFormatter.format(Math.abs(value))}`;
}
