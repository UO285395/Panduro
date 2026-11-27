# APK de pruebas (Android)

`apk/panduro-debug.apk` es la app empaquetada para instalarla en un móvil Android sin
servidor ni cuenta: la misma app en **modo demo** (el progreso se guarda en el teléfono), con
los 325 signos, el avatar, la mano y los modelos de reconocimiento dentro. Es una versión de
pruebas, firmada con la clave de depuración: no sirve para publicar en Google Play.

## Instalarlo

1. Pasa el archivo al móvil (cable, nube o `adb install apk/panduro-debug.apk`).
2. Ábrelo y permite «instalar apps de origen desconocido» para esa aplicación si lo pide.
3. La primera vez que uses la cámara, acepta el permiso. Los modelos de MediaPipe (mano y
   pose) se descargan la primera vez, así que hace falta conexión en ese momento.

## Cómo está hecho

Next.js necesita un servidor, y un APK no lo tiene. `scripts/apk/prepare.mjs` hace una copia de
la app a la que quita lo que lo necesita (middleware, rutas de API, páginas de `/dev`, acciones
de servidor y Supabase del lado del servidor) y deja las animaciones de los signos como archivos
(`clips/<ID>.json`, lo que en la web sirve `/api/clips/<ID>`). Esa copia se exporta como sitio
estático (`output: "export"`, con `trailingSlash`) y se mete en un envoltorio de
[Capacitor](https://capacitorjs.com) (`apk/`, proyecto de Android en `apk/android`). El
repositorio no se toca.

- La app se sirve desde `https://localhost` dentro del móvil: es un contexto seguro, así que la
  cámara, `getUserMedia` y WebGL funcionan como en la web.
- Capacitor no abre carpetas (`/dashboard/`): `MainActivity` traduce cada ruta a su
  `index.html` (y `html5mode` está desactivado en `apk/capacitor.config.json`).
- Vertical siempre; permiso de cámara declarado en el manifiesto; icono y arranque propios.
- Capacitor 6 con SDK 34 a propósito: con SDK 35 Android obliga a dibujar bajo las barras del
  sistema y habría que rehacer los márgenes.

## Generarlo

Necesita Node 20+, pnpm, JDK 17+ y el SDK de Android (`ANDROID_HOME` con `platform-tools`,
`platforms;android-34` y `build-tools;34.0.0`):

```bash
pnpm install
ANDROID_HOME=/ruta/al/sdk bash scripts/apk/build.sh   # → apk/panduro-debug.apk
```

Para abrir el proyecto en Android Studio: `apk/android`.

## Limitaciones

- Solo modo demo: sin cuentas ni sincronización (eso necesita el servidor desplegado).
- Las páginas `/dev` (grabar, revisar, auditar…) no están.
- No se ha probado en un dispositivo real desde aquí (no hay emulador): la exportación, las
  rutas y el contenido del APK sí se han comprobado en un navegador móvil emulado.
- Los modelos de MediaPipe y su WebAssembly se bajan de internet la primera vez.
