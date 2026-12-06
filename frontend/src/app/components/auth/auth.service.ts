import { inject, Injectable, signal } from "@angular/core";
import { Router } from "@angular/router";
import { ApiService } from "../../services/api.service";

@Injectable({ providedIn: "root" })
export class AuthService {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);

  readonly user = signal<any>(null);
  readonly ready: Promise<void>;

  constructor() {
    this.ready = this.refresh();
  }

  // Pide /mi/perfil con la cookie del navegador. Guarda el usuario devuelto; una petición fallida deja la sesión visible como cerrada.
  async refresh(): Promise<void> {
    try {
      this.user.set(await this.api.get("/mi/perfil"));
    } catch {
      this.user.set(null);
    }
  }

  // Envía el formulario a /cuentas para registrarse o a /acceso para entrar; la respuesta actualiza el usuario en la interfaz.
  async login(body: any, register = false) {
    const user = await this.api.post(register ? "/cuentas" : "/acceso", body);
    this.user.set(user);
    return user;
  }

  // Solicita invalidar la sesión y, llegue o no la respuesta, limpia el usuario del navegador y vuelve al inicio.
  async logout(): Promise<void> {
    try {
      await this.api.delete("/acceso/actual");
    } finally {
      this.user.set(null);
      await this.router.navigateByUrl("/");
    }
  }
}
