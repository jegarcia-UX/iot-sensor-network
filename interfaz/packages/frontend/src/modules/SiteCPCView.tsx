import React, { useState } from 'react';
import { useIoTStore } from '../stores/useIoTStore';
import { CavaCard } from '../components/CavaCard';
import { Building, Filter, RefreshCw } from 'lucide-react';

export const SiteCPCView: React.FC = () => {
  const { cavas, latestTelemetryMap, setSelectedCavaId, setActiveView, loadInitialData, isLoading } =
    useIoTStore();
  const [filterType, setFilterType] = useState<'ALL' | 'REFRIGERATION' | 'FREEZING'>('ALL');

  const filteredCavas = cavas.filter((c) => {
    if (filterType === 'ALL') return true;
    return c.type === filterType;
  });

  const handleSelectCava = (cavaId: string) => {
    setSelectedCavaId(cavaId);
    setActiveView('cava-detail');
  };

  const refrigCount = cavas.filter((c) => c.type === 'REFRIGERATION').length;
  const freezeCount = cavas.filter((c) => c.type === 'FREEZING').length;

  return (
    <div>
      {/* Header Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Building size={24} color="#3b82f6" />
            <h1 className="title-lg">Sede CPC — Centro de Procesamiento de Carnes</h1>
          </div>
          <p className="subtitle" style={{ marginTop: '2px' }}>
            Monitoreo en tiempo real de 2 cavas de refrigeración y 3 cavas de congelamiento.
          </p>
        </div>

        <button
          onClick={() => loadInitialData()}
          disabled={isLoading}
          style={{
            background: '#1e293b',
            border: '1px solid #334155',
            padding: '0.5rem 1rem',
            borderRadius: '6px',
            color: '#cbd5e1',
            fontSize: '0.8rem',
            fontWeight: 600,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '6px'
          }}
        >
          <RefreshCw size={14} className={isLoading ? 'spin' : ''} />
          <span>Actualizar Datos</span>
        </button>
      </div>

      {/* Filter Tabs & Summary Header */}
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
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Filter size={16} color="#94a3b8" />
          <span style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 600, marginRight: '0.5rem' }}>FILTRAR:</span>

          <button
            onClick={() => setFilterType('ALL')}
            style={{
              padding: '0.35rem 0.875rem',
              borderRadius: '6px',
              border: 'none',
              background: filterType === 'ALL' ? '#3b82f6' : '#1e293b',
              color: filterType === 'ALL' ? '#ffffff' : '#94a3b8',
              fontWeight: 600,
              fontSize: '0.8rem',
              cursor: 'pointer'
            }}
          >
            Todas ({cavas.length})
          </button>

          <button
            onClick={() => setFilterType('REFRIGERATION')}
            style={{
              padding: '0.35rem 0.875rem',
              borderRadius: '6px',
              border: 'none',
              background: filterType === 'REFRIGERATION' ? '#06b6d4' : '#1e293b',
              color: filterType === 'REFRIGERATION' ? '#ffffff' : '#94a3b8',
              fontWeight: 600,
              fontSize: '0.8rem',
              cursor: 'pointer'
            }}
          >
            Refrigeración ({refrigCount})
          </button>

          <button
            onClick={() => setFilterType('FREEZING')}
            style={{
              padding: '0.35rem 0.875rem',
              borderRadius: '6px',
              border: 'none',
              background: filterType === 'FREEZING' ? '#a855f7' : '#1e293b',
              color: filterType === 'FREEZING' ? '#ffffff' : '#94a3b8',
              fontWeight: 600,
              fontSize: '0.8rem',
              cursor: 'pointer'
            }}
          >
            Congelamiento ({freezeCount})
          </button>
        </div>

        <div style={{ fontSize: '0.8rem', color: '#94a3b8', display: 'flex', gap: '1.25rem' }}>
          <span>● Gateways Online: <strong style={{ color: '#10b981' }}>5/5</strong></span>
          <span>● Frecuencia Muestra: <strong style={{ color: '#38bdf8' }}>4 segundos</strong></span>
        </div>
      </div>

      {/* Cavas Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '1.5rem' }}>
        {filteredCavas.map((cava) => (
          <CavaCard
            key={cava.id}
            cava={cava}
            telemetryMap={latestTelemetryMap[cava.id]}
            onSelect={handleSelectCava}
          />
        ))}
      </div>
    </div>
  );
};
