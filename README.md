<h1 align="center">NoVibeJustCode</h1>

<p align="center">Plataforma educativa para aprender programación, practicar en el navegador y construir proyectos en comunidad.</p>

<p align="center">
  <img src="https://img.shields.io/badge/Angular-DD0031?logo=angular&logoColor=white&style=plastic" alt="Angular" />
  <img src="https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=white&style=plastic" alt="JavaScript" />
  <img src="https://img.shields.io/badge/Node.js-339933?logo=nodedotjs&logoColor=white&style=plastic" alt="Node.js" />
  <img src="https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white&style=plastic" alt="TypeScript" />
  <img src="https://img.shields.io/badge/MySQL-4479A1?logo=mysql&logoColor=white&style=plastic" alt="MySQL" />
  <img src="https://img.shields.io/badge/Express-404D59?logo=express&logoColor=white&style=plastic" alt="Express" />
  <img src="https://img.shields.io/badge/Railway-0B0D0E?logo=railway&logoColor=white&style=plastic" alt="Railway" />
  <img src="https://img.shields.io/badge/Socket.IO-010101?logo=socketdotio&logoColor=white&style=plastic" alt="Socket.IO" />
</p>

<br />

<h2 align="center">Overview</h2>

<p align="center">NoVibeJustCode reúne cursos de Python, JavaScript, HTML y CSS, TypeScript y Node.js. Cada ruta combina lecciones y ejercicios con un proyecto final, de modo que el estudiante pueda pasar de leer un concepto a aplicarlo en el editor.</p>

<p align="center">El proyecto también incluye perfiles, amistades y mensajería. Este repositorio funciona como portafolio: muestra el producto y su arquitectura sin publicar el código fuente.</p>

<br />

<h2 align="center">Features</h2>

- **Cursos y progreso:** lecciones, ejercicios evaluados e insignias por avance.
- **Editor en el navegador:** escribe código, revisa los resultados y descarga los archivos de tus proyectos.
- **Comunidad:** perfiles, amistades y mensajes en tiempo real.
- **Acceso gratuito y Pro:** contenido con acceso diferenciado y suscripciones por PayPal.

<br />

<h2 align="center">Tech Stack</h2>

<div align="center">

| Capa | Tecnología | Propósito |
|---|---|---|
| Interfaz | Angular, TypeScript, HTML y CSS | Cursos, editor, perfiles y comunidad |
| API | Node.js, Express y JavaScript | Cuentas, progreso, proyectos y suscripciones |
| Datos | MySQL | Persistencia de usuarios, avances y mensajes |
| Tiempo real | Socket.IO | Envío y recepción de mensajes |
| Editor y evaluación | Monaco Editor, QuickJS y OnlineCompiler.io | Edición en el navegador y evaluación de ejercicios |
| Integraciones | PayPal y almacenamiento compatible con S3 | Suscripciones y persistencia de fotos de perfil |
| Producción | Railway | Alojamiento de la aplicación, base de datos y almacenamiento |

</div>

<br />

<h2 align="center">Architecture</h2>

La interfaz Angular usa servicios para comunicarse con la API Express. Las rutas y controladores del servidor reciben las solicitudes, los servicios aplican las reglas de cada área y los repositorios consultan MySQL. Socket.IO mantiene el chat actualizado. En producción, Express también sirve la interfaz compilada.

<h2 align="center">Project Structure</h2>

Este repositorio público contiene la ficha del proyecto. El árbol resume los directorios del repositorio privado, donde viven la interfaz, el servidor y la base de datos.

```text
NoVibeJustCode/
├── frontend/
│   └── src/
│       └── app/
│           ├── components/
│           ├── guards/
│           ├── services/
│           └── shared/
├── backend/
│   └── src/
│       ├── adapters/
│       ├── config/
│       ├── evaluation/
│       ├── middleware/
│       ├── modules/
│       └── storage/
└── database/
    ├── curriculum.json
    └── schema.sql
```

<br />

<h2 align="center">Learnings</h2>

- Integré una interfaz en Angular con una API Express y mensajería en tiempo real.
- Separé las responsabilidades de cuentas, aprendizaje, comunidad, proyectos y suscripciones para que cada área tuviera sus propias reglas.
- Diferencié el acceso al contenido en la interfaz y en el servidor, y conecté el despliegue de Railway con MySQL y almacenamiento de imágenes.

<br />

<h2 align="center">Screenshot</h2>

<p align="center">
  <img width="960" alt="Página principal de NoVibeJustCode" src="assets/homepage.jpg" />
</p>
