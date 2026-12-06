import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { checkConfig, config } from "./config/index.js";
import { q } from "./config/db.js";
import { csrf, errors, wrap } from "./middleware/index.mjs";
import { attachSockets } from "./socket.mjs";
import { imageStore } from "./storage/profile-images.mjs";
import { router as accounts } from "./modules/cuentas/router.mjs";
import { router as learning } from "./modules/aprendizaje/router.mjs";
import { router as community } from "./modules/comunidad/router.mjs";
import { router as messages } from "./modules/mensajes/router.mjs";
import { router as projects } from "./modules/proyectos/router.mjs";
import { router as subscriptions } from "./modules/suscripciones/router.mjs";
import { router as privacy } from "./modules/privacidad/router.mjs";

export const app = express();

app.disable("x-powered-by");
if (process.env.NODE_ENV === "production") app.set("trust proxy", 1);

app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: { policy: "same-site" },
  }),
);
app.use(
  cors({
    origin: config.origin,
    credentials: true,
  }),
);
app.use(cookieParser());
app.use(express.json({ limit: "12mb" }));
app.use(csrf);

// La ruta de salud solo responde ok después de consultar MySQL y comprobar el almacenamiento de imágenes.
app.get(
  "/api/salud",
  wrap(async (_request, response) => {
    await q("SELECT 1");
    await imageStore.check();
    response.json({ ok: true, plataforma: "NoVibeJustCode" });
  }),
);

app.get("/uploads/:name", wrap(async (request, response) => {
  const bytes = await imageStore.read(request.params.name);
  response.set("Cache-Control", "public, max-age=604800, immutable");
  response.type("image/webp").send(bytes);
}));
app.use("/uploads", (_request, response) => response.status(404).json({ error: "Imagen no encontrada." }));

// Con /api como prefijo, la ruta /acceso del módulo de cuentas queda disponible como /api/acceso. Las rutas API desconocidas devuelven JSON, no la página de Angular.
app.use(
  "/api",
  accounts,
  learning,
  community,
  messages,
  projects,
  subscriptions,
  privacy,
);
app.use("/api", (_request, response) =>
  response.status(404).json({ error: "Ruta no encontrada." }),
);
// Si existe el index.html compilado, Express sirve los archivos de Angular y entrega ese HTML al recargar una ruta del sitio.
const frontendDir = fileURLToPath(new URL("../../frontend/dist/web/browser/", import.meta.url));
if (existsSync(join(frontendDir, "index.html"))) {
  app.use(express.static(frontendDir));
  app.get("/{*path}", (_request, response) => response.sendFile(join(frontendDir, "index.html")));
}
app.use(errors);

checkConfig();

const server = app.listen(config.port, () => {
  console.log(`Servidor ejecutándose en puerto ${config.port}`);
});

attachSockets(server);
