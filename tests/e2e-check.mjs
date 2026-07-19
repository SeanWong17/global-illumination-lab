import assert from "node:assert/strict";
import { chromium } from "playwright";

const baseUrl = process.env.BASE_URL ?? "http://127.0.0.1:5178";
const browser = await chromium.launch({ headless: true });
const viewports = [
  { name: "desktop", width: 1440, height: 900, deep: true },
  { name: "tablet", width: 1024, height: 768 },
  { name: "mobile", width: 390, height: 844, deep: true },
  { name: "small-mobile", width: 320, height: 568 },
  { name: "mobile-landscape", width: 844, height: 390 },
  { name: "short-desktop", width: 1280, height: 600 },
];
const results = [];

for (const viewport of viewports) {
  const context = await browser.newContext({
    viewport,
    locale: "zh-CN",
    permissions: ["clipboard-read", "clipboard-write"],
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });

  await page.goto(baseUrl, { waitUntil: "networkidle" });
  await page.locator("#loading").waitFor({ state: "hidden" });
  await page.waitForTimeout(200);

  const canvas = page.locator("canvas");
  await canvas.waitFor({ state: "visible" });
  const initialPixels = await probeCanvas(page, canvas);
  assert.ok(initialPixels.nonBlackRatio > 0.08, `${viewport.name}: WebGL canvas is mostly blank`);
  assert.ok(initialPixels.uniqueColors > 80, `${viewport.name}: WebGL canvas lacks visual detail`);
  assert.equal(await page.locator('[data-style="1"]').getAttribute("aria-pressed"), "true");
  assert.equal(await page.locator("#system-status strong").textContent(), "实时同步");

  const initialLayout = await getLayout(page);
  assert.equal(initialLayout.topbarObservationOverlap, false, `${viewport.name}: topbar overlaps data panel`);
  assert.equal(initialLayout.observationTimelineOverlap, false, `${viewport.name}: panels overlap`);
  assert.equal(initialLayout.horizontalOverflow, false, `${viewport.name}: horizontal overflow`);
  assert.equal(initialLayout.verticalOverflow, false, `${viewport.name}: vertical overflow`);
  assert.equal(initialLayout.fontReady, true, `${viewport.name}: Chinese web font is unavailable`);

  await page.locator("#language-toggle").click();
  assert.equal(await page.locator("html").getAttribute("lang"), "en");
  assert.equal(await page.locator(".observation-panel h2").textContent(), "Observation");
  assert.equal(await page.locator("#system-status strong").textContent(), "Live sync");
  assert.match(page.url(), /lang=en/);
  const englishLayout = await getLayout(page);
  assert.equal(englishLayout.observationTimelineOverlap, false, `${viewport.name}: English panels overlap`);
  assert.equal(englishLayout.horizontalOverflow, false, `${viewport.name}: English UI overflows horizontally`);
  assert.equal(englishLayout.verticalOverflow, false, `${viewport.name}: English UI overflows vertically`);
  await page.screenshot({ path: `/tmp/solaris-${viewport.name}-english.png`, fullPage: true });

  if (viewport.name === "desktop") {
    await page.reload({ waitUntil: "networkidle" });
    await page.locator("#loading").waitFor({ state: "hidden" });
    assert.equal(await page.locator("html").getAttribute("lang"), "en");
    assert.match(await page.title(), /Global Illumination Lab/);
  }
  await page.locator("#language-toggle").click();
  assert.equal(await page.locator("html").getAttribute("lang"), "zh-CN");
  assert.equal(await page.locator("#system-status strong").textContent(), "实时同步");

  const usesPanelSwitcher = viewport.width <= 1040;
  const usesCompactTimeline = viewport.width <= 760 || viewport.height <= 700;

  if (usesPanelSwitcher) {
    await page.locator('[data-panel-target="telemetry"]').click();
    assert.equal(await page.locator(".telemetry-panel").isVisible(), true);
    assert.equal(await page.locator(".observation-panel").isVisible(), false);
    await page.locator('[data-panel-target="observation"]').click();
  } else {
    assert.equal(await page.locator(".telemetry-panel").isVisible(), true);
  }

  if (usesCompactTimeline) {
    assert.equal(await page.locator(".view-controls").isVisible(), false);
    await page.locator("#timeline-expand").click();
    assert.equal(await page.locator("#timeline-expand").getAttribute("aria-expanded"), "true");
    assert.equal(await page.locator(".view-controls").isVisible(), true);
    assert.equal(await page.locator(".observation-panel").isVisible(), false);
  } else {
    assert.equal(await page.locator(".view-controls").isVisible(), true);
  }

  await page.locator('[data-style="0"]').click();
  const satellitePixels = await probeCanvas(page, canvas);
  assert.notEqual(
    satellitePixels.signature,
    initialPixels.signature,
    `${viewport.name}: globe style did not change canvas pixels`,
  );
  await page.locator('[data-style="1"]').click();

  const boundaryControl = page.locator(".toggle-control", {
    has: page.locator("#boundary-toggle"),
  });
  await boundaryControl.click();
  const bordersHiddenPixels = await probeCanvas(page, canvas);
  assert.notEqual(
    bordersHiddenPixels.signature,
    initialPixels.signature,
    `${viewport.name}: country boundary toggle had no visual effect`,
  );
  await boundaryControl.click();

  if (usesCompactTimeline) {
    await page.locator("#timeline-expand").click();
    assert.equal((await getLayout(page)).observationTimelineOverlap, false);
  }

  if (viewport.deep) {
    if (usesPanelSwitcher) await page.locator('[data-panel-target="observation"]').click();

    const liveTimeBefore = await page.locator("#utc-time").textContent();
    await page.waitForTimeout(1150);
    const liveTimeAfter = await page.locator("#utc-time").textContent();
    assert.notEqual(liveTimeAfter, liveTimeBefore, `${viewport.name}: live clock did not stay synchronized`);

    await page.evaluate(() => {
      window.__datePickerOpened = 0;
      document.querySelector("#date-input").showPicker = () => {
        window.__datePickerOpened += 1;
      };
    });
    await page.locator("#date-picker-trigger").click();
    assert.equal(
      await page.evaluate(() => window.__datePickerOpened),
      1,
      `${viewport.name}: calendar button did not open the date picker`,
    );
    await page.locator("#date-input").fill("2150-12-01");
    await page.locator("#date-input").dispatchEvent("change");
    assert.equal(await page.locator("#date-input").inputValue(), "2150-12-01");
    assert.equal(await page.locator("#system-status strong").textContent(), "已暂停");
    assert.match(page.url(), /time=2150-12-01/);

    await page.locator("#play-toggle").click();
    assert.equal(await page.locator("#system-status strong").textContent(), "演算中");
    const simulationTimeBefore = await page.locator("#utc-time").textContent();
    await page.waitForTimeout(300);
    const simulationTimeAfter = await page.locator("#utc-time").textContent();
    assert.notEqual(simulationTimeAfter, simulationTimeBefore, `${viewport.name}: playback did not advance`);
    await page.locator("#play-toggle").click();
    assert.equal(await page.locator("#system-status strong").textContent(), "已暂停");

    await page.locator('[data-time-basis="local"]').click();
    assert.equal(await page.locator('[data-time-basis="local"]').getAttribute("aria-pressed"), "true");
    assert.match(page.url(), /basis=local/);

    await openSettings(page, usesCompactTimeline);
    await page.locator('[data-mode="1"]').click();
    const analysisPixels = await probeCanvas(page, canvas);
    assert.ok(
      Math.abs(analysisPixels.averageLuma - initialPixels.averageLuma) > 2,
      `${viewport.name}: render mode did not change canvas luminance`,
    );
    await page.locator('[data-mode="0"]').click();
    await closeSettings(page, usesCompactTimeline);

    if (usesPanelSwitcher) await page.locator('[data-panel-target="observation"]').click();
    await page.locator("#city-select").selectOption("NYC");
    await page.waitForTimeout(1200);
    assert.match(await page.locator("#station-code").textContent(), /^NYC/);
    assert.match(page.url(), /city=NYC/);

    await page.locator("#coordinate-location").click();
    await page.locator("#latitude-input").fill("31.2304");
    await page.locator("#longitude-input").fill("121.4737");
    await page.locator("#location-form .primary-button").click();
    assert.equal(await page.locator("#location-dialog").isVisible(), false);
    assert.match(await page.locator("#station-code").textContent(), /^PIN \/ MAP$/);
    assert.match(page.url(), /lat=31.2304/);
    assert.match(page.url(), /lon=121.4737/);

    assert.ok(await page.locator("#set-now").getAttribute("aria-label"));
    assert.equal(await page.locator('[data-mode][aria-pressed="true"]').count(), 1);
    await openSettings(page, usesCompactTimeline);
    await page.locator("#cloud-toggle").focus();
    const switchFocus = await page.locator("#cloud-toggle + span").evaluate(
      (node) => getComputedStyle(node).outlineStyle,
    );
    assert.equal(switchFocus, "solid", `${viewport.name}: switch focus indicator is invisible`);
    await closeSettings(page, usesCompactTimeline);

    await page.locator("#share-state").click();
    await page.locator("#toast").waitFor({ state: "visible" });
    const sharedUrl = await page.evaluate(() => navigator.clipboard.readText());
    assert.match(sharedUrl, /time=/);
    assert.match(sharedUrl, /lat=31.2304/);
    assert.match(sharedUrl, /lang=zh-CN/);

    await page.reload({ waitUntil: "networkidle" });
    await page.locator("#loading").waitFor({ state: "hidden" });
    assert.match(await page.locator("#station-code").textContent(), /^PIN \/ MAP$/);
    assert.equal(await page.locator('[data-time-basis="local"]').getAttribute("aria-pressed"), "true");
  }

  await page.screenshot({ path: `/tmp/solaris-${viewport.name}-verified.png`, fullPage: true });
  assert.deepEqual(errors, [], `${viewport.name}: browser errors: ${errors.join(" | ")}`);
  results.push({ viewport, initialPixels, satellitePixels, bordersHiddenPixels, initialLayout });
  await context.close();
}

