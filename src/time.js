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
  return `${parts.year}-${pad(parts.month)}-${pad(parts.day)}`;
}

export function dateFromTimeline(dateValue, minuteOfDay, timeZone, basis) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateValue);
  if (!match) return null;
  const [, year, month, day] = match.map(Number);
  const hour = Math.floor(minuteOfDay / 60);
  const minute = minuteOfDay % 60;

  if (basis === "utc") {
    return new Date(Date.UTC(year, month - 1, day, hour, minute));
  }
  return zonedDateTimeToDate({ year, month, day, hour, minute, second: 0 }, timeZone);
}

export function zonedDateTimeToDate(parts, timeZone) {
  const target = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second ?? 0,
  );
  let timestamp = target;

  for (let attempt = 0; attempt < 4; attempt += 1) {
    const actual = getZonedDateTimeParts(new Date(timestamp), timeZone);
    const actualAsUtc = Date.UTC(
      actual.year,
      actual.month - 1,
      actual.day,
      actual.hour,
      actual.minute,
      actual.second,
    );
    const adjustment = target - actualAsUtc;
    timestamp += adjustment;
    if (adjustment === 0) break;
  }

  return new Date(timestamp);
}

function pad(value) {
  return String(value).padStart(2, "0");
}
