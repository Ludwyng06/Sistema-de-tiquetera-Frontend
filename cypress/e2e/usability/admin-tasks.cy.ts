/**
 * Prueba de usabilidad para el rol de Administrador
 * Escenarios basados en el plan de pruebas de usabilidad
 */

describe('Prueba de Usabilidad: Administrador', () => {
  // ID único para esta sesión
  const sessionId = `admin-${Date.now()}`;
  const userDevice = 'desktop';

  beforeEach(() => {
    // Limpiar cookies y storage antes de cada prueba
    cy.clearCookies();
    cy.clearLocalStorage();
    
    // Iniciar sesión como administrador
    cy.visit('/auth/login');
    
    // Iniciar sesión de métricas
    cy.startUsabilitySession(sessionId, 'admin', userDevice);
  });

  afterEach(() => {
    // Opcional: exportar métricas de cada test
    cy.getUsabilityReport().then(report => {
      cy.log(`Reporte de métricas: ${JSON.stringify(report)}`);
    });
  });

  it('Escenario A1: Creación y gestión de usuarios', () => {
    // Login
    cy.startUsabilityTask('A1-T1', 'Iniciar sesión como administrador');
    cy.get('input[formControlName=username]').type(Cypress.env('ADMIN_USERNAME'));
    cy.get('input[formControlName=password]').type(Cypress.env('ADMIN_PASSWORD'), { log: false });
    cy.get('button[type=submit]').click();
    
    // Verificar redirección a panel admin
    cy.url().should('include', '/admin');
    cy.endUsabilityTask(true);
    
    // Navegar a sección de usuarios
    cy.startUsabilityTask('A1-T2', 'Navegar a la sección de usuarios');
    cy.contains('Usuarios').click();
    cy.contains('Gestión de Usuarios').should('be.visible');
    cy.endUsabilityTask(true);
    
    // Crear un nuevo usuario
    cy.startUsabilityTask('A1-T3', 'Crear un nuevo usuario mesero');
    cy.contains('Nuevo Usuario').click();
    
    cy.get('input[formControlName=nombre]').type('Usuario Prueba');
    cy.get('input[formControlName=usuario]').type('usuario_prueba');
    cy.get('input[formControlName=contrasena]').type(Cypress.env('NEW_USER_PASSWORD'), { log: false });
    cy.get('select[formControlName=rol]').select('mesero');
    
    cy.contains('Guardar').click();
    
    // Verificar que se creó correctamente
    cy.contains('Usuario creado exitosamente').should('be.visible');
    cy.endUsabilityTask(true);
    
    // Editar usuario
    cy.startUsabilityTask('A1-T4', 'Editar un usuario existente');
    
    // Buscar el usuario creado
    cy.get('input[placeholder="Buscar usuario"]').type('Usuario Prueba');
    cy.get('table').contains('tr', 'Usuario Prueba').within(() => {
      cy.get('button[aria-label="Editar"]').click();
    });
    
    // Modificar datos
    cy.get('input[formControlName=nombre]').clear().type('Usuario Modificado');
    cy.get('select[formControlName=rol]').select('cajero');
    
    cy.contains('Actualizar').click();
    
    // Verificar actualización
    cy.contains('Usuario actualizado exitosamente').should('be.visible');
    cy.endUsabilityTask(true);
    
    // Desactivar usuario
    cy.startUsabilityTask('A1-T5', 'Desactivar un usuario');
    
    // Buscar el usuario modificado
    cy.get('input[placeholder="Buscar usuario"]').clear().type('Usuario Modificado');
    cy.get('table').contains('tr', 'Usuario Modificado').within(() => {
      cy.get('button[aria-label="Desactivar"]').click();
    });
    
    // Confirmar desactivación
    cy.contains('¿Está seguro de desactivar este usuario?');
    cy.contains('Confirmar').click();
    
    // Verificar desactivación
    cy.contains('Usuario desactivado exitosamente').should('be.visible');
    cy.endUsabilityTask(true);
  });

  it('Escenario A2: Gestión de tiqueteras', () => {
    // Login (ya probado en escenario anterior)
    cy.startUsabilityTask('A2-T1', 'Iniciar sesión como administrador');
    cy.get('input[formControlName=username]').type(Cypress.env('ADMIN_USERNAME'));
    cy.get('input[formControlName=password]').type(Cypress.env('ADMIN_PASSWORD'), { log: false });
    cy.get('button[type=submit]').click();
    cy.url().should('include', '/admin');
    cy.endUsabilityTask(true);
    
    // Navegar a sección de tiqueteras
    cy.startUsabilityTask('A2-T2', 'Navegar a la sección de tiqueteras');
    cy.contains('Tiqueteras').click();
    cy.contains('Gestión de Tiqueteras').should('be.visible');
    cy.endUsabilityTask(true);
    
    // Crear una nueva tiquetera
    cy.startUsabilityTask('A2-T3', 'Crear una nueva tiquetera');
    cy.contains('Nueva Tiquetera').click();
    
    // Buscar cliente
    cy.get('input[formControlName=buscarCliente]').type('Cliente Test');
    cy.get('.cliente-option').first().click();
    
    // Configurar tiquetera
    cy.get('input[formControlName=saldoInicial]').type('100');
    
    // Opcional: fecha de vencimiento
    const fechaFutura = new Date();
    fechaFutura.setMonth(fechaFutura.getMonth() + 3);
    const fechaString = fechaFutura.toISOString().split('T')[0];
    cy.get('input[formControlName=fechaVencimiento]').type(fechaString);
    
    cy.contains('Guardar').click();
    
    // Verificar creación
    cy.contains('Tiquetera creada exitosamente').should('be.visible');
    cy.endUsabilityTask(true);
    
    // Recargar saldo de tiquetera
    cy.startUsabilityTask('A2-T4', 'Recargar saldo de una tiquetera');
    
    // Buscar la tiquetera del cliente
    cy.get('input[placeholder="Buscar cliente"]').type('Cliente Test');
    cy.get('.tiquetera-card').first().click();
    
    // Iniciar recarga
    cy.contains('Recargar Saldo').click();
    
    // Completar formulario
    cy.get('input[formControlName=monto]').type('50');
    cy.get('textarea[formControlName=observacion]').type('Recarga promocional');
    
    cy.contains('Confirmar').click();
    
    // Verificar recarga
    cy.contains('Recarga exitosa').should('be.visible');
    cy.endUsabilityTask(true);
    
    // Consultar historial de tiquetera
    cy.startUsabilityTask('A2-T5', 'Consultar historial de tiquetera');
    
    // Ya estamos en la vista de detalle, solo buscar el historial
    cy.contains('Historial de Movimientos').click();
    
    // Verificar que se muestra el historial
    cy.get('.movimientos-list').should('exist');
    cy.get('.movimiento-item').should('have.length.at.least', 1);
    
    // Verificar que la recarga aparece en el historial
    cy.contains('Recarga promocional').should('be.visible');
    cy.endUsabilityTask(true);
  });

  it('Escenario A3: Generación de reportes', () => {
    // Login (ya probado en escenarios anteriores)
    cy.startUsabilityTask('A3-T1', 'Iniciar sesión como administrador');
    cy.get('input[formControlName=username]').type(Cypress.env('ADMIN_USERNAME'));
    cy.get('input[formControlName=password]').type(Cypress.env('ADMIN_PASSWORD'), { log: false });
    cy.get('button[type=submit]').click();
    cy.url().should('include', '/admin');
    cy.endUsabilityTask(true);
    
    // Navegar a sección de reportes
    cy.startUsabilityTask('A3-T2', 'Navegar a la sección de reportes');
    cy.contains('Reportes').click();
    cy.contains('Generación de Reportes').should('be.visible');
    cy.endUsabilityTask(true);
    
    // Generar reporte de ventas del día
    cy.startUsabilityTask('A3-T3', 'Generar reporte de ventas del día');
    
    // Seleccionar tipo de reporte
    cy.get('select[formControlName=tipoReporte]').select('ventas');
    
    // Configurar fecha (hoy)
    const fechaHoy = new Date().toISOString().split('T')[0];
    cy.get('input[formControlName=fechaInicio]').type(fechaHoy);
    cy.get('input[formControlName=fechaFin]').type(fechaHoy);
    
    // Generar reporte
    cy.contains('Generar Reporte').click();
    
    // Verificar generación
    cy.contains('Reporte generado').should('be.visible');
    cy.get('.reporte-container').should('exist');
    cy.endUsabilityTask(true);
    
    // Filtrar reporte por método de pago
    cy.startUsabilityTask('A3-T4', 'Filtrar reporte por método de pago');
    
    // Aplicar filtro
    cy.get('select[formControlName=filtroMetodoPago]').select('tiquetera');
    cy.contains('Aplicar Filtro').click();
    
    // Verificar filtrado
    cy.contains('Mostrando resultados filtrados').should('be.visible');
    cy.endUsabilityTask(true);
    
    // Exportar reporte a PDF
    cy.startUsabilityTask('A3-T5', 'Exportar reporte a PDF');
    
    // Iniciar exportación
    cy.contains('Exportar a PDF').click();
    
    // Verificar inicio de descarga (no podemos verificar el archivo descargado)
    cy.contains('Descargando reporte').should('be.visible');
    cy.endUsabilityTask(true);
  });

  // Al finalizar todas las pruebas, terminar la sesión y generar reporte final
  after(() => {
    cy.endUsabilitySession(85); // Valor de satisfacción hipotético
    
    // Generar y mostrar reporte completo
    cy.getUsabilityReport().then(report => {
      cy.log(`Reporte Final: ${JSON.stringify(report)}`);
      
      // Aquí se podría enviar el reporte a un servidor o guardarlo
    });
  });
});