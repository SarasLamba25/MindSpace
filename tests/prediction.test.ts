import { test } from "node:test";
import assert from "node:assert/strict";
import { forecastDistress, linearSlope } from "../src/lib/prediction";

test("needs at least two check-ins", () => {
  assert.equal(forecastDistress([]), null);
  assert.equal(forecastDistress([50]), null);
});

test("slope is positive for rising and negative for falling data", () => {
  assert.ok(linearSlope([10, 20, 30, 40]) > 9.9);
  assert.ok(linearSlope([40, 30, 20, 10]) < -9.9);
  assert.equal(linearSlope([5, 5, 5]), 0);
});

test("steady low distress is low risk and steady", () => {
  const f = forecastDistress([20, 22, 18, 21, 20])!;
  assert.equal(f.risk, "low");
  assert.equal(f.trend, "steady");
});

test("rising distress is flagged as worsening and projects upward", () => {
  const f = forecastDistress([30, 40, 50, 60, 70])!;
  assert.equal(f.trend, "worsening");
  assert.ok(f.projected[0] > f.smoothed);
  assert.ok(["elevated", "high"].includes(f.risk));
});

test("a short, fast rise is not over-alarmed", () => {
  assert.equal(forecastDistress([30, 55, 65])!.risk, "watch");
});

test("easing distress is improving", () => {
  const f = forecastDistress([80, 70, 60, 50, 40])!;
  assert.equal(f.trend, "improving");
});

test("three sustained high check-ins are high risk even if flat", () => {
  assert.equal(forecastDistress([72, 74, 71])!.risk, "high");
});

test("a very high latest check-in is always high risk", () => {
  assert.equal(forecastDistress([10, 10, 95])!.risk, "high");
});

test("projections stay within 0-100 and bad values are ignored", () => {
  const f = forecastDistress([60, 80, 100, 120, NaN as any])!;
  f.projected.forEach((p) => assert.ok(p >= 0 && p <= 100));
  const g = forecastDistress([40, 20, 0, -10])!;
  g.projected.forEach((p) => assert.ok(p >= 0 && p <= 100));
});

test("confidence grows with data", () => {
  assert.equal(forecastDistress([10, 20, 30])!.confidence, "low");
  assert.equal(forecastDistress([10, 20, 30, 40, 50])!.confidence, "medium");
  assert.equal(forecastDistress([1, 2, 3, 4, 5, 6, 7, 8, 9])!.confidence, "high");
});
