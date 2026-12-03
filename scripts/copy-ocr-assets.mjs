/**
 * Copia los archivos del lector de texto (OCR, Tesseract) a la carpeta pública de una app, para
 * servirlos desde el propio VERITAS: ni las imágenes ni las descargas pasan por servidores ajenos.
 *
 *   node scripts/copy-ocr-assets.mjs apps/web/public
 *
 * - worker.min.js: el proceso en segundo plano de tesseract.js (Apache-2.0).
 * - tesseract-core-*-lstm.wasm.js: el motor compilado a WebAssembly (Apache-2.0). Se copian las tres
 *   variantes; tesseract.js elige la que admite el dispositivo.
 * - lang/spa.traineddata.gz: el modelo de español «best_int» de tessdata (Apache-2.0).
 */
import { copyFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const target = process.argv[2];
if (!target) throw new Error("Indica la carpeta pública de destino, por ejemplo apps/web/public");

const fromUi = createRequire(join(root, "packages/ui/package.json"));
const tesseractDir = dirname(fromUi.resolve("tesseract.js/package.json"));
const coreDir = dirname(createRequire(join(tesseractDir, "package.json")).resolve("tesseract.js-core/package.json"));
const langDir = dirname(fromUi.resolve("@tesseract.js-data/spa/package.json"));

const out = resolve(root, target, "ocr");
mkdirSync(join(out, "lang"), { recursive: true });
const files = [
  [join(tesseractDir, "dist/worker.min.js"), join(out, "worker.min.js")],
  ...["lstm", "simd-lstm", "relaxedsimd-lstm"].map((v) => [
    join(coreDir, `tesseract-core-${v}.wasm.js`),
    join(out, `tesseract-core-${v}.wasm.js`),
  ]),
  [join(langDir, "4.0.0_best_int/spa.traineddata.gz"), join(out, "lang/spa.traineddata.gz")],
];
for (const [from, to] of files) copyFileSync(from, to);
console.log(`OCR: ${files.length} archivos copiados en ${out}`);