await browser.close();
console.log(JSON.stringify(results, null, 2));

async function openSettings(page, compact) {
  if (compact && !(await page.locator(".view-controls").isVisible())) {
    await page.locator("#timeline-expand").click();
  }
}

async function closeSettings(page, compact) {
  if (compact && (await page.locator(".view-controls").isVisible())) {
    await page.locator("#timeline-expand").click();
  }
}

async function getLayout(page) {
  return page.evaluate(() => {
    const rect = (selector) => {
      const node = document.querySelector(selector);
      const box = node.getBoundingClientRect();
      return {
        top: box.top,
        right: box.right,
        bottom: box.bottom,
        left: box.left,
        visible: node.getClientRects().length > 0,
      };
    };
    const overlaps = (a, b) =>
      a.visible &&
      b.visible &&
      a.left < b.right &&
      a.right > b.left &&
      a.top < b.bottom &&
      a.bottom > b.top;
    const topbar = rect(".topbar");
    const observation = rect(".observation-panel");
    const timeline = rect(".timeline-panel");
    return {
      topbarObservationOverlap: overlaps(topbar, observation),
      observationTimelineOverlap: overlaps(observation, timeline),
      horizontalOverflow: document.documentElement.scrollWidth > window.innerWidth + 1,
      verticalOverflow: document.documentElement.scrollHeight > window.innerHeight + 1,
      fontReady: document.fonts.check('16px "Noto Sans SC"', "全球光照演算 夜间区"),
    };
  });
}

