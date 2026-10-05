import React, { useEffect, useState } from 'react';
import { useIoTStore } from '../stores/useIoTStore';
import { AlertEvent } from '../types';
import * as api from '../services/api';
import { Bell, CheckCircle2, ShieldAlert, AlertTriangle, Filter, Check } from 'lucide-react';

export const AlertsCenterView: React.FC = () => {
  const { activeAlerts, acknowledgeAlert } = useIoTStore();
  const [allAlerts, setAllAlerts] = useState<AlertEvent[]>([]);
  const [severityFilter, setSeverityFilter] = useState<'ALL' | 'CRITICAL' | 'WARNING'>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'ACKNOWLEDGED' | 'RESOLVED'>('ALL');
  const [loading, setLoading] = useState(false);
  const [ackNotes, setAckNotes] = useState<Record<string, string>>({});

  useEffect(() => {
    loadAlertHistory();
  }, [activeAlerts]);

  const loadAlertHistory = async () => {
    setLoading(true);
    try {
      const history = await api.fetchAlertHistory(100);
      setAllAlerts(history);
    } catch (err) {
      console.error('Error cargando historial de alertas:', err);
    } finally {
      setLoading(false);
    }
  };

  const filteredAlerts = allAlerts.filter((a) => {
    if (severityFilter !== 'ALL' && a.severity !== severityFilter) return false;
    if (statusFilter !== 'ALL' && a.status !== statusFilter) return false;
    return true;
  });

  const handleAck = async (alertId: string) => {
    const note = ackNotes[alertId] || 'Atendida por operador de turno';
    await acknowledgeAlert(alertId, note);
    await loadAlertHistory();
  };

  return (
    <div>
      <div style={{ marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Bell size={24} color="#ef4444" />
          <h1 className="title-lg">Centro de Control y Gestión de Alertas</h1>
        </div>
        <p className="subtitle">
          Registro operacional de eventos de sobretemperatura, desviaciones de humedad y desconexiones de comunicación.
        </p>
      </div>

      {/* Filter Bar */}
      <div
        className="glass-panel"
        style={{
          padding: '1rem 1.25rem',
          marginBottom: '1.5rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Filter size={16} color="#94a3b8" />
            <span style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 600 }}>SEVERIDAD:</span>
            <select
              value={severityFilter}
              onChange={(e: any) => setSeverityFilter(e.target.value)}
              style={{
                background: '#1e293b',
                border: '1px solid #334155',
                borderRadius: '6px',
                color: '#f8fafc',
                padding: '0.35rem 0.6rem',
                fontSize: '0.8rem'
              }}
            >
              <option value="ALL">Todas las severidades</option>
              <option value="CRITICAL">Críticas</option>
              <option value="WARNING">Advertencias</option>
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 600 }}>ESTADO:</span>
            <select
              value={statusFilter}
              onChange={(e: any) => setStatusFilter(e.target.value)}
              style={{
                background: '#1e293b',
                border: '1px solid #334155',
                borderRadius: '6px',
                color: '#f8fafc',
                padding: '0.35rem 0.6rem',
                fontSize: '0.8rem'
              }}
            >
              <option value="ALL">Todos los estados</option>
              <option value="ACTIVE">Activas</option>
              <option value="ACKNOWLEDGED">Reconocidas</option>
              <option value="RESOLVED">Resueltas</option>
            </select>
          </div>
        </div>

        <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
          Mostrando <strong style={{ color: '#f8fafc' }}>{filteredAlerts.length}</strong> eventos registradas
        </div>
      </div>

      {/* Alerts Table */}
      <div className="glass-panel" style={{ padding: '1.5rem' }}>
        {filteredAlerts.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3rem', color: '#64748b' }}>
            <CheckCircle2 size={40} color="#10b981" style={{ marginBottom: '0.5rem' }} />
            <h3>No se encontraron eventos de alerta para los filtros seleccionados</h3>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.875rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-color)', color: '#94a3b8', textTransform: 'uppercase', fontSize: '0.75rem' }}>
                  <th style={{ padding: '0.75rem' }}>Fecha / Hora</th>
                  <th style={{ padding: '0.75rem' }}>Cava</th>
                  <th style={{ padding: '0.75rem' }}>Variable</th>
                  <th style={{ padding: '0.75rem' }}>Valor Medido</th>
                  <th style={{ padding: '0.75rem' }}>Límite</th>
                  <th style={{ padding: '0.75rem' }}>Severidad</th>
                  <th style={{ padding: '0.75rem' }}>Estado</th>
                  <th style={{ padding: '0.75rem', textAlign: 'right' }}>Acción Operador</th>
                </tr>
              </thead>
              <tbody>
                {filteredAlerts.map((alert) => (
                  <tr key={alert.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    <td style={{ padding: '1rem 0.75rem', color: '#94a3b8' }} className="font-mono">
                      {new Date(alert.triggeredAt).toLocaleString()}
                    </td>
                    <td style={{ padding: '1rem 0.75rem', fontWeight: 700, color: '#f8fafc' }}>
                      {alert.cavaName || alert.cavaId}
                    </td>
                    <td style={{ padding: '1rem 0.75rem', textTransform: 'uppercase', fontSize: '0.8rem', fontWeight: 600 }}>
                      {alert.variable}
                    </td>
                    <td style={{ padding: '1rem 0.75rem', fontWeight: 800, color: alert.severity === 'CRITICAL' ? '#ef4444' : '#f59e0b' }} className="font-mono">
                      {alert.currentValue} {alert.unit}
                    </td>
                    <td style={{ padding: '1rem 0.75rem', color: '#94a3b8' }} className="font-mono">
                      {alert.limitValue} {alert.unit}
                    </td>
                    <td style={{ padding: '1rem 0.75rem' }}>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          padding: '2px 8px',
                          borderRadius: '4px',
                          fontSize: '0.7rem',
                          fontWeight: 800,
                          background: alert.severity === 'CRITICAL' ? 'rgba(239, 68, 68, 0.2)' : 'rgba(245, 158, 11, 0.2)',
                          color: alert.severity === 'CRITICAL' ? '#ef4444' : '#f59e0b'
                        }}
                      >
                        {alert.severity === 'CRITICAL' ? <ShieldAlert size={12} /> : <AlertTriangle size={12} />}
                        {alert.severity}
                      </span>
                    </td>
                    <td style={{ padding: '1rem 0.75rem' }}>
                      <span
                        style={{
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          color:
                            alert.status === 'ACTIVE'
                              ? '#ef4444'
                              : alert.status === 'ACKNOWLEDGED'
                              ? '#3b82f6'
                              : '#10b981'
                        }}
                      >
                        {alert.status === 'ACTIVE' ? 'ACTIVA' : alert.status === 'ACKNOWLEDGED' ? 'RECONOCIDA' : 'RESUELTA'}
                      </span>
                    </td>
                    <td style={{ padding: '1rem 0.75rem', textAlign: 'right' }}>
                      {alert.status === 'ACTIVE' ? (
                        <button
                          onClick={() => handleAck(alert.id)}
                          style={{
                            background: '#3b82f6',
                            color: '#ffffff',
                            border: 'none',
                            padding: '0.35rem 0.75rem',
                            borderRadius: '6px',
                            fontSize: '0.75rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px'
                          }}
                        >
                          <Check size={14} />
                          Reconocer
                        </button>
                      ) : (
                        <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
                          {alert.acknowledgedBy ? `Por: ${alert.acknowledgedBy}` : 'Procesado'}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
