import { inject } from "@angular/core";
import { CanActivateFn, Router } from "@angular/router";
import { AuthService } from "../components/auth/auth.service";

// Espera a saber si tienes sesión. Si no, te lleva a Acceso y recuerda a qué pantalla querías entrar.
export const sessionGuard: CanActivateFn = async (_, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  //Esperamos la verificación inicial /api/mi/perfil
  await auth.ready;
  return auth.user() //Si hay usuario en el signal lo dejamos pasar, si no, lo mandamos a acceso
    ? true
    : router.createUrlTree(["/acceso"], {
        queryParams: { volver: state.url },
      });
};
