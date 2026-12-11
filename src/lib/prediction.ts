// Distress forecast: a simple, explainable trend model over the distress scores
// the AI assigned to recent check-ins. It is a heuristic to prompt gentle
// support, NOT a clinical prediction or diagnosis.

export type RiskLevel = "low" | "watch" | "elevated" | "high";
export type Trend = "improving" | "steady" | "worsening";

export interface DistressForecast {
  count: number;
  current: number;
  smoothed: number; // exponentially weighted recent level
  slope: number; // points per check-in (positive = getting worse)
  projected: number[]; // next `horizon` check-ins
  trend: Trend;
  risk: RiskLevel;
  confidence: "low" | "medium" | "high";
  reasons: string[];
}

const clamp = (n: number) => Math.max(0, Math.min(100, n));
const WINDOW = 12;
const SLOPE_WINDOW = 8;
const ALPHA = 0.5;
const DAMPING = 0.8;

export function linearSlope(values: number[]): number {
  const n = values.length;
  if (n < 2) return 0;
  const meanX = (n - 1) / 2;
  const meanY = values.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let den = 0;
  values.forEach((y, x) => {
    num += (x - meanX) * (y - meanY);
    den += (x - meanX) ** 2;
  });
  return den === 0 ? 0 : num / den;
}

export function forecastDistress(allValues: number[], horizon = 3): DistressForecast | null {
  const values = allValues.filter((v) => Number.isFinite(v)).map(clamp).slice(-WINDOW);
  if (values.length < 2) return null;

  let smoothed = values[0];
  for (let i = 1; i < values.length; i++) smoothed = ALPHA * values[i] + (1 - ALPHA) * smoothed;

  const slope = linearSlope(values.slice(-SLOPE_WINDOW));

  const projected: number[] = [];
  let step = 0;
  for (let k = 1; k <= horizon; k++) {
    step += DAMPING ** k;
    projected.push(Math.round(clamp(smoothed + slope * step)));
  }

  const current = values[values.length - 1];
  const trend: Trend = slope > 3 ? "worsening" : slope < -3 ? "improving" : "steady";

  const peak = Math.max(smoothed, projected[projected.length - 1]);
  const lastThree = values.slice(-3);
  const sustainedHigh = lastThree.length === 3 && lastThree.every((v) => v >= 70);

  let risk: RiskLevel = peak >= 80 ? "high" : peak >= 60 ? "elevated" : peak >= 40 ? "watch" : "low";
  if (sustainedHigh && risk !== "high") risk = "high";
  if (current >= 90) risk = "high";
  // With only a couple of check-ins a trend is guesswork, so don't raise an alarm from it alone.
  if (values.length < 4 && !sustainedHigh && current < 90 && (risk === "high" || risk === "elevated")) risk = "watch";

  const reasons: string[] = [];
  reasons.push(`Recent level is about ${Math.round(smoothed)}/100 (latest check-in: ${Math.round(current)}).`);
  if (trend === "worsening") reasons.push(`Distress has been rising by about ${slope.toFixed(1)} points per check-in.`);
  if (trend === "improving") reasons.push(`Distress has been easing by about ${Math.abs(slope).toFixed(1)} points per check-in.`);
  if (sustainedHigh) reasons.push("The last three check-ins were all high (70 or above).");

  const confidence = values.length < 4 ? "low" : values.length < 8 ? "medium" : "high";

  return { count: values.length, current, smoothed: Math.round(smoothed), slope, projected, trend, risk, confidence, reasons };
}
