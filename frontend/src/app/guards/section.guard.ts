import { inject } from "@angular/core";
import { CanActivateFn, Router } from "@angular/router";
import { AuthService } from "../components/auth/auth.service";
import { LessonService } from "../components/lesson/lesson.service";

// Si no has iniciado sesión, te lleva a Acceso. Si ya entraste pero no puedes abrir la sección, vuelves a
// Cursos con un aviso.
export const sectionGuard: CanActivateFn = async (route) => {
  const auth = inject(AuthService);
  const lesson = inject(LessonService);
  const router = inject(Router);

  await auth.ready;
  if (!auth.user()) {
    return router.createUrlTree(["/acceso"]);
  }

  try {
    //Consultamos si cumple con requsitos de plan, si responde 200 los cumple
    await lesson.getSection(route.paramMap.get("id")!); //Si no puede abrir la sección lo mandamos a /cursos
    return true;
  } catch (error: any) {
    // Si responde 403, redirige a /cursos
    return router.createUrlTree(["/cursos"], {
      queryParams: {
        aviso: error.error?.error || "Revisa tu acceso.",
      },
    });
  }
};
