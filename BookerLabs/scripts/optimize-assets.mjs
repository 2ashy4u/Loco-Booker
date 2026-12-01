// Shrinks heavy assets in public/ in place (same paths, same pixel sizes where it matters).
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const PUBLIC = path.join(process.cwd(), "public", "wp-content");
const MAX = 2560;
let before = 0;
let after = 0;

function* walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* walk(p);
    else yield p;
  }
}

async function optimize(file) {
  const ext = path.extname(file).toLowerCase();
  const size = fs.statSync(file).size;
  let buf;
  if (ext === ".svg" && size > 500_000) {
    // Sketch exports: one giant base64 PNG inside an <image>; re-encode it as WebP at 2x display size.
    const svg = fs.readFileSync(file, "utf8");
    const m = svg.match(/<image[^>]*width="(\d+)"[^>]*xlink:href="data:image\/png;base64,([^"]+)"/);
    if (!m) return;
    const webp = await sharp(Buffer.from(m[2], "base64"))
      .resize({ width: Number(m[1]) * 2, withoutEnlargement: true })
      .webp({ quality: 80, alphaQuality: 80 })
      .toBuffer();
    buf = Buffer.from(svg.replace(`data:image/png;base64,${m[2]}`, `data:image/webp;base64,${webp.toString("base64")}`));
  } else if ((ext === ".jpg" || ext === ".jpeg") && size > 300_000) {
    buf = await sharp(file).rotate().resize({ width: MAX, height: MAX, fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: 80, mozjpeg: true }).toBuffer();
  } else if (ext === ".png" && size > 300_000) {
    buf = await sharp(file).resize({ width: MAX, height: MAX, fit: "inside", withoutEnlargement: true })
      .png({ palette: true, quality: 85, effort: 8 }).toBuffer();
  } else if (ext === ".webp" && size > 300_000) {
    buf = await sharp(file).resize({ width: MAX, height: MAX, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 80 }).toBuffer();
  }
  if (buf && buf.length < size) {
    fs.writeFileSync(file, buf);
    before += size;
    after += buf.length;
  }
}

for (const f of walk(PUBLIC)) await optimize(f);
console.log(`optimized: ${(before / 1e6).toFixed(1)} MB -> ${(after / 1e6).toFixed(1)} MB`);
