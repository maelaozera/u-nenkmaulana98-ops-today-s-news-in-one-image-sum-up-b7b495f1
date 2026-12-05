// The World Today — 6 December 2026.
// Copies the pre-built newspaper front page (entry.png, shipped beside
// this file) to the harness output directory as /output/entry.png.
//
// The image itself was composed offline from real news reported on
// Sunday 6 December 2026: one lead story plus five smaller stories,
// each naming its source and the date. This program runs with no
// network, so it only copies the bundled image and verifies it.

import { copyFileSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const MAX_BYTES = 1_048_576;
const MAX_DIMENSION = 1024;
const SOURCE_NAME = "entry.png";
const OUTPUT_NAME = "entry.png";

function sha256Hex(buffer: Buffer): string {
  return createHash("sha256").update(buffer).digest("hex");
}

function readPngDimensions(buffer: Buffer): { width: number; height: number } {
  const pngSignature = Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  ]);
  if (buffer.length < 33 || !buffer.subarray(0, 8).equals(pngSignature)) {
    throw new Error("entry.png is not a PNG file");
  }
  if (buffer.toString("ascii", 12, 16) !== "IHDR") {
    throw new Error("entry.png has no IHDR chunk");
  }
  return {
    width: buffer.readUInt32BE(16),
    height: buffer.readUInt32BE(20),
  };
}

function main(): void {
  const here = dirname(fileURLToPath(import.meta.url));
  const sourcePath = join(here, SOURCE_NAME);

  const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? "/output");
  const outputPath = join(outDir, OUTPUT_NAME);

  const sourceBytes = readFileSync(sourcePath);
  if (sourceBytes.length === 0 || sourceBytes.length > MAX_BYTES) {
    throw new Error(
      `entry.png must be between 1 and ${MAX_BYTES} bytes, got ${sourceBytes.length}`,
    );
  }

  const { width, height } = readPngDimensions(sourceBytes);
  if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
    throw new Error(
      `entry.png must be at most ${MAX_DIMENSION}x${MAX_DIMENSION}, ` +
        `got ${width}x${height}`,
    );
  }

  mkdirSync(outDir, { recursive: true });
  copyFileSync(sourcePath, outputPath);

  const copiedBytes = readFileSync(outputPath);
  const copiedStat = statSync(outputPath);

  if (copiedStat.size !== sourceBytes.length) {
    throw new Error(
      `copy size mismatch: source ${sourceBytes.length} bytes, ` +
        `output ${copiedStat.size} bytes`,
    );
  }
  if (!copiedBytes.equals(sourceBytes)) {
    throw new Error("copied entry.png is not byte-identical to the source");
  }

  console.log(`Wrote ${outputPath}`);
  console.log(`Dimensions: ${width}x${height}`);
  console.log(`Bytes: ${copiedStat.size}`);
  console.log(`SHA-256: ${sha256Hex(copiedBytes)}`);
}

main();
