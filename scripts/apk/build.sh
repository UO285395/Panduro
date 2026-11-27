#!/usr/bin/env bash
# Genera el APK de pruebas de Panduro: la app exportada como sitio estático, en modo demo,
# dentro de un envoltorio Android (Capacitor). Funciona sin servidor ni cuenta; la cámara y
# los modelos de MediaPipe sí necesitan conexión la primera vez.
#
#   bash scripts/apk/build.sh            # APK de depuración → apk/panduro-debug.apk
#
# Necesita: Node 20+, pnpm, JDK 17+ y el SDK de Android (ANDROID_HOME con platform-tools,
# platforms;android-34 y build-tools;34.0.0). Ver docs/apk.md.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
WORK="${APK_WORK:-$ROOT/.apk-build}"

echo "1/4 Preparando una copia sin las partes de servidor…"
node "$ROOT/scripts/apk/prepare.mjs" "$WORK"

echo "2/4 Exportando la app como sitio estático…"
(cd "$WORK" && NEXT_PUBLIC_DEMO_MODE=1 node node_modules/next/dist/bin/next build)

echo "3/4 Copiando al proyecto de Android…"
(cd "$ROOT/apk" && [ -d node_modules ] || pnpm install --ignore-workspace)
rm -rf "$ROOT/apk/www"
cp -r "$WORK/out" "$ROOT/apk/www"
(cd "$ROOT/apk" && node node_modules/@capacitor/cli/bin/capacitor sync android)

echo "4/4 Compilando el APK…"
echo "sdk.dir=${ANDROID_HOME:?Falta ANDROID_HOME}" > "$ROOT/apk/android/local.properties"
(cd "$ROOT/apk/android" && ./gradlew --no-daemon assembleDebug)
cp "$ROOT/apk/android/app/build/outputs/apk/debug/app-debug.apk" "$ROOT/apk/panduro-debug.apk"
echo "Listo: apk/panduro-debug.apk ($(du -h "$ROOT/apk/panduro-debug.apk" | cut -f1))"
