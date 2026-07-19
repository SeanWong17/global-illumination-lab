import { readFile, writeFile } from "node:fs/promises";
import { chromium } from "playwright";

const sourceUrl = new URL("../public/data/countries-50m.geojson", import.meta.url);
const outputUrl = new URL("../public/textures/earth-atlas.webp", import.meta.url);
const countryData = JSON.parse(await readFile(sourceUrl, "utf8"));
const browser = await chromium.launch({ headless: true });

try {
  const page = await browser.newPage();
  const base64 = await page.evaluate(async (data) => {
    const width = 4096;
    const height = 2048;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    context.fillStyle = "#0b2931";
    context.fillRect(0, 0, width, height);

    const colors = {
      Asia: "#4d837b",
      Europe: "#7a8f83",
      Africa: "#9a8b62",
      "North America": "#4c7b87",
      "South America": "#688063",
      Oceania: "#8b765b",
      Antarctica: "#9cabad",
    };

    const polygons = (geometry) => {
      if (!geometry) return [];
      if (geometry.type === "Polygon") return [geometry.coordinates];
      if (geometry.type === "MultiPolygon") return geometry.coordinates;
      return [];
    };
    const unwrapRing = (ring) => {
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
    };

    for (const feature of data.features) {
      for (const polygon of polygons(feature.geometry)) {
        context.beginPath();
        for (const ring of polygon) {
          const points = unwrapRing(ring);
          for (const shift of [-width, 0, width]) {
            context.moveTo(points[0].x + shift, points[0].y);
            for (let index = 1; index < points.length; index += 1) {
              context.lineTo(points[index].x + shift, points[index].y);
            }
            context.closePath();
          }
        }
        context.fillStyle = colors[feature.properties.CONTINENT] ?? "#6b8076";
        context.fill("evenodd");
      }
    }

    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/webp", 0.9));
    const bytes = new Uint8Array(await blob.arrayBuffer());
    let binary = "";
    for (let offset = 0; offset < bytes.length; offset += 32768) {
      binary += String.fromCharCode(...bytes.subarray(offset, offset + 32768));
    }
    return btoa(binary);
  }, countryData);

  await writeFile(outputUrl, Buffer.from(base64, "base64"));
} finally {
  await browser.close();
}
