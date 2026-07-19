import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import {
  CalendarDays,
  ChevronDown,
  Crosshair,
  Languages,
  LocateFixed,
  MapPin,
  Maximize2,
  Minimize2,
  Navigation,
  Orbit,
  Pause,
  Play,
  RadioTower,
  ScanLine,
  Share2,
  SlidersHorizontal,
  X,
  createIcons,
} from "lucide";
import tzLookup from "tz-lookup";
import "./styles.css";
import { CITIES, getCityByCode } from "./cities.js";
import {
  applyTranslations,
  detectInitialLanguage,
  getLanguage,
  setLanguage,
  t,
} from "./i18n.js";
import {
  formatDaylightDuration,
  getSolarHorizontal,
  getSunEvents,
  getSunPosition,
} from "./solar.js";
import {
  dateFromTimeline,
  formatTimelineDate,
  getCalendarDate,
  getTimelineParts,
} from "./time.js";

const EARTH_RADIUS = 1.5;
const DEFAULT_CAMERA_LOCATION = { lat: 18, lon: 112 };
const sceneRoot = document.querySelector("#scene");
const publicAssetUrl = (path) => `${import.meta.env.BASE_URL}${path.replace(/^\//, "")}`;

createIcons({
  icons: {
    CalendarDays,
    ChevronDown,
    Crosshair,
    Languages,
    LocateFixed,
    MapPin,
    Maximize2,
    Minimize2,
    Navigation,
    Orbit,
    Pause,
    Play,
    RadioTower,
    ScanLine,
    Share2,
    SlidersHorizontal,
    X,
  },
});

const elements = {
  app: document.querySelector("#app"),
  loading: document.querySelector("#loading"),
  retryLoad: document.querySelector("#retry-load"),
  systemStatus: document.querySelector("#system-status"),
  languageToggle: document.querySelector("#language-toggle"),
  utcDate: document.querySelector("#utc-date"),
  utcTime: document.querySelector("#utc-time"),
  citySelect: document.querySelector("#city-select"),
  pickLocation: document.querySelector("#pick-location"),
  stationCoords: document.querySelector("#station-coords"),
  stationCode: document.querySelector("#station-code"),
  localTime: document.querySelector("#local-time"),
  localDate: document.querySelector("#local-date"),
  timezoneLabel: document.querySelector("#timezone-label"),
  lightStatus: document.querySelector("#light-status"),
  solarAltitude: document.querySelector("#solar-altitude"),
  solarAzimuth: document.querySelector("#solar-azimuth"),
  sunrise: document.querySelector("#sunrise"),
  sunset: document.querySelector("#sunset"),
  daylightDuration: document.querySelector("#daylight-duration"),
  daylightBar: document.querySelector("#daylight-bar"),
  subsolarCoords: document.querySelector("#subsolar-coords"),
  declination: document.querySelector("#declination"),
  sunDistance: document.querySelector("#sun-distance"),
  julianDate: document.querySelector("#julian-date"),
  rightAscension: document.querySelector("#right-ascension"),
  vectorX: document.querySelector("#vector-x"),
  vectorY: document.querySelector("#vector-y"),
  vectorZ: document.querySelector("#vector-z"),
  playToggle: document.querySelector("#play-toggle"),
  dateInput: document.querySelector("#date-input"),
  timeRange: document.querySelector("#time-range"),
  timelineTime: document.querySelector("#timeline-time"),
  setNow: document.querySelector("#set-now"),
  resetView: document.querySelector("#reset-view"),
  shareState: document.querySelector("#share-state"),
  fullscreen: document.querySelector("#fullscreen"),
  timelinePanel: document.querySelector(".timeline-panel"),
  timelineExpand: document.querySelector("#timeline-expand"),
  cloudToggle: document.querySelector("#cloud-toggle"),
  boundaryToggle: document.querySelector("#boundary-toggle"),
  gridToggle: document.querySelector("#grid-toggle"),
  cityToggle: document.querySelector("#city-toggle"),
  rotateToggle: document.querySelector("#rotate-toggle"),
  tooltip: document.querySelector("#city-tooltip"),
  coordinateLocation: document.querySelector("#coordinate-location"),
  locationDialog: document.querySelector("#location-dialog"),
  locationForm: document.querySelector("#location-form"),
  latitudeInput: document.querySelector("#latitude-input"),
  longitudeInput: document.querySelector("#longitude-input"),
  locationDialogStatus: document.querySelector("#location-dialog-status"),
  closeLocationDialog: document.querySelector("#close-location-dialog"),
  cancelLocation: document.querySelector("#cancel-location"),
  useGeolocation: document.querySelector("#use-geolocation"),
  toast: document.querySelector("#toast"),
};

const state = {
  language: detectInitialLanguage(),
  currentDate: new Date(),
  selectedCity: CITIES[0],
  isPlaying: false,
  isLive: true,
  speed: 4,
  timeBasis: "utc",
  renderMode: 0,
  globeStyle: 1,
  cameraTween: null,
  hoveredMarker: null,
  isPickingLocation: false,
  customLocation: null,
  pointerDown: null,
  layers: {
    clouds: true,
    boundaries: true,
    grid: true,
    cities: true,
    rotate: false,
  },
};

setLanguage(state.language);
hydrateStateFromUrl();
applyTranslations();

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x050607);
scene.fog = new THREE.FogExp2(0x050607, 0.018);

