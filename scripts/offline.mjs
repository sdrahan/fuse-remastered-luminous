import { createHash } from "node:crypto";
import { readFile, readdir, writeFile } from "node:fs/promises";

// Run after Vite so both the hashed chunks and the public artwork are covered.
const digest = (data) => createHash("sha256").update(data).digest("base64");
const template = await readFile(
  new URL("./worker.js", import.meta.url),
  "utf8",
);
const paths = (await readdir("dist", { recursive: true }))
  .filter(
    (path) =>
      /\.(html|js|css|woff2|webp|svg|png|mp3|webmanifest)$/.test(path) &&
      path !== "sw.js",
  )
  .sort();
const files = {};
for (const path of paths) {
  files["/" + path.replaceAll("\\", "/")] =
    "sha256-" + digest(await readFile("dist/" + path));
}
const manifest = JSON.stringify(files);
const revision = digest(template + manifest);
await writeFile(
  "dist/sw.js",
  `const files=${manifest}, revision=${JSON.stringify(revision)};\n${template}`,
);
