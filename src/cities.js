export const CITIES = [
  { code: "BJS", name: "北京", english: "Beijing", lat: 39.9042, lon: 116.4074, zone: "Asia/Shanghai" },
  { code: "TYO", name: "东京", english: "Tokyo", lat: 35.6762, lon: 139.6503, zone: "Asia/Tokyo" },
  { code: "SIN", name: "新加坡", english: "Singapore", lat: 1.3521, lon: 103.8198, zone: "Asia/Singapore" },
  { code: "BOM", name: "孟买", english: "Mumbai", lat: 19.076, lon: 72.8777, zone: "Asia/Kolkata" },
  { code: "DXB", name: "迪拜", english: "Dubai", lat: 25.2048, lon: 55.2708, zone: "Asia/Dubai" },
  { code: "SYD", name: "悉尼", english: "Sydney", lat: -33.8688, lon: 151.2093, zone: "Australia/Sydney" },
  { code: "AKL", name: "奥克兰", english: "Auckland", lat: -36.8509, lon: 174.7645, zone: "Pacific/Auckland" },
  { code: "CAI", name: "开罗", english: "Cairo", lat: 30.0444, lon: 31.2357, zone: "Africa/Cairo" },
  { code: "NBO", name: "内罗毕", english: "Nairobi", lat: -1.2921, lon: 36.8219, zone: "Africa/Nairobi" },
  { code: "CPT", name: "开普敦", english: "Cape Town", lat: -33.9249, lon: 18.4241, zone: "Africa/Johannesburg" },
  { code: "LON", name: "伦敦", english: "London", lat: 51.5072, lon: -0.1276, zone: "Europe/London" },
  { code: "PAR", name: "巴黎", english: "Paris", lat: 48.8566, lon: 2.3522, zone: "Europe/Paris" },
  { code: "MOW", name: "莫斯科", english: "Moscow", lat: 55.7558, lon: 37.6173, zone: "Europe/Moscow" },
  { code: "REK", name: "雷克雅未克", english: "Reykjavik", lat: 64.1466, lon: -21.9426, zone: "Atlantic/Reykjavik" },
  { code: "NYC", name: "纽约", english: "New York", lat: 40.7128, lon: -74.006, zone: "America/New_York" },
  { code: "LAX", name: "洛杉矶", english: "Los Angeles", lat: 34.0522, lon: -118.2437, zone: "America/Los_Angeles" },
  { code: "MEX", name: "墨西哥城", english: "Mexico City", lat: 19.4326, lon: -99.1332, zone: "America/Mexico_City" },
  { code: "SAO", name: "圣保罗", english: "Sao Paulo", lat: -23.5505, lon: -46.6333, zone: "America/Sao_Paulo" },
  { code: "HNL", name: "檀香山", english: "Honolulu", lat: 21.3099, lon: -157.8581, zone: "Pacific/Honolulu" },
];

export function getCityByCode(code) {
  return CITIES.find((city) => city.code === code) ?? CITIES[0];
}
