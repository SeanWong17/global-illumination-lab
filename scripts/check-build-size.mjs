import { readdir, stat } from "node:fs/promises";
import path from "node:path";

const limits = {
  javascript: 700_000,
  atlas: 250_000,
};
const assetsDir = new URL("../dist/assets/", import.meta.url);
const javascriptFiles = (await readdir(assetsDir)).filter((filename) => filename.endsWith(".js"));

if (!javascriptFiles.length) throw new Error("No built JavaScript assets found; run npm run build first");

for (const filename of javascriptFiles) {
  const bytes = (await stat(new URL(filename, assetsDir))).size;
  if (bytes > limits.javascript) {
    throw new Error(`${filename} is ${bytes} bytes; limit is ${limits.javascript}`);
  }
}

const atlasPath = new URL("../public/textures/earth-atlas.webp", import.meta.url);
const atlasBytes = (await stat(atlasPath)).size;
if (atlasBytes > limits.atlas) {
  throw new Error(`${path.basename(atlasPath.pathname)} is ${atlasBytes} bytes; limit is ${limits.atlas}`);
}

console.log(`Build size budgets passed (${javascriptFiles.length} JS asset, atlas ${atlasBytes} bytes)`);
