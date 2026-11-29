import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useState, type ComponentProps } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import Card from "@/components/ui/card";
import SegmentedControl, {
  type SegmentOption,
} from "@/components/ui/segmented-control";
import type { Period } from "@/store/selectors";
import { Colors, FontSize, Gradients, Radius, Spacing } from "@/theme";
import type { Paise } from "@/types/finance";
import { formatMoney } from "@/utils/format";

import { useDashboardData } from "../use-dashboard-data";
import CashFlowChart from "./cash-flow-chart";
import SpendingDonut from "./spending-donut";

const periodOptions: SegmentOption<Period>[] = [
  { label: "Week", value: "week" },
  { label: "Month", value: "month" },
  { label: "Year", value: "year" },
];

const clampPercent = (value: number) => Math.max(0, Math.min(value, 100));

/** Share of `part` in `whole` as a whole percentage (0 when `whole` is 0). */
const shareOf = (part: number, whole: number) =>
  whole > 0 ? Math.round((part / whole) * 100) : 0;

interface SummaryCardProps {
  title: string;
  amount: Paise;
  icon: ComponentProps<typeof Ionicons>["name"];
  color: string;
  progress: number;
}

function SummaryCard({ title, amount, icon, color, progress }: SummaryCardProps) {
  return (
    <Card style={styles.summaryCard}>
      <View style={styles.summaryHeader}>
        <View style={[styles.summaryIcon, { backgroundColor: `${color}25` }]}>
          <Ionicons name={icon} size={16} color={color} />
        </View>
        <Text numberOfLines={1} style={styles.summaryTitle}>
          {title}
        </Text>
      </View>

      <Text style={styles.summaryAmount} numberOfLines={1} adjustsFontSizeToFit>
        {formatMoney(amount)}
      </Text>

      <View style={styles.progressTrack}>
        <View
          style={[
            styles.progressFill,
            { width: `${clampPercent(progress)}%`, backgroundColor: color },
          ]}
        />
      </View>
    </Card>
  );
}

