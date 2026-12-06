import { HttpInterceptorFn } from "@angular/common/http";

// Incluye las cookies en las peticiones y añade la cabecera que comprueba el backend para las operaciones que cambian datos.
export const apiInterceptor: HttpInterceptorFn = (request, next) =>
  next(
    request.clone({
      withCredentials: true,
      setHeaders: { "X-Requested-With": "NoVibeJustCode" },
    }),
  );
