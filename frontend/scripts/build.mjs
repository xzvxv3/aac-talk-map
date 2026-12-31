import { join, relative } from "node:path";
import { build } from "vite";
import { createHash } from "node:crypto";
import { readFile, readdir, writeFile } from "node:fs/promises";

await build();
const template = await readFile("scripts/worker.js", "utf8");
const hash = createHash("sha256").update(template);
const files = [];
for (const entry of await readdir("dist", {
  recursive: true,
  withFileTypes: true,
})) {
  if (!entry.isFile()) continue;
  const path = join(entry.parentPath, entry.name);
  const url = "/" + relative("dist", path).replaceAll("\\", "/");
  if (
    !/^\/(assets\/.*\.(js|css|woff2)|cards\/.*\.(svg|webp)|index\.html|manifest\.webmanifest|[\w-]+\.(svg|png))$/.test(
      url,
    )
  )
    continue;
  files.push(url);
}
files.sort();
for (const url of files) hash.update(url).update(await readFile("dist" + url));
await writeFile(
  "dist/sw.js",
  template
    .replace("__FILES__", JSON.stringify(files))
    .replace("__VERSION__", hash.digest("hex").slice(0, 20)),
);
