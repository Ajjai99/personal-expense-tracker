import { StyleSheet, Text, View } from "react-native";

import CategoryIcon from "@/components/ui/category-icon";
import ProgressBar from "@/components/ui/progress-bar";
import { Colors, FontSize, Radius, Spacing } from "@/theme";
import type { CategoryIconName } from "@/types/finance";

export interface RankedItem {
  key: string;
  icon: CategoryIconName;
  color: string;
  title: string;
  /** Right-aligned value, e.g. "₹3,100". */
  value: string;
  /** Small line under the title, e.g. "8 orders" or "42% of spending". */
  detail?: string;
  /** Optional bar (0–1) showing the item's share. */
  share?: number;
}

/** Compact list of rows: icon, title (+ detail), value and an optional share bar. */
export default function RankedList({ items }: { items: RankedItem[] }) {
  return (
    <View style={styles.list}>
      {items.map((item) => (
        <View
          key={item.key}
          style={styles.row}
          accessible
          accessibilityLabel={`${item.title}, ${item.value}${item.detail ? `, ${item.detail}` : ""}`}
        >
          <View style={[styles.iconTile, { backgroundColor: `${item.color}26` }]}>
            <CategoryIcon name={item.icon} size={18} color={item.color} />
          </View>
          <View style={styles.text}>
            <View style={styles.line}>
              <Text style={styles.title} numberOfLines={1}>
                {item.title}
              </Text>
              <Text style={styles.value}>{item.value}</Text>
            </View>
            {item.detail && <Text style={styles.detail}>{item.detail}</Text>}
            {item.share !== undefined && (
              <View style={styles.bar}>
                <ProgressBar value={item.share} color={item.color} height={4} />
              </View>
            )}
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: Spacing.md,
  },
  row: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  iconTile: {
    width: 30,
    height: 30,
    borderRadius: Radius.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  text: {
    flex: 1,
    minWidth: 0,
  },
  line: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: Spacing.sm,
  },
  title: {
    flexShrink: 1,
    color: Colors.text,
    fontSize: FontSize.base,
    fontWeight: "600",
  },
  value: {
    color: Colors.text,
    fontSize: FontSize.base,
    fontWeight: "700",
  },
  detail: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    marginTop: 1,
  },
  bar: {
    marginTop: Spacing.xs,
  },
});
