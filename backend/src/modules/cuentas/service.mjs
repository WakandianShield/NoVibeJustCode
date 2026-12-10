import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { randomUUID } from "node:crypto";
import { imageStore, normalizeProfileImage } from "../../storage/profile-images.mjs";
import { accountRepo as repo } from "./repository.mjs";
import { subscriptionsRepo } from "../suscripciones/repository.mjs";
import {
  registerSchema,
  credentials,
  profileSchema,
  assert,
} from "../../domain.mjs";
import { config } from "../../config/index.js";
// Envía los datos que otros pueden ver en el perfil. No comparte el correo ni los datos que sirven para entrar a la cuenta.
export function publicAccount(u) {
  return {
    id_usuario: u.id_usuario,
    nombre: u.nombre,
    nombre_usuario: u.nombre_usuario,
    descripcion: u.descripcion,
    foto_url: u.foto_url,
    banner_url: u.banner_url,
  };
}
export const accounts = {
  // Intenta quitar la foto nueva si no pudo guardarla en el perfil. Si se guardó bien, intenta borrar la anterior.
  async image(user, type, file) {
    const bytes = await normalizeProfileImage(type, file);
    const banner = type === "banner";
    const url = await imageStore.save(bytes);
    const old = banner ? user.banner_url : user.foto_url;
    let updated;
    try { updated = await repo.image(user.id_usuario, banner ? "banner" : "foto", url); }
    catch (error) { await imageStore.remove(url).catch(() => {}); throw error; }
    if (old) await imageStore.remove(old).catch(() => console.error("No se pudo limpiar una imagen reemplazada."));
    return this.me(updated);
  },
  // Al entrar, crea un pase que mantiene la sesión abierta hasta 24 horas. También indica qué correo mostrar y si la cuenta tiene Pro.
  async session(user) {
    const jti = randomUUID(),//Único ID de la sesión
      expires = new Date(Date.now() + 24 * 3600000);
    await repo.token(user.id_usuario, jti, expires); //Guarda el id de la sesión y la expiración en la DB
    const token = jwt.sign( //Firma el JWT con HS256 con JWT_Secret del servidor
      { sub: String(user.id_usuario), jti },
      config.secret,
      { expiresIn: "24h", issuer: "NoVibeJustCode", audience: "nvjc-web" },
    );
    return {
      token,
      usuario: {
        ...publicAccount(user),
        correo: user.correo,
        //Calcula si el usuario tiene suscripción Pro activa
        pro: Boolean(await subscriptionsRepo.active(user.id_usuario)),
      },
    };
  },
  async register(body) {
    const b = registerSchema.parse(body); //Valida el nombre, usuario, correo y clave con zod
    const hash = await bcrypt.hash(b.contrasena, 12);
    return this.session(await repo.create({ ...b, hash })); //Se llama a session /crea usuario
  },
  // Busca la cuenta por correo y solo inicia sesión si la contraseña es correcta.
  async login(body) {
    const b = credentials.parse(body),//Valida el nombre, usuario, correo y clave con zod
      user = await repo.byEmail(b.correo);//Busca el usuario y contraseña en la DB
    assert(//Compara la contraseña ingresada con el hash guardado en la DB
      user && (await bcrypt.compare(b.contrasena, user.resumen_contrasena)),
      401,
      "Correo o contraseña incorrectos.",
    );
    return this.session(user);//Se llama a session
  },
  // Aunque el pase sea auténtico, no lo acepta si ya venció o si un inicio de sesión más reciente lo reemplazó.
  async authenticate(token) {
    assert(token, 401, "Inicia sesión para continuar.");
    let data;
    try {
      data = jwt.verify(token, config.secret, {//Verificamos la firma y expiración del JWT
        issuer: "NoVibeJustCode",
        audience: "nvjc-web",
        algorithms: ["HS256"],
      });
    } catch {
      assert(false, 401, "La sesión venció.");
    }
    //Comprobamos si el jti del JWT sigue siendo el token activo y no expirado
    const user = await repo.byId(Number(data.sub));
    assert(
      user &&
        user.identificador_token_activo === data.jti &&
        new Date(user.token_expira_en + "Z").getTime() > Date.now(),
      401,
      "La sesión ya no está activa.",
    );
    return user;
  },
  async me(user) {
    return {
      ...publicAccount(user),
      correo: user.correo,
      pro: Boolean(await subscriptionsRepo.active(user.id_usuario)),
    };
  },
  logout: (user) => repo.token(user.id_usuario, null, null),
  async update(user, body) {
    return publicAccount(
      await repo.update(user.id_usuario, profileSchema.parse(body)),
    );
  },
  search: (term) => repo.search(String(term || "").slice(0, 60)),
  async profile(username) {
    const u = await repo.profile(username);
    assert(u, 404, "Perfil no encontrado.");
    return {
      ...u,
      insignias: await repo.badges(u.id_usuario),
      metas: await repo.badgeDefinitions(),
    };
  },
};
