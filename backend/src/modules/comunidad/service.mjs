import { communityRepo as repo } from "./repository.mjs";
import { accountRepo } from "../cuentas/repository.mjs";
import { assert, friendshipAction } from "../../domain.mjs";
import { tx } from "../../config/db.js";
export const community = {
  list: (user) => repo.list(user.id_usuario),
  // No deja enviarte una solicitud a ti mismo ni mandarla a una cuenta que no existe. También revisa que no
  // haya ya una solicitud, amistad o bloqueo.
  async request(user, target) {
    assert(
      Number.isSafeInteger(target) && target > 0,
      422,
      "Usuario inválido.",
    );
    assert(target !== user.id_usuario, 422, "No puedes agregarte a ti mismo.");
    assert(await accountRepo.byId(target), 404, "Usuario no encontrado.");
    return tx(async (cx) => {
      const row = await repo.pair(user.id_usuario, target, cx);
      assert(
        !row || !["pendiente", "aceptada", "bloqueada"].includes(row.estado),
        409,
        "Ya existe una relación pendiente, aceptada o bloqueada.",
      );
      return repo.request(user.id_usuario, target, cx);
    });
  },
  // Si dos personas cambian la misma amistad al mismo tiempo, atiende un cambio antes de permitir el otro.
  async action(user, id, action) {
    return tx(async (cx) => {
      const row = await repo.byId(id, cx, true),
        change = friendshipAction(row, user.id_usuario, action);
      await repo.update(id, change, cx);
      return { ...row, ...change };
    });
  },
  // Solo deja abrir la conversación si eres una de las dos personas de la amistad y ya se aceptó la
  // solicitud.
  async allowed(user, id, cx) {
    const row = await repo.byId(id, cx, Boolean(cx));
    assert(
      row && (row.id_usuario_a === user || row.id_usuario_b === user),
      404,
      "Conversación no encontrada.",
    );
    assert(
      row.estado === "aceptada",
      403,
      "El chat requiere amistad aceptada y sin bloqueo.",
    );
    return row;
  },
};
