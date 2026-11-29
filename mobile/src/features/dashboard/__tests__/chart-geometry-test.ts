import {
  buildAreaPath,
  buildSmoothLinePath,
  CHART_BOX,
  clampIndex,
  toChartPoints,
} from "@/features/dashboard/chart-geometry";

describe("toChartPoints", () => {
  it("spreads points across the width with zero at the bottom", () => {
    const points = toChartPoints([0, 50, 100]);

    expect(points.map((p) => p.x)).toEqual([8, 170, 332]);
    expect(points[0].y).toBe(CHART_BOX.bottom);
    expect(points[1].y).toBe((CHART_BOX.top + CHART_BOX.bottom) / 2);
    expect(points[2].y).toBe(CHART_BOX.top);
  });

  it("keeps zero in the scale so close values look close", () => {
    const [low, high] = toChartPoints([500, 550]);
    expect(high.y).toBe(CHART_BOX.top);
    // ₹500 is ~91% of ₹550, so it sits near the top, not on the bottom.
    expect(low.y).toBeLessThan(CHART_BOX.top + 15);
  });

  it("draws an all-zero series flat along the bottom", () => {
    expect(toChartPoints([0, 0, 0]).every((p) => p.y === CHART_BOX.bottom)).toBe(true);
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
