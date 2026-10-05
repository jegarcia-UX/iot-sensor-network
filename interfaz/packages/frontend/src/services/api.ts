import { Site, Cava, TelemetryReading, AlertEvent, CavaStats } from '../types';

const API_BASE = '/api';

export async function fetchSites(): Promise<Site[]> {
  const res = await fetch(`${API_BASE}/sites`);
  const json = await res.json();
  if (!json.success) throw new Error(json.error);
  return json.data;
}

export async function fetchCavas(siteCode = 'CPC'): Promise<Cava[]> {
  const res = await fetch(`${API_BASE}/cavas?siteCode=${siteCode}`);
  const json = await res.json();
  if (!json.success) throw new Error(json.error);
  return json.data;
}

export async function fetchCavaById(cavaId: string): Promise<Cava> {
  const res = await fetch(`${API_BASE}/cavas/${cavaId}`);
  const json = await res.json();
  if (!json.success) throw new Error(json.error);
  return json.data;
}

export async function updateCavaLimits(
  cavaId: string,
  minTemp: number,
  maxTemp: number,
  minHum?: number,
  maxHum?: number
): Promise<void> {
  const res = await fetch(`${API_BASE}/cavas/${cavaId}/limits`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ minTemp, maxTemp, minHum, maxHum })
  });
  const json = await res.json();
  if (!json.success) throw new Error(json.error);
}

export async function fetchLatestTelemetry(cavaId: string): Promise<TelemetryReading[]> {
  const res = await fetch(`${API_BASE}/cavas/${cavaId}/telemetry/latest`);
  const json = await res.json();
  if (!json.success) throw new Error(json.error);
  return json.data;
}

export async function fetchTelemetryHistory(
  cavaId: string,
  variable = 'temperature',
  hours = 24
): Promise<TelemetryReading[]> {
  const res = await fetch(`${API_BASE}/cavas/${cavaId}/telemetry/history?variable=${variable}&hours=${hours}`);
  const json = await res.json();
  if (!json.success) throw new Error(json.error);
  return json.data;
}

export async function fetchCavaStats(cavaId: string, hours = 24): Promise<CavaStats> {
  const res = await fetch(`${API_BASE}/cavas/${cavaId}/stats?hours=${hours}`);
  const json = await res.json();
  if (!json.success) throw new Error(json.error);
  return json.data;
}

export async function fetchActiveAlerts(): Promise<AlertEvent[]> {
  const res = await fetch(`${API_BASE}/alerts/active`);
  const json = await res.json();
  if (!json.success) throw new Error(json.error);
  return json.data;
}

export async function fetchAlertHistory(limit = 100): Promise<AlertEvent[]> {
  const res = await fetch(`${API_BASE}/alerts/history?limit=${limit}`);
  const json = await res.json();
  if (!json.success) throw new Error(json.error);
  return json.data;
}

export async function acknowledgeAlert(alertId: string, user = 'Operador Mercaldas', notes?: string): Promise<void> {
  const res = await fetch(`${API_BASE}/alerts/${alertId}/ack`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ user, notes })
  });
  const json = await res.json();
  if (!json.success) throw new Error(json.error);
}