const camera = new THREE.PerspectiveCamera(38, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.copy(
  latLonToVector(DEFAULT_CAMERA_LOCATION.lat, DEFAULT_CAMERA_LOCATION.lon, getOverviewDistance()),
);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(getTargetPixelRatio());
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.domElement.className = "webgl-canvas";
sceneRoot.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.055;
controls.enablePan = false;
controls.minDistance = 2.55;
controls.maxDistance = 8;
controls.rotateSpeed = 0.45;
controls.zoomSpeed = 0.75;
controls.autoRotateSpeed = 0.42;

const ambientLight = new THREE.AmbientLight(0x8ca9b2, 0.16);
const directionalLight = new THREE.DirectionalLight(0xfff1d2, 2.4);
scene.add(ambientLight, directionalLight);

const world = new THREE.Group();
scene.add(world);

const sunDirection = new THREE.Vector3(1, 0, 0);
const earthUniforms = {
  dayMap: { value: null },
  nightMap: { value: null },
  atlasMap: { value: null },
  sunDirection: { value: sunDirection },
  displayMode: { value: state.renderMode },
  mapStyle: { value: state.globeStyle },
};

const earthMaterial = new THREE.ShaderMaterial({
  uniforms: earthUniforms,
  vertexShader: `
    varying vec2 vUv;
    varying vec3 vWorldNormal;

    void main() {
      vUv = uv;
      vWorldNormal = normalize(mat3(modelMatrix) * normal);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    precision highp float;

    uniform sampler2D dayMap;
    uniform sampler2D nightMap;
    uniform sampler2D atlasMap;
    uniform vec3 sunDirection;
    uniform float displayMode;
    uniform float mapStyle;
    varying vec2 vUv;
    varying vec3 vWorldNormal;

    void main() {
      vec3 normal = normalize(vWorldNormal);
      float incidence = dot(normal, normalize(sunDirection));
      float daylight = smoothstep(-0.09, 0.13, incidence);
      float twilight = 1.0 - smoothstep(0.0, 0.17, abs(incidence));
      vec3 dayTexture = texture2D(dayMap, vUv).rgb;
      vec3 nightTexture = texture2D(nightMap, vUv).rgb;
      vec3 atlasTexture = texture2D(atlasMap, vUv).rgb;
      vec3 surfaceTexture = mix(dayTexture, atlasTexture, step(0.5, mapStyle));

      float diffuseLight = max(incidence, 0.0);
      float ambientSurface = mix(0.42, 0.68, step(0.5, mapStyle));
      vec3 daylightColor = surfaceTexture * (ambientSurface + diffuseLight * 0.92);
      daylightColor += vec3(0.09, 0.065, 0.035) * diffuseLight;
      vec3 nightColor = surfaceTexture * vec3(0.024, 0.038, 0.046) + nightTexture * 1.6;
      vec3 composite = mix(nightColor, daylightColor, daylight);
      composite += vec3(0.05, 0.17, 0.2) * twilight * 0.34;

      vec3 analysisNight = vec3(0.012, 0.035, 0.046);
      vec3 analysisHorizon = vec3(0.03, 0.72, 0.66);
      vec3 analysisDay = vec3(0.68, 0.32, 0.06);
      vec3 analysis = mix(analysisNight, analysisHorizon, smoothstep(-0.2, 0.05, incidence));
      analysis = mix(analysis, analysisDay, smoothstep(0.05, 0.82, incidence));
      float contour = step(0.94, fract((incidence + 1.0) * 9.0)) * 0.045;
      analysis += surfaceTexture * 0.12 + contour;

      vec3 lightsOnly = surfaceTexture * 0.045 + nightTexture * 2.35;
      vec3 color = displayMode < 0.5
        ? composite
        : (displayMode < 1.5 ? analysis : lightsOnly);

      gl_FragColor = vec4(color, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `,
});

const earth = new THREE.Mesh(new THREE.SphereGeometry(EARTH_RADIUS, 128, 96), earthMaterial);
earth.name = "earth";
world.add(earth);

const atmosphereUniforms = {
  sunDirection: { value: sunDirection },
};

const atmosphere = new THREE.Mesh(
  new THREE.SphereGeometry(EARTH_RADIUS * 1.055, 96, 64),
  new THREE.ShaderMaterial({
    uniforms: atmosphereUniforms,
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      varying vec3 vWorldNormal;
      varying vec3 vWorldPosition;

      void main() {
        vec4 worldPosition = modelMatrix * vec4(position, 1.0);
        vWorldPosition = worldPosition.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * worldPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 sunDirection;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPosition;

      void main() {
        vec3 viewDirection = normalize(cameraPosition - vWorldPosition);
        float rim = pow(1.0 - max(dot(vWorldNormal, viewDirection), 0.0), 3.2);
        float solar = smoothstep(-0.3, 0.5, dot(vWorldNormal, normalize(sunDirection)));
        vec3 nightGlow = vec3(0.03, 0.24, 0.32);
        vec3 dayGlow = vec3(0.18, 0.66, 0.82);
        vec3 color = mix(nightGlow, dayGlow, solar);
        gl_FragColor = vec4(color, rim * mix(0.22, 0.72, solar));
      }
    `,
  }),
);
world.add(atmosphere);

const cloudMaterial = new THREE.MeshPhongMaterial({
  transparent: true,
  opacity: 0.16,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
});
const clouds = new THREE.Mesh(
  new THREE.SphereGeometry(EARTH_RADIUS * 1.009, 96, 64),
  cloudMaterial,
);
clouds.visible = state.layers.clouds;
world.add(clouds);

const grid = createCoordinateGrid();
grid.visible = state.layers.grid;
world.add(grid);

const countryBorders = new THREE.Group();
countryBorders.name = "country-borders";
countryBorders.visible = state.layers.boundaries;
world.add(countryBorders);

const terminator = createTerminatorLine();
world.add(terminator);

const subsolarMarker = createSurfaceMarker(0xffc45c, 0.035, 0.052);
subsolarMarker.renderOrder = 4;
world.add(subsolarMarker);

const cityGroup = new THREE.Group();
cityGroup.visible = state.layers.cities;
const cityMarkers = [];
const markerGeometry = new THREE.SphereGeometry(0.018, 12, 12);
const markerMaterial = new THREE.MeshBasicMaterial({ color: 0x82eef2, toneMapped: false });

for (const city of CITIES) {
  const marker = new THREE.Mesh(markerGeometry, markerMaterial.clone());
  marker.position.copy(latLonToVector(city.lat, city.lon, EARTH_RADIUS * 1.018));
  marker.userData.city = city;
  cityMarkers.push(marker);
  cityGroup.add(marker);
}

const selectedMarker = createSurfaceMarker(0x82eef2, 0.042, 0.061);
const beaconGeometry = new THREE.BufferGeometry();
const beaconPositions = new Float32Array(6);
beaconGeometry.setAttribute("position", new THREE.BufferAttribute(beaconPositions, 3));
const beacon = new THREE.Line(
  beaconGeometry,
  new THREE.LineBasicMaterial({ color: 0x82eef2, transparent: true, opacity: 0.6, toneMapped: false }),
);
cityGroup.add(selectedMarker, beacon);
world.add(cityGroup);

createStars();
populateCitySelect();
if (state.customLocation) upsertCustomLocationOption();

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2(2, 2);
const clock = new THREE.Clock();
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
let renderNeeded = true;
let lastLiveUpdate = 0;
let panelBeforeSettings = "observation";

applyControlState();
wireInteractions();

initializeModelAssets();

window.addEventListener("resize", handleResize);
renderer.domElement.addEventListener("pointermove", handlePointerMove);
renderer.domElement.addEventListener("pointerleave", clearHover);
renderer.domElement.addEventListener("pointerdown", handlePointerDown);
renderer.domElement.addEventListener("click", handleSceneClick);

handleResize();
animate();

async function loadTextures() {
  const loader = new THREE.TextureLoader();
  const [dayMap, nightMap, cloudMap, countryData] = await Promise.all([
    loader.loadAsync(publicAssetUrl("textures/earth-day.jpg")),
    loader.loadAsync(publicAssetUrl("textures/earth-night.png")),
    loader.loadAsync(publicAssetUrl("textures/earth-clouds.png")),
    fetch(publicAssetUrl("data/countries-50m.geojson")).then((response) => {
      if (!response.ok) throw new Error(`Country data request failed: ${response.status}`);
      return response.json();
    }),
  ]);
  const atlasMap = createAtlasTexture(countryData);

  dayMap.colorSpace = THREE.SRGBColorSpace;
  nightMap.colorSpace = THREE.SRGBColorSpace;
  cloudMap.colorSpace = THREE.SRGBColorSpace;
  atlasMap.colorSpace = THREE.SRGBColorSpace;
  dayMap.anisotropy = renderer.capabilities.getMaxAnisotropy();
  nightMap.anisotropy = renderer.capabilities.getMaxAnisotropy();
  cloudMap.anisotropy = renderer.capabilities.getMaxAnisotropy();
  atlasMap.anisotropy = renderer.capabilities.getMaxAnisotropy();

  earthUniforms.dayMap.value = dayMap;
  earthUniforms.nightMap.value = nightMap;
  earthUniforms.atlasMap.value = atlasMap;
  cloudMaterial.map = cloudMap;
  cloudMaterial.needsUpdate = true;
  countryBorders.add(createCountryBorders(countryData));
}

function initializeModelAssets() {
  elements.loading.classList.remove("hidden", "error");
  elements.loading.querySelector("p").textContent = t("loading.initializing");
  countryBorders.clear();

  loadTextures()
    .then(() => {
      updateSelectedCity(false);
      updateSimulation();
      requestRender();
      renderer.render(scene, camera);
      syncUrlState();
      requestAnimationFrame(() => elements.loading.classList.add("hidden"));
    })
    .catch((error) => {
      console.error(error);
      elements.loading.querySelector("p").textContent = t("loading.failed");
      elements.loading.classList.add("error");
    });
}

function createAtlasTexture(countryData) {
  const width = 4096;
  const height = 2048;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  context.fillStyle = "#0b2931";
  context.fillRect(0, 0, width, height);

  const continentColors = {
    Asia: "#4d837b",
    Europe: "#7a8f83",
    Africa: "#9a8b62",
    "North America": "#4c7b87",
    "South America": "#688063",
    Oceania: "#8b765b",
    Antarctica: "#9cabad",
  };

  for (const feature of countryData.features) {
    const color = continentColors[feature.properties.CONTINENT] ?? "#6b8076";
    for (const polygon of getGeoJsonPolygons(feature.geometry)) {
      drawAtlasPolygon(context, polygon, width, height, color);
    }
  }

  return new THREE.CanvasTexture(canvas);
}

function drawAtlasPolygon(context, rings, width, height, fillStyle) {
  context.beginPath();
  for (const ring of rings) {
    const points = unwrapGeoRing(ring, width, height);
    for (const shift of [-width, 0, width]) {
      context.moveTo(points[0].x + shift, points[0].y);
      for (let index = 1; index < points.length; index += 1) {
        context.lineTo(points[index].x + shift, points[index].y);
      }
      context.closePath();
    }
  }
  context.fillStyle = fillStyle;
  context.fill("evenodd");
}

function unwrapGeoRing(ring, width, height) {
  const points = [];
  let previousX = null;
  for (const [longitude, latitude] of ring) {
    let x = ((longitude + 180) / 360) * width;
    const y = ((90 - latitude) / 180) * height;
    if (previousX !== null) {
      while (x - previousX > width / 2) x -= width;
      while (x - previousX < -width / 2) x += width;
    }
    points.push({ x, y });
    previousX = x;
  }
  return points;
}

function createCountryBorders(countryData) {
  const positions = [];
  const radius = EARTH_RADIUS * 1.0045;
  for (const feature of countryData.features) {
    for (const polygon of getGeoJsonPolygons(feature.geometry)) {
      for (const ring of polygon) {
        for (let index = 1; index < ring.length; index += 1) {
          const start = ring[index - 1];
          const end = ring[index];
          if (Math.abs(start[0] - end[0]) > 180) continue;
          const startVector = latLonToVector(start[1], start[0], radius);
          const endVector = latLonToVector(end[1], end[0], radius);
          positions.push(
            startVector.x,
            startVector.y,
            startVector.z,
            endVector.x,
            endVector.y,
            endVector.z,
          );
        }
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  const borders = new THREE.LineSegments(
    geometry,
    new THREE.LineBasicMaterial({
      color: 0xa5eee8,
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  borders.renderOrder = 2;
  return borders;
}

function getGeoJsonPolygons(geometry) {
  if (!geometry) return [];
  if (geometry.type === "Polygon") return [geometry.coordinates];
  if (geometry.type === "MultiPolygon") return geometry.coordinates;
  return [];
}

function latLonToVector(latitude, longitude, radius = 1) {
  const lat = THREE.MathUtils.degToRad(latitude);
  const lon = THREE.MathUtils.degToRad(longitude);
  return new THREE.Vector3(
    radius * Math.cos(lat) * Math.cos(lon),
    radius * Math.sin(lat),
    -radius * Math.cos(lat) * Math.sin(lon),
  );
}

function createSurfaceMarker(color, innerRadius, outerRadius) {
  return new THREE.Mesh(
    new THREE.RingGeometry(innerRadius, outerRadius, 48),
    new THREE.MeshBasicMaterial({
      color,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      toneMapped: false,
    }),
  );
}

function placeSurfaceMarker(marker, vector, radius = EARTH_RADIUS * 1.021) {
  const normal = vector.clone().normalize();
  marker.position.copy(normal.multiplyScalar(radius));
  marker.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), vector.clone().normalize());
}

function createCoordinateGrid() {
  const group = new THREE.Group();
  const majorMaterial = new THREE.LineBasicMaterial({
    color: 0x79dce2,
    transparent: true,
    opacity: 0.18,
    depthWrite: false,
    toneMapped: false,
  });
  const minorMaterial = new THREE.LineBasicMaterial({
    color: 0x79dce2,
    transparent: true,
    opacity: 0.075,
    depthWrite: false,
    toneMapped: false,
  });
  const radius = EARTH_RADIUS * 1.013;

  for (let latitude = -75; latitude <= 75; latitude += 15) {
    const points = [];
    for (let longitude = -180; longitude < 180; longitude += 2) {
      points.push(latLonToVector(latitude, longitude, radius));
    }
    const line = new THREE.LineLoop(
      new THREE.BufferGeometry().setFromPoints(points),
      latitude % 30 === 0 ? majorMaterial : minorMaterial,
    );
    group.add(line);
  }

  for (let longitude = -180; longitude < 180; longitude += 15) {
    const points = [];
    for (let latitude = -90; latitude <= 90; latitude += 2) {
      points.push(latLonToVector(latitude, longitude, radius));
    }
    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(points),
      longitude % 30 === 0 ? majorMaterial : minorMaterial,
    );
    group.add(line);
  }

  return group;
}

function createTerminatorLine() {
  const points = [];
  const radius = EARTH_RADIUS * 1.015;
  for (let index = 0; index < 180; index += 1) {
    const angle = (index / 180) * Math.PI * 2;
    points.push(new THREE.Vector3(Math.cos(angle) * radius, Math.sin(angle) * radius, 0));
  }
  return new THREE.LineLoop(
    new THREE.BufferGeometry().setFromPoints(points),
    new THREE.LineBasicMaterial({
      color: 0xffc45c,
      transparent: true,
      opacity: 0.46,
      depthWrite: false,
      toneMapped: false,
    }),
  );
}

function createStars() {
  const positions = [];
  const random = mulberry32(72819);
  for (let index = 0; index < 1900; index += 1) {
    const radius = 14 + random() * 28;
    const theta = random() * Math.PI * 2;
    const phi = Math.acos(2 * random() - 1);
    positions.push(
      radius * Math.sin(phi) * Math.cos(theta),
      radius * Math.cos(phi),
      radius * Math.sin(phi) * Math.sin(theta),
    );
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  const stars = new THREE.Points(
    geometry,
    new THREE.PointsMaterial({
      color: 0xb7c4c5,
      size: 0.026,
      transparent: true,
      opacity: 0.72,
      sizeAttenuation: true,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  scene.add(stars);
}

function mulberry32(seed) {
  return function random() {
    let value = (seed += 0x6d2b79f5);
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function populateCitySelect() {
  elements.citySelect.replaceChildren();
  const regions = [
    [t("region.asiaOceania"), CITIES.slice(0, 7)],
    [t("region.europeAfrica"), CITIES.slice(7, 14)],
    [t("region.americas"), CITIES.slice(14)],
  ];
  for (const [label, cities] of regions) {
    const group = document.createElement("optgroup");
    group.label = label;
    for (const city of cities) {
      const option = document.createElement("option");
      option.value = city.code;
      option.textContent =
        getLanguage() === "en" ? city.english : `${city.name}  ${city.english}`;
      group.append(option);
    }
    elements.citySelect.append(group);
  }
}

function getSelectedLocation(code) {
  if (code === "PIN" && state.customLocation) return state.customLocation;
  return getCityByCode(code);
}

function setCustomLocation(latitude, longitude) {
  state.customLocation = createCustomLocation(latitude, longitude);
  upsertCustomLocationOption();
  state.selectedCity = state.customLocation;
  setPickingLocation(false);
  updateSelectedCity(false);
  updateSimulation();
  syncUrlState();
  requestRender();
}

function createCustomLocation(latitude, longitude) {
  let zone;
  try {
    zone = tzLookup(latitude, longitude);
  } catch {
    zone = getLongitudeTimeZone(longitude);
  }

  return {
    code: "PIN",
    name: t("location.custom"),
    english: `${formatCoordinate(latitude, true)} / ${formatCoordinate(longitude, false)}`,
    lat: latitude,
    lon: longitude,
    zone,
    isCustom: true,
  };
}

function upsertCustomLocationOption() {
  let option = elements.citySelect.querySelector('option[value="PIN"]');
  if (!option) {
    const group = document.createElement("optgroup");
    group.label = t("region.custom");
    option = document.createElement("option");
    option.value = "PIN";
    group.append(option);
    elements.citySelect.append(group);
  }
  option.textContent = `${t("location.custom")}  ${state.customLocation.english}`;
}

function getLongitudeTimeZone(longitude) {
  const offset = Math.max(-12, Math.min(14, Math.round(longitude / 15)));
  if (offset === 0) return "Etc/GMT";
  return `Etc/GMT${offset > 0 ? "-" : "+"}${Math.abs(offset)}`;
}

function setPickingLocation(isPicking) {
  state.isPickingLocation = isPicking;
  elements.pickLocation.classList.toggle("active", isPicking);
  elements.pickLocation.setAttribute("aria-pressed", String(isPicking));
  elements.pickLocation.querySelector("span").textContent = isPicking
    ? t("observation.cancelPick")
    : t("observation.pick");
  sceneRoot.classList.toggle("picking-location", isPicking);
  clearHover();
  requestRender();
}

function wireInteractions() {
  elements.citySelect.addEventListener("change", () => {
    state.selectedCity = getSelectedLocation(elements.citySelect.value);
    setPickingLocation(false);
    updateSelectedCity(true);
    updateSimulation();
    syncUrlState();
    requestRender();
  });

  elements.pickLocation.addEventListener("click", () => {
    const isPicking = !state.isPickingLocation;
    setTimelineExpanded(false);
    setActivePanel("observation");
    setPickingLocation(isPicking);
  });
  elements.coordinateLocation.addEventListener("click", openLocationDialog);
  elements.playToggle.addEventListener("click", togglePlayback);
  elements.setNow.addEventListener("click", () => {
    state.currentDate = new Date();
    setTemporalMode("live");
    updateSimulation();
    syncUrlState();
    requestRender();
  });
  elements.resetView.addEventListener("click", resetCamera);
  elements.languageToggle.addEventListener("click", () => {
    applyLanguage(state.language === "en" ? "zh-CN" : "en");
  });
  elements.shareState.addEventListener("click", copyStateLink);
  elements.fullscreen.addEventListener("click", toggleFullscreen);
  elements.retryLoad.addEventListener("click", initializeModelAssets);
  document.addEventListener("fullscreenchange", updateFullscreenState);

  document.querySelectorAll("[data-panel-target]").forEach((button) => {
    button.addEventListener("click", () => {
      setTimelineExpanded(false);
      setActivePanel(button.dataset.panelTarget);
    });
  });

  elements.timelineExpand.addEventListener("click", () => {
    const isExpanded = !elements.timelinePanel.classList.contains("expanded");
    if (isExpanded) {
      panelBeforeSettings = elements.app.dataset.activePanel;
      setActivePanel("none");
    } else {
      setActivePanel(panelBeforeSettings);
    }
    setPickingLocation(false);
    setTimelineExpanded(isExpanded);
  });

  elements.dateInput.addEventListener("change", () => {
    if (!elements.dateInput.value) return;
    const nextDate = dateFromTimeline(
      elements.dateInput.value,
      Number(elements.timeRange.value),
      state.selectedCity.zone,
      state.timeBasis,
    );
    if (!nextDate) return;
    state.currentDate = nextDate;
    setTemporalMode("paused");
    updateSimulation();
    syncUrlState();
    requestRender();
  });

  elements.timeRange.addEventListener("input", () => {
    const dateValue =
      elements.dateInput.value ||
      formatTimelineDate(state.currentDate, state.selectedCity.zone, state.timeBasis);
    const nextDate = dateFromTimeline(
      dateValue,
      Number(elements.timeRange.value),
      state.selectedCity.zone,
      state.timeBasis,
    );
    if (!nextDate) return;
    state.currentDate = nextDate;
    setTemporalMode("paused");
    updateSimulation();
    syncUrlState();
    requestRender();
  });

  document.querySelectorAll("[data-time-basis]").forEach((button) => {
    button.addEventListener("click", () => {
      state.timeBasis = button.dataset.timeBasis;
      setSegmentState("[data-time-basis]", state.timeBasis, "timeBasis");
      updateSimulation();
      syncUrlState();
      requestRender();
    });
  });

  document.querySelectorAll("[data-speed]").forEach((button) => {
    button.addEventListener("click", () => {
      state.speed = Number(button.dataset.speed);
      setSegmentState("[data-speed]", state.speed, "speed");
      syncUrlState();
    });
  });

  document.querySelectorAll("[data-mode]").forEach((button) => {
    button.addEventListener("click", () => {
      state.renderMode = Number(button.dataset.mode);
      setSegmentState("[data-mode]", state.renderMode, "mode");
      earthUniforms.displayMode.value = state.renderMode;
      terminator.visible = state.renderMode !== 2;
      updateLayerAppearance();
      syncUrlState();
      requestRender();
    });
  });

  document.querySelectorAll("[data-style]").forEach((button) => {
    button.addEventListener("click", () => {
      state.globeStyle = Number(button.dataset.style);
      setSegmentState("[data-style]", state.globeStyle, "style");
      earthUniforms.mapStyle.value = state.globeStyle;
      updateLayerAppearance();
      syncUrlState();
      requestRender();
    });
  });

  elements.cloudToggle.addEventListener("change", () => {
    state.layers.clouds = elements.cloudToggle.checked;
    clouds.visible = elements.cloudToggle.checked;
    finishLayerChange();
  });
  elements.boundaryToggle.addEventListener("change", () => {
    state.layers.boundaries = elements.boundaryToggle.checked;
    countryBorders.visible = elements.boundaryToggle.checked;
    finishLayerChange();
  });
  elements.gridToggle.addEventListener("change", () => {
    state.layers.grid = elements.gridToggle.checked;
    grid.visible = elements.gridToggle.checked;
    finishLayerChange();
  });
  elements.cityToggle.addEventListener("change", () => {
    state.layers.cities = elements.cityToggle.checked;
    cityGroup.visible = elements.cityToggle.checked;
    finishLayerChange();
  });
  elements.rotateToggle.addEventListener("change", () => {
    state.layers.rotate = elements.rotateToggle.checked;
    controls.autoRotate = elements.rotateToggle.checked;
    finishLayerChange();
  });

  elements.locationForm.addEventListener("submit", handleCoordinateSubmit);
  elements.closeLocationDialog.addEventListener("click", closeLocationDialog);
  elements.cancelLocation.addEventListener("click", closeLocationDialog);
  elements.useGeolocation.addEventListener("click", useDeviceLocation);
  controls.addEventListener("change", requestRender);

  document.addEventListener("keydown", (event) => {
    if (event.code === "Escape" && state.isPickingLocation) {
      setPickingLocation(false);
      return;
    }
    if (event.target.matches("input, select, button")) return;
    if (event.code === "Space") {
      event.preventDefault();
      togglePlayback();
    }
    if (event.code === "ArrowLeft" || event.code === "ArrowRight") {
      const direction = event.code === "ArrowRight" ? 1 : -1;
      state.currentDate = new Date(state.currentDate.getTime() + direction * 10 * 60000);
      setTemporalMode("paused");
      updateSimulation();
      syncUrlState();
      requestRender();
    }
  });
}

function finishLayerChange() {
  syncUrlState();
  requestRender();
}

function setSegmentState(selector, value, datasetKey) {
  document.querySelectorAll(selector).forEach((button) => {
    const isActive = String(button.dataset[datasetKey]) === String(value);
    button.classList.toggle("active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });
}

function applyControlState() {
  setSegmentState("[data-speed]", state.speed, "speed");
  setSegmentState("[data-mode]", state.renderMode, "mode");
  setSegmentState("[data-style]", state.globeStyle, "style");
  setSegmentState("[data-time-basis]", state.timeBasis, "timeBasis");
  elements.cloudToggle.checked = state.layers.clouds;
  elements.boundaryToggle.checked = state.layers.boundaries;
  elements.gridToggle.checked = state.layers.grid;
  elements.cityToggle.checked = state.layers.cities;
  elements.rotateToggle.checked = state.layers.rotate;
  controls.autoRotate = state.layers.rotate;
  terminator.visible = state.renderMode !== 2;
  updateLayerAppearance();
  updateLanguageButton();
  setTemporalMode(state.isLive ? "live" : "paused", false);
  setActivePanel("observation", false);
  setTimelineExpanded(false);
}

function setTemporalMode(mode, shouldRender = true) {
  state.isLive = mode === "live";
  state.isPlaying = mode === "running";
  elements.playToggle.classList.toggle("playing", state.isPlaying);
  elements.playToggle.setAttribute(
    "aria-label",
    state.isPlaying ? t("timeline.pause") : t("timeline.play"),
  );

  const labels = {
    live: { text: t("system.live"), className: "live" },
    running: { text: t("system.running"), className: "running" },
    paused: { text: t("system.paused"), className: "paused" },
  };
  const status = labels[mode];
  elements.systemStatus.className = `system-status ${status.className}`;
  elements.systemStatus.querySelector("strong").textContent = status.text;
  if (shouldRender) requestRender();
}

function applyLanguage(language) {
  state.language = setLanguage(language);
  applyTranslations();
  if (state.customLocation) state.customLocation.name = t("location.custom");
  populateCitySelect();
  if (state.customLocation) upsertCustomLocationOption();
  elements.locationDialogStatus.textContent = "";
  elements.loading.querySelector("p").textContent = elements.loading.classList.contains("error")
    ? t("loading.failed")
    : t("loading.initializing");
  updateLanguageButton();
  setTemporalMode(state.isLive ? "live" : state.isPlaying ? "running" : "paused", false);
  setPickingLocation(state.isPickingLocation);
  setTimelineExpanded(elements.timelinePanel.classList.contains("expanded"));
  updateFullscreenState();
  updateSelectedCity(false);
  updateSimulation();
  syncUrlState();
  requestRender();
}

function updateLanguageButton() {
  const label = t("toolbar.languageToEnglish");
  elements.languageToggle.setAttribute("aria-label", label);
  elements.languageToggle.dataset.tooltip = label;
}

function setActivePanel(target, shouldRender = true) {
  const activePanel = ["observation", "telemetry", "none"].includes(target) ? target : "none";
  elements.app.dataset.activePanel = activePanel;
  document.querySelectorAll("[data-panel-target]").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.panelTarget === activePanel));
  });
  if (shouldRender) requestRender();
}

function setTimelineExpanded(isExpanded) {
  elements.timelinePanel.classList.toggle("expanded", isExpanded);
  elements.timelineExpand.setAttribute("aria-expanded", String(isExpanded));
  elements.timelineExpand.setAttribute(
    "aria-label",
    isExpanded ? t("timeline.collapseSettings") : t("timeline.expandSettings"),
  );
  elements.timelineExpand.dataset.tooltip = isExpanded
    ? t("timeline.collapseTooltip")
    : t("timeline.settingsTooltip");
  requestRender();
}

function openLocationDialog() {
  setPickingLocation(false);
  elements.latitudeInput.value = state.selectedCity.lat.toFixed(4);
  elements.longitudeInput.value = state.selectedCity.lon.toFixed(4);
  elements.locationDialogStatus.textContent = "";
  elements.locationDialog.showModal();
  requestAnimationFrame(() => elements.latitudeInput.focus());
}

function closeLocationDialog() {
  elements.locationDialog.close();
  elements.locationDialogStatus.textContent = "";
}

function handleCoordinateSubmit(event) {
  event.preventDefault();
  const latitude = Number(elements.latitudeInput.value);
  const longitude = Number(elements.longitudeInput.value);
  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
    elements.locationDialogStatus.textContent = t("status.invalidLatitude");
    return;
  }
  if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
    elements.locationDialogStatus.textContent = t("status.invalidLongitude");
    return;
  }
  setCustomLocation(latitude, longitude);
  closeLocationDialog();
  showToast(t("status.locationApplied"));
}

function useDeviceLocation() {
  if (!navigator.geolocation) {
    elements.locationDialogStatus.textContent = t("status.geolocationUnsupported");
    return;
  }
  elements.locationDialogStatus.textContent = t("status.geolocationLoading");
  elements.useGeolocation.disabled = true;
  navigator.geolocation.getCurrentPosition(
    (position) => {
      elements.latitudeInput.value = position.coords.latitude.toFixed(4);
      elements.longitudeInput.value = position.coords.longitude.toFixed(4);
      elements.locationDialogStatus.textContent = t("status.geolocationReady");
      elements.useGeolocation.disabled = false;
    },
    () => {
      elements.locationDialogStatus.textContent = t("status.geolocationFailed");
      elements.useGeolocation.disabled = false;
    },
    { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
  );
}

async function copyStateLink() {
  const url = buildStateUrl(true).toString();
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(url);
    } else {
      const textarea = document.createElement("textarea");
      textarea.value = url;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.append(textarea);
      textarea.select();
      document.execCommand("copy");
      textarea.remove();
    }
    showToast(t("status.linkCopied"));
  } catch {
    showToast(t("status.copyFailed"));
  }
}

let toastTimeout = null;

function showToast(message) {
  window.clearTimeout(toastTimeout);
  elements.toast.textContent = message;
  elements.toast.classList.add("visible");
  toastTimeout = window.setTimeout(() => elements.toast.classList.remove("visible"), 2200);
}

function hydrateStateFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const city = params.get("city");
  if (city) state.selectedCity = getCityByCode(city);

  const latitude = Number(params.get("lat"));
  const longitude = Number(params.get("lon"));
  if (
    params.has("lat") &&
    params.has("lon") &&
    Number.isFinite(latitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    Number.isFinite(longitude) &&
    longitude >= -180 &&
    longitude <= 180
  ) {
    state.customLocation = createCustomLocation(latitude, longitude);
    state.selectedCity = state.customLocation;
  }

  const parsedTime = new Date(params.get("time"));
  if (params.has("time") && !Number.isNaN(parsedTime.getTime())) {
    state.currentDate = parsedTime;
    state.isLive = false;
  } else {
    state.currentDate = new Date();
    state.isLive = true;
  }

  if (["utc", "local"].includes(params.get("basis"))) state.timeBasis = params.get("basis");
  const speed = Number(params.get("speed"));
  if (params.has("speed") && [1, 4, 12, 48].includes(speed)) state.speed = speed;
  const renderMode = Number(params.get("mode"));
  if (params.has("mode") && [0, 1, 2].includes(renderMode)) state.renderMode = renderMode;
  const globeStyle = Number(params.get("style"));
  if (params.has("style") && [0, 1].includes(globeStyle)) state.globeStyle = globeStyle;

  for (const key of Object.keys(state.layers)) {
    if (params.get(key) === "0") state.layers[key] = false;
    if (params.get(key) === "1") state.layers[key] = true;
  }
}

function buildStateUrl(forceSnapshot = false) {
  const url = new URL(window.location.href);
  const params = new URLSearchParams();
  params.set("lang", state.language);
  if (state.selectedCity.isCustom) {
    params.set("lat", state.selectedCity.lat.toFixed(4));
    params.set("lon", state.selectedCity.lon.toFixed(4));
  } else {
    params.set("city", state.selectedCity.code);
  }
  if (state.isLive && !forceSnapshot) {
    params.set("live", "1");
  } else {
    params.set("time", state.currentDate.toISOString());
  }
  params.set("basis", state.timeBasis);
  params.set("speed", String(state.speed));
  params.set("mode", String(state.renderMode));
  params.set("style", String(state.globeStyle));
  for (const [key, enabled] of Object.entries(state.layers)) {
    params.set(key, enabled ? "1" : "0");
  }
  url.search = params.toString();
  return url;
}

function syncUrlState() {
  window.history.replaceState(null, "", buildStateUrl().toString());
}

function updateLayerAppearance() {
  if (state.renderMode !== 0) {
    cloudMaterial.opacity = 0.06;
  } else {
    cloudMaterial.opacity = state.globeStyle === 1 ? 0.16 : 0.3;
  }
}

function togglePlayback() {
  setTemporalMode(state.isPlaying ? "paused" : "running");
  syncUrlState();
  requestRender();
}

async function toggleFullscreen() {
  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
    } else if (document.fullscreenEnabled) {
      await document.documentElement.requestFullscreen();
    } else {
      showToast(t("status.fullscreenUnsupported"));
    }
  } catch {
    showToast(t("status.fullscreenFailed"));
  }
}

function updateFullscreenState() {
  const isFullscreen = Boolean(document.fullscreenElement);
  elements.fullscreen.classList.toggle("fullscreen-active", isFullscreen);
  elements.fullscreen.setAttribute(
    "aria-label",
    isFullscreen ? t("toolbar.exitFullscreen") : t("toolbar.fullscreen"),
  );
  elements.fullscreen.dataset.tooltip = isFullscreen
    ? t("toolbar.exitFullscreen")
    : t("toolbar.fullscreen");
}

function resetCamera() {
  tweenCameraTo(DEFAULT_CAMERA_LOCATION.lat, DEFAULT_CAMERA_LOCATION.lon, getOverviewDistance());
}

function updateSelectedCity(moveCamera) {
  const city = state.selectedCity;
  const index = CITIES.indexOf(city);
  elements.citySelect.value = city.code;
  elements.stationCode.textContent = city.isCustom
    ? "PIN / MAP"
    : `${city.code} / ${String(index + 1).padStart(2, "0")}`;
  elements.stationCoords.textContent = `${formatCoordinatePrecise(
    city.lat,
    true,
  )} / ${formatCoordinatePrecise(city.lon, false)}`;

  const vector = latLonToVector(city.lat, city.lon);
  placeSurfaceMarker(selectedMarker, vector);
  updateBeacon(vector);

  for (const marker of cityMarkers) {
    const isSelected = marker.userData.city.code === city.code;
    marker.material.color.setHex(isSelected ? 0xffc45c : 0x82eef2);
    marker.scale.setScalar(isSelected ? 1.35 : 1);
  }

  if (moveCamera) {
    tweenCameraTo(city.lat, city.lon, getOverviewDistance());
  }
}

function getOverviewDistance() {
  return window.innerWidth < 720 ? 7.8 : 5.2;
}

function updateBeacon(vector) {
  const start = vector.clone().normalize().multiplyScalar(EARTH_RADIUS * 1.025);
  const end = vector.clone().normalize().multiplyScalar(EARTH_RADIUS * 1.2);
  const positions = beacon.geometry.attributes.position.array;
  positions.set([start.x, start.y, start.z, end.x, end.y, end.z]);
  beacon.geometry.attributes.position.needsUpdate = true;
  beacon.geometry.computeBoundingSphere();
}

function tweenCameraTo(latitude, longitude, distance) {
  if (prefersReducedMotion.matches) {
    camera.position.copy(latLonToVector(latitude, longitude, distance));
    controls.target.set(0, 0, 0);
    requestRender();
    return;
  }
  state.cameraTween = {
    from: camera.position.clone(),
    to: latLonToVector(latitude, longitude, distance),
    elapsed: 0,
    duration: 1.15,
  };
}

function updateCameraTween(delta) {
  if (!state.cameraTween) return;
  state.cameraTween.elapsed += delta;
  const progress = Math.min(state.cameraTween.elapsed / state.cameraTween.duration, 1);
  const eased = progress * progress * (3 - 2 * progress);
  camera.position.lerpVectors(state.cameraTween.from, state.cameraTween.to, eased);
  controls.target.set(0, 0, 0);
  if (progress >= 1) state.cameraTween = null;
}

function updateSimulation() {
  const sun = getSunPosition(state.currentDate);
  const localCalendarDate = getCalendarDate(state.currentDate, state.selectedCity.zone);
  const horizontal = getSolarHorizontal(
    state.currentDate,
    state.selectedCity.lat,
    state.selectedCity.lon,
  );
  const events = getSunEvents(
    state.currentDate,
    state.selectedCity.lat,
    state.selectedCity.lon,
    localCalendarDate,
  );

  sunDirection.copy(latLonToVector(sun.subsolarLatitude, sun.subsolarLongitude)).normalize();
  directionalLight.position.copy(sunDirection).multiplyScalar(8);
  terminator.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), sunDirection);
  placeSurfaceMarker(subsolarMarker, sunDirection);

  elements.utcDate.textContent = `${state.currentDate.getUTCFullYear()} · ${pad(
    state.currentDate.getUTCMonth() + 1,
  )} · ${pad(state.currentDate.getUTCDate())}`;
  elements.utcTime.textContent = `${pad(state.currentDate.getUTCHours())}:${pad(
    state.currentDate.getUTCMinutes(),
  )}:${pad(state.currentDate.getUTCSeconds())}`;
  const timelineParts = getTimelineParts(
    state.currentDate,
    state.selectedCity.zone,
    state.timeBasis,
  );
  const basisLabel = state.timeBasis === "utc" ? "UTC" : t("timeline.localShort");
  elements.timelineTime.textContent = `${pad(timelineParts.hour)}:${pad(
    timelineParts.minute,
  )} ${basisLabel}`;
  elements.dateInput.value = formatTimelineDate(
    state.currentDate,
    state.selectedCity.zone,
    state.timeBasis,
  );
  elements.timeRange.value = timelineParts.hour * 60 + timelineParts.minute;
  elements.timeRange.style.setProperty(
    "--progress",
    `${(Number(elements.timeRange.value) / 1439) * 100}%`,
  );

  updateLocalReadout(horizontal, events);
  updateSolarReadout(sun);
}

function updateLocalReadout(horizontal, events) {
  const city = state.selectedCity;
  const timeParts = formatParts(state.currentDate, city.zone, {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  const dateParts = formatParts(state.currentDate, city.zone, {
    month: state.language === "en" ? "short" : "2-digit",
    day: "2-digit",
    weekday: "short",
  });
  const zoneParts = formatParts(state.currentDate, city.zone, { timeZoneName: "shortOffset" });

  elements.localTime.textContent = `${timeParts.hour}:${timeParts.minute}`;
  elements.localDate.textContent =
    state.language === "en"
      ? `${dateParts.weekday} · ${dateParts.month} ${dateParts.day}`
      : `${dateParts.month}月${dateParts.day}日 · ${dateParts.weekday}`;
  elements.timezoneLabel.textContent = zoneParts.timeZoneName.replace("GMT", "UTC");
  elements.solarAltitude.textContent = formatSignedAngle(horizontal.altitude);
  elements.solarAzimuth.textContent = `${Math.round(horizontal.azimuth)}°`;

  let status = { className: "night", label: t("observation.night") };
  if (horizontal.altitude >= 0) {
    status = { className: "day", label: t("observation.day") };
  } else if (horizontal.altitude >= -6) {
    status = { className: "twilight", label: t("observation.twilight") };
  }
  elements.lightStatus.className = `light-status ${status.className}`;
  elements.lightStatus.innerHTML = `<span></span>${status.label}`;

  if (events.state === "normal") {
    elements.sunrise.textContent = formatTimeInZone(events.sunrise, city.zone);
    elements.sunset.textContent = formatTimeInZone(events.sunset, city.zone);
  } else if (events.state === "polar-day") {
    elements.sunrise.textContent = t("solar.polarDay");
    elements.sunset.textContent = t("solar.polarDay");
  } else {
    elements.sunrise.textContent = t("solar.polarNight");
    elements.sunset.textContent = t("solar.polarNight");
  }

  elements.daylightDuration.textContent = formatDaylightDuration(events.dayLengthMinutes);
  elements.daylightBar.style.width = `${(events.dayLengthMinutes / 1440) * 100}%`;
}

function updateSolarReadout(sun) {
  elements.subsolarCoords.textContent = `${formatCoordinate(
    sun.subsolarLatitude,
    true,
  )} / ${formatCoordinate(sun.subsolarLongitude, false)}`;
  elements.declination.textContent = formatSignedAngle(sun.declination);
  elements.sunDistance.textContent = `${sun.distanceAu.toFixed(3)} AU`;
  elements.julianDate.textContent = sun.julianDate.toFixed(2);
  elements.rightAscension.textContent = `${sun.rightAscension.toFixed(1)}°`;
  elements.vectorX.style.width = `${Math.max(4, Math.abs(sunDirection.x) * 100)}%`;
  elements.vectorY.style.width = `${Math.max(4, Math.abs(sunDirection.y) * 100)}%`;
  elements.vectorZ.style.width = `${Math.max(4, Math.abs(sunDirection.z) * 100)}%`;
}

function formatParts(date, timeZone, options) {
  return Object.fromEntries(
    new Intl.DateTimeFormat(state.language === "en" ? "en-US" : "zh-CN", {
      timeZone,
      ...options,
    })
      .formatToParts(date)
      .filter((part) => part.type !== "literal")
      .map((part) => [part.type, part.value]),
  );
}

function formatTimeInZone(date, timeZone) {
  return new Intl.DateTimeFormat(state.language === "en" ? "en-US" : "zh-CN", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(date);
}

function formatCoordinate(value, isLatitude) {
  const direction = isLatitude ? (value >= 0 ? "N" : "S") : value >= 0 ? "E" : "W";
  return `${Math.abs(value).toFixed(1)}°${direction}`;
}

function formatCoordinatePrecise(value, isLatitude) {
  const direction = isLatitude ? (value >= 0 ? "N" : "S") : value >= 0 ? "E" : "W";
  return `${Math.abs(value).toFixed(2)}°${direction}`;
}

function formatSignedAngle(value) {
  const sign = value >= 0 ? "+" : "−";
  return `${sign}${Math.abs(value).toFixed(1)}°`;
}

function pad(value) {
  return String(value).padStart(2, "0");
}

function updatePointerFromEvent(event) {
  pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(event.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
}

function handlePointerDown(event) {
  state.pointerDown = { x: event.clientX, y: event.clientY };
}

function handlePointerMove(event) {
  updatePointerFromEvent(event);

  if (state.isPickingLocation) {
    if (state.hoveredMarker) resetMarkerScale(state.hoveredMarker);
    state.hoveredMarker = null;
    const earthHit = raycaster.intersectObject(earth, false)[0];
    if (!earthHit) {
      renderer.domElement.style.cursor = "not-allowed";
      elements.tooltip.classList.remove("visible");
      requestRender();
      return;
    }

    const coordinates = vectorToLatLon(earth.worldToLocal(earthHit.point.clone()));
    renderer.domElement.style.cursor = "crosshair";
    elements.tooltip.innerHTML = `<strong>${t("location.custom")}</strong><span>${formatCoordinatePrecise(
      coordinates.lat,
      true,
    )} / ${formatCoordinatePrecise(coordinates.lon, false)}</span>`;
    elements.tooltip.style.left = `${event.clientX + 16}px`;
    elements.tooltip.style.top = `${event.clientY + 16}px`;
    elements.tooltip.classList.add("visible");
    requestRender();
    return;
  }

  const hits = raycaster.intersectObjects([earth, ...cityMarkers], false);
  const markerHit = hits[0]?.object.userData.city ? hits[0].object : null;

  if (!markerHit) {
    clearHover();
    return;
  }

  if (state.hoveredMarker && state.hoveredMarker !== markerHit) {
    resetMarkerScale(state.hoveredMarker);
  }
  state.hoveredMarker = markerHit;
  markerHit.scale.setScalar(markerHit.userData.city.code === state.selectedCity.code ? 1.55 : 1.35);
  renderer.domElement.style.cursor = "pointer";
  const cityTitle =
    state.language === "en" ? markerHit.userData.city.english : markerHit.userData.city.name;
  const cityDetail =
    state.language === "en"
      ? `${markerHit.userData.city.code} · ${markerHit.userData.city.name}`
      : `${markerHit.userData.city.code} · ${markerHit.userData.city.english}`;
  elements.tooltip.innerHTML = `<strong>${cityTitle}</strong><span>${cityDetail}</span>`;
  elements.tooltip.style.left = `${event.clientX + 16}px`;
  elements.tooltip.style.top = `${event.clientY + 16}px`;
  elements.tooltip.classList.add("visible");
  requestRender();
}

function handleSceneClick(event) {
  if (
    state.pointerDown &&
    Math.hypot(event.clientX - state.pointerDown.x, event.clientY - state.pointerDown.y) > 6
  ) {
    return;
  }

  if (state.isPickingLocation) {
    updatePointerFromEvent(event);
    const earthHit = raycaster.intersectObject(earth, false)[0];
    if (!earthHit) return;
    const coordinates = vectorToLatLon(earth.worldToLocal(earthHit.point.clone()));
    setCustomLocation(coordinates.lat, coordinates.lon);
    return;
  }

  if (!state.hoveredMarker) return;
  state.selectedCity = state.hoveredMarker.userData.city;
  updateSelectedCity(true);
  updateSimulation();
  syncUrlState();
  requestRender();
}

function clearHover() {
  if (state.hoveredMarker) resetMarkerScale(state.hoveredMarker);
  state.hoveredMarker = null;
  renderer.domElement.style.cursor = state.isPickingLocation ? "crosshair" : "grab";
  elements.tooltip.classList.remove("visible");
  requestRender();
}

function vectorToLatLon(vector) {
  const normal = vector.clone().normalize();
  return {
    lat: THREE.MathUtils.radToDeg(Math.asin(THREE.MathUtils.clamp(normal.y, -1, 1))),
    lon: THREE.MathUtils.radToDeg(Math.atan2(-normal.z, normal.x)),
  };
}

function resetMarkerScale(marker) {
  marker.scale.setScalar(marker.userData.city.code === state.selectedCity.code ? 1.35 : 1);
}

function handleResize() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  camera.aspect = width / height;
  camera.fov = width < 720 ? 47 : 38;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height);
  renderer.setPixelRatio(getTargetPixelRatio());
  requestRender();
}

function animate(timestamp = 0) {
  requestAnimationFrame(animate);
  const delta = Math.min(clock.getDelta(), 0.05);

  if (state.isLive && timestamp - lastLiveUpdate >= 1000) {
    state.currentDate = new Date();
    lastLiveUpdate = timestamp;
    updateSimulation();
    renderNeeded = true;
  } else if (state.isPlaying) {
    state.currentDate = new Date(state.currentDate.getTime() + delta * state.speed * 300000);
    updateSimulation();
    renderNeeded = true;
  }

  const isAnimatingScene = state.isPlaying || controls.autoRotate || Boolean(state.cameraTween);
  if (isAnimatingScene && !prefersReducedMotion.matches) {
    clouds.rotation.y += delta * 0.006;
    selectedMarker.scale.setScalar(1 + Math.sin(timestamp * 0.003) * 0.13);
    subsolarMarker.scale.setScalar(1 + Math.sin(timestamp * 0.0024) * 0.09);
    renderNeeded = true;
  } else {
    selectedMarker.scale.setScalar(1);
    subsolarMarker.scale.setScalar(1);
  }
  updateCameraTween(delta);
  if (controls.update()) renderNeeded = true;
  if (renderNeeded) {
    renderer.render(scene, camera);
    renderNeeded = false;
  }
}

function requestRender() {
  renderNeeded = true;
}

function getTargetPixelRatio() {
  const limit = window.innerWidth <= 760 ? 1.5 : 2;
  return Math.min(window.devicePixelRatio, limit);
}
