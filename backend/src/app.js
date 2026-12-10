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

//Pasa por todas las peticiones antes de entrar a los routers
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: { policy: "same-site" },
  }),
);
app.use(//Valida origen y acepta cookies
  cors({
    origin: config.origin,
    credentials: true,
  }),
);
app.use(cookieParser());//Parsea las cookies
app.use(express.json({ limit: "12mb" }));
app.use(csrf);

// La app solo se declara lista si puede consultar la base de datos y acceder al lugar donde guarda las imágenes.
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

// Todas las peticiones de datos empiezan con /api. Si una dirección de datos no existe, devuelve un error en vez de abrir una pantalla.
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
// Si la página ya está preparada para publicar, la muestra aunque entres por un enlace directo a Cursos o recargues esa pantalla.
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
