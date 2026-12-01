export type OpsServiceName = 'gateway' | 'menu' | 'ordenes' | 'tiqueteras' | 'caja';
export type ChaosAction = 'kill' | 'stop' | 'pause' | 'unpause' | 'start';

export interface OpsInstance {
  nodeId: string;
  url: string;
  healthy: boolean;
  role: 'replica' | 'leader' | 'follower';
  epoch: number | null;
  circuit: 'closed' | 'open' | 'half-open';
  rps: number;
  p95ms: number;
}

export interface OpsService {
  service: OpsServiceName;
  instances: OpsInstance[];
}

export interface InfraHealth { healthy: boolean; }
export interface OpsTopology {
  services: OpsService[];
  infra: {
    postgres: InfraHealth;
    redis: InfraHealth;
    rabbitmq: { healthy: boolean; colaCocina: number };
  };
}

export interface OpsInvariants {
  tiqueterasNegativas: number;
  pagosDuplicados: number;
  ordenesSinPago: number;
  sagasColgadas: number;
  ok: boolean;
}

export interface OpsChaosRequest {
  action: ChaosAction;
  // Por contrato, nodeId es el nombre del contenedor Docker.
  target: string;
}

export interface OpsContentionRequest {
  intentos?: number;
  tickets?: number;
}

export interface OpsContentionResult {
  tiqueteraId: string;
  intentos: number;
  tickets: number;
  aprobados: number;
  rechazados: number;
  otros: Record<string, number>;
  saldoFinal: number;
  correcto: boolean;
  duracionMs: number;
  p95Ms: number;
  invariantes: { ok: boolean | null; detalle?: string };
}

export const OPS_EVENT_TYPES = [
  'leader_changed', 'instance_down', 'instance_up', 'circuit_opened',
  'circuit_closed', 'chaos_action', 'queue_backlog'
] as const;
export type OpsEventType = typeof OPS_EVENT_TYPES[number];

export interface OpsEvent {
  type: OpsEventType;
  at: string;
  service: OpsServiceName;
  nodeId: string;
  message: string;
  epoch?: number;
  durationMs?: number;
}

export interface OpsTimelineEntry {
  key: number;
  at: Date;
  message: string;
}
