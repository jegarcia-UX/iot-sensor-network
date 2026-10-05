import mqtt from 'mqtt';
import dotenv from 'dotenv';

dotenv.config();

interface CavaSimConfig {
  cavaId: string;
  gatewayId: string;
  deviceId: string;
  type: 'REFRIGERATION' | 'FREEZING';
  baseTemp: number;
  baseHum?: number;
  tempNoise: number;
  humNoise?: number;
  anomaly?: 'NORMAL' | 'DOOR_OPEN' | 'COOLING_FAILURE' | 'OFFLINE';
}

const cavas: CavaSimConfig[] = [
  {
    cavaId: 'CAVA-01',
    gatewayId: 'GW-CAVA-01',
    deviceId: 'DEV-CAVA-01',
    type: 'REFRIGERATION',
    baseTemp: 3.5,
    baseHum: 72.0,
    tempNoise: 0.3,
    humNoise: 1.2
  },
  {
    cavaId: 'CAVA-02',
    gatewayId: 'GW-CAVA-02',
    deviceId: 'DEV-CAVA-02',
    type: 'REFRIGERATION',
    baseTemp: 2.8,
    baseHum: 76.0,
    tempNoise: 0.4,
    humNoise: 1.5
  },
  {
    cavaId: 'CAVA-03',
    gatewayId: 'GW-CAVA-03',
    deviceId: 'DEV-CAVA-03',
    type: 'FREEZING',
    baseTemp: -19.5,
    tempNoise: 0.5
  },
  {
    cavaId: 'CAVA-04',
    gatewayId: 'GW-CAVA-04',
    deviceId: 'DEV-CAVA-04',
    type: 'FREEZING',
    baseTemp: -21.2,
    tempNoise: 0.6
  },
  {
    cavaId: 'CAVA-05',
    gatewayId: 'GW-CAVA-05',
    deviceId: 'DEV-CAVA-05',
    type: 'FREEZING',
    baseTemp: -18.8,
    tempNoise: 0.4
  }
];

let tick = 0;
const brokerUrl = process.env.MQTT_BROKER_URL || 'mqtt://127.0.0.1:1883';
const username = process.env.MQTT_USERNAME;
const password = process.env.MQTT_PASSWORD;

console.log(`🚀 Conectando Simulador IoT Industrial a Broker MQTT: ${brokerUrl}`);

const options: mqtt.IClientOptions = {
  clientId: `simulator-${Math.random().toString(16).substring(2, 8)}`,
  reconnectPeriod: 3000,
  rejectUnauthorized: false
};

if (username) options.username = username;
if (password) options.password = password;

const client = mqtt.connect(brokerUrl, options);

client.on('connect', () => {
  console.log('✅ Simulador IoT conectado exitosamente al Broker MQTT');
  console.log('📡 Publicando telemetría simulada para 5 cavas en CPC cada 4 segundos...\n');

  setInterval(sendTelemetry, 4000);
});

client.on('error', (err) => {
  console.error('❌ Error de conexión en el Simulador MQTT:', err.message);
});

function sendTelemetry() {
  tick++;
  const timestamp = new Date().toISOString();

  // Ocasionalmente inyectar un escenario controlado para probar el motor de alertas
  // Ej: En el tick 15 a 30, la Cava 01 experimenta subida de temperatura por apertura de puerta
  const isCava1DoorOpen = tick >= 12 && tick <= 25;
  // Ej: En el tick 20 a 35, la Cava 03 experimenta derivación de congelador
  const isCava3FreezerDrift = tick >= 20 && tick <= 40;

  for (const c of cavas) {
    if (c.anomaly === 'OFFLINE') continue;

    let currentTemp = c.baseTemp + Math.sin(tick / 5) * 0.4 + (Math.random() - 0.5) * c.tempNoise;
    let currentHum = c.baseHum !== undefined ? c.baseHum + Math.cos(tick / 4) * 1.5 + (Math.random() - 0.5) * (c.humNoise || 1) : undefined;

    // Aplicar anomalía simulada si aplica
    if (c.cavaId === 'CAVA-01' && isCava1DoorOpen) {
      currentTemp += (tick - 11) * 0.45; // Sube gradualmente hasta 8-9 °C (Alerta CRÍTICA)
      if (currentHum !== undefined) currentHum += (tick - 11) * 0.8;
    }

    if (c.cavaId === 'CAVA-03' && isCava3FreezerDrift) {
      currentTemp += (tick - 19) * 0.55; // Sube desde -19.5 °C a -11 °C (Alerta CRÍTICA)
    }

    const topic = `mercaldas/CPC/${c.cavaId}/${c.gatewayId}/telemetry`;

    const readings: any[] = [
      {
        sensorId: `SN-TEMP-${c.cavaId}`,
        variable: 'temperature',
        value: Number(currentTemp.toFixed(1)),
        unit: '°C',
        quality: 'GOOD'
      }
    ];

    if (currentHum !== undefined) {
      readings.push({
        sensorId: `SN-HUM-${c.cavaId}`,
        variable: 'humidity',
        value: Number(currentHum.toFixed(1)),
        unit: '%',
        quality: 'GOOD'
      });
    }

    const payload = {
      timestamp,
      gatewayId: c.gatewayId,
      deviceId: c.deviceId,
      cavaId: c.cavaId,
      readings
    };

    client.publish(topic, JSON.stringify(payload), { qos: 0 });
    console.log(`[${timestamp.slice(11, 19)}] 📡 Telemetría enviada -> ${c.cavaId}: Temp ${readings[0].value} °C ${readings[1] ? '| Hum ' + readings[1].value + ' %' : ''}`);
  }
}
