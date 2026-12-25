// Bangun bundle web offline ke app/src/main/assets/www (app.js + app.css).
// Jalankan dari folder web/: bun install && bun run build
import tailwind from "bun-plugin-tailwind";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const outdir = join(here, "..", "app", "src", "main", "assets", "www");
await mkdir(outdir, { recursive: true });

const result = await Bun.build({
  entrypoints: [join(here, "src", "main.tsx")],
  outdir,
  naming: "app.[ext]",
  minify: true,
  target: "browser",
  define: { "process.env.NODE_ENV": '"production"' },
  plugins: [tailwind],
});
if (!result.success) {
  for (const log of result.logs) console.error(log);
  process.exit(1);
}

await writeFile(
  join(outdir, "index.html"),
  `<!doctype html>
<html lang="id">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, user-scalable=no" />
    <meta name="color-scheme" content="light dark" />
    <link rel="icon" href="data:," />
    <title>Kalender Lengkap</title>
    <link rel="stylesheet" href="./app.css" />
  </head>
  <body>
    <div id="root"></div>
    <script src="./app.js"></script>
  </body>
</html>
`,
);
console.log("bundle tertulis ke", outdir);
