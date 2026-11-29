describe('Gestión de Tiqueteras', () => {
  beforeEach(() => {
    cy.login('cajero');
  });

  it('Debería crear una nueva tiquetera', () => {
    // Navegar a la página de tiqueteras
    cy.visit('/cajero/tiqueteras');
    
    // Click en botón de nueva tiquetera
    cy.get('[data-cy=nueva-tiquetera]').click();
    
    // Llenar formulario
    cy.get('[data-cy=cliente-search]').type('test-client');
    cy.get('[data-cy=cliente-option]').first().click();
    
    cy.get('[data-cy=cantidad-tickets]').type('50');
    
    // Confirmar creación
    cy.get('[data-cy=confirmar-tiquetera]').click();
    
    // Verificar confirmación
    cy.get('[data-cy=tiquetera-creada]').should('be.visible');
    
    // Verificar que aparece en la lista
    cy.get('[data-cy=lista-tiqueteras]')
      .should('contain', 'test-client')
      .and('contain', '50');
  });

  it('Debería consultar saldo y movimientos', () => {
    // Crear tiquetera de prueba
    cy.createTiquetera('test-client', 50);
    
    // Navegar a la página de tiqueteras
    cy.visit('/cajero/tiqueteras');
    
    // Buscar tiquetera
    cy.get('[data-cy=buscar-tiquetera]').type('test-client');
    
    // Seleccionar tiquetera
    cy.get('[data-cy=tiquetera-item]').first().click();
    
    // Verificar información básica
    cy.get('[data-cy=saldo-actual]').should('be.visible');
    cy.get('[data-cy=tickets-usados]').should('be.visible');
    
    // Verificar historial de movimientos
    cy.get('[data-cy=tab-movimientos]').click();
    cy.get('[data-cy=lista-movimientos]').should('be.visible');
  });

  it('Debería actualizar saldo de tiquetera', () => {
    // Crear tiquetera de prueba
    cy.createTiquetera('test-client', 50);
    
    // Navegar a la página de tiqueteras
    cy.visit('/cajero/tiqueteras');
    
    // Buscar tiquetera
    cy.get('[data-cy=buscar-tiquetera]').type('test-client');
    
    // Seleccionar tiquetera
    cy.get('[data-cy=tiquetera-item]').first().click();
    
    // Click en botón de recarga
    cy.get('[data-cy=recargar-tiquetera]').click();
    
    // Ingresar cantidad
    cy.get('[data-cy=cantidad-recarga]').type('25');
    
    // Confirmar recarga
    cy.get('[data-cy=confirmar-recarga]').click();
    
    // Verificar actualización
    cy.get('[data-cy=saldo-actual]').should('contain', '75');
  });

  it('Debería mostrar errores de validación', () => {
    // Navegar a la página de tiqueteras
    cy.visit('/cajero/tiqueteras');
    
    // Click en botón de nueva tiquetera
    cy.get('[data-cy=nueva-tiquetera]').click();
    
    // Intentar crear sin datos
    cy.get('[data-cy=confirmar-tiquetera]').click();
    
    // Verificar mensajes de error
    cy.get('[data-cy=error-cliente]').should('be.visible');
    cy.get('[data-cy=error-cantidad]').should('be.visible');
    
    // Ingresar cantidad inválida
    cy.get('[data-cy=cantidad-tickets]').type('-10');
    
    // Verificar mensaje de error específico
    cy.get('[data-cy=error-cantidad-invalida]').should('be.visible');
  });
}); 