import { communityRepo as repo } from "./repository.mjs";
import { accountRepo } from "../cuentas/repository.mjs";
import { assert, friendshipAction } from "../../domain.mjs";
import { tx } from "../../config/db.js";
export const community = {
  list: (user) => repo.list(user.id_usuario),
  // Rechaza solicitudes hacia uno mismo o una cuenta inexistente. En la transacción comprueba que la pareja no esté pendiente, aceptada o bloqueada.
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
  // Bloquea temporalmente la fila de amistad para comprobar y guardar el cambio de estado sin pisar otra operación simultánea.
  async action(user, id, action) {
    return tx(async (cx) => {
      const row = await repo.byId(id, cx, true),
        change = friendshipAction(row, user.id_usuario, action);
      await repo.update(id, change, cx);
      return { ...row, ...change };
    });
  },
  // Busca la amistad por ID. Si el usuario no es participante, devuelve 404; si participa pero la amistad no está aceptada, devuelve 403.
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
