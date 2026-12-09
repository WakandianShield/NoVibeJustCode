import { inject, Injectable, signal } from "@angular/core";
import { Router } from "@angular/router";
import { ApiService } from "../../services/api.service";

@Injectable({ providedIn: "root" })
export class AuthService {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);

  readonly user = signal<any>(null); //Estado del usuario logeado, 
  readonly ready: Promise<void>;

  constructor() {
    //Al cargar la app, consulta /api/mi/perfil para ver si ya hay una cookie válida
    this.ready = this.refresh();
  }

  // Le pregunta al servidor quién tiene la sesión abierta. Si la consulta falla, la pantalla se comporta como si no hubieras entrado.
  async refresh(): Promise<void> {
    try {
      this.user.set(await this.api.get("/mi/perfil"));
    } catch {
      this.user.set(null);
    }
  }

  // Manda los datos al lugar indicado según elegiste registrarte o entrar. Si funciona, la pantalla muestra tu cuenta.
  async login(body: any, register = false) {
    const user = await this.api.post(register ? "/cuentas" : "/acceso", body);
    this.user.set(user);
    return user;
  }

  // Pide al servidor cerrar la sesión. Aunque no llegue respuesta, deja de mostrar tu cuenta y vuelve al inicio.
  async logout(): Promise<void> {
    try {
      await this.api.delete("/acceso/actual");
    } finally {
      this.user.set(null);
      await this.router.navigateByUrl("/");
    }
  }
}
