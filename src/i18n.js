export const SUPPORTED_LANGUAGES = ["zh-CN", "en"];

const messages = {
  "zh-CN": {
    "app.title": "SOLARIS // 全球光照演算",
    "app.description": "基于真实太阳位置计算的三维全球昼夜光照演算工具",
    "app.sceneLabel": "可交互的三维全球光照模型",
    "app.subtitle": "// 全球光照演算",
    "toolbar.resetView": "重置视角",
    "toolbar.shareState": "复制当前状态链接",
    "toolbar.shareTooltip": "复制状态链接",
    "toolbar.fullscreen": "全屏显示",
    "toolbar.exitFullscreen": "退出全屏",
    "toolbar.languageToEnglish": "Switch to English",
    "panel.label": "数据面板",
    "panel.observation": "观测",
    "panel.telemetry": "遥测",
    "panel.scene": "场景",
    "observation.title": "观测站",
    "observation.locateCity": "定位城市",
    "observation.selectCity": "选择观测城市",
    "observation.pick": "地图选点",
    "observation.cancelPick": "取消选点",
    "observation.coordinates": "输入坐标",
    "observation.day": "日照区",
    "observation.twilight": "曙暮光",
    "observation.night": "夜间区",
    "observation.solarAltitude": "太阳高度",
    "observation.solarAzimuth": "太阳方位",
    "observation.sunrise": "日出",
    "observation.sunset": "日落",
    "observation.daylight": "昼长",
    "telemetry.title": "太阳遥测",
    "telemetry.subsolarPoint": "太阳直射点",
    "telemetry.declination": "赤纬角",
    "telemetry.distance": "地日距离",
    "telemetry.julianDate": "儒略日",
    "telemetry.rightAscension": "太阳赤经",
    "legend.day": "白昼",
    "legend.twilight": "晨昏",
    "legend.night": "夜晚",
    "timeline.label": "时间控制器",
    "timeline.play": "播放时间演算",
    "timeline.pause": "暂停时间演算",
    "timeline.date": "演算日期",
    "timeline.chooseDate": "打开日历选择演算日期",
    "timeline.basis": "时间基准",
    "timeline.local": "当地",
    "timeline.localShort": "当地",
    "timeline.timeOfDay": "一天中的时间",
    "timeline.now": "现在",
    "timeline.liveNow": "回到实时同步",
    "timeline.expandSettings": "展开图层与显示设置",
    "timeline.collapseSettings": "收起图层与显示设置",
    "timeline.settingsTooltip": "图层与显示设置",
    "timeline.collapseTooltip": "收起显示设置",
    "timeline.speed": "播放速度",
    "timeline.speed5m": "每秒推进 5 分钟",
    "timeline.speed20m": "每秒推进 20 分钟",
    "timeline.speed1h": "每秒推进 1 小时",
    "timeline.speed4h": "每秒推进 4 小时",
    "style.label": "地球风格",
    "style.digital": "数字图谱",
    "style.satellite": "卫星影像",
    "mode.label": "渲染模式",
    "mode.composite": "昼夜合成",
    "mode.analysis": "光照解析",
    "mode.cityLights": "城市夜光",
    "layer.clouds": "云层",
    "layer.boundaries": "国界",
    "layer.grid": "经纬网",
    "layer.cities": "城市",
    "layer.spin": "自旋",
    "location.dialogTitle": "输入观测坐标",
    "location.closeDialog": "关闭坐标输入",
    "location.latitude": "纬度",
    "location.latitudeRange": "−90 至 90",
    "location.longitude": "经度",
    "location.longitudeRange": "−180 至 180",
    "location.device": "设备定位",
    "location.cancel": "取消",
    "location.apply": "应用坐标",
    "location.custom": "自定义观测点",
    "loading.initializing": "正在初始化行星模型",
    "loading.failed": "模型资源加载失败",
    "loading.retry": "重新加载",
    "region.asiaOceania": "亚洲 / 大洋洲",
    "region.europeAfrica": "欧洲 / 非洲",
    "region.americas": "美洲",
    "region.custom": "自定义",
    "system.live": "实时同步",
    "system.running": "演算中",
    "system.paused": "已暂停",
    "status.invalidLatitude": "纬度必须在 −90 至 90 之间",
    "status.invalidLongitude": "经度必须在 −180 至 180 之间",
    "status.locationApplied": "已应用自定义观测坐标",
    "status.geolocationUnsupported": "当前浏览器不支持设备定位",
    "status.geolocationLoading": "正在读取设备位置…",
    "status.geolocationReady": "已读取设备位置，请确认后应用",
    "status.geolocationFailed": "无法读取设备位置，请检查定位权限",
    "status.linkCopied": "当前状态链接已复制",
    "status.copyFailed": "复制失败，请检查浏览器权限",
    "status.fullscreenUnsupported": "当前浏览器不支持全屏显示",
    "status.fullscreenFailed": "无法进入全屏显示",
    "status.languageChanged": "已切换为中文",
    "solar.polarDay": "极昼",
    "solar.polarNight": "极夜",
  },
  en: {
    "app.title": "SOLARIS // Global Illumination Lab",
    "app.description": "An interactive 3D day-night globe driven by calculated solar position",
    "app.sceneLabel": "Interactive 3D global illumination model",
    "app.subtitle": "// GLOBAL ILLUMINATION LAB",
    "toolbar.resetView": "Reset view",
    "toolbar.shareState": "Copy a link to the current state",
    "toolbar.shareTooltip": "Copy state link",
    "toolbar.fullscreen": "Enter fullscreen",
    "toolbar.exitFullscreen": "Exit fullscreen",
    "toolbar.languageToEnglish": "切换到中文",
    "panel.label": "Data panels",
    "panel.observation": "Observe",
    "panel.telemetry": "Telemetry",
    "panel.scene": "Scene",
    "observation.title": "Observation",
    "observation.locateCity": "Observation city",
    "observation.selectCity": "Select an observation city",
    "observation.pick": "Pick on globe",
    "observation.cancelPick": "Cancel picking",
    "observation.coordinates": "Coordinates",
    "observation.day": "Daylight",
    "observation.twilight": "Civil twilight",
    "observation.night": "Night",
    "observation.solarAltitude": "Solar altitude",
    "observation.solarAzimuth": "Solar azimuth",
    "observation.sunrise": "Sunrise",
    "observation.sunset": "Sunset",
    "observation.daylight": "Day length",
    "telemetry.title": "Solar telemetry",
    "telemetry.subsolarPoint": "Subsolar point",
    "telemetry.declination": "Declination",
    "telemetry.distance": "Sun distance",
    "telemetry.julianDate": "Julian date",
    "telemetry.rightAscension": "Right ascension",
    "legend.day": "DAY",
    "legend.twilight": "TWILIGHT",
    "legend.night": "NIGHT",
    "timeline.label": "Time controls",
    "timeline.play": "Play time simulation",
    "timeline.pause": "Pause time simulation",
    "timeline.date": "Simulation date",
    "timeline.chooseDate": "Open calendar to choose a simulation date",
    "timeline.basis": "Time basis",
    "timeline.local": "Local",
    "timeline.localShort": "Local",
    "timeline.timeOfDay": "Time of day",
    "timeline.now": "Now",
    "timeline.liveNow": "Return to live synchronization",
    "timeline.expandSettings": "Expand layers and display settings",
    "timeline.collapseSettings": "Collapse layers and display settings",
    "timeline.settingsTooltip": "Layers and display settings",
    "timeline.collapseTooltip": "Collapse display settings",
    "timeline.speed": "Playback speed",
    "timeline.speed5m": "Advance 5 minutes per second",
    "timeline.speed20m": "Advance 20 minutes per second",
    "timeline.speed1h": "Advance 1 hour per second",
    "timeline.speed4h": "Advance 4 hours per second",
    "style.label": "Globe style",
    "style.digital": "Digital atlas",
    "style.satellite": "Satellite",
    "mode.label": "Render mode",
    "mode.composite": "Day / night",
    "mode.analysis": "Illumination",
    "mode.cityLights": "City lights",
    "layer.clouds": "Clouds",
    "layer.boundaries": "Borders",
    "layer.grid": "Grid",
    "layer.cities": "Cities",
    "layer.spin": "Spin",
    "location.dialogTitle": "Observation coordinates",
    "location.closeDialog": "Close coordinate input",
    "location.latitude": "Latitude",
    "location.latitudeRange": "−90 to 90",
    "location.longitude": "Longitude",
    "location.longitudeRange": "−180 to 180",
    "location.device": "Use device location",
    "location.cancel": "Cancel",
    "location.apply": "Apply coordinates",
    "location.custom": "Custom observation point",
    "loading.initializing": "INITIALIZING PLANETARY MODEL",
    "loading.failed": "MODEL ASSET LOAD FAILED",
    "loading.retry": "Retry",
    "region.asiaOceania": "Asia / Oceania",
    "region.europeAfrica": "Europe / Africa",
    "region.americas": "Americas",
    "region.custom": "Custom",
    "system.live": "Live sync",
    "system.running": "Simulating",
    "system.paused": "Paused",
    "status.invalidLatitude": "Latitude must be between −90 and 90",
    "status.invalidLongitude": "Longitude must be between −180 and 180",
    "status.locationApplied": "Custom observation coordinates applied",
    "status.geolocationUnsupported": "Device location is not supported by this browser",
    "status.geolocationLoading": "Reading device location…",
    "status.geolocationReady": "Location acquired. Review and apply the coordinates",
    "status.geolocationFailed": "Unable to read location. Check browser permissions",
    "status.linkCopied": "Current state link copied",
    "status.copyFailed": "Copy failed. Check browser permissions",
    "status.fullscreenUnsupported": "Fullscreen is not supported by this browser",
    "status.fullscreenFailed": "Unable to enter fullscreen",
    "status.languageChanged": "English interface enabled",
    "solar.polarDay": "Polar day",
    "solar.polarNight": "Polar night",
  },
};

