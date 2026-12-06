import rateLimit from "express-rate-limit";
import { accounts } from "../modules/cuentas/service.mjs";
import { config } from "../config/index.js";
import { assert } from "../domain.mjs";
export const wrap = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);
// Lee la cookie nvjc y coloca la cuenta autenticada en req.user; si no hay sesión válida, no llega al controlador.
export const auth = wrap(async (req, res, next) => {
  req.user = await accounts.authenticate(req.cookies.nvjc);
  next();
});
// En rutas públicas, una cookie ausente o vencida no bloquea la visita: la petición continúa sin req.user.
export const optionalAuth = wrap(async (req, res, next) => {
  if (req.cookies.nvjc)
    try {
      req.user = await accounts.authenticate(req.cookies.nvjc);
    } catch {}
  next();
});
// POST, PATCH y DELETE requieren X-Requested-With: NoVibeJustCode y, si se envió Origin, debe coincidir con el sitio. El webhook comprueba su firma aparte.
export function csrf(req, res, next) {
  if (
    ["GET", "HEAD", "OPTIONS"].includes(req.method) ||
    req.path === "/api/notificaciones/paypal"
  )
    return next();
  try {
    assert(
      req.get("X-Requested-With") === "NoVibeJustCode",
      403,
      "Solicitud no autorizada.",
    );
    assert(
      !req.get("Origin") || req.get("Origin") === config.origin,
      403,
      "Origen no permitido.",
    );
    next();
  } catch (e) {
    next(e);
  }
}
export const accessLimit = rateLimit({
  windowMs: 15 * 60000,
  limit: 30,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Demasiados intentos. Espera unos minutos." },
});
export const messageLimit = rateLimit({
  windowMs: 60000,
  limit: 60,
  keyGenerator: (req) => String(req.user.id_usuario),
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Límite de 60 mensajes por minuto." },
});
// Responde 422 con el detalle de campos para errores de Zod, 409 para datos duplicados y un mensaje genérico para fallos internos.
export function errors(err, req, res, next) {
  if (res.headersSent) return next(err);
  if (err.name === "ZodError")
    return res.status(422).json({
      error: "Revisa los campos indicados.",
      campos: err.issues.map((x) => ({
        campo: x.path.join("."),
        mensaje: x.message,
      })),
    });
  if (err.code === "ER_DUP_ENTRY")
    return res
      .status(409)
      .json({ error: "Ese correo, usuario o registro ya existe." });
  if (err.code === "LIMIT_FILE_SIZE")
    return res
      .status(422)
      .json({ error: "La imagen no debe superar los 10 MB." });
  res.status(err.status || 500).json({
    error: err.status
      ? err.message
      : "Ocurrió un error interno. Vuelve a intentarlo.",
  });
  if (!err.status) console.error(err.code || err.name || "Error interno");
}
