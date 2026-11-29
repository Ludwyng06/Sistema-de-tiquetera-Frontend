/**
 * Módulo para recopilar métricas de usabilidad durante las pruebas con Cypress
 * Permite registrar y almacenar datos sobre interacciones del usuario, tiempos y errores
 */

// Interfaz para métricas de tareas
interface TaskMetrics {
  taskId: string;
  taskName: string;
  startTime: number;
  endTime?: number;
  duration?: number;
  completed: boolean;
  errorCount: number;
  clickCount: number;
  hoverCount: number;
  keyPressCount: number;
  path: string[];
  notes: string[];
}

// Interfaz para métricas de sesión
interface SessionMetrics {
  sessionId: string;
  userRole: 'admin' | 'cashier' | 'waiter' | 'client';
  deviceType: string;
  startTime: number;
  endTime?: number;
  totalDuration?: number;
  tasks: TaskMetrics[];
  overallErrorCount: number;
  overallClickCount: number;
  overallKeyPressCount: number;
  overallHoverCount: number;
  satisfactionScore?: number;
}

// Estado global de las métricas actuales
let currentSession: SessionMetrics | null = null;
let currentTask: TaskMetrics | null = null;

/**
 * Inicia una nueva sesión de recopilación de métricas
 * @param sessionId Identificador único de la sesión
 * @param userRole Rol del usuario que realiza la prueba
 * @param deviceType Tipo de dispositivo utilizado
 */
export function startSession(
  sessionId: string, 
  userRole: 'admin' | 'cashier' | 'waiter' | 'client',
  deviceType: string
): void {
  currentSession = {
    sessionId,
    userRole,
    deviceType,
    startTime: Date.now(),
    tasks: [],
    overallErrorCount: 0,
    overallClickCount: 0,
    overallKeyPressCount: 0,
    overallHoverCount: 0
  };

  // Registrar evento de inicio en consola para depuración
  cy.log(`Sesión de métricas iniciada: ${sessionId}, Rol: ${userRole}`);
  
  // Configurar listeners para eventos del DOM
  setupEventListeners();
}

/**
 * Inicia el registro de métricas para una tarea específica
 * @param taskId Identificador único de la tarea
 * @param taskName Nombre descriptivo de la tarea
 */
export function startTask(taskId: string, taskName: string): void {
  if (!currentSession) {
    cy.log('ERROR: No hay una sesión activa. Llame a startSession primero.');
    return;
  }

  // Finalizar tarea anterior si existe
  if (currentTask) {
    endTask(currentTask.completed);
  }

  currentTask = {
    taskId,
    taskName,
    startTime: Date.now(),
    completed: false,
    errorCount: 0,
    clickCount: 0,
    hoverCount: 0,
    keyPressCount: 0,
    path: [],
    notes: []
  };

  cy.log(`Tarea iniciada: ${taskName} (${taskId})`);
}

/**
 * Finaliza el registro de métricas para la tarea actual
 * @param completed Indica si la tarea se completó con éxito
 */
export function endTask(completed: boolean): void {
  if (!currentSession || !currentTask) {
    cy.log('ERROR: No hay una tarea activa. Llame a startTask primero.');
    return;
  }

  const now = Date.now();
  
  currentTask.completed = completed;
  currentTask.endTime = now;
  currentTask.duration = now - currentTask.startTime;
  
  // Agregar la tarea a la sesión
  currentSession.tasks.push({ ...currentTask });
  
  // Actualizar contadores globales
  currentSession.overallErrorCount += currentTask.errorCount;
  currentSession.overallClickCount += currentTask.clickCount;
  currentSession.overallKeyPressCount += currentTask.keyPressCount;
  currentSession.overallHoverCount += currentTask.hoverCount;
  
  cy.log(`Tarea finalizada: ${currentTask.taskName} (${currentTask.taskId}), Duración: ${currentTask.duration}ms, Completada: ${completed}`);
  
  // Limpiar la tarea actual
  currentTask = null;
}

/**
 * Registra un error durante la ejecución de la tarea actual
 * @param description Descripción del error
 * @param severity Nivel de severidad (1-4, donde 1 es crítico)
 */
export function recordError(description: string, severity: 1 | 2 | 3 | 4): void {
  if (!currentTask) {
    cy.log('ERROR: No hay una tarea activa. Llame a startTask primero.');
    return;
  }

  currentTask.errorCount++;
  currentTask.notes.push(`ERROR (${severity}): ${description}`);
  
  cy.log(`Error registrado (${severity}): ${description}`);
}

/**
 * Añade una nota a la tarea actual
 * @param note Texto de la nota
 */
export function addNote(note: string): void {
  if (!currentTask) {
    cy.log('ERROR: No hay una tarea activa. Llame a startTask primero.');
    return;
  }

  currentTask.notes.push(note);
}

/**
 * Registra un paso en la ruta de la tarea actual
 * @param step Descripción del paso
 */
export function recordPathStep(step: string): void {
  if (!currentTask) {
    cy.log('ERROR: No hay una tarea activa. Llame a startTask primero.');
    return;
  }

  currentTask.path.push(step);
}

/**
 * Finaliza la sesión actual y guarda las métricas
 * @param satisfactionScore Puntuación de satisfacción opcional (0-100)
 * @returns Métricas completas de la sesión
 */
