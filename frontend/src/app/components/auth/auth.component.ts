import { Component, inject } from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { ActivatedRoute, Router, RouterLink } from "@angular/router";
import { AuthService } from "./auth.service";
import { Page } from "../../shared/page-state";
const common = [CommonModule, FormsModule, RouterLink];

@Component({
  standalone: true,
  imports: common,
  templateUrl: "./auth.component.html",
  styleUrl: "./auth.component.css",
})
export class AuthComponent extends Page {
  route = inject(ActivatedRoute);
  auth = inject(AuthService);
  router = inject(Router);
  //Detecta si la ruta es /registro o /acceso 
  register = this.route.snapshot.data["register"] === true;
  visible = false; //Mostrar o ocultar la contraseña
  form = { nombre: "", nombre_usuario: "", correo: "", contrasena: "" };
  // Después de iniciar sesión, vuelve a la pantalla que intentabas abrir. Si no hay una pantalla válida,
  // abre Cursos.
  async submit() {
    //this.task() viene de la clase Page, para capturar errores automáticamente
    await this.task(async () => {
      await this.auth.login(this.form, this.register);
      // Si venía de una ruta protegida, regresa ahí; sino, va a /cursos
      const back = this.route.snapshot.queryParamMap.get("volver");
      await this.router.navigateByUrl(
        back?.startsWith("/") && !back.startsWith("//") ? back : "/cursos",
      );
    });
  }
}
