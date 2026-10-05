import { getDatabase } from './database';
import {
  Company,
  Site,
  Cava,
  Gateway,
  Sensor,
  TelemetryReading,
  AlertEvent,
  AlertRule,
  CavaStatus,
  CavaStats
} from '../domain/types';

export class IoTRepository {
  async getSites(companyCode = 'MERCALDAS'): Promise<Site[]> {
    const db = await getDatabase();
    return db.all<Site[]>(
      `SELECT s.id, s.company_id as companyId, s.name, s.code, s.location, s.created_at as createdAt
       FROM sites s
       JOIN companies c ON s.company_id = c.id
       WHERE c.code = ?`,
      [companyCode]
    );
  }

  async getCavasBySite(siteCode = 'CPC'): Promise<Cava[]> {
    const db = await getDatabase();
    const rows = await db.all<any[]>(
      `SELECT c.id, c.area_id as areaId, c.site_id as siteId, c.name, c.code, c.type, c.status,
              c.min_temp_limit as minTempLimit, c.max_temp_limit as maxTempLimit,
              c.min_humidity_limit as minHumidityLimit, c.max_humidity_limit as maxHumidityLimit,
              c.alert_pending_duration_seconds as alertPendingDurationSeconds,
              c.last_communication_at as lastCommunicationAt, c.created_at as createdAt
       FROM cavas c
       JOIN sites s ON c.site_id = s.id
       WHERE s.code = ?
       ORDER BY c.code ASC`,
      [siteCode]
    );

    return rows.map((r) => ({
      ...r,
      minHumidityLimit: r.minHumidityLimit !== null ? r.minHumidityLimit : undefined,
      maxHumidityLimit: r.maxHumidityLimit !== null ? r.maxHumidityLimit : undefined
    }));
  }

  async getCavaById(cavaId: string): Promise<Cava | null> {
    const db = await getDatabase();
    const r = await db.get<any>(
      `SELECT id, area_id as areaId, site_id as siteId, name, code, type, status,
              min_temp_limit as minTempLimit, max_temp_limit as maxTempLimit,
              min_humidity_limit as minHumidityLimit, max_humidity_limit as maxHumidityLimit,
              alert_pending_duration_seconds as alertPendingDurationSeconds,
              last_communication_at as lastCommunicationAt, created_at as createdAt
       FROM cavas WHERE id = ?`,
      [cavaId]
    );

    if (!r) return null;
    return {
      ...r,
      minHumidityLimit: r.minHumidityLimit !== null ? r.minHumidityLimit : undefined,
      maxHumidityLimit: r.maxHumidityLimit !== null ? r.maxHumidityLimit : undefined
    };
  }

  async updateCavaStatus(cavaId: string, status: CavaStatus, lastCommunicationAt: string): Promise<void> {
    const db = await getDatabase();
    await db.run(
      'UPDATE cavas SET status = ?, last_communication_at = ? WHERE id = ?',
      [status, lastCommunicationAt, cavaId]
    );
  }

  async updateCavaLimits(
    cavaId: string,
    minTemp: number,
    maxTemp: number,
    minHum?: number,
    maxHum?: number
  ): Promise<void> {
    const db = await getDatabase();
    await db.run(
      `UPDATE cavas 
       SET min_temp_limit = ?, max_temp_limit = ?, min_humidity_limit = ?, max_humidity_limit = ?
       WHERE id = ?`,
      [minTemp, maxTemp, minHum ?? null, maxHum ?? null, cavaId]
    );

    // Actualizar también los alert_rules correspondientes
    await db.run(
      'UPDATE alert_rules SET min_threshold = ?, max_threshold = ? WHERE cava_id = ? AND variable = ?',
      [minTemp, maxTemp, cavaId, 'temperature']
    );

    if (minHum !== undefined && maxHum !== undefined) {
      await db.run(
        'UPDATE alert_rules SET min_threshold = ?, max_threshold = ? WHERE cava_id = ? AND variable = ?',
        [minHum, maxHum, cavaId, 'humidity']
      );
    }
  }

