import test from "node:test";
import assert from "node:assert/strict";
import {
  dateFromTimeline,
  formatTimelineDate,
  getTimelineParts,
  zonedDateTimeToDate,
} from "../src/time.js";

test("timeline exposes either UTC or observation-local clock values", () => {
  const date = new Date("2026-07-19T00:30:00Z");
  assert.deepEqual(getTimelineParts(date, "Asia/Shanghai", "utc"), {
    year: 2026,
    month: 7,
    day: 19,
    hour: 0,
    minute: 30,
  });
  assert.match(formatTimelineDate(date, "Asia/Shanghai", "local"), /^2026-07-19$/);
  assert.equal(getTimelineParts(date, "Asia/Shanghai", "local").hour, 8);
});

test("local timeline input converts through daylight saving time", () => {
  const summer = dateFromTimeline("2026-07-19", 8 * 60 + 30, "America/New_York", "local");
  const winter = dateFromTimeline("2026-01-19", 8 * 60 + 30, "America/New_York", "local");
  assert.equal(summer.toISOString(), "2026-07-19T12:30:00.000Z");
  assert.equal(winter.toISOString(), "2026-01-19T13:30:00.000Z");
});

test("zoned conversion round-trips an east-of-UTC local time", () => {
  const date = zonedDateTimeToDate(
    { year: 2026, month: 7, day: 19, hour: 8, minute: 30, second: 0 },
    "Asia/Shanghai",
  );
  assert.equal(date.toISOString(), "2026-07-19T00:30:00.000Z");
});
