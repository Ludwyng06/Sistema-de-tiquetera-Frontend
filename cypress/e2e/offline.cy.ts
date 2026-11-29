describe('Funcionalidad Offline', () => {
  beforeEach(() => {
    cy.login('mesero');
    // Simular modo offline
    cy.window().then((win) => {
      cy.stub(win.navigator.serviceWorker, 'controller').returns({
        state: 'activated'
      });
    });
  });

  it('Debería almacenar pedidos en modo offline', () => {
    // Desactivar red
    cy.intercept('*', (req) => {
      req.destroy();
    }).as('networkDisabled');

    // Navegar a la página de mesas
    cy.visit('/mesero/mesas');
    
    // Seleccionar una mesa
    cy.get('[data-cy=mesa-1]').click();
    
    // Crear pedido
    cy.get('[data-cy=categoria-select]').click();
    cy.get('mat-option').contains('Bebidas').click();
    
    cy.get('[data-cy=producto-1]').within(() => {
      cy.get('[data-cy=cantidad-input]').type('2');
      cy.get('[data-cy=agregar-button]').click();
    });
    
    // Confirmar pedido
    cy.get('[data-cy=confirmar-pedido]').click();
    
    // Verificar indicador de modo offline
    cy.get('[data-cy=offline-indicator]').should('be.visible');
    
    // Verificar almacenamiento local
    cy.window().then((win) => {
      const pendingOrders = win.localStorage.getItem('pendingOrders');
      expect(pendingOrders).to.not.be.null;
    });
  });

  it('Debería sincronizar pedidos al recuperar conexión', () => {
    // Crear pedido offline
    cy.window().then((win) => {
      const mockPendingOrder = {
        mesaId: 1,
        productos: [{ id: 1, cantidad: 2 }],
        timestamp: new Date().toISOString()
      };
      win.localStorage.setItem('pendingOrders', JSON.stringify([mockPendingOrder]));
    });

    // Restaurar conexión
    cy.intercept('POST', '/api/sync/process', {
      statusCode: 200,
      body: { syncComplete: true }
    }).as('syncRequest');

    // Navegar a la página principal
    cy.visit('/mesero/dashboard');
    
    // Verificar proceso de sincronización
    cy.get('[data-cy=sync-progress]').should('be.visible');
    cy.wait('@syncRequest');
    cy.get('[data-cy=sync-complete]').should('be.visible');
    
    // Verificar limpieza de almacenamiento local
    cy.window().then((win) => {
      const pendingOrders = win.localStorage.getItem('pendingOrders');
      expect(pendingOrders).to.be.null;
    });
  });

  it('Debería manejar conflictos de sincronización', () => {
    // Crear pedido conflictivo
    cy.window().then((win) => {
      const mockConflictOrder = {
        mesaId: 1,
        productos: [{ id: 1, cantidad: 2 }],
        timestamp: new Date().toISOString()
      };
      win.localStorage.setItem('pendingOrders', JSON.stringify([mockConflictOrder]));
    });

    // Simular conflicto en sincronización
    cy.intercept('POST', '/api/sync/process', {
      statusCode: 409,
      body: {
        conflict: true,
        details: 'Mesa no disponible'
      }
    }).as('syncConflict');

    // Navegar a la página principal
    cy.visit('/mesero/dashboard');
    
    // Verificar manejo de conflicto
    cy.wait('@syncConflict');
    cy.get('[data-cy=sync-conflict]').should('be.visible');
    cy.get('[data-cy=conflict-details]').should('contain', 'Mesa no disponible');
    
    // Verificar opciones de resolución
    cy.get('[data-cy=resolve-conflict]').should('be.visible');
  });

  it('Debería mantener funcionalidad básica sin conexión', () => {
    // Desactivar red
    cy.intercept('*', (req) => {
      req.destroy();
    }).as('networkDisabled');

    // Verificar acceso a funciones clave
    cy.visit('/mesero/mesas');
    cy.get('[data-cy=mesas-layout]').should('be.visible');
    
    cy.visit('/mesero/pedidos');
    cy.get('[data-cy=pedidos-offline]').should('be.visible');
    
    // Verificar caché de datos críticos
    cy.window().then((win) => {
      const cachedProducts = win.localStorage.getItem('cachedProducts');
      expect(cachedProducts).to.not.be.null;
    });
  });
}); 