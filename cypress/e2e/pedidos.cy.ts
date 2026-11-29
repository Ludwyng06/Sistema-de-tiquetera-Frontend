describe('Flujo de Pedidos', () => {
  beforeEach(() => {
    cy.login('mesero');
  });

  it('Debería crear un nuevo pedido exitosamente', () => {
    // Navegar a la página de mesas
    cy.visit('/mesero/mesas');
    
    // Seleccionar una mesa
    cy.get('[data-cy=mesa-1]').click();
    
    // Verificar que estamos en la página de pedidos
    cy.url().should('include', '/mesero/pedidos');
    
    // Agregar productos al pedido
    cy.get('[data-cy=categoria-select]').click();
    cy.get('mat-option').contains('Bebidas').click();
    
    cy.get('[data-cy=producto-1]').within(() => {
      cy.get('[data-cy=cantidad-input]').type('2');
      cy.get('[data-cy=agregar-button]').click();
    });
    
    cy.get('[data-cy=producto-2]').within(() => {
      cy.get('[data-cy=cantidad-input]').type('1');
      cy.get('[data-cy=agregar-button]').click();
    });
    
    // Verificar el resumen del pedido
    cy.get('[data-cy=resumen-pedido]').within(() => {
      cy.contains('Total de productos: 3');
      cy.get('[data-cy=total-precio]').should('be.visible');
    });
    
    // Confirmar pedido
    cy.get('[data-cy=confirmar-pedido]').click();
    
    // Verificar confirmación
    cy.get('[data-cy=pedido-confirmado]').should('be.visible');
  });

  it('Debería procesar un pago con tiquetera', () => {
    // Crear pedido de prueba
    cy.createPedido(1, [
      { id: 1, cantidad: 2 },
      { id: 2, cantidad: 1 }
    ]);
    
    // Navegar a la página de pagos
    cy.visit('/mesero/pedidos');
    
    // Seleccionar pedido pendiente
    cy.get('[data-cy=pedido-pendiente]').first().click();
    
    // Seleccionar método de pago
    cy.get('[data-cy=metodo-pago-select]').click();
    cy.get('mat-option').contains('Tiquetera').click();
    
    // Ingresar ID de cliente
    cy.get('[data-cy=cliente-id-input]').type('test-client');
    
    // Verificar saldo de tiquetera
    cy.get('[data-cy=verificar-saldo]').click();
    cy.get('[data-cy=saldo-disponible]').should('be.visible');
    
    // Procesar pago
    cy.get('[data-cy=procesar-pago]').click();
    
    // Verificar confirmación
    cy.get('[data-cy=pago-exitoso]').should('be.visible');
  });

  it('Debería manejar errores de pago correctamente', () => {
    // Crear pedido de prueba con monto alto
    cy.createPedido(1, [
      { id: 1, cantidad: 100 } // Cantidad alta para forzar error
    ]);
    
    // Navegar a la página de pagos
    cy.visit('/mesero/pedidos');
    
    // Seleccionar pedido pendiente
    cy.get('[data-cy=pedido-pendiente]').first().click();
    
    // Seleccionar método de pago
    cy.get('[data-cy=metodo-pago-select]').click();
    cy.get('mat-option').contains('Tiquetera').click();
    
    // Ingresar ID de cliente
    cy.get('[data-cy=cliente-id-input]').type('test-client');
    
    // Verificar saldo de tiquetera
    cy.get('[data-cy=verificar-saldo]').click();
    
    // Verificar mensaje de error
    cy.get('[data-cy=error-saldo-insuficiente]').should('be.visible');
  });
}); 