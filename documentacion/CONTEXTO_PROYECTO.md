# CONTEXTO COMPLETO — PROYECTO IoT MERCALDAS
**Ingeniero:** Edwin García | jhogarciacu@unal.edu.co  
**Empresa:** Mercaldas — Planta de procesamiento de carnes, Colombia  
**Objetivo:** Sistema de monitoreo industrial de temperatura y humedad en 15 cavas frigoríficas

---

## 1. DESCRIPCIÓN GENERAL

Sistema IoT industrial que monitorea temperatura y humedad en tiempo real en las cavas frigoríficas de Mercaldas. Los datos se transmiten por red mesh Thread (OpenThread) desde los nodos sensores hasta gateways Raspberry Pi, y de ahí a la nube vía MQTT hacia ThingsBoard Cloud para visualización y alertas.

---

## 2. ARQUITECTURA DEL SISTEMA

```
[15 Nodos Sensor ESP32-C6]
        │ Thread 802.15.4 (mesh, 2.4GHz)
        ▼
[2 Gateways Raspberry Pi 4B + nRF52840 USB]
        │ WiFi / Ethernet → MQTT
        ▼
[Mosquitto local + Node-RED alertas]
        │
        ▼
[ThingsBoard Cloud — Dashboard remoto]
```

---

## 3. DISTRIBUCIÓN DE CAVAS

**Total: 15 cavas frigoríficas**

| Tipo | Cantidad | Temperatura | Sensor | Parámetros |
|------|----------|-------------|--------|------------|
| Congelamiento | 3 | -18°C a -25°C | DS18B20 sonda inoxidable | Solo temperatura |
| Refrigeración | 12 | 0°C a +8°C | SHT40-AD1B-R2 breakout | Temperatura + Humedad |

---

## 4. HARDWARE — NODO SENSOR

### Componentes principales por nodo:
- **MCU:** ESP32-C6-WROOM-1U-N4 (Thread 802.15.4 + WiFi6 + BLE5)
- **Sensor congelamiento:** DS18B20 sonda inoxidable (1-Wire, -55°C a +125°C)
- **Sensor refrigeración:** SHT40-AD1B-R2 breakout I2C (±0.2°C / ±1.8%RH)
- **Regulador:** AMS1117-3.3 SOT-223 (5V → 3.3V, 1A)
- **Alimentación:** Adaptador USB 5V/2A de pared (no DIN rail)
- **Batería respaldo:** LiFePO4 18650 (3.2V) + TP5000 cargador + BMS DW01A
- **Alarma local:** Buzzer activo 5V + transistor BC547 NPN
- **Antena:** Conector U.FL + antena externa 2.4GHz

### GPIOs asignados ESP32-C6:
| GPIO | Función |
|------|---------|
| GPIO20 | 1-Wire DS18B20 (cavas congelamiento) |
| GPIO8 | I2C SDA → SHT40 (cavas refrigeración) |
| GPIO10 | I2C SCL → SHT40 (cavas refrigeración) |
| GPIO6 | Buzzer (BC547 base, vía R 1kΩ) |
| GPIO16 | UART TX (programación) |
| GPIO17 | UART RX (programación) |
| GPIO9 | BOOT button (strapping pin) |
| EN | RESET button |

### Circuito de alimentación:
```
DC-005 (5V) → D1(1N5819) → +5V_BUS
                              ├─ C3(1000µF) + C1(1µF) → GND  [filtro entrada]
                              ├─ AMS1117-3.3 VIN
                              │     VOUT → +3V3_BUS
                              │              ├─ C4(10µF) + C5(100nF) → GND
                              │              └─ ESP32 3V3, Sensores, Pull-ups
                              └─ J_BAT pin1 → Módulo TP5000 externo
                                               └─ LiFePO4 → BMS → D2(1N5819) → +3V3_BUS
```

### Circuito buzzer:
```
+5V → Buzzer(+)
      Buzzer(−) → Colector BC547
                  Emisor BC547 → GND
GPIO6 → R2(1kΩ) → Base BC547
```

### Pull-ups I2C (solo versión SHT40):
```
+3V3 → R_SDA(4.7kΩ) → SDA → GPIO8 → SHT40.SDA
+3V3 → R_SCL(4.7kΩ) → SCL → GPIO10 → SHT40.SCL
```

### Pull-up 1-Wire (solo versión DS18B20):
```
+3V3 → R_1W(4.7kΩ) → ONE_WIRE → GPIO20 → DS18B20.DATA
```

### PCB — DOS VERSIONES del mismo diseño:
- **Versión A (congelamiento):** poblar J_DS + R_1W. Firmware DS18B20.
- **Versión B (refrigeración):** poblar J_SHT + R_SDA + R_SCL. Firmware SHT40.

---

## 5. HARDWARE — GATEWAY

| Componente | Descripción |
|------------|-------------|
| Raspberry Pi 4B 4GB | Gateway principal, corre OTBR + Node-RED + Mosquitto |
| nRF52840 USB Dongle | Radio Thread RCP vía USB (OpenThread Border Router) |
| MicroSD 32GB Samsung PRO Endurance | OS + almacenamiento 24/7 |
| Case RPi4 con disipadores + fan | Refrigeración activa |
| Fuente USB-C 5V/3A oficial RPi | Alimentación gateway |

**Ubicación gateway:** oficinas centrales (no en cavas). 2 gateways para redundancia.