export function endSession(satisfactionScore?: number): SessionMetrics {
  if (!currentSession) {
    cy.log('ERROR: No hay una sesión activa. Llame a startSession primero.');
    return null;
  }

  // Finalizar tarea actual si existe
  if (currentTask) {
    endTask(false);
  }

  const now = Date.now();
  
  currentSession.endTime = now;
  currentSession.totalDuration = now - currentSession.startTime;
  
  if (satisfactionScore !== undefined) {
    currentSession.satisfactionScore = satisfactionScore;
  }

  // Guardar métricas en localStorage para acceso posterior
  cy.window().then((win) => {
    const sessionsData = JSON.parse(win.localStorage.getItem('usabilitySessionsData') || '[]');
    sessionsData.push(currentSession);
    win.localStorage.setItem('usabilitySessionsData', JSON.stringify(sessionsData));
  });

  const sessionSummary = { ...currentSession };
  
  // Resetear estado
  currentSession = null;
  
  cy.log(`Sesión finalizada. Duración total: ${sessionSummary.totalDuration}ms`);
  
  return sessionSummary;
}

/**
 * Configura los listeners de eventos para rastrear clicks, teclas, etc.
 */
function setupEventListeners(): void {
  cy.window().then((win) => {
    // Rastrear clicks
    win.document.addEventListener('click', () => {
      if (currentTask) {
        currentTask.clickCount++;
      }
    }, true);
    
    // Rastrear teclado
    win.document.addEventListener('keydown', () => {
      if (currentTask) {
        currentTask.keyPressCount++;
      }
    }, true);
    
    // Rastrear hover (mouseenter)
    win.document.addEventListener('mouseenter', () => {
      if (currentTask) {
        currentTask.hoverCount++;
      }
    }, true);
  });
}

/**
 * Recupera todas las métricas de sesiones almacenadas
 * @returns Array de métricas de sesiones
 */
export function getAllSessionMetrics(): Cypress.Chainable<SessionMetrics[]> {
  return cy.window().then((win) => {
    return JSON.parse(win.localStorage.getItem('usabilitySessionsData') || '[]');
  });
}

/**
 * Limpia todas las métricas de sesiones almacenadas
 */
export function clearAllSessionMetrics(): void {
  cy.window().then((win) => {
    win.localStorage.removeItem('usabilitySessionsData');
  });
}

/**
 * Genera un informe resumido de las métricas recopiladas
 * @returns Objeto con estadísticas resumidas
 */
export function generateMetricsReport(): Cypress.Chainable<any> {
  return getAllSessionMetrics().then((sessions) => {
    if (sessions.length === 0) {
      return { error: 'No se encontraron datos de sesiones' };
    }
    
    // Calcular promedios y totales
    const totalSessions = sessions.length;
    let totalTasks = 0;
    let completedTasks = 0;
    let totalErrors = 0;
    let totalClicks = 0;
    let totalDuration = 0;
    
    sessions.forEach(session => {
      totalTasks += session.tasks.length;
      completedTasks += session.tasks.filter(t => t.completed).length;
      totalErrors += session.overallErrorCount;
      totalClicks += session.overallClickCount;
      totalDuration += session.totalDuration || 0;
    });
    
    // Calcular promedios por rol
    const roleBreakdown = {
      admin: { sessions: 0, avgErrors: 0, avgDuration: 0, taskCompletionRate: 0 },
      cashier: { sessions: 0, avgErrors: 0, avgDuration: 0, taskCompletionRate: 0 },
      waiter: { sessions: 0, avgErrors: 0, avgDuration: 0, taskCompletionRate: 0 },
      client: { sessions: 0, avgErrors: 0, avgDuration: 0, taskCompletionRate: 0 }
    };
    
    sessions.forEach(session => {
      const role = session.userRole;
      roleBreakdown[role].sessions++;
      roleBreakdown[role].avgErrors += session.overallErrorCount;
      roleBreakdown[role].avgDuration += session.totalDuration || 0;
      
      const roleTasks = session.tasks.length;
      const roleCompletedTasks = session.tasks.filter(t => t.completed).length;
      roleBreakdown[role].taskCompletionRate += roleTasks ? (roleCompletedTasks / roleTasks) : 0;
    });
    
    // Finalizar cálculos de promedios
    Object.keys(roleBreakdown).forEach(role => {
      const count = roleBreakdown[role].sessions;
      if (count > 0) {
        roleBreakdown[role].avgErrors /= count;
        roleBreakdown[role].avgDuration /= count;
        roleBreakdown[role].taskCompletionRate /= count;
      }
    });
    
    return {
      totalSessions,
      totalTasks,
      taskCompletionRate: totalTasks ? (completedTasks / totalTasks) * 100 : 0,
      avgErrorsPerSession: totalSessions ? (totalErrors / totalSessions) : 0,
      avgClicksPerSession: totalSessions ? (totalClicks / totalSessions) : 0,
      avgSessionDuration: totalSessions ? (totalDuration / totalSessions) : 0,
      roleBreakdown
    };
  });
}

// Comandos personalizados de Cypress
Cypress.Commands.add('startUsabilitySession', startSession);
Cypress.Commands.add('startUsabilityTask', startTask);
Cypress.Commands.add('endUsabilityTask', endTask);
Cypress.Commands.add('recordUsabilityError', recordError);
Cypress.Commands.add('endUsabilitySession', endSession);
Cypress.Commands.add('getUsabilityReport', generateMetricsReport);

// Declarar tipos para TypeScript
declare global {
  namespace Cypress {
    interface Chainable {
      startUsabilitySession(
        sessionId: string, 
        userRole: 'admin' | 'cashier' | 'waiter' | 'client',
        deviceType: string
      ): Chainable<void>;
      startUsabilityTask(taskId: string, taskName: string): Chainable<void>;
      endUsabilityTask(completed: boolean): Chainable<void>;
      recordUsabilityError(description: string, severity: 1 | 2 | 3 | 4): Chainable<void>;
      endUsabilitySession(satisfactionScore?: number): Chainable<SessionMetrics>;
      getUsabilityReport(): Chainable<any>;
    }
  }
} 