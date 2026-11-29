import './usability-metrics';

declare global {
  namespace Cypress {
    interface Chainable {
      login(role: 'admin' | 'cajero' | 'mesero' | 'cliente', credentials?: { username: string; password: string }): Chainable<void>;
      loginAsAdmin(): Chainable<void>;
      loginAsCajero(): Chainable<void>;
      loginAsMesero(): Chainable<void>;
      loginAsCliente(): Chainable<void>;
      createTiquetera(clientId: string, amount: number): Chainable<void>;
      createPedido(mesaId: number, productos: Array<{ id: number; cantidad: number }>): Chainable<void>;
      checkTiquetera(clientId: string): Chainable<void>;
      procesarPago(pedidoId: string, metodoPago: 'tiquetera' | 'efectivo'): Chainable<void>;
      trackUsabilityMetric(metricName: string, value: number): Chainable<void>;
      getUsabilityReport(): Chainable<UsabilityMetrics>;
    }
  }
}

interface UsabilityMetrics {
  timeToComplete: number;
  errorCount: number;
  clickCount: number;
  loadTime: number;
}

// Comando para iniciar sesión
Cypress.Commands.add('login', (role, credentials) => {
  const roleKey = role.toUpperCase();
  const { username, password } = credentials ?? {
    username: Cypress.env(`${roleKey}_USERNAME`),
    password: Cypress.env(`${roleKey}_PASSWORD`)
  };
  if (typeof username !== 'string' || !username || typeof password !== 'string' || !password) {
    throw new Error(`Configura ${roleKey}_USERNAME y ${roleKey}_PASSWORD o pasa credentials a cy.login`);
  }

  cy.visit('/auth/login');
  cy.get('[data-cy=username-input]').type(username);
  cy.get('[data-cy=password-input]').type(password, { log: false });
  cy.get('[data-cy=login-button]').click();
  cy.url().should('not.include', '/auth/login');
});

Cypress.Commands.add('loginAsAdmin', () => {
  cy.login('admin');
  cy.url().should('include', '/admin');
});

Cypress.Commands.add('loginAsCajero', () => {
  cy.login('cajero');
  cy.url().should('include', '/cajero');
});

Cypress.Commands.add('loginAsMesero', () => {
  cy.login('mesero');
  cy.url().should('include', '/mesero');
});

Cypress.Commands.add('loginAsCliente', () => {
  cy.login('cliente');
  cy.url().should('include', '/cliente');
});

// Comando para crear tiquetera
Cypress.Commands.add('createTiquetera', (clientId, amount) => {
  cy.request({
    method: 'POST',
    url: `${Cypress.env('apiUrl')}/tiqueteras/crear`,
    body: {
      clienteId: clientId,
      cantidadInicial: amount
    }
  }).then((response) => {
    expect(response.status).to.eq(201);
    expect(response.body).to.have.property('id');
  });
});

// Comando para crear pedido
Cypress.Commands.add('createPedido', (mesaId, productos) => {
  cy.request({
    method: 'POST',
    url: `${Cypress.env('apiUrl')}/pedidos`,
    body: {
      mesaId,
      productos
    }
  }).then((response) => {
    expect(response.status).to.eq(201);
    expect(response.body).to.have.property('id');
  });
});

// Comando para verificar tiquetera
Cypress.Commands.add('checkTiquetera', (clientId) => {
  cy.request({
    method: 'GET',
    url: `${Cypress.env('apiUrl')}/tiqueteras/consultar/${clientId}`
  }).then((response) => {
    expect(response.status).to.eq(200);
    expect(response.body).to.have.property('saldo');
  });
});

// Comando para procesar pago
Cypress.Commands.add('procesarPago', (pedidoId, metodoPago) => {
  cy.request({
    method: 'POST',
    url: `${Cypress.env('apiUrl')}/pagos/procesar`,
    body: {
      pedidoId,
      metodoPago
    }
  }).then((response) => {
    expect(response.status).to.eq(200);
    expect(response.body).to.have.property('procesado', true);
  });
});

// Comando para registrar métricas de usabilidad
Cypress.Commands.add('trackUsabilityMetric', (metricName: string, value: number) => {
  cy.window().then((win) => {
    const metrics = JSON.parse(win.localStorage.getItem('usabilityMetrics') || '{}');
    metrics[metricName] = value;
    win.localStorage.setItem('usabilityMetrics', JSON.stringify(metrics));
  });
});

// Comando para obtener reporte de usabilidad
Cypress.Commands.add('getUsabilityReport', () => {
  return cy.window().then((win) => {
    const metrics = JSON.parse(win.localStorage.getItem('usabilityMetrics') || '{}');
    return {
      timeToComplete: metrics.endTime - metrics.startTime,
      errorCount: metrics.errors,
      clickCount: metrics.clicks,
      loadTime: metrics.loadTime
    };
  });
});

export {}; 
