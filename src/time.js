const formatterCache = new Map();

function getFormatter(timeZone) {
  if (!formatterCache.has(timeZone)) {
    formatterCache.set(
      timeZone,
      new Intl.DateTimeFormat("en-CA", {
        timeZone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hourCycle: "h23",
      }),
    );
  }
  return formatterCache.get(timeZone);
}

export function getZonedDateTimeParts(date, timeZone) {
  const values = Object.fromEntries(
    getFormatter(timeZone)
      .formatToParts(date)
      .filter((part) => part.type !== "literal")
      .map((part) => [part.type, Number(part.value)]),
  );
  return {
    year: values.year,
    month: values.month,
    day: values.day,
    hour: values.hour,
    minute: values.minute,
    second: values.second,
  };
}

export function getCalendarDate(date, timeZone) {
  const { year, month, day } = getZonedDateTimeParts(date, timeZone);
  return { year, month, day };
}

export function getTimelineParts(date, timeZone, basis) {
  if (basis === "utc") {
    return {
      year: date.getUTCFullYear(),
      month: date.getUTCMonth() + 1,
      day: date.getUTCDate(),
      hour: date.getUTCHours(),
      minute: date.getUTCMinutes(),
    };
  }
  return getZonedDateTimeParts(date, timeZone);
}

export function formatTimelineDate(date, timeZone, basis) {
  const parts = getTimelineParts(date, timeZone, basis);
  return `${String(parts.year).padStart(4, "0")}-${pad(parts.month)}-${pad(parts.day)}`;
}

export function dateFromTimeline(dateValue, minuteOfDay, timeZone, basis) {
  const match = /^(\d{4,})-(\d{2})-(\d{2})$/.exec(dateValue);
  if (!match) return null;
  const [, year, month, day] = match.map(Number);
  if (!Number.isInteger(minuteOfDay) || minuteOfDay < 0 || minuteOfDay > 1439) return null;
  const hour = Math.floor(minuteOfDay / 60);
  const minute = minuteOfDay % 60;
  const parts = { year, month, day, hour, minute, second: 0 };
  if (!isValidDateTimeParts(parts)) return null;

  if (basis === "utc") {
    return new Date(toWallClockTimestamp(parts));
  }
  if (basis !== "local") return null;
  return zonedDateTimeToDate(parts, timeZone);
}

export function zonedDateTimeToDate(parts, timeZone) {
  const normalized = { ...parts, second: parts.second ?? 0 };
  if (!isValidDateTimeParts(normalized)) return null;

  const target = toWallClockTimestamp(normalized);
  const offsets = new Set();
  for (const hours of [-48, -24, -12, 0, 12, 24, 48]) {
    const sample = new Date(target + hours * 3600000);
    const localParts = getZonedDateTimeParts(sample, timeZone);
    offsets.add(toWallClockTimestamp(localParts) - sample.getTime());
  }

  const candidates = [...offsets].map((offset) => {
    const date = new Date(target - offset);
    const wallClock = toWallClockTimestamp(getZonedDateTimeParts(date, timeZone));
    return { date, wallClock };
  });
  const exactMatches = candidates
    .filter((candidate) => candidate.wallClock === target)
    .sort((left, right) => left.date - right.date);

  if (exactMatches.length) return exactMatches[0].date;

  // Match Temporal's compatible behavior: shift nonexistent wall times forward by the DST gap.
  const nextValid = candidates
    .filter((candidate) => candidate.wallClock > target)
    .sort(
      (left, right) =>
        left.wallClock - right.wallClock || left.date.getTime() - right.date.getTime(),
    )[0];
  if (nextValid) return nextValid.date;

  return candidates.sort(
    (left, right) =>
      Math.abs(left.wallClock - target) - Math.abs(right.wallClock - target) ||
      left.date.getTime() - right.date.getTime(),
  )[0]?.date ?? null;
}

function toWallClockTimestamp(parts) {
  const date = new Date(0);
  date.setUTCFullYear(parts.year, parts.month - 1, parts.day);
  date.setUTCHours(parts.hour, parts.minute, parts.second ?? 0, 0);
  return date.getTime();
}

function isValidDateTimeParts(parts) {
  const values = [parts.year, parts.month, parts.day, parts.hour, parts.minute, parts.second ?? 0];
  if (!values.every(Number.isInteger)) return false;
  if (
    parts.month < 1 ||
    parts.month > 12 ||
    parts.day < 1 ||
    parts.day > 31 ||
    parts.hour < 0 ||
    parts.hour > 23 ||
    parts.minute < 0 ||
    parts.minute > 59 ||
    (parts.second ?? 0) < 0 ||
    (parts.second ?? 0) > 59
  ) {
    return false;
  }

  const normalized = new Date(toWallClockTimestamp(parts));
  return (
    normalized.getUTCFullYear() === parts.year &&
    normalized.getUTCMonth() + 1 === parts.month &&
    normalized.getUTCDate() === parts.day &&
    normalized.getUTCHours() === parts.hour &&
    normalized.getUTCMinutes() === parts.minute &&
    normalized.getUTCSeconds() === (parts.second ?? 0)
  );
}

function pad(value) {
  return String(value).padStart(2, "0");
}