let currentLanguage = "zh-CN";

export function normalizeLanguage(value) {
  const language = String(value ?? "").toLowerCase();
  if (language.startsWith("en")) return "en";
  if (language.startsWith("zh")) return "zh-CN";
  return null;
}

export function resolveLanguage({ search = "", storedLanguage = "", browserLanguage = "" } = {}) {
  const queryLanguage = normalizeLanguage(new URLSearchParams(search).get("lang"));
  return (
    queryLanguage ??
    normalizeLanguage(storedLanguage) ??
    normalizeLanguage(browserLanguage) ??
    "zh-CN"
  );
}

export function detectInitialLanguage() {
  let storedLanguage = "";
  try {
    storedLanguage = window.localStorage.getItem("solaris-language") ?? "";
  } catch {
    // Storage can be unavailable in privacy-restricted contexts.
  }
  return resolveLanguage({
    search: window.location.search,
    storedLanguage,
    browserLanguage: navigator.language,
  });
}

export function setLanguage(language, { persist = true } = {}) {
  currentLanguage = normalizeLanguage(language) ?? "zh-CN";
  if (persist) {
    try {
      window.localStorage.setItem("solaris-language", currentLanguage);
    } catch {
      // The URL remains the persistence fallback when storage is unavailable.
    }
  }
  return currentLanguage;
}

