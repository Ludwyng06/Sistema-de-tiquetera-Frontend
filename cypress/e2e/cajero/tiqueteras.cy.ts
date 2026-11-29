describe('Gestión de Tiqueteras', () => {
  beforeEach(() => {
    // Login como cajero antes de cada prueba
    cy.loginAsCajero();
    
    // Navegar a la sección de tiqueteras
    cy.visit('/cajero/tiqueteras');
  });

  it('Debería mostrar la lista de tiqueteras', () => {
    // Verificar que se muestra la lista de tiqueteras
    cy.get('.tiqueteras-list').should('exist');
    cy.get('.tiquetera-card').should('have.length.at.least', 1);
  });

  it('Debería permitir filtrar tiqueteras por cliente', () => {
    // Usar el buscador para filtrar
    cy.get('input[formControlName=buscarCliente]').type('Cliente Test');
    cy.get('button.buscar-btn').click();
    
    // Verificar resultados filtrados
    cy.get('.tiquetera-card').should('exist');
    cy.contains('Cliente Test').should('be.visible');
  });

  it('Debería mostrar detalles de una tiquetera', () => {
    // Seleccionar la primera tiquetera
    cy.get('.tiquetera-card').first().click();
    
    // Verificar que se muestra el detalle
    cy.get('.tiquetera-detalle').should('be.visible');
    cy.contains('Información de la Tiquetera').should('exist');
    cy.contains('Historial de Movimientos').should('exist');
  });

  it('Debería permitir recargar saldo de una tiquetera', () => {
    // Seleccionar la primera tiquetera
    cy.get('.tiquetera-card').first().click();
    
    // Iniciar proceso de recarga
    cy.contains('Recargar Saldo').click();
    
    // Completar formulario de recarga
    cy.get('input[formControlName=monto]').type('50');
    cy.get('textarea[formControlName=descripcion]').type('Recarga de prueba');
    cy.contains('Confirmar Recarga').click();
    
    // Verificar recarga exitosa
    cy.contains('Recarga exitosa').should('be.visible');
    cy.get('.saldo-actual').should('contain', '50');
  });

  it('Debería permitir crear una nueva tiquetera', () => {
    // Iniciar creación de tiquetera
    cy.contains('Nueva Tiquetera').click();
    
    // Seleccionar cliente existente
    cy.get('input[formControlName=buscarCliente]').type('Cliente');
    cy.get('.clientes-resultados .cliente-option').first().click();
    
    // Completar formulario
    cy.get('input[formControlName=saldoInicial]').type('100');
    
    // Establecer fecha de vencimiento (opcional)
    cy.get('input[formControlName=fechaVencimiento]').type('2023-12-31');
    
    // Guardar tiquetera
    cy.contains('Guardar').click();
    
    // Verificar creación exitosa
    cy.contains('Tiquetera creada exitosamente').should('be.visible');
    cy.get('.tiquetera-card').should('contain', '100');
  });

  it('Debería mostrar historial de movimientos', () => {
    // Seleccionar la primera tiquetera
    cy.get('.tiquetera-card').first().click();
    
    // Ver historial
    cy.contains('Historial de Movimientos').click();
    
    // Verificar historial
    cy.get('.movimientos-list').should('exist');
    cy.get('.movimiento-item').should('have.length.at.least', 1);
    
    // Verificar información del movimiento
    cy.get('.movimiento-item').first().within(() => {
      cy.get('.tipo-movimiento').should('exist');
      cy.get('.monto-movimiento').should('exist');
      cy.get('.fecha-movimiento').should('exist');
    });
  });
}); 