async function probeCanvas(page, locator) {
  return locator.evaluate(async (source) => {
    const context = source.getContext("webgl2") ?? source.getContext("webgl");
    window.dispatchEvent(new Event("resize"));
    await new Promise((resolve) => requestAnimationFrame(resolve));
    const width = context.drawingBufferWidth;
    const height = context.drawingBufferHeight;
    const pixels = new Uint8Array(width * height * 4);
    context.readPixels(0, 0, width, height, context.RGBA, context.UNSIGNED_BYTE, pixels);
    const colors = new Set();
    let nonBlack = 0;
    let totalLuma = 0;
    let signature = 2166136261;
    let count = 0;

    const stride = Math.max(1, Math.floor((width * height) / 10000));
    for (let pixelIndex = 0; pixelIndex < width * height; pixelIndex += stride) {
      const index = pixelIndex * 4;
      const red = pixels[index];
      const green = pixels[index + 1];
      const blue = pixels[index + 2];
      const luma = red * 0.2126 + green * 0.7152 + blue * 0.0722;
      if (luma > 8) nonBlack += 1;
      totalLuma += luma;
      colors.add(`${red >> 3}:${green >> 3}:${blue >> 3}`);
      signature ^= red + green * 3 + blue * 7 + index;
      signature = Math.imul(signature, 16777619) >>> 0;
      count += 1;
    }

    return {
      nonBlackRatio: Number((nonBlack / count).toFixed(3)),
      uniqueColors: colors.size,
      averageLuma: Number((totalLuma / count).toFixed(2)),
      signature,
    };
  });
}
