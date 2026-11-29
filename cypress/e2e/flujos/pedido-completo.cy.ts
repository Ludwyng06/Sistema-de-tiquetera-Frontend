describe('Flujo Completo de Pedido con Tiquetera', () => {
  const MESA_NUMERO = 1;
  const CLIENTE_NOMBRE = 'Cliente Test';
  const PRODUCTO_1 = 'Producto 1';
  const PRODUCTO_2 = 'Producto 2';
  
  it('Debería completar el proceso de pedido usando tiquetera', () => {
    // 1. Login como mesero
    cy.loginAsMesero();
    
    // 2. Navegar a la sección de mesas
    cy.visit('/mesero/mesas');
    
    // 3. Seleccionar una mesa disponible
    cy.get(`.mesa-item[data-numero="${MESA_NUMERO}"]`).click();
    
    // 4. Iniciar creación de pedido
    cy.contains('Crear Pedido').click();
    
    // 5. Buscar y seleccionar cliente que tenga tiquetera
    cy.get('input[formControlName=buscarCliente]').type(CLIENTE_NOMBRE);
    cy.get('.clientes-resultados .cliente-option').first().click();
    
    // 6. Verificar que el cliente tiene tiquetera activa
    cy.contains('Tiquetera activa').should('be.visible');
    
    // 7. Agregar productos al pedido
    // Primer producto
    cy.get('.categorias-list').first().click(); // Seleccionar primera categoría
    cy.contains(PRODUCTO_1).click();
    cy.get('.cantidad-control').first().within(() => {
      cy.get('button.incrementar').click(); // Cantidad = 2
    });
    cy.contains('Agregar al Pedido').click();
    
    // Segundo producto
    cy.contains(PRODUCTO_2).click();
    cy.contains('Agregar al Pedido').click();
    
    // 8. Revisar resumen del pedido
    cy.get('.resumen-pedido').within(() => {
      cy.contains(PRODUCTO_1).should('exist');
      cy.contains(PRODUCTO_2).should('exist');
      cy.get('.item-cantidad').first().should('contain', '2');
    });
    
    // 9. Seleccionar método de pago: tiquetera
    cy.get('input[formControlName=metodoPago][value=tiquetera]').check();
    
    // 10. Verificar saldo disponible antes de continuar
    cy.contains('Saldo disponible').should('be.visible');
    
    // 11. Confirmar pedido
    cy.contains('Confirmar Pedido').click();
    
    // 12. Verificar confirmación exitosa
    cy.contains('Pedido creado exitosamente').should('be.visible');
    cy.contains('Saldo actualizado').should('be.visible');
    
    // 13. Regresar a la vista de mesas y verificar cambio de estado
    cy.contains('Volver a Mesas').click();
    cy.get(`.mesa-item[data-numero="${MESA_NUMERO}"]`).should('have.class', 'ocupada');
    
    // 14. Cerrar sesión como mesero
    cy.contains('Cerrar sesión').click();
    
    // 15. Login como cajero para verificar el registro
    cy.loginAsCajero();
    
    // 16. Ir a la sección de pedidos pendientes
    cy.visit('/cajero/pedidos');
    
    // 17. Verificar que el pedido está registrado
    cy.get('.pedidos-list').should('contain', MESA_NUMERO);
    cy.get('.pedidos-list').should('contain', CLIENTE_NOMBRE);
    
    // 18. Ver detalles del pedido
    cy.contains(`Mesa ${MESA_NUMERO}`).click();
    
    // 19. Verificar detalles correctos
    cy.get('.detalles-pedido').within(() => {
      cy.contains(PRODUCTO_1).should('exist');
      cy.contains(PRODUCTO_2).should('exist');
      cy.contains('Tiquetera').should('exist'); // Método de pago
    });
    
    // 20. Verificar que se actualizó el saldo de la tiquetera
    cy.visit('/cajero/tiqueteras');
    cy.get('input[formControlName=buscarCliente]').type(CLIENTE_NOMBRE);
    cy.get('button.buscar-btn').click();
    cy.get('.tiquetera-card').first().click();
    
    // 21. Ver movimientos y verificar que existe el consumo
    cy.contains('Historial de Movimientos').click();
    cy.get('.movimientos-list').should('contain', 'Consumo');
  });
}); 