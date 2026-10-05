import { Router } from 'express';
import { ioTRepository } from '../infrastructure/repositories';

export const apiRouter = Router();

// 1. Obtener Sedes de la Empresa
apiRouter.get('/sites', async (req, res) => {
  try {
    const companyCode = (req.query.companyCode as string) || 'MERCALDAS';
    const sites = await ioTRepository.getSites(companyCode);
    res.json({ success: true, data: sites });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 2. Obtener Cavas por Sede
apiRouter.get('/cavas', async (req, res) => {
  try {
    const siteCode = (req.query.siteCode as string) || 'CPC';
    const cavas = await ioTRepository.getCavasBySite(siteCode);
    res.json({ success: true, data: cavas });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 3. Obtener Detalle de una Cava específica
apiRouter.get('/cavas/:id', async (req, res) => {
  try {
    const cava = await ioTRepository.getCavaById(req.params.id);
    if (!cava) {
      return res.status(404).json({ success: false, error: 'Cava no encontrada' });
    }
    res.json({ success: true, data: cava });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 4. Actualizar Límites y Configuración de una Cava
apiRouter.put('/cavas/:id/limits', async (req, res) => {
  try {
    const { minTemp, maxTemp, minHum, maxHum } = req.body;
    if (minTemp === undefined || maxTemp === undefined) {
      return res.status(400).json({ success: false, error: 'Se requieren minTemp y maxTemp' });
    }

    await ioTRepository.updateCavaLimits(req.params.id, Number(minTemp), Number(maxTemp), minHum !== undefined ? Number(minHum) : undefined, maxHum !== undefined ? Number(maxHum) : undefined);
    res.json({ success: true, message: 'Límites actualizados correctamente' });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 5. Última telemetría por variable para una cava
apiRouter.get('/cavas/:id/telemetry/latest', async (req, res) => {
  try {
    const latest = await ioTRepository.getLatestTelemetryForCava(req.params.id);
    res.json({ success: true, data: latest });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 6. Histórico de Telemetría para Gráficas
apiRouter.get('/cavas/:id/telemetry/history', async (req, res) => {
  try {
    const variable = (req.query.variable as string) || 'temperature';
    const hours = Number(req.query.hours || 24);
    const history = await ioTRepository.getTelemetryHistory(req.params.id, variable, hours);
    res.json({ success: true, data: history });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 7. Estadísticas Analíticas de una Cava
apiRouter.get('/cavas/:id/stats', async (req, res) => {
  try {
    const hours = Number(req.query.hours || 24);
    const stats = await ioTRepository.getCavaStats(req.params.id, hours);
    res.json({ success: true, data: stats });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 8. Alertas Activas
apiRouter.get('/alerts/active', async (req, res) => {
  try {
    const alerts = await ioTRepository.getActiveAlerts();
    res.json({ success: true, data: alerts });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 9. Historial de Alertas
apiRouter.get('/alerts/history', async (req, res) => {
  try {
    const limit = Number(req.query.limit || 100);
    const history = await ioTRepository.getAlertHistory(limit);
    res.json({ success: true, data: history });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 10. Reconocer Alerta (Acknowledge)
apiRouter.post('/alerts/:id/ack', async (req, res) => {
  try {
    const { user, notes } = req.body;
    const ok = await ioTRepository.acknowledgeAlert(req.params.id, user, notes);
    if (!ok) {
      return res.status(400).json({ success: false, error: 'Alerta no encontrada o no está en estado ACTIVA' });
    }
    res.json({ success: true, message: 'Alerta reconocida correctamente' });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});
