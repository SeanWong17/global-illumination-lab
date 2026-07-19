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

test("nonexistent DST wall times move forward by the transition gap", () => {
  const date = dateFromTimeline("2024-03-10", 2 * 60 + 30, "America/New_York", "local");
  assert.equal(date.toISOString(), "2024-03-10T07:30:00.000Z");
  assert.deepEqual(getTimelineParts(date, "America/New_York", "local"), {
    year: 2024,
    month: 3,
    day: 10,
    hour: 3,
    minute: 30,
    second: 0,
  });
});

test("ambiguous DST wall times choose the earlier occurrence", () => {
  const date = dateFromTimeline("2024-11-03", 1 * 60 + 30, "America/New_York", "local");
  assert.equal(date.toISOString(), "2024-11-03T05:30:00.000Z");
});

test("timeline rejects normalized calendar dates and out-of-range minutes", () => {
  assert.equal(dateFromTimeline("2024-02-31", 12 * 60, "UTC", "utc"), null);
  assert.equal(dateFromTimeline("2024-02-29", 1440, "UTC", "utc"), null);
});

test("timeline accepts dates outside the former 1900 to 2100 window", () => {
  const historic = dateFromTimeline("1850-06-20", 12 * 60, "UTC", "utc");
  const future = dateFromTimeline("2150-12-01", 6 * 60 + 45, "UTC", "utc");

  assert.equal(historic.toISOString(), "1850-06-20T12:00:00.000Z");
  assert.equal(future.toISOString(), "2150-12-01T06:45:00.000Z");
  assert.equal(formatTimelineDate(new Date("0001-01-02T00:00:00.000Z"), "UTC", "utc"), "0001-01-02");
});
