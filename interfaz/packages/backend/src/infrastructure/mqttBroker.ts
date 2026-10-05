import Aedes from 'aedes';
import { createServer } from 'net';
import mqtt from 'mqtt';
import { ioTRepository } from './repositories';
import { alertEngine } from '../services/alertEngine';
import { MQTTTelemetryPayload, TelemetryReading } from '../domain/types';
import { Server as SocketIOServer } from 'socket.io';

export class MQTTBrokerService {
  private aedes: Aedes;
  private server: any;
  private client: mqtt.MqttClient | null = null;
  private ioServer: SocketIOServer | null = null;

  constructor() {
    this.aedes = new Aedes();
  }

  setSocketServer(io: SocketIOServer) {
    this.ioServer = io;
  }

  start(defaultPort = 1883) {
    const brokerUrl = process.env.MQTT_BROKER_URL;
    const enableEmbedded = process.env.ENABLE_EMBEDDED_BROKER !== 'false';

    if (enableEmbedded && !brokerUrl) {
      this.server = createServer(this.aedes.handle);
      this.server.listen(defaultPort, () => {
        console.log(`📡 Broker MQTT Embebido (Aedes) escuchando en puerto TCP ${defaultPort}`);
        this.connectClient(`mqtt://127.0.0.1:${defaultPort}`);
      });

      this.aedes.on('client', (client) => {
        console.log(`🔌 Gateway IoT conectado a Broker MQTT Embebido: [${client.id}]`);
      });

      this.aedes.on('clientDisconnect', (client) => {
        console.log(`❌ Gateway IoT desconectado de Broker MQTT Embebido: [${client.id}]`);
      });
    } else {
      const targetUrl = brokerUrl || `mqtt://127.0.0.1:${defaultPort}`;
      console.log(`🌍 Conectando Ingestor Backend a Broker MQTT Externo / HiveMQ Cloud: ${targetUrl}`);
      this.connectClient(targetUrl);
    }
  }

  private connectClient(brokerUrl: string) {
    const username = process.env.MQTT_USERNAME;
    const password = process.env.MQTT_PASSWORD;

    const options: mqtt.IClientOptions = {
      clientId: `backend-ingestor-${Math.random().toString(16).substring(2, 8)}`,
      reconnectPeriod: 3000,
      rejectUnauthorized: false // Para compatibilidad con certificados TLS de brokers en la nube
    };

    if (username) options.username = username;
    if (password) options.password = password;

    this.client = mqtt.connect(brokerUrl, options);

    this.client.on('connect', () => {
      console.log(`✅ Backend Ingestor conectado exitosamente al Broker MQTT: ${brokerUrl}`);
      console.log('📡 Suscrito a topic: mercaldas/#');
      this.client?.subscribe('mercaldas/#');
    });

    this.client.on('error', (err) => {
      console.error(`❌ Error en conexión MQTT con Broker (${brokerUrl}):`, err.message);
    });

    this.client.on('message', async (topic, message) => {
      try {
        const payloadStr = message.toString();
        const data: MQTTTelemetryPayload = JSON.parse(payloadStr);

        await this.handleIncomingTelemetry(topic, data);
      } catch (err) {
        console.error(`⚠️ Error procesando mensaje MQTT en topic ${topic}:`, err);
      }
    });
  }

  private async handleIncomingTelemetry(topic: string, data: MQTTTelemetryPayload) {
    if (!data.cavaId || !data.readings || !Array.isArray(data.readings)) {
      return;
    }

    const receivedAt = new Date().toISOString();

    for (const item of data.readings) {
      const reading: TelemetryReading = {
        cavaId: data.cavaId,
        gatewayId: data.gatewayId || 'GW-UNKNOWN',
        sensorId: item.sensorId || `SN-${item.variable}-${data.cavaId}`,
        variable: item.variable,
        value: item.value,
        unit: item.unit,
        quality: item.quality || 'GOOD',
        timestamp: data.timestamp || receivedAt,
        receivedAt
      };

      // 1. Guardar en Base de Datos
      await ioTRepository.saveTelemetry(reading);

      // 2. Procesar con Motor de Alertas
      await alertEngine.processTelemetry(reading);

      // 3. Notificar en Tiempo Real a Clientes WebSockets
      if (this.ioServer) {
        this.ioServer.emit('telemetry:new', reading);
      }
    }
  }
}

export const mqttBrokerService = new MQTTBrokerService();
