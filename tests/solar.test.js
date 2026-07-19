import test from "node:test";
import assert from "node:assert/strict";
import {
  formatDaylightDuration,
  getSolarHorizontal,
  getSunEvents,
  getSunPosition,
  toJulianDate,
} from "../src/solar.js";

test("J2000 epoch converts to the canonical Julian date", () => {
  assert.equal(toJulianDate(new Date("2000-01-01T12:00:00Z")), 2451545);
});

test("subsolar latitude is near zero at the March equinox", () => {
  const sun = getSunPosition(new Date("2026-03-20T14:46:00Z"));
  assert.ok(Math.abs(sun.subsolarLatitude) < 0.2);
});

test("subsolar latitude reaches the northern tropic near June solstice", () => {
  const sun = getSunPosition(new Date("2026-06-21T08:24:00Z"));
  assert.ok(sun.subsolarLatitude > 23.3 && sun.subsolarLatitude < 23.5);
});

test("solar altitude is nearly overhead at the subsolar point", () => {
  const date = new Date("2026-07-18T12:00:00Z");
  const sun = getSunPosition(date);
  const horizontal = getSolarHorizontal(date, sun.subsolarLatitude, sun.subsolarLongitude);
  assert.ok(horizontal.altitude > 89.8);
});

test("equatorial daylight is close to twelve hours", () => {
  const events = getSunEvents(new Date("2026-03-20T12:00:00Z"), 0, 0);
  assert.ok(Math.abs(events.dayLengthMinutes - 720) < 10);
});

test("daylight duration carries rounded minutes into the hour", () => {
  assert.equal(formatDaylightDuration(899.6536763323945), "15h 00m");
});

test("sun events belong to the observation location calendar date", () => {
  const events = getSunEvents(
    new Date("2026-07-19T00:30:00Z"),
    40.7128,
    -74.006,
    { year: 2026, month: 7, day: 18 },
    "America/New_York",
  );
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/New_York",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    })
      .formatToParts(events.sunrise)
      .filter((part) => part.type !== "literal")
      .map((part) => [part.type, part.value]),
  );
  assert.deepEqual(parts, { month: "07", day: "18", year: "2026" });
});

test("sun events stay on the requested civil date across the date line", () => {
  const events = getSunEvents(
    new Date("2024-07-18T12:00:00Z"),
    -13.8333,
    -171.75,
    { year: 2024, month: 7, day: 19 },
    "Pacific/Apia",
  );
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Pacific/Apia",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });

  assert.equal(formatter.format(events.sunrise), "2024-07-19");
  assert.equal(formatter.format(events.sunset), "2024-07-19");
});
