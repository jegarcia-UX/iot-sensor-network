import React, { useState } from 'react';
import { useIoTStore } from '../stores/useIoTStore';
import { CavaConfigModal } from '../components/CavaConfigModal';
import { Cava } from '../types';
import { SlidersHorizontal, Settings, Thermometer, Droplets, Edit3 } from 'lucide-react';

export const ConfigView: React.FC = () => {
  const { cavas } = useIoTStore();
  const [selectedCava, setSelectedCava] = useState<Cava | null>(null);

  return (
    <div>
      <div style={{ marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <SlidersHorizontal size={24} color="#3b82f6" />
          <h1 className="title-lg">Configuración de Cavas y Reglas de Alerta</h1>
        </div>
        <p className="subtitle">
          Administración de umbrales operacionales mínimos y máximos de temperatura y humedad para cada cava.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '1.5rem' }}>
        {cavas.map((cava) => (
          <div key={cava.id} className="glass-panel" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                <div>
                  <h3 className="title-md" style={{ color: '#f8fafc' }}>
                    {cava.name}
                  </h3>
                  <span className="font-mono" style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                    {cava.code}
                  </span>
                </div>
                <span
                  style={{
                    fontSize: '0.7rem',
                    fontWeight: 700,
                    padding: '2px 8px',
                    borderRadius: '4px',
                    background: cava.type === 'REFRIGERATION' ? 'rgba(6, 182, 212, 0.15)' : 'rgba(168, 85, 247, 0.15)',
                    color: cava.type === 'REFRIGERATION' ? '#06b6d4' : '#a855f7'
                  }}
                >
                  {cava.type === 'REFRIGERATION' ? 'Refrigeración' : 'Congelamiento'}
                </span>
              </div>

              <div style={{ background: 'rgba(15, 23, 42, 0.6)', padding: '1rem', borderRadius: '8px', marginBottom: '1rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', color: '#cbd5e1', fontWeight: 600, marginBottom: '0.5rem' }}>
                  <Thermometer size={16} color="#3b82f6" />
                  <span>Rango de Temperatura Permitido</span>
                </div>
                <div className="font-mono" style={{ fontSize: '1.25rem', fontWeight: 700, color: '#f8fafc' }}>
                  [{cava.minTempLimit} °C .. {cava.maxTempLimit} °C]
                </div>
                <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '4px' }}>
                  Tiempo de permanencia antes de alerta: {cava.alertPendingDurationSeconds / 60} minutos
                </div>
              </div>

              {cava.type === 'REFRIGERATION' && (
                <div style={{ background: 'rgba(15, 23, 42, 0.6)', padding: '1rem', borderRadius: '8px', marginBottom: '1rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', color: '#cbd5e1', fontWeight: 600, marginBottom: '0.5rem' }}>
                    <Droplets size={16} color="#06b6d4" />
                    <span>Rango de Humedad Relativa</span>
                  </div>
                  <div className="font-mono" style={{ fontSize: '1.25rem', fontWeight: 700, color: '#f8fafc' }}>
                    [{cava.minHumidityLimit ?? '--'} % .. {cava.maxHumidityLimit ?? '--'} %]
                  </div>
                </div>
              )}
            </div>

            <button
              onClick={() => setSelectedCava(cava)}
              style={{
                width: '100%',
                background: '#1e293b',
                border: '1px solid #334155',
                padding: '0.6rem',
                borderRadius: '6px',
                color: '#38bdf8',
                fontWeight: 600,
                fontSize: '0.875rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                marginTop: '0.5rem'
              }}
            >
              <Edit3 size={16} />
              <span>Editar Configuración y Umbrales</span>
            </button>
          </div>
        ))}
      </div>

      {selectedCava && <CavaConfigModal cava={selectedCava} onClose={() => setSelectedCava(null)} />}
    </div>
  );
};
