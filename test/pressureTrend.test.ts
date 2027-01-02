import assert from "node:assert/strict";
import { test } from "node:test";
import {
  PRESSURE_TREND_DURATION,
  PressureTrendManager,
} from "../src/managers/pressureTrend.ts";

const createManager = () => {
  const manager = new PressureTrendManager();
  manager.update("EDDF", "METAR 1", 1013);
  return manager;
};

test("no trend for the first METAR or an unknown station", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const manager = createManager();
  assert.equal(manager.getTrend("EDDF"), undefined);
  assert.equal(manager.getTrend("EDDM"), undefined);
  assert.equal(manager.getTrend(undefined), undefined);
});

test("shows the direction of the last change", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const manager = createManager();
  manager.update("EDDF", "METAR 2", 1014);
  assert.equal(manager.getTrend("EDDF"), "RISING");
  manager.update("EDDF", "METAR 3", 1012);
  assert.equal(manager.getTrend("eddf"), "FALLING");
});

test("keeps the trend when the same METAR is sent again", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const manager = createManager();
  manager.update("EDDF", "METAR 2", 1014);
  manager.update("EDDF", "METAR 2", 1014);
  assert.equal(manager.getTrend("EDDF"), "RISING");
});

test("removes the trend with a new METAR with the same pressure", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const manager = createManager();
  manager.update("EDDF", "METAR 2", 1014);
  manager.update("EDDF", "METAR 3", 1014);
  assert.equal(manager.getTrend("EDDF"), undefined);
});

test("tracks stations separately and ignores incomplete data", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const manager = createManager();
  manager.update("EDDM", "METAR 1", 1020);
  manager.update("EDDF", undefined, 1000);
  manager.update("EDDF", "METAR 2", undefined);
  manager.update(undefined, "METAR 2", 1000);
  assert.equal(manager.getTrend("EDDM"), undefined);
  assert.equal(manager.getTrend("EDDF"), undefined);
});

test("removes the trend after it expired", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const manager = createManager();
  const expired: string[] = [];
  manager.on("trendExpired", (station: string) => expired.push(station));

  // The timer restarts with the second change.
  manager.update("EDDF", "METAR 2", 1014);
  t.mock.timers.tick(PRESSURE_TREND_DURATION - 1);
  manager.update("EDDF", "METAR 3", 1015);
  t.mock.timers.tick(PRESSURE_TREND_DURATION - 1);
  assert.equal(manager.getTrend("EDDF"), "RISING");
  assert.deepEqual(expired, []);

  t.mock.timers.tick(1);
  assert.equal(manager.getTrend("EDDF"), undefined);
  assert.deepEqual(expired, ["EDDF"]);
});

test("reset forgets the previous pressure", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const manager = createManager();
  manager.reset();
  manager.update("EDDF", "METAR 2", 1020);
  assert.equal(manager.getTrend("EDDF"), undefined);
});
