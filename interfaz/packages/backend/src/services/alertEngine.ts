import { ioTRepository } from '../infrastructure/repositories';
import { TelemetryReading, CavaStatus, AlertEvent, AlertSeverity } from '../domain/types';
import { Server as SocketIOServer } from 'socket.io';

interface PendingViolation {
  cavaId: string;
  variable: string;
  firstSeenAt: number;
  lastValue: number;
  limitValue: number;
  unit: string;
  severity: AlertSeverity;
}

export class AlertEngine {
  private pendingViolations: Map<string, PendingViolation> = new Map();
  private ioServer: SocketIOServer | null = null;
  private watchdogInterval: NodeJS.Timeout | null = null;

  setSocketServer(io: SocketIOServer) {
    this.ioServer = io;
  }

  startWatchdog(intervalMs = 30000) {
    if (this.watchdogInterval) clearInterval(this.watchdogInterval);

    this.watchdogInterval = setInterval(async () => {
      await this.checkCommunicationStatus();
    }, intervalMs);
  }

  async processTelemetry(reading: TelemetryReading): Promise<void> {
    const { cavaId, variable, value, unit, timestamp } = reading;
    const cava = await ioTRepository.getCavaById(cavaId);
    if (!cava) return;

    // Actualizar última comunicación de la cava
    await ioTRepository.updateCavaStatus(cavaId, cava.status, timestamp);

    const rules = await ioTRepository.getAlertRulesForCava(cavaId);
    const rule = rules.find((r) => r.variable === variable);

    if (!rule || !rule.enabled) {
      await this.evalCavaGeneralStatus(cavaId);
      return;
    }

    const isOutOfRange = value < rule.minThreshold || value > rule.maxThreshold;
    const violationKey = `${cavaId}:${variable}`;

    if (isOutOfRange) {
      const limitValue = value > rule.maxThreshold ? rule.maxThreshold : rule.minThreshold;
      const now = Date.now();

      if (!this.pendingViolations.has(violationKey)) {
        // Registrar inicio de la violación
        this.pendingViolations.set(violationKey, {
          cavaId,
          variable,
          firstSeenAt: now,
          lastValue: value,
          limitValue,
          unit,
          severity: rule.severity
        });
      } else {
        const pending = this.pendingViolations.get(violationKey)!;
        pending.lastValue = value;

        const durationElapsedSeconds = (now - pending.firstSeenAt) / 1000;

        // Si ha superado el tiempo de permanencia requerido (ej. 3 minutos / 180s)
        if (durationElapsedSeconds >= rule.durationSeconds) {
          // Verificar si ya hay una alerta activa para evitar duplicados
          const activeAlerts = await ioTRepository.getActiveAlerts();
          const existingAlert = activeAlerts.find(
            (a) => a.cavaId === cavaId && a.variable === variable
          );

          if (!existingAlert) {
            const newAlert = await ioTRepository.createAlertEvent({
              cavaId,
              cavaName: cava.name,
              siteId: cava.siteId,
              alertRuleId: rule.id,
              variable,
              currentValue: value,
              limitValue,
              unit,
              severity: rule.severity,
              status: 'ACTIVE',
              triggeredAt: new Date().toISOString(),
              notes: `Variable ${variable} (${value} ${unit}) fuera de rango [${rule.minThreshold} .. ${rule.maxThreshold}] durante ${Math.round(durationElapsedSeconds)}s`
            });

            console.log(`⚠️ ALERTA GENERADA [${rule.severity}]: ${cava.name} - ${variable} = ${value} ${unit}`);

            if (this.ioServer) {
              this.ioServer.emit('alert:new', newAlert);
            }
          }
        }
      }
    } else {
      // Si volvió al rango normal, resolver alertas pendientes y registradas
      if (this.pendingViolations.has(violationKey)) {
        this.pendingViolations.delete(violationKey);
      }

      await ioTRepository.resolveActiveAlertsForCava(cavaId, variable);
    }

    await this.evalCavaGeneralStatus(cavaId);
  }

  private async evalCavaGeneralStatus(cavaId: string): Promise<CavaStatus> {
    const cava = await ioTRepository.getCavaById(cavaId);
    if (!cava) return 'NORMAL';

    const activeAlerts = await ioTRepository.getActiveAlerts();
    const cavaAlerts = activeAlerts.filter((a) => a.cavaId === cavaId);

    let newStatus: CavaStatus = 'NORMAL';

    if (cavaAlerts.some((a) => a.severity === 'CRITICAL')) {
      newStatus = 'CRITICAL';
    } else if (cavaAlerts.some((a) => a.severity === 'WARNING')) {
      newStatus = 'WARNING';
    }

    // Verificar si la última comunicación fue hace más de 5 minutos
    if (cava.lastCommunicationAt) {
      const lastCommTime = new Date(cava.lastCommunicationAt).getTime();
      const now = Date.now();
      if (now - lastCommTime > 5 * 60 * 1000) {
        newStatus = 'OFFLINE';
      }
    }

    if (cava.status !== newStatus) {
      await ioTRepository.updateCavaStatus(cavaId, newStatus, cava.lastCommunicationAt || new Date().toISOString());

      if (this.ioServer) {
        this.ioServer.emit('cava:status', { cavaId, status: newStatus });
      }
    }

    return newStatus;
  }

  private async checkCommunicationStatus(): Promise<void> {
    const cavas = await ioTRepository.getCavasBySite('CPC');
    const now = Date.now();

    for (const cava of cavas) {
      if (cava.lastCommunicationAt) {
        const lastCommTime = new Date(cava.lastCommunicationAt).getTime();
        const diffMinutes = (now - lastCommTime) / (1000 * 60);

        if (diffMinutes > 5 && cava.status !== 'OFFLINE') {
          await ioTRepository.updateCavaStatus(cava.id, 'OFFLINE', cava.lastCommunicationAt);

          await ioTRepository.createAlertEvent({
            cavaId: cava.id,
            cavaName: cava.name,
            siteId: cava.siteId,
            variable: 'connectivity',
            currentValue: Math.round(diffMinutes),
            limitValue: 5,
            unit: 'min',
            severity: 'CRITICAL',
            status: 'ACTIVE',
            triggeredAt: new Date().toISOString(),
            notes: `Gateway/Sensor sin comunicación durante ${Math.round(diffMinutes)} minutos.`
          });

          if (this.ioServer) {
            this.ioServer.emit('cava:status', { cavaId: cava.id, status: 'OFFLINE' });
          }
        }
      }
    }
  }
}

export const alertEngine = new AlertEngine();
