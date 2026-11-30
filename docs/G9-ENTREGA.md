# G9 — Interfaz original y adaptación a escritorio

Constructor: ChatGPT/Codex. Rama: `microservicios`. Sin commit ni push.

Se ejecutó `git revert --no-commit c7d4c8f` sin conflictos. Se conservaron las eliminaciones de `loginMockUser` y `getMesasMock` restaurando únicamente esos dos servicios desde HEAD; no se modificaron endpoints, HTTP ni contratos del backend.

## Diseño

Los colores, fuentes y estilos de la versión anterior al rediseño provienen de la reversión. Todos los nuevos estilos están dentro de `@media (min-width: 992px)`; no se añadieron reglas visuales para móvil ni tablet.

- `src/theme/desktop.scss`, importado por `src/global.scss`: área desplazable centrada de hasta 1248 px, incluyendo márgenes y padding (contenido cercano a 1200 px), formularios y consultas hasta 800 px, grillas de listas de dos columnas, textos y tablas que admiten ajuste, búsqueda y segmentos con ancho limitado, tabs y menú de escritorio.
- Login: tarjeta hasta 460 px y eliminación de alturas fijas solo en escritorio para que no recorte acciones.
- Admin: navegación de tres columnas y resumen de cuatro; listas de productos, categorías, clientes, usuarios, estados, comidas, tipos y tiqueteras de dos columnas. Operaciones: dos columnas de servicios, tres de infraestructura, columnas de detalle que pueden encogerse sin desbordar.
- Cajero: métricas originales de dos columnas; listas de órdenes y desglose de clientes de dos columnas.
- Mesero: se conservan grillas originales de mesas y dashboard; clientes de Crear Orden, pedidos y desglose de clientes de dos columnas.
- Cliente: acciones de dos columnas y tiqueteras de tres; historial y detalle conservan sus límites de ancho originales.

## Bugs corregidos (respecto a la interfaz original)

| Archivo (bajo `src/app/`) | Causa y corrección |
| --- | --- |
| `app.component.html` | El menú carecía de `contentId`; ahora apunta al outlet `main-content`. |
| `admin/admin-dashboard/admin-dashboard.component.html`, `.scss` | En escritorio se ocultaba el acceso al menú y faltaba acceso visible a Operaciones/Usuarios; se agrega `ion-menu-button` solo para escritorio. Una regla `display: block !important` anulaba el grid de navegación; ahora usa grid. |
| `app.component.ts`, `mesero/orden/orden.page.ts` | Faltaban registros SVG de iconos usados por pantallas con carga diferida; se registran explícitamente. Crear Orden sobrescribía `restaurant-outline` y `cafe-outline` con cadenas de nombre en lugar de SVG; ahora usa los SVG importados. |
| `mesero/mesas/mesas.page.html` | `ngClass` recibía el objeto Estado, aplicando claves del objeto en vez del nombre de estado; ahora recibe `estado.nombre` normalizado. Se elimina un atributo `role` duplicado. |
| `cajero/lista-ordenes/lista-ordenes.page.{ts,html}`, `cajero/ordenes/ordenes.component.{ts,html}`, `mesero/pedidos-activos/pedidos-activos.component.{ts,html}` | Las cargas fallidas se mostraban como lista vacía o conservaban datos anteriores sin aviso. Ahora muestran `apiErrorMessage`, permiten reintentar y no muestran datos como vigentes ante el error. Los pedidos abiertos aceptan mayúsculas/espacios. |
| `mesero/orden/orden.page.{ts,html}` | El loader no esperaba a productos y su fallo no lo finalizaba de forma explícita. Ahora espera productos/mesa/estado, bloquea enviar mientras hay carga/error y permite reintentar. Los errores de carga pasan por `apiErrorMessage`; la búsqueda de disponible agrega `trim()` sin sembrar ni inventar estados. |
| `mesero/orden/orden.page.ts` | Al volver a una página conservada por Ionic tras crear una orden, `submitting` seguía activo y quedaban clientes de la orden previa; se restablecen tras la respuesta exitosa. Los fallos al obtener nombres de comidas/adicionales producían rechazos sin capturar y selección parcialmente modificada; ahora se captura el error y solo se aplica la selección cuando se completa su resumen. |
| `mesero/orden/comida-seleccion-modal/comida-seleccion-modal.component.{ts,html}` | Los observables de carga no tenían manejador de error y dejaban `loading=true`; ahora cargan los mismos tres recursos con `forkJoin`, muestran `apiErrorMessage` y permiten reintentar. El cambio de tipo no llamaba a `onSegmentChange`, conservando sopa/bandeja ocultas; se conecta el evento y se excluye del resultado la comida ajena al tipo. Guardar exige completar la selección y finalizar la carga. |
| `mesero/orden/cliente-busqueda.modal.ts` | Los errores de búsqueda ocultaban la causa de conexión/permisos/rate limit; ahora usan `apiErrorMessage`. |
| `admin/productos/admin-productos.component.html` | La condición del contenedor exigía productos y hacía inalcanzable su mensaje de catálogo vacío; se permite mostrarlo. |
| `admin/usuarios/admin-usuarios.component.html` | Volver dependía solo del historial y no ofrecía salida en entrada directa; se agrega `defaultHref="/admin"`. |

## Verificación y entrega

- Reversión sin conflictos y comparación de cambios adicionales contra `c7d4c8f^` revisadas mediante git.
- Se revisaron rutas y llamadas afectadas por lectura de código; no se agregaron rutas de backend ni simulaciones.
- `ng build`, `ng lint` y tests: **no verificado**, no ejecutados por instrucción del coordinador.
- Comparación visual móvil contra el original, capturas por rol a 1366 px, ausencia de scroll horizontal y errores de consola: **no verificado**. Requieren validación del orquestador en navegador; no se afirma aceptación >9,5.
- La reversión permanece en el índice y los ajustes adicionales en el árbol de trabajo; revisar ambos (`git diff HEAD`) antes de preparar el commit.
- Solo se editaron archivos de `tiquetera-app/`; no se modificó la bitácora de la raíz ni el backend.