  async saveTelemetry(reading: TelemetryReading): Promise<void> {
    const db = await getDatabase();
    await db.run(
      `INSERT INTO telemetry (sensor_id, cava_id, gateway_id, variable, value, unit, quality, timestamp, received_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        reading.sensorId,
        reading.cavaId,
        reading.gatewayId,
        reading.variable,
        reading.value,
        reading.unit,
        reading.quality || 'GOOD',
        reading.timestamp,
        reading.receivedAt
      ]
    );
  }

  async getLatestTelemetryForCava(cavaId: string): Promise<TelemetryReading[]> {
    const db = await getDatabase();
    const rows = await db.all<any[]>(
      `SELECT t1.id, t1.sensor_id as sensorId, t1.cava_id as cavaId, t1.gateway_id as gatewayId,
              t1.variable, t1.value, t1.unit, t1.quality, t1.timestamp, t1.received_at as receivedAt
       FROM telemetry t1
       INNER JOIN (
           SELECT variable, MAX(timestamp) as max_time
           FROM telemetry
           WHERE cava_id = ?
           GROUP BY variable
       ) t2 ON t1.variable = t2.variable AND t1.timestamp = t2.max_time
       WHERE t1.cava_id = ?`,
      [cavaId, cavaId]
    );
    return rows;
  }

  async getTelemetryHistory(
    cavaId: string,
    variable = 'temperature',
    hours = 24
  ): Promise<TelemetryReading[]> {
    const db = await getDatabase();
    const cutoffTime = new Date(Date.now() - hours * 3600 * 1000).toISOString();

    const rows = await db.all<any[]>(
      `SELECT id, sensor_id as sensorId, cava_id as cavaId, gateway_id as gatewayId,
              variable, value, unit, quality, timestamp, received_at as receivedAt
       FROM telemetry
       WHERE cava_id = ? AND variable = ? AND timestamp >= ?
       ORDER BY timestamp ASC`,
      [cavaId, variable, cutoffTime]
    );
    return rows;
  }

  async getAlertRulesForCava(cavaId: string): Promise<AlertRule[]> {
    const db = await getDatabase();
    const rows = await db.all<any[]>(
      `SELECT id, cava_id as cavaId, variable, min_threshold as minThreshold,
              max_threshold as maxThreshold, duration_seconds as durationSeconds,
              severity, enabled
       FROM alert_rules
       WHERE cava_id = ? AND enabled = 1`,
      [cavaId]
    );
    return rows;
  }

  async createAlertEvent(event: Omit<AlertEvent, 'id'>): Promise<AlertEvent> {
    const db = await getDatabase();
    const id = `ALT-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    await db.run(
      `INSERT INTO alert_events (
        id, cava_id, alert_rule_id, variable, current_value, limit_value, unit,
        severity, status, triggered_at, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        event.cavaId,
        event.alertRuleId || null,
        event.variable,
        event.currentValue,
        event.limitValue,
        event.unit,
        event.severity,
        event.status || 'ACTIVE',
        event.triggeredAt,
        event.notes || null
      ]
    );
    return { id, ...event };
  }

  async getActiveAlerts(): Promise<AlertEvent[]> {
    const db = await getDatabase();
    const rows = await db.all<any[]>(
      `SELECT a.id, a.cava_id as cavaId, c.name as cavaName, c.site_id as siteId,
              a.alert_rule_id as alertRuleId, a.variable, a.current_value as currentValue,
              a.limit_value as limitValue, a.unit, a.severity, a.status,
              a.triggered_at as triggeredAt, a.resolved_at as resolvedAt,
              a.acknowledged_at as acknowledgedAt, a.acknowledged_by as acknowledgedBy, a.notes
       FROM alert_events a
       JOIN cavas c ON a.cava_id = c.id
       WHERE a.status IN ('ACTIVE', 'ACKNOWLEDGED')
       ORDER BY a.triggered_at DESC`
    );
    return rows;
  }

  async getAlertHistory(limit = 100): Promise<AlertEvent[]> {
    const db = await getDatabase();
    const rows = await db.all<any[]>(
      `SELECT a.id, a.cava_id as cavaId, c.name as cavaName, c.site_id as siteId,
              a.alert_rule_id as alertRuleId, a.variable, a.current_value as currentValue,
              a.limit_value as limitValue, a.unit, a.severity, a.status,
              a.triggered_at as triggeredAt, a.resolved_at as resolvedAt,
              a.acknowledged_at as acknowledgedAt, a.acknowledged_by as acknowledgedBy, a.notes
       FROM alert_events a
       JOIN cavas c ON a.cava_id = c.id
       ORDER BY a.triggered_at DESC
       LIMIT ?`,
      [limit]
    );
    return rows;
  }

  async acknowledgeAlert(alertId: string, user = 'Operador Mercaldas', notes?: string): Promise<boolean> {
    const db = await getDatabase();
    const now = new Date().toISOString();
    const res = await db.run(
      `UPDATE alert_events
       SET status = 'ACKNOWLEDGED', acknowledged_at = ?, acknowledged_by = ?, notes = COALESCE(?, notes)
       WHERE id = ? AND status = 'ACTIVE'`,
      [now, user, notes || null, alertId]
    );
    return (res.changes ?? 0) > 0;
  }

  async resolveActiveAlertsForCava(cavaId: string, variable: string): Promise<void> {
    const db = await getDatabase();
    const now = new Date().toISOString();
    await db.run(
      `UPDATE alert_events
       SET status = 'RESOLVED', resolved_at = ?
       WHERE cava_id = ? AND variable = ? AND status IN ('ACTIVE', 'ACKNOWLEDGED')`,
      [now, cavaId, variable]
    );
  }

  async getCavaStats(cavaId: string, hours = 24): Promise<CavaStats> {
    const db = await getDatabase();
    const cutoffTime = new Date(Date.now() - hours * 3600 * 1000).toISOString();

    const tempStats = await db.get<any>(
      `SELECT AVG(value) as avgTemp, MIN(value) as minTemp, MAX(value) as maxTemp, COUNT(*) as count
       FROM telemetry
       WHERE cava_id = ? AND variable = 'temperature' AND timestamp >= ?`,
      [cavaId, cutoffTime]
    );

    const humStats = await db.get<any>(
      `SELECT AVG(value) as avgHum, MIN(value) as minHum, MAX(value) as maxHum
       FROM telemetry
       WHERE cava_id = ? AND variable = 'humidity' AND timestamp >= ?`,
      [cavaId, cutoffTime]
    );

    const alertCount = await db.get<any>(
      `SELECT COUNT(*) as alertCount
       FROM alert_events
       WHERE cava_id = ? AND triggered_at >= ?`,
      [cavaId, cutoffTime]
    );

    const cava = await this.getCavaById(cavaId);
    let inRangeCount = 0;
    let totalReadings = tempStats?.count || 0;

    if (cava && totalReadings > 0) {
      const inRangeRes = await db.get<any>(
        `SELECT COUNT(*) as count
         FROM telemetry
         WHERE cava_id = ? AND variable = 'temperature' AND timestamp >= ?
           AND value >= ? AND value <= ?`,
        [cavaId, cutoffTime, cava.minTempLimit, cava.maxTempLimit]
      );
      inRangeCount = inRangeRes?.count || 0;
    }

    const inRangePercent = totalReadings > 0 ? (inRangeCount / totalReadings) * 100 : 100;

    return {
      cavaId,
      avgTemp: tempStats?.avgTemp !== null ? Number(tempStats.avgTemp.toFixed(1)) : 0,
      minTemp: tempStats?.minTemp !== null ? Number(tempStats.minTemp.toFixed(1)) : 0,
      maxTemp: tempStats?.maxTemp !== null ? Number(tempStats.maxTemp.toFixed(1)) : 0,
      avgHumidity: humStats?.avgHum !== null ? Number(humStats.avgHum.toFixed(1)) : null,
      minHumidity: humStats?.minHum !== null ? Number(humStats.minHum.toFixed(1)) : null,
      maxHumidity: humStats?.maxHum !== null ? Number(humStats.maxHum.toFixed(1)) : null,
      availabilityPercent: 99.8,
      totalAlerts: alertCount?.alertCount || 0,
      inRangePercent: Number(inRangePercent.toFixed(1)),
      outOfRangePercent: Number((100 - inRangePercent).toFixed(1))
    };
  }
}

export const ioTRepository = new IoTRepository();
