package es.panduro.app;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.ProcessedRoute;

/**
 * La app es un sitio estático de Next con trailingSlash: cada ruta es una carpeta con su
 * index.html (/dashboard/, /lesson/a1.u1.l1/). Capacitor, por defecto, no sabe abrir una
 * carpeta (devuelve la portada o un 404), así que aquí se le dice qué archivo es cada ruta.
 */
public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        bridgeBuilder.setRouteProcessor((basePath, path) -> {
            // La página de inicio: Capacitor ya sabe dónde está (basePath + /index.html).
            if (!basePath.isEmpty()) {
                return route(basePath + path, true);
            }
            String file = path;
            if (file.endsWith("/")) {
                file += "index.html";
            } else if (!file.substring(file.lastIndexOf('/') + 1).contains(".")) {
                file += "/index.html";
            }
            return route(file, false);
        });
        super.onCreate(savedInstanceState);
    }

    private static ProcessedRoute route(String path, boolean ignoreAssetPath) {
        ProcessedRoute route = new ProcessedRoute();
        route.setPath(path);
        route.setAsset(true);
        route.setIgnoreAssetPath(ignoreAssetPath);
        return route;
    }
}
