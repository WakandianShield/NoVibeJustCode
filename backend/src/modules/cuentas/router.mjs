import { Router } from "express";
import { idSchema } from "../../domain.mjs";
import multer from "multer";
import { MAX_IMAGE_BYTES } from "../../storage/profile-images.mjs";
import { accountController as c } from "./controller.mjs";
import { auth, wrap, accessLimit } from "../../middleware/index.mjs";
export const router = Router();
router.param("id", (req, res, next, value) => {
  if (req.path.startsWith("/suscripciones/")) return next();
  try {
    idSchema.parse(value);
    next();
  } catch (e) {
    next(e);
  }
});
router.post("/cuentas", accessLimit, wrap(c.register)); // limita el acceso a 30 peticiones en 15 minutos
router.post("/acceso", accessLimit, wrap(c.login));
router.delete("/acceso/actual", auth, wrap(c.logout));
router.get("/mi/perfil", auth, wrap(c.me));
router.patch("/mi/perfil", auth, wrap(c.update));
router.post(
  "/mi/perfil/:tipo",
  auth,
  multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_IMAGE_BYTES, files: 1 },
  }).single("imagen"),
  wrap(c.image),
);
router.get("/perfiles", wrap(c.search));
router.get("/perfiles/:usuario", wrap(c.profile));