export function getLanguage() {
  return currentLanguage;
}

export function hasTranslation(language, key) {
  const normalized = normalizeLanguage(language);
  return Boolean(normalized && Object.hasOwn(messages[normalized], key));
}

export function t(key, variables = {}) {
  const template = messages[currentLanguage]?.[key] ?? messages["zh-CN"]?.[key] ?? key;
  return Object.entries(variables).reduce(
    (text, [name, value]) => text.replaceAll(`{${name}}`, String(value)),
    template,
  );
}

export function applyTranslations(root = document) {
  root.documentElement.lang = currentLanguage;
  root.title = t("app.title");
  root.querySelector('meta[name="description"]')?.setAttribute("content", t("app.description"));

  root.querySelectorAll("[data-i18n]").forEach((node) => {
    node.textContent = t(node.dataset.i18n);
  });
  root.querySelectorAll("[data-i18n-text-node]").forEach((node) => {
    const textNode = [...node.childNodes].find(
      (child) => child.nodeType === 3 && child.textContent.trim(),
    );
    if (textNode) textNode.textContent = ` ${t(node.dataset.i18nTextNode)}`;
  });
  root.querySelectorAll("[data-i18n-aria-label]").forEach((node) => {
    node.setAttribute("aria-label", t(node.dataset.i18nAriaLabel));
  });
  root.querySelectorAll("[data-i18n-tooltip]").forEach((node) => {
    node.dataset.tooltip = t(node.dataset.i18nTooltip);
  });
}
