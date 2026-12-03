// Fija la versión de la app de escritorio a 0.1.<n> (n = número de publicación en GitHub Actions).
// Cada publicación tiene una versión mayor que la anterior, como exige el actualizador.
import { readFileSync, writeFileSync } from "node:fs";

const n = Number(process.argv[2]);
if (!Number.isInteger(n) || n < 1) throw new Error("Uso: node scripts/set-app-version.mjs <número entero positivo>");
const version = `0.1.${n}`;
for (const file of ["apps/app/src-tauri/tauri.conf.json", "apps/app/package.json"]) {
  const json = JSON.parse(readFileSync(file, "utf8"));
  json.version = version;
  writeFileSync(file, `${JSON.stringify(json, null, 2)}\n`);
}
console.log(`Versión de la app: ${version}`);
