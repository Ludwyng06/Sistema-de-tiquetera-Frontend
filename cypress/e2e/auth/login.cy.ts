describe('Autenticación', () => {
  beforeEach(() => {
    // Visitar la página de login antes de cada prueba
    cy.visit('/auth/login');
  });

  it('Debería mostrar formulario de login', () => {
    // Verificar que el formulario existe
    cy.get('form').should('exist');
    cy.get('input[formControlName=username]').should('exist');
    cy.get('input[formControlName=password]').should('exist');
    cy.get('button[type=submit]').should('exist');
  });

  it('Debería validar campos vacíos', () => {
    // Intentar enviar formulario sin datos
    cy.get('button[type=submit]').click();
    
    // Verificar aparición de mensajes de error
    cy.get('mat-error').should('be.visible');
  });

  it('Debería rechazar credenciales incorrectas', () => {
    // Ingresar credenciales incorrectas
    cy.get('input[formControlName=username]').type(Cypress.env('INVALID_USERNAME'));
    cy.get('input[formControlName=password]').type(Cypress.env('INVALID_PASSWORD'), { log: false });
    cy.get('button[type=submit]').click();
    
    // Verificar mensaje de error
    cy.contains('Credenciales inválidas').should('be.visible');
  });

  it('Debería iniciar sesión con credenciales correctas', () => {
    // Ingresar credenciales correctas (credenciales de prueba)
    cy.get('input[formControlName=username]').type(Cypress.env('ADMIN_USERNAME'));
    cy.get('input[formControlName=password]').type(Cypress.env('ADMIN_PASSWORD'), { log: false });
    cy.get('button[type=submit]').click();
    
    // Verificar redirección después del login
    // Dependiendo del rol, podría ser diferente la página a la que se redirige
    cy.url().should('include', '/admin');
    
    // Verificar que elementos de usuario autenticado están presentes
    cy.get('app-header').should('exist');
    cy.contains('Cerrar sesión').should('exist');
  });
}); 
