export const plotSizes = {
  rustico: [10000, 15000, 20000, 30000],
  urbano: [300, 500, 800, 1000, 1500, 2000, 5000, 10000],
};
export type PlotKind = keyof typeof plotSizes;
export const urbanLimits = [25, 30, 35] as const;
export type UrbanLimit = typeof urbanLimits[number];
export function footprintLimit(kind: PlotKind, urbanLimit: UrbanLimit) {
  return kind === "rustico" ? 2 : urbanLimit;
}

// Tenths of a percentage point keep the total stable as a slider moves.
export function sketchShares(values: number[], limit: number) {
  let left = 1000;
  const shares = values.map((value, i) => {
    const part = Math.max(0, Math.min(left, i === 0 ? limit * 10 : 1000, Math.round(value * 10)));
    left -= part;
    return part / 10;
  });
  return [...shares, left / 10];
}
