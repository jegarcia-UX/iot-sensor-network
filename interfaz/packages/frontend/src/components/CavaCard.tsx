import React from 'react';
import { Cava, TelemetryReading } from '../types';
import { StatusBadge } from './StatusBadge';
import { Thermometer, Droplets, ArrowRight, Radio } from 'lucide-react';

interface CavaCardProps {
  cava: Cava;
  telemetryMap?: Record<string, TelemetryReading>;
  onSelect: (cavaId: string) => void;
}

export const CavaCard: React.FC<CavaCardProps> = ({ cava, telemetryMap, onSelect }) => {
  const tempReading = telemetryMap?.['temperature'];
  const humReading = telemetryMap?.['humidity'];

  const isTempOutOfRange =
    tempReading !== undefined &&
    (tempReading.value < cava.minTempLimit || tempReading.value > cava.maxTempLimit);

  const isHumOutOfRange =
    humReading !== undefined &&
    cava.minHumidityLimit !== undefined &&
    cava.maxHumidityLimit !== undefined &&
    (humReading.value < cava.minHumidityLimit || humReading.value > cava.maxHumidityLimit);

  const formatLastSeen = (timestamp?: string) => {
    if (!timestamp) return 'Sin datos';
    const seconds = Math.floor((Date.now() - new Date(timestamp).getTime()) / 1000);
    if (seconds < 5) return 'Hace un momento';
    if (seconds < 60) return `Hace ${seconds} s`;
    if (seconds < 3600) return `Hace ${Math.floor(seconds / 60)} min`;
    return `Hace ${Math.floor(seconds / 3600)} h`;
  };

  return (
    <div
      className="glass-panel"
      style={{
        padding: '1.5rem',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        cursor: 'pointer',
        border: cava.status === 'CRITICAL' ? '1px solid rgba(239, 68, 68, 0.5)' : undefined
      }}
      onClick={() => onSelect(cava.id)}
    >
      <div>
        {/* Card Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
          <div>
            <h3 className="title-md" style={{ color: '#f8fafc' }}>
              {cava.name}
            </h3>
            <span
              style={{
                fontSize: '0.75rem',
                color: cava.type === 'REFRIGERATION' ? '#06b6d4' : '#a855f7',
                fontWeight: 600,
                textTransform: 'uppercase',
                letterSpacing: '0.05em'
              }}
            >
              {cava.type === 'REFRIGERATION' ? 'Refrigeración' : 'Congelamiento'}
            </span>
          </div>
          <StatusBadge status={cava.status} />
        </div>

        {/* Readouts Section */}
        <div style={{ display: 'grid', gridTemplateColumns: cava.type === 'REFRIGERATION' ? '1fr 1fr' : '1fr', gap: '1rem', margin: '1rem 0' }}>
          {/* Temperature Box */}
          <div
            style={{
              background: 'rgba(15, 23, 42, 0.6)',
              padding: '1rem',
              borderRadius: '8px',
              border: isTempOutOfRange ? '1px solid rgba(239, 68, 68, 0.4)' : '1px solid rgba(255, 255, 255, 0.05)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#94a3b8', fontSize: '0.75rem', fontWeight: 600 }}>
              <Thermometer size={14} color="#3b82f6" />
              TEMPERATURA
            </div>
            <div style={{ marginTop: '0.5rem', display: 'flex', alignItems: 'baseline', gap: '4px' }}>
              <span
                className="font-mono"
                style={{
                  fontSize: '1.75rem',
                  fontWeight: 800,
                  color: isTempOutOfRange ? '#ef4444' : '#f8fafc'
                }}
              >
                {tempReading !== undefined ? tempReading.value : '--'}
              </span>
              <span style={{ fontSize: '0.875rem', color: '#94a3b8' }}>°C</span>
            </div>
            <div style={{ fontSize: '0.7rem', color: '#64748b', marginTop: '4px' }}>
              Rango: {cava.minTempLimit} a {cava.maxTempLimit} °C
            </div>
          </div>

          {/* Humidity Box (If applicable) */}
          {cava.type === 'REFRIGERATION' && (
            <div
              style={{
                background: 'rgba(15, 23, 42, 0.6)',
                padding: '1rem',
                borderRadius: '8px',
                border: isHumOutOfRange ? '1px solid rgba(245, 158, 11, 0.4)' : '1px solid rgba(255, 255, 255, 0.05)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#94a3b8', fontSize: '0.75rem', fontWeight: 600 }}>
                <Droplets size={14} color="#06b6d4" />
                HUMEDAD
              </div>
              <div style={{ marginTop: '0.5rem', display: 'flex', alignItems: 'baseline', gap: '4px' }}>
                <span
                  className="font-mono"
                  style={{
                    fontSize: '1.75rem',
                    fontWeight: 800,
                    color: isHumOutOfRange ? '#f59e0b' : '#f8fafc'
                  }}
                >
                  {humReading !== undefined ? humReading.value : '--'}
                </span>
                <span style={{ fontSize: '0.875rem', color: '#94a3b8' }}>%</span>
              </div>
              <div style={{ fontSize: '0.7rem', color: '#64748b', marginTop: '4px' }}>
                {cava.minHumidityLimit !== undefined && cava.maxHumidityLimit !== undefined
                  ? `Rango: ${cava.minHumidityLimit} a ${cava.maxHumidityLimit} %`
                  : 'Sin límite set'}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Card Footer */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          paddingTop: '0.75rem',
          borderTop: '1px solid rgba(255, 255, 255, 0.05)',
          fontSize: '0.75rem',
          color: '#64748b'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <Radio size={12} color={cava.status === 'OFFLINE' ? '#ef4444' : '#10b981'} />
          <span>{formatLastSeen(cava.lastCommunicationAt)}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#3b82f6', fontWeight: 600 }}>
          <span>Ver detalle</span>
          <ArrowRight size={14} />
        </div>
      </div>
    </div>
  );
};
