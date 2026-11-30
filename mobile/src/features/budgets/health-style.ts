import { Colors } from "@/theme";

import type { BudgetHealth } from "./budget-logic";

/** Colour and short label for each budget state (green / amber / red). */
export const HEALTH_STYLE: Record<BudgetHealth, { color: string; label: string }> = {
  ok: { color: Colors.success, label: "On track" },
  warning: { color: Colors.orange, label: "Close to limit" },
  over: { color: Colors.danger, label: "Over budget" },
};
