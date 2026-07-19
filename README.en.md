# SOLARIS // Global Illumination Lab

[简体中文](README.md) | [English](README.en.md)

[Open the live SOLARIS demo](https://seanwong17.github.io/global-illumination-lab/)

SOLARIS is an interactive Three.js globe that visualizes global daylight, twilight, and night from a calculated solar position. A selected date, UTC instant, and observation location drive the subsolar point, day-night terminator, city lights, local sunrise and sunset, solar altitude, azimuth, and daylight duration.

The default digital-atlas view is generated locally from Natural Earth 1:50m country data. A satellite view based on NASA imagery is also available. All visual assets are bundled with the application, so the simulation does not depend on a runtime map or tile service.

## Features

- Real-time synchronization, paused inspection, and accelerated time simulation
- UTC and observation-local timeline editing with daylight-saving-time support
- Preset cities, direct globe picking, numeric coordinates, and device geolocation
- Digital atlas, satellite imagery, illumination analysis, and city-light modes
- Independent cloud, border, coordinate-grid, city-marker, and auto-spin layers
- Shareable URLs that preserve location, time, language, render mode, and layers
- Responsive observation, telemetry, and display panels for desktop and mobile
- Simplified Chinese and English UI with URL, local preference, and browser-language detection
- Reduced-motion support, adaptive pixel ratio, and render-on-demand while paused

## Interface Preview

The desktop layout keeps observation controls, live telemetry, and scene settings visible around the globe:

![SOLARIS desktop global illumination interface](docs/images/solaris-desktop.jpg)

On mobile, data panels and display settings collapse into a touch-friendly responsive layout:

<img src="docs/images/solaris-mobile.jpg" alt="SOLARIS mobile interface in English" width="390" />

## Quick Start

```bash
npm install
npm run dev
```

Vite prints the local development URL after startup. The application requires a modern browser with WebGL support.

## Testing

Run the astronomy, local-calendar, duration-formatting, timezone, daylight-saving-time, and i18n unit tests:

```bash
npm test
```

With the development server running, execute the Playwright checks:

```bash
npm run test:e2e
```

The end-to-end suite covers desktop, tablet, mobile, small portrait, mobile landscape, and short desktop viewports. It verifies WebGL pixels, responsive layout, time states, language persistence, coordinate input, shared URL restoration, render modes, and accessibility state.

Create a production build with:

```bash
npm run build
```

## Project Structure

- `src/main.js`: Three.js scene, UI state, interactions, sharing, and rendering lifecycle
- `src/solar.js`: solar position, horizontal coordinates, and sunrise/sunset calculations
- `src/time.js`: UTC and IANA-timezone timeline conversion
- `src/i18n.js`: Chinese and English messages, language detection, and DOM translation
- `src/styles.css`: desktop, mobile, short-screen, dialog, and HUD styling
- `tests/`: Node unit tests and Playwright visual/interaction checks

## Data And Visual Assets

Earth textures are derived from NASA and NASA/NOAA imagery distributed through the Three.js examples collection. Country polygons and borders use Natural Earth public-domain data. Bundled Noto Sans SC fonts are licensed under the SIL Open Font License. See [ATTRIBUTION.md](ATTRIBUTION.md) for details.

## License

This project is released under the [MIT License](LICENSE). Third-party data and visual assets remain subject to the terms documented in [ATTRIBUTION.md](ATTRIBUTION.md).
