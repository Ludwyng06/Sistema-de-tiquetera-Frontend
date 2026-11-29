# Tiquetera — Frontend

Aplicación Ionic 8 y Angular 19 para administrar tiqueteras, mesas, pedidos y pagos desde interfaces por rol. Usa TypeScript, Capacitor 7 y almacenamiento Ionic. Consume la API NestJS publicada en el repositorio backend.

## Requisitos e instalación

Node.js 22, npm y la API backend en ejecución. Chrome para las pruebas Karma y las dependencias de sistema de Cypress para E2E.

Desde la raíz de este repositorio:

```sh
npm ci
npm start
```

La aplicación se sirve en `http://localhost:4200`. `start` usa `proxy.conf.json`, que dirige `/api` a `http://localhost:3000`. Los archivos `src/environments/environment.ts` y `environment.prod.ts` usan `/api` por defecto; puedes definir `globalThis.TIQUETERA_API_URL` antes de cargar la aplicación. En producción, configura el proxy `/api` del servidor o esa URL de ejecución. Este frontend no tiene `.env.example` ni carga automática de `.env`. No pongas secretos en el cliente.

## Scripts y pruebas

| Comando | Uso |
| --- | --- |
| `npm start` | Servidor de desarrollo con proxy |
| `npm run build` | Compilar a `www/` |
| `npm run watch` | Compilar en modo desarrollo y observar cambios |
| `npm run lint` | Revisar código Angular |
| `npm test` | Pruebas unitarias Karma/Jasmine; requiere navegador |
| `npm run test:e2e` | Abrir Cypress |
| `npm run test:e2e:headless` | Ejecutar todos los E2E Cypress |
| `npm run test:e2e:auth` / `test:e2e:mesero` / `test:e2e:cajero` / `test:e2e:flujos` | Ejecutar un grupo (anteponer `npm run` a cada nombre) |

Para E2E, inicia frontend y backend, prepara la BD y los usuarios de prueba, y ejecuta Cypress en otra terminal. `cypress.config.ts` apunta a `http://localhost:4200` y a `http://localhost:3000/api`. Puedes sobrescribirlos con `CYPRESS_BASE_URL` y `CYPRESS_apiUrl`. Evita ejecutar los flujos sobre producción.

Copia `cypress.env.example.json` a `cypress.env.json` (PowerShell: `Copy-Item cypress.env.example.json cypress.env.json`) y reemplaza los placeholders con usuarios existentes de la BD de pruebas. Cypress carga ese archivo automáticamente; está excluido de Git. Configura `ADMIN_USERNAME`/`ADMIN_PASSWORD`, `CAJERO_USERNAME`/`CAJERO_PASSWORD`, `MESERO_USERNAME`/`MESERO_PASSWORD` y `CLIENTE_USERNAME`/`CLIENTE_PASSWORD`. `INVALID_USERNAME` y `INVALID_PASSWORD` deben ser credenciales rechazadas por la API; `NEW_USER_PASSWORD` se usa al crear un usuario durante las pruebas de usabilidad. En CI, proporciona esos valores mediante variables `CYPRESS_ADMIN_USERNAME`, `CYPRESS_ADMIN_PASSWORD`, etc., desde secretos del entorno de pruebas.

El único comando de autenticación es `cy.login(role, credentials?)`: recibe `admin`, `cajero`, `mesero` o `cliente` y lee las variables del rol cuando no recibe `{ username, password }`. Los atajos `cy.loginAsAdmin()`, `cy.loginAsCajero()`, `cy.loginAsMesero()` y `cy.loginAsCliente()` usan ese mismo comando. Las contraseñas se ocultan en el registro de `.type()`.

La CI ejecuta lint, unitarias y build en este repositorio y guarda `www/`. La ejecución manual del workflow permite E2E contra URLs de un entorno de prueba ya preparado. Las pruebas de carga k6 y las E2E de la API están en el backend.

## Estructura y documentación

- `src/`: aplicación, recursos y entornos Angular.
- `cypress/e2e/` y `cypress/support/`: escenarios E2E y comandos de soporte.
- `cypress.config.ts`: configuración de Cypress.
- `docs/`: [plan de construcción del frontend](docs/construccion_app.md).
- `www/`: salida del build.

## Panel de operaciones de microservicios

Con el gateway disponible en `http://localhost:3000/api`, inicia la app con `npm start`, inicia sesión con un usuario admin y abre `http://localhost:4200/admin/operaciones`. El panel consulta topología e invariantes y recibe eventos SSE del gateway; el usuario debe estar autorizado como admin. El stack, la carga/caos y los límites de la demo están documentados en el [README del backend](../backend/README.md) y en su [guion de sustentación](../backend/docs/microservicios/GUION-SUSTENTACION.md).

La documentación compartida de API, despliegue, infraestructura y negocio está en [el repositorio backend](https://github.com/Ludwyng06/Sistema-de-tiquetera-Backend/tree/main/docs). El servidor Nginx debe publicar el contenido de `www/` y permitir navegación SPA.

Instalación, build y pruebas tras esta reubicación: **no verificado**. La dependencia Cypress requiere sincronizar el lockfile antes de instalar con `npm ci`.
