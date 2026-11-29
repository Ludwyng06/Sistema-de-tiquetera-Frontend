describe('Gestión de Mesas', () => {
  beforeEach(() => {
    // Login como mesero antes de cada prueba
    cy.loginAsMesero();
    
    // Navegar a la sección de mesas
    cy.visit('/mesero/mesas');
  });

  it('Debería mostrar la lista de mesas', () => {
    // Verificar que se muestra el mapa/lista de mesas
    cy.get('.mesas-container').should('exist');
    cy.get('.mesa-item').should('have.length.at.least', 1);
  });

  it('Debería permitir seleccionar una mesa', () => {
    // Seleccionar la primera mesa disponible
    cy.get('.mesa-item:not(.ocupada)').first().click();
    
    // Verificar que se muestra el detalle de la mesa
    cy.get('.mesa-detalle').should('be.visible');
    cy.contains('Crear Pedido').should('exist');
  });

  it('Debería mostrar la información correcta de una mesa ocupada', () => {
    // Seleccionar una mesa ocupada
    cy.get('.mesa-item.ocupada').first().click();
    
    // Verificar que se muestra la información de los pedidos activos
    cy.get('.mesa-detalle').should('be.visible');
    cy.get('.pedidos-activos').should('exist');
    cy.contains('Ver Pedidos').should('exist');
  });

  it('Debería permitir cambiar el estado de una mesa', () => {
    // Seleccionar una mesa disponible
    cy.get('.mesa-item:not(.ocupada)').first().click();
    
    // Cambiar estado
    cy.contains('Cambiar Estado').click();
    cy.get('.estado-options').contains('Ocupada').click();
    cy.contains('Guardar').click();
    
    // Verificar cambio de estado
    cy.get('.mesa-item.ocupada').should('exist');
    cy.contains('Estado actualizado').should('be.visible');
  });

  it('Debería iniciar proceso de creación de pedido', () => {
    // Seleccionar la primera mesa disponible
    cy.get('.mesa-item:not(.ocupada)').first().click();
    
    // Iniciar creación de pedido
    cy.contains('Crear Pedido').click();
    
    // Verificar redirección al formulario de pedido
    cy.url().should('include', '/pedidos/crear');
    cy.get('form.pedido-form').should('exist');
  });
}); 