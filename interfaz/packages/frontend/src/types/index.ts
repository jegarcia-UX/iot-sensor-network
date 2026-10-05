export type CavaType = 'REFRIGERATION' | 'FREEZING';
export type CavaStatus = 'NORMAL' | 'WARNING' | 'CRITICAL' | 'OFFLINE' | 'NO_DATA';
export type AlertStatus = 'ACTIVE' | 'ACKNOWLEDGED' | 'RESOLVED';
export type AlertSeverity = 'WARNING' | 'CRITICAL';

export interface Site {
  id: string;
  companyId: string;
  name: string;
  code: string;
  location: string;
  createdAt: string;
}

export interface Cava {
  id: string;
  areaId: string;
  siteId: string;
  name: string;
  code: string;
  type: CavaType;
  status: CavaStatus;
  minTempLimit: number;
  maxTempLimit: number;
  minHumidityLimit?: number;
  maxHumidityLimit?: number;
  alertPendingDurationSeconds: number;
  lastCommunicationAt?: string;
  createdAt: string;
}

export interface TelemetryReading {
  id?: string;
  sensorId: string;
  cavaId: string;
  gatewayId: string;
  variable: string;
  value: number;
  unit: string;
  quality: 'GOOD' | 'BAD' | 'UNCERTAIN';
  timestamp: string;
  receivedAt: string;
}

export interface AlertEvent {
  id: string;
  cavaId: string;
  cavaName?: string;
  siteId?: string;
  alertRuleId?: string;
  variable: string;
  currentValue: number;
  limitValue: number;
  unit: string;
  severity: AlertSeverity;
  status: AlertStatus;
  triggeredAt: string;
  resolvedAt?: string;
  acknowledgedAt?: string;
  acknowledgedBy?: string;
  notes?: string;
}

export interface CavaStats {
  cavaId: string;
  avgTemp: number;
  minTemp: number;
  maxTemp: number;
  avgHumidity?: number;
  minHumidity?: number;
  maxHumidity?: number;
  availabilityPercent: number;
  totalAlerts: number;
  inRangePercent: number;
  outOfRangePercent: number;
}
