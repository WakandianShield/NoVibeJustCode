import { HttpInterceptorFn } from "@angular/common/http";

// Manda el comprobante de que iniciaste sesión y agrega la marca que el servidor espera cuando quieres cambiar datos.
export const apiInterceptor: HttpInterceptorFn = (request, next) =>
  next(
    request.clone({
      withCredentials: true, //Permite que el navegador guarde y envíe la cookie
      setHeaders: { "X-Requested-With": "NoVibeJustCode" }, //Marca que pide el back
    }),
  );
