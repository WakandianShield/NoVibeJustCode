import { inject } from "@angular/core";
import { CanActivateFn, Router } from "@angular/router";
import { AuthService } from "../components/auth/auth.service";

// Espera la consulta de /mi/perfil antes de decidir si hay sesión. Si no la hay, añade la URL pedida al parámetro volver de /acceso.
export const sessionGuard: CanActivateFn = async (_, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  await auth.ready;
  return auth.user()
    ? true
    : router.createUrlTree(["/acceso"], {
        queryParams: { volver: state.url },
      });
};
