import express from 'express';
import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import { apiRouter } from './http/routes';
import { mqttBrokerService } from './infrastructure/mqttBroker';
import { alertEngine } from './services/alertEngine';
import { getDatabase } from './infrastructure/database';

dotenv.config();

const app = express();
const httpServer = createServer(app);

const io = new SocketIOServer(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE']
  }
});

app.use(cors());
app.use(express.json());

// API REST
app.use('/api', apiRouter);

app.get('/health', (req, res) => {
  res.json({ status: 'UP', service: 'Mercaldas IoT Backend Core', timestamp: new Date().toISOString() });
});

// Sockets Connection
io.on('connection', (socket) => {
  console.log(`⚡ Cliente Web conectado a WebSockets: [${socket.id}]`);

  socket.on('disconnect', () => {
    console.log(`🔌 Cliente Web desconectado: [${socket.id}]`);
  });
});

async function main() {
  try {
    // 1. Inicializar Base de Datos Relacional y Semilla
    await getDatabase();

    // 2. Conectar WebSockets con Ingestor y Motor de Alertas
    mqttBrokerService.setSocketServer(io);
    alertEngine.setSocketServer(io);

    // 3. Iniciar Broker MQTT Embebido (Aedes) en Puerto 1883
    const mqttPort = Number(process.env.MQTT_PORT || 1883);
    mqttBrokerService.start(mqttPort);

    // 4. Iniciar Vigilante de Comunicaciones (Watchdog)
    alertEngine.startWatchdog(30000);

    // 5. Iniciar Servidor HTTP & REST API en Puerto 4000
    const httpPort = Number(process.env.PORT || 4000);
    httpServer.listen(httpPort, () => {
      console.log(`🚀 Servidor Backend Mercaldas IoT iniciado en http://localhost:${httpPort}`);
    });
  } catch (err) {
    console.error('❌ Error fatal iniciando backend:', err);
    process.exit(1);
  }
}

main();
