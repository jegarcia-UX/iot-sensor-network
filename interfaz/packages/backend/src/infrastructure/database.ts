import sqlite3 from 'sqlite3';
import { open, Database } from 'sqlite';
import path from 'path';
import fs from 'fs';
import { Company, Site, Area, Cava, Gateway, Device, SensorType, Sensor, AlertRule } from '../domain/types';

let dbInstance: Database | null = null;

export async function getDatabase(): Promise<Database> {
  if (dbInstance) return dbInstance;

  const dbDir = path.join(__dirname, '../../data');
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }

  const dbPath = path.join(dbDir, 'mercaldas_iot.sqlite');

  dbInstance = await open({
    filename: dbPath,
    driver: sqlite3.Database
  });

  await initializeTables(dbInstance);
  await seedInitialData(dbInstance);

  return dbInstance;
}

async function initializeTables(db: Database) {
  await db.exec(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS companies (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      code TEXT NOT NULL UNIQUE,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sites (
      id TEXT PRIMARY KEY,
      company_id TEXT NOT NULL,
      name TEXT NOT NULL,
      code TEXT NOT NULL UNIQUE,
      location TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY(company_id) REFERENCES companies(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS areas (
      id TEXT PRIMARY KEY,
      site_id TEXT NOT NULL,
      name TEXT NOT NULL,
      code TEXT NOT NULL,
      FOREIGN KEY(site_id) REFERENCES sites(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS cavas (
      id TEXT PRIMARY KEY,
      area_id TEXT NOT NULL,
      site_id TEXT NOT NULL,
      name TEXT NOT NULL,
      code TEXT NOT NULL UNIQUE,
      type TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'NORMAL',
      min_temp_limit REAL NOT NULL,
      max_temp_limit REAL NOT NULL,
      min_humidity_limit REAL,
      max_humidity_limit REAL,
      alert_pending_duration_seconds INTEGER NOT NULL DEFAULT 300,
      last_communication_at TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY(site_id) REFERENCES sites(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS gateways (
      id TEXT PRIMARY KEY,
      cava_id TEXT NOT NULL,
      name TEXT NOT NULL,
      mac_address TEXT NOT NULL,
      serial_number TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'ONLINE',
      last_seen_at TEXT,
      FOREIGN KEY(cava_id) REFERENCES cavas(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS devices (
      id TEXT PRIMARY KEY,
      gateway_id TEXT NOT NULL,
      cava_id TEXT NOT NULL,
      name TEXT NOT NULL,
      device_code TEXT NOT NULL,
      FOREIGN KEY(gateway_id) REFERENCES gateways(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS sensor_types (
      id TEXT PRIMARY KEY,
      variable_name TEXT NOT NULL UNIQUE,
      unit TEXT NOT NULL,
      description TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sensors (
      id TEXT PRIMARY KEY,
      device_id TEXT NOT NULL,
      cava_id TEXT NOT NULL,
      sensor_type_id TEXT NOT NULL,
      name TEXT NOT NULL,
      code TEXT NOT NULL,
      FOREIGN KEY(device_id) REFERENCES devices(id) ON DELETE CASCADE,
      FOREIGN KEY(sensor_type_id) REFERENCES sensor_types(id)
    );

    CREATE TABLE IF NOT EXISTS telemetry (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sensor_id TEXT NOT NULL,
      cava_id TEXT NOT NULL,
      gateway_id TEXT NOT NULL,
      variable TEXT NOT NULL,
      value REAL NOT NULL,
      unit TEXT NOT NULL,
      quality TEXT NOT NULL DEFAULT 'GOOD',
      timestamp TEXT NOT NULL,
      received_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_telemetry_cava_time ON telemetry(cava_id, variable, timestamp DESC);
    CREATE INDEX IF NOT EXISTS idx_telemetry_sensor_time ON telemetry(sensor_id, timestamp DESC);

    CREATE TABLE IF NOT EXISTS alert_rules (
      id TEXT PRIMARY KEY,
      cava_id TEXT NOT NULL,
      variable TEXT NOT NULL,
      min_threshold REAL NOT NULL,
      max_threshold REAL NOT NULL,
      duration_seconds INTEGER NOT NULL DEFAULT 300,
      severity TEXT NOT NULL DEFAULT 'WARNING',
      enabled INTEGER NOT NULL DEFAULT 1,
      FOREIGN KEY(cava_id) REFERENCES cavas(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS alert_events (
      id TEXT PRIMARY KEY,
      cava_id TEXT NOT NULL,
      alert_rule_id TEXT,
      variable TEXT NOT NULL,
      current_value REAL NOT NULL,
      limit_value REAL NOT NULL,
      unit TEXT NOT NULL,
      severity TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'ACTIVE',
      triggered_at TEXT NOT NULL,
      resolved_at TEXT,
      acknowledged_at TEXT,
      acknowledged_by TEXT,
      notes TEXT,
      FOREIGN KEY(cava_id) REFERENCES cavas(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_alerts_cava_status ON alert_events(cava_id, status);
  `);
}

async function seedInitialData(db: Database) {
  const companyCount = await db.get<{ count: number }>('SELECT COUNT(*) as count FROM companies');
  if (companyCount && companyCount.count > 0) {
    return; // Ya inicializado
  }

  const now = new Date().toISOString();

  // 1. Empresa Mercaldas
  await db.run(
    'INSERT INTO companies (id, name, code, created_at) VALUES (?, ?, ?, ?)',
    ['COMP-MERCALDAS', 'Mercaldas S.A.', 'MERCALDAS', now]
  );

  // 2. Sede inicial CPC
  await db.run(
    'INSERT INTO sites (id, company_id, name, code, location, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    ['SITE-CPC', 'COMP-MERCALDAS', 'CPC Mercaldas', 'CPC', 'Manizales, Colombia', now]
  );

  // 3. Área Cavas
  await db.run(
    'INSERT INTO areas (id, site_id, name, code) VALUES (?, ?, ?, ?)',
    ['AREA-CAVAS-CPC', 'SITE-CPC', 'Área de Almacenamiento Frío', 'CAVAS']
  );

  // 4. Tipos de sensores
  await db.run('INSERT INTO sensor_types (id, variable_name, unit, description) VALUES (?, ?, ?, ?)', [
    'ST-TEMP', 'temperature', '°C', 'Sensor de temperatura industrial PT100/NTC'
  ]);
  await db.run('INSERT INTO sensor_types (id, variable_name, unit, description) VALUES (?, ?, ?, ?)', [
    'ST-HUM', 'humidity', '%', 'Sensor de humedad relativa capacitivo'
  ]);

  // 5. Cavas iniciales de CPC (2 de enfriamiento, 3 de congelamiento)
  const cavasData = [
    {
      id: 'CAVA-01',
      name: 'Cava 01 — Enfriamiento A',
      code: 'CPC-CAVA-01',
      type: 'REFRIGERATION',
      minTemp: 1.0,
      maxTemp: 6.0,
      minHum: 60.0,
      maxHum: 85.0
    },
    {
      id: 'CAVA-02',
      name: 'Cava 02 — Enfriamiento B',
      code: 'CPC-CAVA-02',
      type: 'REFRIGERATION',
      minTemp: 0.0,
      maxTemp: 5.0,
      minHum: 65.0,
      maxHum: 88.0
    },
    {
      id: 'CAVA-03',
      name: 'Cava 03 — Congelamiento 1',
      code: 'CPC-CAVA-03',
      type: 'FREEZING',
      minTemp: -24.0,
      maxTemp: -16.0,
      minHum: null,
      maxHum: null
    },
    {
      id: 'CAVA-04',
      name: 'Cava 04 — Congelamiento 2',
      code: 'CPC-CAVA-04',
      type: 'FREEZING',
      minTemp: -25.0,
      maxTemp: -18.0,
      minHum: null,
      maxHum: null
    },
    {
      id: 'CAVA-05',
      name: 'Cava 05 — Congelamiento 3',
      code: 'CPC-CAVA-05',
      type: 'FREEZING',
      minTemp: -22.0,
      maxTemp: -15.0,
      minHum: null,
      maxHum: null
    }
  ];

  for (const cava of cavasData) {
    await db.run(
      `INSERT INTO cavas (
        id, area_id, site_id, name, code, type, status,
        min_temp_limit, max_temp_limit, min_humidity_limit, max_humidity_limit,
        alert_pending_duration_seconds, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        cava.id,
        'AREA-CAVAS-CPC',
        'SITE-CPC',
        cava.name,
        cava.code,
        cava.type,
        'NORMAL',
        cava.minTemp,
        cava.maxTemp,
        cava.minHum,
        cava.maxHum,
        180, // 3 minutos de permanencia por defecto
        now
      ]
    );

    // Gateway para cada cava
    const gatewayId = `GW-${cava.id}`;
    await db.run(
      `INSERT INTO gateways (id, cava_id, name, mac_address, serial_number, status, last_seen_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        gatewayId,
        cava.id,
        `Gateway IoT ${cava.code}`,
        `AA:BB:CC:DD:00:${cava.id.slice(-2)}`,
        `GW-SN-${cava.id}`,
        'ONLINE',
        now
      ]
    );

    // Dispositivo para cada cava
    const deviceId = `DEV-${cava.id}`;
    await db.run(
      `INSERT INTO devices (id, gateway_id, cava_id, name, device_code)
       VALUES (?, ?, ?, ?, ?)`,
      [deviceId, gatewayId, cava.id, `Transmisor Multivariable ${cava.code}`, `DEV-CODE-${cava.id}`]
    );

    // Sensor de Temperatura
    await db.run(
      `INSERT INTO sensors (id, device_id, cava_id, sensor_type_id, name, code)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [`SN-TEMP-${cava.id}`, deviceId, cava.id, 'ST-TEMP', `Sensor Temp ${cava.code}`, `ST-${cava.id}`]
    );

    // Regla de alerta Temperatura Alta
    await db.run(
      `INSERT INTO alert_rules (id, cava_id, variable, min_threshold, max_threshold, duration_seconds, severity, enabled)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        `RULE-TEMP-HIGH-${cava.id}`,
        cava.id,
        'temperature',
        cava.minTemp,
        cava.maxTemp,
        180,
        'CRITICAL',
        1
      ]
    );

    // Si tiene humedad (cavas de enfriamiento), agregar sensor y regla de humedad
    if (cava.minHum !== null && cava.maxHum !== null) {
      await db.run(
        `INSERT INTO sensors (id, device_id, cava_id, sensor_type_id, name, code)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [`SN-HUM-${cava.id}`, deviceId, cava.id, 'ST-HUM', `Sensor Humedad ${cava.code}`, `SH-${cava.id}`]
      );

      await db.run(
        `INSERT INTO alert_rules (id, cava_id, variable, min_threshold, max_threshold, duration_seconds, severity, enabled)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          `RULE-HUM-HIGH-${cava.id}`,
          cava.id,
          'humidity',
          cava.minHum,
          cava.maxHum,
          180,
          'WARNING',
          1
        ]
      );
    }
  }

  console.log('✅ Base de datos relacional inicializada con la jerarquía completa de Mercaldas CPC.');
}
