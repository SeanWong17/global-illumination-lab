import { getCalendarDate } from "./time.js";

const DEG = Math.PI / 180;
const RAD = 180 / Math.PI;
const DAY_MS = 86400000;

export function normalizeDegrees(value) {
  return ((value % 360) + 360) % 360;
}

export function normalizeLongitude(value) {
  const wrapped = normalizeDegrees(value + 180) - 180;
  return wrapped === -180 ? 180 : wrapped;
}

export function toJulianDate(date) {
  return date.getTime() / 86400000 + 2440587.5;
}

export function getSunPosition(date) {
  const julianDate = toJulianDate(date);
  const days = julianDate - 2451545.0;
  const meanLongitude = normalizeDegrees(280.46 + 0.9856474 * days);
  const meanAnomaly = normalizeDegrees(357.528 + 0.9856003 * days) * DEG;
  const eclipticLongitude =
    (meanLongitude + 1.915 * Math.sin(meanAnomaly) + 0.02 * Math.sin(2 * meanAnomaly)) * DEG;
  const obliquity = (23.439 - 0.0000004 * days) * DEG;

  const rightAscension = Math.atan2(
    Math.cos(obliquity) * Math.sin(eclipticLongitude),
    Math.cos(eclipticLongitude),
  );
  const declination = Math.asin(Math.sin(obliquity) * Math.sin(eclipticLongitude));

  const centuries = days / 36525;
  const greenwichSiderealTime = normalizeDegrees(
    280.46061837 +
      360.98564736629 * days +
      0.000387933 * centuries * centuries -
      (centuries * centuries * centuries) / 38710000,
  );

  const subsolarLongitude = normalizeLongitude(rightAscension * RAD - greenwichSiderealTime);
  const distanceAu =
    1.00014 - 0.01671 * Math.cos(meanAnomaly) - 0.00014 * Math.cos(2 * meanAnomaly);

  return {
    julianDate,
    declination: declination * RAD,
    rightAscension: normalizeDegrees(rightAscension * RAD),
    subsolarLatitude: declination * RAD,
    subsolarLongitude,
    distanceAu,
  };
}

export function getSolarHorizontal(date, latitude, longitude, sunPosition = null) {
  const sun = sunPosition ?? getSunPosition(date);
  const latitudeRad = latitude * DEG;
  const declinationRad = sun.declination * DEG;
  const hourAngle = normalizeLongitude(longitude - sun.subsolarLongitude) * DEG;

  const altitudeSine =
    Math.sin(latitudeRad) * Math.sin(declinationRad) +
    Math.cos(latitudeRad) * Math.cos(declinationRad) * Math.cos(hourAngle);
  const altitude = Math.asin(Math.min(1, Math.max(-1, altitudeSine)));

  const azimuth = normalizeDegrees(
    Math.atan2(
      Math.sin(hourAngle),
      Math.cos(hourAngle) * Math.sin(latitudeRad) -
        Math.tan(declinationRad) * Math.cos(latitudeRad),
    ) *
      RAD +
      180,
  );

  return { altitude: altitude * RAD, azimuth, ...sun };
}

function getDayOfYear(date, calendarDate) {
  const year = calendarDate?.year ?? date.getUTCFullYear();
  const month = calendarDate ? calendarDate.month - 1 : date.getUTCMonth();
  const day = calendarDate?.day ?? date.getUTCDate();
  const start = Date.UTC(year, 0, 0);
  return Math.floor((Date.UTC(year, month, day) - start) / 86400000);
}

export function getSunEvents(
  date,
  latitude,
  longitude,
  calendarDate = null,
  timeZone = null,
) {
  const dayOfYear = getDayOfYear(date, calendarDate);
  const utcHours = calendarDate ? 12 : date.getUTCHours() + date.getUTCMinutes() / 60;
  const gamma = (2 * Math.PI * (dayOfYear - 1 + (utcHours - 12) / 24)) / 365;
  const equationOfTime =
    229.18 *
    (0.000075 +
      0.001868 * Math.cos(gamma) -
      0.032077 * Math.sin(gamma) -
      0.014615 * Math.cos(2 * gamma) -
      0.040849 * Math.sin(2 * gamma));
  const declination =
    0.006918 -
    0.399912 * Math.cos(gamma) +
    0.070257 * Math.sin(gamma) -
    0.006758 * Math.cos(2 * gamma) +
    0.000907 * Math.sin(2 * gamma) -
    0.002697 * Math.cos(3 * gamma) +
    0.00148 * Math.sin(3 * gamma);

  const latitudeRad = latitude * DEG;
  const zenith = 90.833 * DEG;
  const hourAngleCos =
    (Math.cos(zenith) - Math.sin(latitudeRad) * Math.sin(declination)) /
    (Math.cos(latitudeRad) * Math.cos(declination));

  if (hourAngleCos < -1) {
    return { state: "polar-day", dayLengthMinutes: 1440, sunrise: null, sunset: null };
  }

  if (hourAngleCos > 1) {
    return { state: "polar-night", dayLengthMinutes: 0, sunrise: null, sunset: null };
  }

  const hourAngleDegrees = Math.acos(hourAngleCos) * RAD;
  const solarNoonMinutes = 720 - 4 * longitude - equationOfTime;
  const sunriseMinutes = solarNoonMinutes - 4 * hourAngleDegrees;
  const sunsetMinutes = solarNoonMinutes + 4 * hourAngleDegrees;
  let utcMidnight = calendarDate
    ? Date.UTC(calendarDate.year, calendarDate.month - 1, calendarDate.day)
    : Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  if (calendarDate && timeZone) {
    const solarNoon = new Date(utcMidnight + solarNoonMinutes * 60000);
    const noonCalendarDate = getCalendarDate(solarNoon, timeZone);
    utcMidnight += (calendarDayNumber(calendarDate) - calendarDayNumber(noonCalendarDate)) * DAY_MS;
  }

  return {
    state: "normal",
    dayLengthMinutes: hourAngleDegrees * 8,
    sunrise: new Date(utcMidnight + sunriseMinutes * 60000),
    sunset: new Date(utcMidnight + sunsetMinutes * 60000),
  };
}

function calendarDayNumber({ year, month, day }) {
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  date.setUTCHours(0, 0, 0, 0);
  return Math.floor(date.getTime() / DAY_MS);
}

export function formatDaylightDuration(dayLengthMinutes) {
  const totalMinutes = Math.max(0, Math.min(1440, Math.round(dayLengthMinutes)));
  return `${Math.floor(totalMinutes / 60)}h ${String(totalMinutes % 60).padStart(2, "0")}m`;
}
