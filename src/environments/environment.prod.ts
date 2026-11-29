// Configure globalThis.TIQUETERA_API_URL before loading the app, or proxy /api on the same origin.
export const environment = {
  production: true,
  apiUrl: (globalThis as typeof globalThis & { TIQUETERA_API_URL?: string }).TIQUETERA_API_URL || '/api',
  appName: 'Tiquetera App',
  version: '1.0.0',
  vapid: {
    publicKey: ''
  },
  pwa: {
    enabled: true,
    cacheConfig: {
      maxAge: 30 * 24 * 60 * 60, // 30 días en segundos
      maxSize: 100, // Número máximo de entradas en caché
      timeout: 8000 // Timeout para solicitudes en ms
    },
    notifications: {
      defaultIcon: '/assets/icons/icon-128x128.png',
      defaultBadge: '/assets/icons/badge-96x96.png',
      defaultVibrate: [100, 50, 100] // Patrón de vibración
    }
  }
};