---

## 6. SOFTWARE

### Nodo Sensor (ESP32-C6, ESP-IDF):
- Firmware en C (ESP-IDF v5.x)
- Red Thread: dataset fijo MercaldasNet (PAN 0xABCD, Canal 15)
- Network Key: `b8f8b097868b7556f65d6a2e12664973`
- Protocolo: UDP multicast ff03::1 puerto 5683
- Sensor configurado como End Device (nunca router/leader)
- Envío JSON: `{"mac":"XX:XX","room":N,"temp":T,"hum":H,"unit":"C"}`

### Gateway (Raspberry Pi 4B):
- OpenThread Border Router (OTBR) con nRF52840 USB dongle
- Mosquitto MQTT broker local
- Node-RED: lógica de alertas locales, procesamiento
- MQTT → ThingsBoard Cloud para dashboard remoto

### Dashboard:
- **ThingsBoard Cloud** (capa gratuita para MVP)
- Dispositivos, widgets de temperatura/humedad, alertas por email/notificación

---

## 7. THREAD — CONFIGURACIÓN DE RED

```
Red: MercaldasNet
Canal: 15
PAN ID: 0xABCD
Network Key: b8f8b097868b7556f65d6a2e12664973
Dataset hex completo:
0e0800000000000100004a0300001335060004001fffe002080ba9488357e799ab
0708fd7dbbcee05d691b0510b8f8b097868b7556f65d6a2e1266497304107f71f
684803d371cb0a02099e286d1320c0402a0f7f8000300000f030c4d657263616c
6461734e65740102abcd
```

**Gateway:** llama `otThreadBecomeLeader()` con weight=255 para ser líder permanente.  
**Sensor:** `otThreadSetRouterEligible(false)` para ser siempre End Device.

---

## 8. FABRICACIÓN PCB

- **Software diseño:** EasyEDA
- **Fabricación:** CNC 3018 Pro (alquilada) fresando FR4 doble cara
- **Parámetros CNC:** traza mínima 0.8mm, clearance 0.8mm, drill 0.8mm
- **Brocas:** V-bits 30° para trazas, planas para desbaste, drill 0.8mm para vias
- **Acabado:** barniz de conformal coating para protección humedad
- **Enclosure:** IP67 para los nodos sensor

---

## 9. ARCHIVOS DEL PROYECTO

| Archivo | Descripción |
|---------|-------------|
| `BOM.xlsx` | Lista de materiales completa con precios COP |
| `gateway_main.c` | Firmware gateway ESP32-C6 (Thread leader + UDP) |
| `sensor_main.c` | Firmware sensor ESP32-C6 (Thread child + envío datos) |
| `CONTEXTO_PROYECTO.md` | Este documento |

**Ruta:** `C:\Users\Edwin_Garcia\Desktop\MERCALDAS\Proyectos\sensores\`

---

## 10. ESTADO ACTUAL DEL PROYECTO

| Tarea | Estado |
|-------|--------|
| Comunicación Thread ESP32-C6 gateway↔sensor | ✅ Funcionando |
| BOM completo con precios COP | ✅ Listo (BOM.xlsx) |
| Documentos técnico y ejecutivo para gerencia | ✅ Listos |
| Presentación gerencial | ✅ Lista |
| Esquemático PCB nodo sensor en EasyEDA | 🔄 En progreso |
| Esquemático PCB gateway | ⏳ Pendiente |
| Firmware DS18B20 + SHT40 + deep sleep | ⏳ Pendiente |
| Firmware gateway WiFi + MQTT + ThingsBoard | ⏳ Pendiente |
| Configuración ThingsBoard dashboard | ⏳ Pendiente |
| Ruteo PCB + Gerbers + fabricación | ⏳ Pendiente |
| Instalación física en Mercaldas | ⏳ Pendiente |

---

## 11. DECISIONES TÉCNICAS TOMADAS

- **No se usa ESP32-C6 como gateway** → Raspberry Pi 4B más robusto, soporta Node-RED
- **No se usa DIN rail PSU** → Adaptador USB 5V/2A de pared, más económico
- **No se usa LM2596** → AMS1117-3.3 lineal, sin ruido RF cerca del radio Thread
- **No se usa buffer 1-Wire** → Pull-up 4.7kΩ suficiente hasta 30m de cable
- **ThingsBoard Cloud** → MVP gratuito antes de plataforma propia
- **Buzzer 5V + BC547** → Alarma local económica, ~$4.000 COP por nodo
- **Batería LiFePO4** → Respaldo por nodo; UPS cubre cortes generales
- **TP5000 módulo externo** → Sin stock en LCSC, se conecta por header J_BAT
- **SHT40 breakout** → Package DFN-4 difícil de soldar; usar módulo breakout
- **Dos versiones PCB** → Mismo diseño, diferente poblado según tipo de cava

---

## 12. ALERTAS IMPLEMENTADAS

| Condición | Acción |
|-----------|--------|
| Temperatura fuera de rango | GPIO6 → BC547 → Buzzer 5V activado |
| Temperatura fuera de rango | Alerta ThingsBoard → notificación remota |
| Puerta abierta mucho tiempo | (Pendiente: reed switch en GPIO2) |

**Rangos normales:**
- Cavas congelamiento: -18°C a -25°C
- Cavas refrigeración: 0°C a +8°C, humedad 85-95%RH
