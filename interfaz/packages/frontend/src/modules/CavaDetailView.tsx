import React, { useEffect, useState } from 'react';
import { useIoTStore } from '../stores/useIoTStore';
import { Cava, TelemetryReading, CavaStats } from '../types';
import { StatusBadge } from '../components/StatusBadge';
import { TemperatureChart } from '../components/TemperatureChart';
import { CavaConfigModal } from '../components/CavaConfigModal';
import * as api from '../services/api';
import { ArrowLeft, Thermometer, Droplets, Sliders, Calendar, Activity, AlertTriangle, ShieldCheck } from 'lucide-react';

export const CavaDetailView: React.FC = () => {
  const { selectedCavaId, cavas, setActiveView, latestTelemetryMap } = useIoTStore();

  const cava = cavas.find((c) => c.id === selectedCavaId) || cavas[0];

  const [hours, setHours] = useState(24);
  const [history, setHistory] = useState<TelemetryReading[]>([]);
  const [stats, setStats] = useState<CavaStats | null>(null);
  const [isLoadingChart, setIsLoadingChart] = useState(false);
  const [showConfigModal, setShowConfigModal] = useState(false);

  useEffect(() => {
    if (!cava) return;
    loadChartAndStats();
  }, [cava?.id, hours]);

  const loadChartAndStats = async () => {
    if (!cava) return;
    setIsLoadingChart(true);
    try {
      const [histData, statsData] = await Promise.all([
        api.fetchTelemetryHistory(cava.id, 'temperature', hours),
        api.fetchCavaStats(cava.id, hours)
      ]);
      setHistory(histData);
      setStats(statsData);
    } catch (err) {
      console.error('Error cargando datos del detalle de cava:', err);
    } finally {
      setIsLoadingChart(false);
    }
  };

  if (!cava) {
    return (
      <div style={{ textAlign: 'center', padding: '3rem' }}>
        <h2>No se ha seleccionado ninguna cava</h2>
        <button onClick={() => setActiveView('site-cpc')}>Volver a Sede CPC</button>
      </div>
    );
  }

  const latestTemp = latestTelemetryMap[cava.id]?.['temperature']?.value;
  const latestHum = latestTelemetryMap[cava.id]?.['humidity']?.value;

  const isTempOutOfRange =
    latestTemp !== undefined && (latestTemp < cava.minTempLimit || latestTemp > cava.maxTempLimit);

  return (
    <div>
      {/* Back Button & Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button
            onClick={() => setActiveView('site-cpc')}
            style={{
              background: '#1e293b',
              border: '1px solid #334155',
              padding: '8px',
              borderRadius: '8px',
              color: '#f8fafc',
              cursor: 'pointer',
              display: 'flex'
            }}
          >
            <ArrowLeft size={20} />
          </button>

          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <h1 className="title-lg">{cava.name}</h1>
              <StatusBadge status={cava.status} />
            </div>
            <p className="subtitle">
              Código: <span className="font-mono" style={{ color: '#cbd5e1' }}>{cava.code}</span> | Tipo:{' '}
              <strong style={{ color: cava.type === 'REFRIGERATION' ? '#06b6d4' : '#a855f7' }}>
                {cava.type === 'REFRIGERATION' ? 'Refrigeración' : 'Congelamiento'}
              </strong>
            </p>
          </div>
        </div>

        <button
          onClick={() => setShowConfigModal(true)}
          style={{
            background: '#3b82f6',
            color: '#ffffff',
            border: 'none',
            padding: '0.6rem 1.25rem',
            borderRadius: '6px',
            fontWeight: 600,
            fontSize: '0.875rem',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}
        >
          <Sliders size={16} />
          <span>Configurar Umbrales</span>
        </button>
      </div>

      {/* Realtime KPI Strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
        {/* Temp KPI */}
        <div
          className="glass-panel"
          style={{
            padding: '1.25rem',
            borderLeft: isTempOutOfRange ? '4px solid #ef4444' : '4px solid #3b82f6'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.75rem', color: '#94a3b8', fontWeight: 600 }}>
            <span>TEMPERATURA ACTUAL</span>
            <Thermometer size={18} color="#3b82f6" />
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px', marginTop: '0.5rem' }}>
            <span className="font-mono" style={{ fontSize: '2.25rem', fontWeight: 800, color: isTempOutOfRange ? '#ef4444' : '#f8fafc' }}>
              {latestTemp !== undefined ? latestTemp : '--'}
            </span>
            <span style={{ color: '#94a3b8' }}>°C</span>
          </div>
          <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '4px' }}>
            Límites: {cava.minTempLimit} a {cava.maxTempLimit} °C
          </div>
        </div>

        {/* Humidity KPI (if applicable) */}
        {cava.type === 'REFRIGERATION' && (
          <div className="glass-panel" style={{ padding: '1.25rem', borderLeft: '4px solid #06b6d4' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.75rem', color: '#94a3b8', fontWeight: 600 }}>
              <span>HUMEDAD RELATIVA</span>
              <Droplets size={18} color="#06b6d4" />
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px', marginTop: '0.5rem' }}>
              <span className="font-mono" style={{ fontSize: '2.25rem', fontWeight: 800, color: '#f8fafc' }}>
                {latestHum !== undefined ? latestHum : '--'}
              </span>
              <span style={{ color: '#94a3b8' }}>%</span>
            </div>
            <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '4px' }}>
              Límites: {cava.minHumidityLimit} a {cava.maxHumidityLimit} %
            </div>
          </div>
        )}

        {/* 24h Average Temp KPI */}
        <div className="glass-panel" style={{ padding: '1.25rem', borderLeft: '4px solid #10b981' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.75rem', color: '#94a3b8', fontWeight: 600 }}>
            <span>PROMEDIO (ÚLTIMAS {hours}H)</span>
            <Activity size={18} color="#10b981" />
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px', marginTop: '0.5rem' }}>
            <span className="font-mono" style={{ fontSize: '2.25rem', fontWeight: 800, color: '#10b981' }}>
              {stats?.avgTemp !== undefined ? stats.avgTemp : '--'}
            </span>
            <span style={{ color: '#94a3b8' }}>°C</span>
          </div>
          <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '4px' }}>
            Mín: {stats?.minTemp} °C | Máx: {stats?.maxTemp} °C
          </div>
        </div>

        {/* In-Range % KPI */}
        <div className="glass-panel" style={{ padding: '1.25rem', borderLeft: '4px solid #a855f7' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.75rem', color: '#94a3b8', fontWeight: 600 }}>
            <span>CUMPLIMIENTO EN RANGO</span>
            <ShieldCheck size={18} color="#a855f7" />
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px', marginTop: '0.5rem' }}>
            <span className="font-mono" style={{ fontSize: '2.25rem', fontWeight: 800, color: '#f8fafc' }}>
              {stats?.inRangePercent !== undefined ? `${stats.inRangePercent}%` : '100%'}
            </span>
          </div>
          <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '4px' }}>
            Alertas registradas: {stats?.totalAlerts || 0}
          </div>
        </div>
      </div>

      {/* Main Chart Panel */}
      <div className="glass-panel" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h3 className="title-md" style={{ color: '#f8fafc' }}>
              Comportamiento Térmico Histórico
            </h3>
            <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
              Valores capturados por sensores PT100/NTC a través del Gateway IoT.
            </span>
          </div>

          {/* Time Selector Buttons */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: '#1e293b', padding: '4px', borderRadius: '8px' }}>
            <Calendar size={14} color="#94a3b8" style={{ marginLeft: '4px' }} />
            {[1, 6, 12, 24].map((h) => (
              <button
                key={h}
                onClick={() => setHours(h)}
                style={{
                  padding: '0.3rem 0.75rem',
                  border: 'none',
                  borderRadius: '6px',
                  background: hours === h ? '#3b82f6' : 'transparent',
                  color: hours === h ? '#ffffff' : '#94a3b8',
                  fontWeight: 600,
                  fontSize: '0.75rem',
                  cursor: 'pointer'
                }}
              >
                {h}h
              </button>
            ))}
          </div>
        </div>

        {isLoadingChart ? (
          <div style={{ height: '320px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8' }}>
            Cargando gráfica de telemetría...
          </div>
        ) : (
          <TemperatureChart
            data={history}
            minLimit={cava.minTempLimit}
            maxLimit={cava.maxTempLimit}
            variableName="Temperatura"
            unit="°C"
          />
        )}
      </div>

      {/* Modal de Configuración de Umbrales */}
      {showConfigModal && <CavaConfigModal cava={cava} onClose={() => setShowConfigModal(false)} />}
    </div>
  );
};
