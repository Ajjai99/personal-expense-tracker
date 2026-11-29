import { Colors } from "@/theme";

import type { ChartPoint } from "./components/cash-flow-chart";
import type { SpendingCategory } from "./components/spending-donut";

export type Period = "week" | "month" | "year";

export interface DashboardData {
  title: string;
  change: string;
  income: number;
  expenses: number;
  chart: ChartPoint[];
  categories: SpendingCategory[];
}

// Temporary static data until the transaction store (Phase 2) is in place.
export const dashboardData: Record<Period, DashboardData> = {
  week: {
    title: "THIS WEEK",
    change: "+4% vs last week",
    income: 58000,
    expenses: 29550,
    chart: [
      { label: "Mon", value: 4200 },
      { label: "Tue", value: 5800 },
      { label: "Wed", value: 6100 },
      { label: "Thu", value: 8500 },
      { label: "Fri", value: 9800 },
      { label: "Sat", value: 11400 },
      { label: "Sun", value: 12900 },
    ],
    categories: [
      { name: "Housing", percentage: 32, color: Colors.orange },
      { name: "Dining", percentage: 22, color: Colors.purple },
      { name: "Shopping", percentage: 18, color: Colors.blue },
      { name: "Groceries", percentage: 16, color: Colors.teal },
      { name: "Others", percentage: 12, color: Colors.lavender },
    ],
  },
  month: {
    title: "NOVEMBER",
    change: "+9% vs October",
    income: 240000,
    expenses: 110660,
    chart: [
      { label: "01 Nov", value: 8200 },
      { label: "05 Nov", value: 11000 },
      { label: "09 Nov", value: 14500 },
      { label: "13 Nov", value: 16500 },
      { label: "17 Nov", value: 21000 },
      { label: "21 Nov", value: 25000 },
      { label: "25 Nov", value: 32000 },
      { label: "29 Nov", value: 39000 },
    ],
    categories: [
      { name: "Housing", percentage: 40, color: Colors.orange },
      { name: "Dining", percentage: 18, color: Colors.purple },
      { name: "Shopping", percentage: 14, color: Colors.blue },
      { name: "Groceries", percentage: 12, color: Colors.teal },
      { name: "Others", percentage: 16, color: Colors.lavender },
    ],
  },
  year: {
    title: "YEAR TO DATE",
    change: "+12% vs last year",
    income: 1860000,
    expenses: 1017500,
    chart: [
      { label: "Jan", value: 42000 },
      { label: "Feb", value: 51000 },
      { label: "Mar", value: 47000 },
      { label: "Apr", value: 59000 },
      { label: "May", value: 62000 },
      { label: "Jun", value: 68000 },
      { label: "Jul", value: 72000 },
      { label: "Aug", value: 69000 },
      { label: "Sep", value: 75000 },
      { label: "Oct", value: 82000 },
      { label: "Nov", value: 91000 },
    ],
    categories: [
      { name: "Housing", percentage: 36, color: Colors.orange },
      { name: "Dining", percentage: 19, color: Colors.purple },
      { name: "Shopping", percentage: 15, color: Colors.blue },
      { name: "Groceries", percentage: 13, color: Colors.teal },
      { name: "Others", percentage: 17, color: Colors.lavender },
    ],
  },
};
