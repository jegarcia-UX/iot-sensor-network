# 🛰️ PLATAFORMA IoT INDUSTRIAL PARA MONITOREO DE CAVAS — MERCALDAS

Plataforma IoT profesional, robusta y escalable diseñada para el monitoreo en tiempo real de cavas de refrigeración y congelamiento de la empresa **Mercaldas**.

El sistema cuenta con una arquitectura desacoplada event-driven preparada para crecer desde la sede inicial **CPC** hacia múltiples sedes, cavas, gateways, dispositivos y sensores industriales.

---

## 🏗️ ARQUITECTURA DEL SISTEMA

```text
SENSORES IoT (Cavas CPC 01 .. 05)
       │
       ▼
GATEWAYS IoT (MQTT Payload JSON)
       │
       ▼
MQTT BROKER EMBEBIDO (Aedes TCP / Puerto 1883)
       │
       ▼
BACKEND INGESTION & ALERT ENGINE (Node.js + TypeScript + Fastify/Express)
       │
       ├──────────────────────────────┬──────────────────────────────┐
       ▼                              ▼                              ▼
DATABASE & TIME-SERIES      WEBWATCHDOG & ALERT ENGINE      WEBSOCKETS DISPATCHER
(PostgreSQL / SQLite)       (Permanencia + Auto-Recovery)   (Socket.io - Puertos REST/WS 4000)
                                                                     │
                                                                     ▼
                                                          FRONTEND INDUSTRIAL WEB
                                                          (React + Vite + Recharts + Dark UI)
```

---

## 📋 CARACTERÍSTICAS PRINCIPALES

1. **Modelo de Entidades Genérico (Zero Logic Hardcoding)**:
   - Jerarquía conceptual pura: `Company → Site → Area → Cava → Gateway → Device → Sensor → SensorType`.
   - Adición dinámica de nuevas sedes, cavas o sensores sin modificar código.

2. **Ingestión MQTT & Estandarización de Datos**:
   - Broker MQTT embebido (Aedes) listo para desarrollo local.
   - Topics estandarizados: `mercaldas/{siteCode}/{cavaCode}/{gatewayId}/telemetry`.
   - Soporte para datos multivariable (temperatura °C, humedad %, calidad del dato `GOOD/BAD`).

3. **Motor de Alertas Inteligente con Ventana de Permanencia (Windowing)**:
   - Evita falsos positivos por fluctuaciones o aperturas breves de puerta mediante evaluador de tiempo de permanencia configurable por cava (ej. 3 minutos).
   - **Vigilante de Conectividad (Heartbeat Watchdog)**: Detecta inactividad de comunicación de gateways y pasa la cava a estado `OFFLINE`.
   - Recuperación y resolución automática al restablecerse el rango normal.

4. **Dashboard Industrial Premium (UX/UI)**:
   - Interfaz visual oscura con glassmorphism, badges de estado animados con pulso (`NORMAL`, `ADVERTENCIA`, `CRÍTICO`, `DESCONECTADO`).
   - Gráficas interactivas Recharts con zonas límite min/max, tooltips enriquecidos y rangos temporales (`1h`, `6h`, `12h`, `24h`).
   - Centro de gestión operacional de alertas con función de **Reconocimiento por Operador (`Acknowledge`)**.
   - Modal de configuración de umbrales dinámicos en caliente.

5. **Simulador IoT Industrial Desacoplado**:
   - Genera datos de telemetría física realista para las 5 cavas de la sede CPC (2 de enfriamiento, 3 de congelamiento).
   - Incluye inyección de escenarios de sobretemperatura por apertura prolongada de puerta y deriva de congelador.

---

## ⚙️ REQUISITOS PREVIOS

* Node.js v18+ o v20+
* npm v9+

---

## 🚀 INSTRUCCIONES DE EJECUCIÓN PASO A PASO

### 1. Clonar / Navegar al directorio del proyecto:
```bash
cd c:\Users\Edwin_Garcia\Desktop\MERCALDAS\Proyectos\sensores\interfaz
```

### 2. Instalar dependencias del monorepo:
```bash
npm install
```

### 3. Iniciar todo el ecosistema (Backend + MQTT Broker + Frontend + Simulador IoT):
```bash
npm run dev
```

Este comando levantará concurrentemente:
- 📡 **Broker MQTT Embebido**: `mqtt://localhost:1883`
- 🚀 **Backend API REST & WebSockets**: `http://localhost:4000`
- 💻 **Frontend Web Industrial**: `http://localhost:3000`
- 🤖 **Simulador IoT Mercaldas CPC**: Publicando telemetría simulada cada 4 segundos.

---

## 🧪 EJECUCIÓN DE PRUEBAS AUTOMÁTICAS

Para ejecutar las pruebas unitarias e integración de la base de datos relacional y motor de alertas:

```bash
npm test
```

---

## 📁 ESTRUCTURA DEL PROYECTO

```text
sensores/interfaz/
├── packages/
│   ├── backend/             # Servidor API, SQLite Database, Ingestor MQTT Aedes, Alert Engine
│   │   ├── src/
│   │   │   ├── domain/      # Entidades y tipos estritos TypeScript
│   │   │   ├── http/        # Controladores REST API
│   │   │   ├── infrastructure/ # DB Layer, Broker MQTT, Sockets
│   │   │   ├── services/    # Motor de Alertas & Vigilante Watchdog
│   │   │   └── tests/       # Suite de pruebas automatizadas
│   │
│   ├── frontend/            # Dashboard Web Industrial React + Vite + Recharts
│   │   ├── src/
│   │   │   ├── components/  # CavaCard, MetricCard, TemperatureChart, StatusBadge, Navbar
│   │   │   ├── modules/     # DashboardOverview, SiteCPCView, CavaDetailView, AlertsCenter
│   │   │   ├── services/    # API & WebSocket client
│   │   │   ├── stores/      # Zustand store global
│   │   │   └── styles/      # Tema visual oscuro industrial (Glassmorphism)
│   │
│   └── simulator/           # Simulador IoT independiente para 5 cavas CPC
│       └── src/
│           └── simulator.ts # Generador de datos y escenarios de sobretemperatura
│
├── package.json             # Scripts raíz monorepo y concurrencia
└── README.md
```

---

## 📄 DOCUMENTACIÓN DE EXPANSÍON DE EXPEDIENTES (GUÍA HOW-TO)

### ¿Cómo agregar una nueva Sede?
Inserta un registro en la tabla `sites`:
```sql
INSERT INTO sites (id, company_id, name, code, location, created_at)
VALUES ('SITE-02', 'COMP-MERCALDAS', 'Sede Palogrande', 'PALOGRANDE', 'Manizales', DATETIME('now'));
```

### ¿Cómo agregar una nueva Cava?
Inserta en la tabla `cavas` asociándola al `site_id`:
```sql
INSERT INTO cavas (id, area_id, site_id, name, code, type, status, min_temp_limit, max_temp_limit, created_at)
VALUES ('CAVA-06', 'AREA-CAVAS-CPC', 'SITE-CPC', 'Cava 06 — Congelamiento 4', 'CPC-CAVA-06', 'FREEZING', 'NORMAL', -24.0, -16.0, DATETIME('now'));
```

El Frontend y Backend la detectarán automáticamente y la renderizarán en el dashboard sin requerir cambios de código.
