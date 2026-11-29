import {
  buildAreaPath,
  buildSmoothLinePath,
  CHART_BOX,
  clampIndex,
  toChartPoints,
} from "@/features/dashboard/chart-geometry";

describe("toChartPoints", () => {
  it("spreads points across the width and scales min/max to bottom/top", () => {
    const points = toChartPoints([0, 50, 100]);

    expect(points.map((p) => p.x)).toEqual([8, 170, 332]);
    expect(points[0].y).toBe(CHART_BOX.bottom);
    expect(points[1].y).toBe((CHART_BOX.top + CHART_BOX.bottom) / 2);
    expect(points[2].y).toBe(CHART_BOX.top);
  });

  it("draws a flat series across the middle, not along the bottom", () => {
    const middle = (CHART_BOX.top + CHART_BOX.bottom) / 2;
    expect(toChartPoints([500, 500, 500]).every((p) => p.y === middle)).toBe(true);
  });

  it("handles negative values", () => {
    const [low, high] = toChartPoints([-200, -100]);
    expect(low.y).toBe(CHART_BOX.bottom);
    expect(high.y).toBe(CHART_BOX.top);
  });

  it("returns no points for no data", () => {
    expect(toChartPoints([])).toEqual([]);
  });
});

describe("paths", () => {
  const points = [
    { x: 0, y: 10 },
    { x: 20, y: 30 },
  ];

  it("builds a cubic curve with mid-point controls", () => {
    expect(buildSmoothLinePath(points)).toBe("M 0 10 C 10 10, 10 30, 20 30");
  });

  it("closes the area down to the baseline", () => {
    const line = buildSmoothLinePath(points);
    expect(buildAreaPath(line, points, 150)).toBe(`${line} L 20 150 L 0 150 Z`);
  });

  it("returns empty paths for no points", () => {
    expect(buildSmoothLinePath([])).toBe("");
    expect(buildAreaPath("", [], 150)).toBe("");
  });
});

describe("clampIndex", () => {
  it.each([
    [-1, 5, 0],
    [2, 5, 2],
    [9, 5, 4],
    [3, 0, 0],
  ])("clampIndex(%p, %p) = %p", (index, length, expected) => {
    expect(clampIndex(index, length)).toBe(expected);
  });
});
