import { build } from "esbuild";
import { mkdirSync } from "fs";
import path from "path";

const services = ["rsvp", "guestbook", "media", "admin"];

for (const svc of services) {
  const outDir = path.resolve("dist", svc);
  mkdirSync(outDir, { recursive: true });
  await build({
    entryPoints: [path.resolve("src", "handlers", `${svc}.ts`)],
    bundle: true,
    platform: "node",
    target: "node22",
    format: "cjs",
    outfile: path.join(outDir, "index.js"),
    minify: true,
    sourcemap: false,
    external: ["@aws-sdk/*"],
  });
  console.log(`Built dist/${svc}/index.js`);
}
