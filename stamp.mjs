import { readFileSync, writeFileSync, readdirSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
const file = "dist/sw.js";
const assets = readdirSync("dist", { recursive: true })
  .filter(
    (s) =>
      s !== "sw.js" &&
      !s.endsWith(".woff") &&
      !s.endsWith(".mp3") &&
      statSync("dist/" + s).isFile(),
  )
  .map((s) => "./" + s);
const hash = createHash("sha256");
for (const name of [...assets, "./sw.js"])
  hash.update(readFileSync("dist/" + name));
writeFileSync(
  file,
  readFileSync(file, "utf8")
    .replace("__BUILD__", hash.digest("hex"))
    .replace("[] /* PRECACHE */", JSON.stringify(assets)),
);
