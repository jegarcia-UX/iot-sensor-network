export type CavaType = 'REFRIGERATION' | 'FREEZING';

export type CavaStatus = 'NORMAL' | 'WARNING' | 'CRITICAL' | 'OFFLINE' | 'NO_DATA';

export type AlertStatus = 'ACTIVE' | 'ACKNOWLEDGED' | 'RESOLVED';

export type AlertSeverity = 'WARNING' | 'CRITICAL';

export type DataQuality = 'GOOD' | 'BAD' | 'UNCERTAIN';

export interface Company {
  id: string;
  name: string;
  code: string;
  createdAt: string;
}

export interface Site {
  id: string;
  companyId: string;
  name: string;
  code: string;
  location: string;
  createdAt: string;
}

export interface Area {
  id: string;
  siteId: string;
  name: string;
  code: string;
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
  minHumidityLimit?: number | null;
  maxHumidityLimit?: number | null;
  alertPendingDurationSeconds: number; // Tiempo de permanencia antes de disparar alerta
  lastCommunicationAt?: string | null;
  createdAt: string;
}

export interface Gateway {
  id: string;
  cavaId: string;
  name: string;
  macAddress: string;
  serialNumber: string;
  status: 'ONLINE' | 'OFFLINE';
  lastSeenAt?: string | null;
}

export interface Device {
  id: string;
  gatewayId: string;
  cavaId: string;
  name: string;
  deviceCode: string;
}

export interface SensorType {
  id: string;
  variableName: 'temperature' | 'humidity' | 'door_status' | string;
  unit: '°C' | '%' | string;
  description: string;
}

export interface Sensor {
  id: string;
  deviceId: string;
  cavaId: string;
  sensorTypeId: string;
  name: string;
  code: string;
}

export interface TelemetryReading {
  id?: string;
  sensorId: string;
  cavaId: string;
  gatewayId: string;
  variable: string;
  value: number;
  unit: string;
  quality: DataQuality;
  timestamp: string; // Momento de la lectura en la cava
  receivedAt: string; // Momento de llegada al backend
}

export interface MQTTTelemetryPayload {
  timestamp: string;
  gatewayId: string;
  deviceId: string;
  cavaId: string;
  readings: {
    sensorId: string;
    variable: string;
    value: number;
    unit: string;
    quality?: DataQuality;
  }[];
}

export interface AlertRule {
  id: string;
  cavaId: string;
  variable: string;
  minThreshold: number;
  maxThreshold: number;
  durationSeconds: number; // Tiempo de permanencia requerido
  severity: AlertSeverity;
  enabled: boolean;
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
  resolvedAt?: string | null;
  acknowledgedAt?: string | null;
  acknowledgedBy?: string | null;
  notes?: string | null;
}

export interface CavaStats {
  cavaId: string;
  avgTemp: number;
  minTemp: number;
  maxTemp: number;
  avgHumidity?: number | null;
  minHumidity?: number | null;
  maxHumidity?: number | null;
  availabilityPercent: number;
  totalAlerts: number;
  inRangePercent: number;
  outOfRangePercent: number;
}
