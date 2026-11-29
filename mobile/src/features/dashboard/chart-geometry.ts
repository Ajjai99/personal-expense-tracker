/**
 * Pure geometry for the cash-flow line chart. Kept separate from the React
 * component so the maths can be unit tested and the component stays declarative.
 *
 * All coordinates are in the SVG's own viewBox units; the SVG then stretches
 * to the available width on screen.
 */

export interface ChartPoint {
  x: number;
  y: number;
}

/** Drawing area inside the SVG viewBox. */
export const CHART_BOX = {
  width: 340,
  height: 150,
  /** Horizontal inset so the first/last dots aren't clipped at the edges. */
  insetX: 8,
  /** Highest point of the line (leaves room for the active dot). */
  top: 27,
  /** Lowest point of the line (leaves room above the bottom edge). */
  bottom: 133,
} as const;

/**
 * Maps values to x/y positions: evenly spaced left-to-right, scaled so that
 * zero sits on `bottom` and the largest value touches `top`.
 *
 * Zero is always included in the scale, so heights are honest: ₹500 vs ₹550
 * looks like a small difference, not a jump from bottom to top. When every
 * value is zero (nothing spent yet) the line lies flat along the bottom.
 */
export function toChartPoints(values: number[], box = CHART_BOX): ChartPoint[] {
  if (values.length === 0) return [];

  const min = Math.min(0, ...values);
  const max = Math.max(0, ...values);
  const range = max - min;
  const usableWidth = box.width - box.insetX * 2;
  const usableHeight = box.bottom - box.top;
  const lastIndex = Math.max(values.length - 1, 1);

  return values.map((value, index) => ({
    x: box.insetX + (index / lastIndex) * usableWidth,
    y: range === 0 ? box.bottom : box.bottom - ((value - min) / range) * usableHeight,
  }));
}

/**
 * SVG path through every point using cubic Bézier segments. Each segment's
 * control points sit halfway between its two points, which gives a smooth
 * curve that never overshoots vertically.
 */
export function buildSmoothLinePath(points: ChartPoint[]): string {
  if (points.length === 0) return "";

  const [first, ...rest] = points;
  let path = `M ${first.x} ${first.y}`;
  let previous = first;

  for (const current of rest) {
    const midX = (previous.x + current.x) / 2;
    path += ` C ${midX} ${previous.y}, ${midX} ${current.y}, ${current.x} ${current.y}`;
    previous = current;
  }

  return path;
}

/** Closes the line path down to `baselineY` so it can be filled as an area. */
export function buildAreaPath(linePath: string, points: ChartPoint[], baselineY: number): string {
  if (points.length === 0) return "";
  const first = points[0];
  const last = points[points.length - 1];
  return `${linePath} L ${last.x} ${baselineY} L ${first.x} ${baselineY} Z`;
}

/** Keeps a selected index inside the data's bounds. */
export function clampIndex(index: number, length: number): number {
  return Math.min(Math.max(index, 0), Math.max(length - 1, 0));
}
