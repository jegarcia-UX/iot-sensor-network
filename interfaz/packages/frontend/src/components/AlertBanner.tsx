import React from 'react';
import { AlertEvent } from '../types';
import { AlertTriangle, ShieldAlert, ArrowRight } from 'lucide-react';
import { useIoTStore } from '../stores/useIoTStore';

interface AlertBannerProps {
  alerts: AlertEvent[];
}

export const AlertBanner: React.FC<AlertBannerProps> = ({ alerts }) => {
  const setActiveView = useIoTStore((state) => state.setActiveView);
  if (!alerts || alerts.length === 0) return null;

  const criticalAlerts = alerts.filter((a) => a.severity === 'CRITICAL');
  const topAlert = criticalAlerts[0] || alerts[0];

  return (
    <div
      style={{
        background: topAlert.severity === 'CRITICAL' ? 'rgba(239, 68, 68, 0.18)' : 'rgba(245, 158, 11, 0.18)',
        border: topAlert.severity === 'CRITICAL' ? '1px solid rgba(239, 68, 68, 0.4)' : '1px solid rgba(245, 158, 11, 0.4)',
        borderRadius: '8px',
        padding: '0.75rem 1.25rem',
        marginBottom: '1.5rem',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        animation: 'pulse-critical 2.5s infinite'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        {topAlert.severity === 'CRITICAL' ? (
          <ShieldAlert size={22} color="#ef4444" />
        ) : (
          <AlertTriangle size={22} color="#f59e0b" />
        )}
        <div>
          <div style={{ fontSize: '0.875rem', fontWeight: 700, color: '#f8fafc' }}>
            ALERTA OPERACIONAL: {topAlert.cavaName || topAlert.cavaId} — {topAlert.variable.toUpperCase()}
          </div>
          <div style={{ fontSize: '0.75rem', color: '#cbd5e1' }}>
            {topAlert.notes || `Valor actual ${topAlert.currentValue} ${topAlert.unit} excede límite de ${topAlert.limitValue} ${topAlert.unit}`}
          </div>
        </div>
      </div>

      <button
        onClick={() => setActiveView('alerts')}
        style={{
          background: topAlert.severity === 'CRITICAL' ? '#ef4444' : '#f59e0b',
          color: '#ffffff',
          border: 'none',
          borderRadius: '6px',
          padding: '0.4rem 0.875rem',
          fontSize: '0.8rem',
          fontWeight: 700,
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          gap: '4px'
        }}
      >
        <span>Gestionar {alerts.length} Alerta(s)</span>
        <ArrowRight size={14} />
      </button>
    </div>
  );
};