export default function DashboardScreen() {
  const router = useRouter();
  const [selectedPeriod, setSelectedPeriod] = useState<Period>("month");
  // null = follow the latest point (also after new transactions arrive).
  const [selectedPoint, setSelectedPoint] = useState<number | null>(null);

  const data = useDashboardData(selectedPeriod);
  const { income, expenses, net } = data.totals;
  const activePoint = selectedPoint ?? data.chart.length - 1;

  const handlePeriodChange = (period: Period) => {
    setSelectedPeriod(period);
    setSelectedPoint(null);
  };

  const isUp = data.netChange !== null && data.netChange >= 0;
  const trendColor = isUp ? Colors.success : Colors.danger;

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Header */}
        <View style={styles.header}>
          <LinearGradient colors={Gradients.accent} style={styles.avatar}>
            <Text style={styles.avatarText}>A</Text>
          </LinearGradient>

          <View style={styles.greetingContainer}>
            <Text style={styles.greeting}>Hi, Ajjai 👋</Text>
            <Text style={styles.greetingSubtitle}>
              Here&apos;s your financial summary
            </Text>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Notifications"
            style={({ pressed }) => [
              styles.notificationButton,
              pressed && styles.pressed,
            ]}
          >
            <Ionicons name="notifications-outline" size={22} color={Colors.text} />
            <View style={styles.notificationDot} />
          </Pressable>
        </View>

        {/* Net Cash Flow */}
        <View style={styles.cashFlowSection}>
          <Text style={styles.sectionEyebrow}>
            NET CASH FLOW · {data.title}
          </Text>

          <View style={styles.cashFlowAmountRow}>
            <Text style={styles.cashFlowAmount}>{formatMoney(net)}</Text>
            {data.netChange !== null && (
              <View
                style={[
                  styles.growthBadge,
                  { backgroundColor: `${trendColor}22`, borderColor: `${trendColor}40` },
                ]}
              >
                <Ionicons
                  name={isUp ? "trending-up" : "trending-down"}
                  size={12}
                  color={trendColor}
                />
                <Text style={[styles.growthText, { color: trendColor }]}>
                  {isUp ? "+" : ""}
                  {data.netChange}% vs {data.comparisonLabel}
                </Text>
              </View>
            )}
          </View>

          <CashFlowChart
            data={data.chart}
            selectedIndex={activePoint}
            onSelect={setSelectedPoint}
          />
        </View>

        <SegmentedControl
          size="sm"
          options={periodOptions}
          value={selectedPeriod}
          onChange={handlePeriodChange}
          style={styles.periodSelector}
        />

        {/* Income, Expenses and Savings */}
        <View style={styles.summaryRow}>
          {/* Bars show each amount's share of total money in + out. */}
          <SummaryCard
            title="Income"
            amount={income}
            icon="arrow-down-circle-outline"
            color={Colors.success}
            progress={shareOf(income, income + expenses)}
          />
          <SummaryCard
            title="Expenses"
            amount={expenses}
            icon="arrow-up-circle-outline"
            color={Colors.danger}
            progress={shareOf(expenses, income + expenses)}
          />
          <SummaryCard
            title="Savings"
            amount={net}
            icon="wallet-outline"
            color={Colors.primaryLight}
            progress={shareOf(net, income)}
          />
        </View>

        {/* Expenses Breakdown */}
        <Text style={styles.sectionTitle}>Expenses Breakdown</Text>
        <Card style={styles.donutCard}>
          <SpendingDonut
            total={data.breakdown.total}
            categories={data.breakdown.slices}
          />
        </Card>

        {/* Budget status (current month) */}
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push("/budgets")}
          style={({ pressed }) => pressed && styles.pressed}
        >
          <Card style={styles.goalsCard}>
            <LinearGradient colors={["#39235B", "#241B3B"]} style={styles.goalIcon}>
              <MaterialCommunityIcons
                name="bullseye-arrow"
                size={24}
                color={Colors.primaryLight}
              />
            </LinearGradient>

            <View style={styles.flex}>
              <Text style={styles.goalTitle}>Budget Status</Text>
              <Text style={styles.goalSubtitle}>
                {data.budgets.onTrack} of {data.budgets.total} budgets on track
              </Text>
            </View>

            <Ionicons name="chevron-forward" size={21} color={Colors.textSecondary} />
          </Card>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  pressed: {
    opacity: 0.8,
  },
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    paddingHorizontal: 15,
    paddingTop: 9,
    paddingBottom: Spacing.lg,
  },

  // Header
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 25,
  },
  avatar: {
    width: 43,
    height: 43,
    borderRadius: 23,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  avatarText: {
    color: Colors.text,
    fontSize: 18,
    fontWeight: "700",
  },
  greetingContainer: {
    flex: 1,
  },
  greeting: {
    color: Colors.text,
    fontSize: FontSize.lg,
    fontWeight: "700",
  },
  greetingSubtitle: {
    color: Colors.textSecondary,
    fontSize: FontSize.xs,
    marginTop: Spacing.xs,
  },
  notificationButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  notificationDot: {
    position: "absolute",
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: Colors.danger,
    right: 9,
    top: 8,
  },

  // Cash flow
  cashFlowSection: {
    marginBottom: 7,
  },
  sectionEyebrow: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    letterSpacing: 1.1,
    fontWeight: "500",
  },
  cashFlowAmountRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 9,
    marginTop: 7,
  },
  cashFlowAmount: {
    color: Colors.text,
    fontSize: FontSize.display,
    fontWeight: "800",
    letterSpacing: -1,
  },
  growthBadge: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 15,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 5,
  },
  growthText: {
    fontSize: FontSize.xxs,
    fontWeight: "700",
    marginLeft: 3,
  },
  periodSelector: {
    marginBottom: 13,
  },

  // Summary cards
  summaryRow: {
    flexDirection: "row",
    gap: 7,
    marginBottom: Spacing.lg,
  },
  summaryCard: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.md,
  },
  summaryHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  summaryIcon: {
    width: 23,
    height: 23,
    borderRadius: 7,
    alignItems: "center",
    justifyContent: "center",
  },
  summaryTitle: {
    color: Colors.textSoft,
    fontSize: FontSize.xxs,
    fontWeight: "600",
    flexShrink: 1,
  },
  summaryAmount: {
    color: Colors.text,
    fontSize: FontSize.base,
    fontWeight: "800",
    marginTop: 9,
    marginBottom: 10,
  },
  progressTrack: {
    height: 5,
    borderRadius: 5,
    backgroundColor: Colors.progressTrack,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 5,
  },

  // Breakdown
  sectionTitle: {
    color: Colors.text,
    fontSize: FontSize.base,
    fontWeight: "700",
    marginBottom: 9,
    letterSpacing: 0.1,
  },
  donutCard: {
    borderRadius: 18,
    paddingHorizontal: 10,
    paddingVertical: 13,
    marginBottom: 14,
  },

  // Goals
  goalsCard: {
    borderRadius: 18,
    flexDirection: "row",
    alignItems: "center",
  },
  goalIcon: {
    width: 43,
    height: 43,
    borderRadius: Radius.lg,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  goalTitle: {
    color: Colors.text,
    fontSize: FontSize.md,
    fontWeight: "700",
  },
  goalSubtitle: {
    color: Colors.textSecondary,
    fontSize: FontSize.xs,
    marginTop: 5,
  },
});
