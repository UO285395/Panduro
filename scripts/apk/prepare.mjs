#!/usr/bin/env node
// Prepara una copia de la app para empaquetarla en el APK: exportación estática en modo demo.
// Uso: node scripts/apk/prepare.mjs <carpeta-de-trabajo>
//
// El APK no tiene servidor, así que a la copia se le quita lo que lo necesita (middleware,
// rutas de API, páginas de desarrollo, acciones de servidor) y las animaciones de los signos
// se sirven como archivos. El código del repositorio no se toca.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const work = process.argv[2];
if (!work) throw new Error("Falta la carpeta de trabajo");

rmSync(work, { recursive: true, force: true });
mkdirSync(work, { recursive: true });
const SKIP = new Set(["node_modules", ".next", ".git", "data", ".venv", "out", "android", ".apk-build", "supabase", "tests", "scripts", "docs"]);
for (const name of readdirSync(root)) {
  if (SKIP.has(name)) continue;
  cpSync(join(root, name), join(work, name), { recursive: true });
}
symlinkSync(join(root, "node_modules"), join(work, "node_modules"), "dir");

const rm = (p) => rmSync(join(work, p), { recursive: true, force: true });
rm("middleware.ts");
rm("app/dev");
rm("app/api");
rm("app/auth");
rm("public/sw.js");

// Páginas que el servidor renderiza en cada petición: en el APK son estáticas (modo demo).
const walk = (dir) =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
for (const file of ["app", "lib", "components"].flatMap((d) => walk(join(work, d))).filter((f) => /\.(ts|tsx)$/.test(f))) {
  const src = readFileSync(file, "utf8");
  const out = src
    .replace(/^export const dynamic = "force-dynamic";\n/m, "")
    // Las animaciones: de /api/clips/<id> (servidor) a clips/<id>.json (archivo).
    .replace(/`\/api\/clips\/\$\{([^}]+)\}`/g, "`/clips/${$1}.json`");
  if (out !== src) writeFileSync(file, out);
}

// Sin servidor no hay acciones de servidor ni Supabase del lado del servidor: esos módulos
// solo se usan con una cuenta (nube), que el APK no tiene (modo demo). Se quedan como módulos
// normales que fallan si se llegara a llamar a algo.
for (const f of ["lib/progress/actions.ts", "lib/progress/reviews.ts", "lib/translator/persistence.ts", "app/stats/stats-cloud.tsx"]) {
  const path = join(work, f);
  const src = readFileSync(path, "utf8")
    .replace(/^"use server";\n/m, "")
    .replace(/^import \{ revalidatePath \} from "next\/cache";\n/m, "const revalidatePath = (_: string) => {};\n");
  writeFileSync(path, src);
}
writeFileSync(
  join(work, "lib/supabase/server.ts"),
  `export async function createClient(): Promise<never> {\n  throw new Error("Esta versión no tiene servidor: solo modo demo.");\n}\n`,
);

// Las animaciones, como archivos (lo que /api/clips/<id> sirve en la web): clips/<ID>.json.
// useSignClip y el resto las piden a esa ruta; aquí se les dice dónde está.
const captured = JSON.parse(readFileSync(join(root, "content/signs/captured.json"), "utf8")).signs;
mkdirSync(join(work, "public/clips"), { recursive: true });
for (const [id, e] of Object.entries(captured)) writeFileSync(join(work, "public/clips", `${id}.json`), JSON.stringify(e.avatarClip));
writeFileSync(join(work, ".apk-clips"), String(Object.keys(captured).length));

// next.config.mjs: exportación estática, sin PWA ni cabeceras.
writeFileSync(
  join(work, "next.config.mjs"),
  `/** @type {import('next').NextConfig} */
export default {
  output: "export",
  trailingSlash: true,
  reactStrictMode: true,
  images: { unoptimized: true },
  typescript: { ignoreBuildErrors: true },
  eslint: { ignoreDuringBuilds: true },
};
`,
);
console.log(`Preparado en ${relative(process.cwd(), work) || work}`);
