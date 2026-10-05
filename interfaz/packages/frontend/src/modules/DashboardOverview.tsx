import React from 'react';
import { useIoTStore } from '../stores/useIoTStore';
import { Building2, ShieldCheck, AlertTriangle, Radio, Thermometer, ArrowUpRight } from 'lucide-react';
import { StatusBadge } from '../components/StatusBadge';

export const DashboardOverview: React.FC = () => {
  const { cavas, sites, setActiveView, setSelectedCavaId } = useIoTStore();

  const normalCount = cavas.filter((c) => c.status === 'NORMAL').length;
  const warningCount = cavas.filter((c) => c.status === 'WARNING').length;
  const criticalCount = cavas.filter((c) => c.status === 'CRITICAL').length;
  const offlineCount = cavas.filter((c) => c.status === 'OFFLINE').length;

  return (
    <div>
      <div style={{ marginBottom: '1.5rem' }}>
        <h1 className="title-lg">Resumen General — Operación Industrial Mercaldas</h1>
        <p className="subtitle">Monitoreo consolidado de sedes, cavas de almacenamiento frío y salud del sistema.</p>
      </div>

      {/* High Level KPI Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
        <div className="glass-panel" style={{ padding: '1.25rem', borderLeft: '4px solid #10b981' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 600 }}>CAVAS NORMALES</span>
            <ShieldCheck size={20} color="#10b981" />
          </div>
          <div className="font-mono" style={{ fontSize: '2rem', fontWeight: 800, marginTop: '0.5rem', color: '#10b981' }}>
            {normalCount} <span style={{ fontSize: '0.9rem', color: '#94a3b8', fontWeight: 400 }}>/ {cavas.length}</span>
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '1.25rem', borderLeft: '4px solid #f59e0b' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 600 }}>ADVERTENCIAS</span>
            <AlertTriangle size={20} color="#f59e0b" />
          </div>
          <div className="font-mono" style={{ fontSize: '2rem', fontWeight: 800, marginTop: '0.5rem', color: '#f59e0b' }}>
            {warningCount}
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '1.25rem', borderLeft: '4px solid #ef4444' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 600 }}>ALERTAS CRÍTICAS</span>
            <AlertTriangle size={20} color="#ef4444" />
          </div>
          <div className="font-mono" style={{ fontSize: '2rem', fontWeight: 800, marginTop: '0.5rem', color: '#ef4444' }}>
            {criticalCount}
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '1.25rem', borderLeft: '4px solid #6b7280' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 600 }}>DESCONECTADAS</span>
            <Radio size={20} color="#6b7280" />
          </div>
          <div className="font-mono" style={{ fontSize: '2rem', fontWeight: 800, marginTop: '0.5rem', color: '#6b7280' }}>
            {offlineCount}
          </div>
        </div>
      </div>

      {/* Sites Status Table / Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '1.5rem' }}>
        <div className="glass-panel" style={{ padding: '1.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h3 className="title-md" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Building2 size={20} color="#3b82f6" />
              Estado de Sedes (Multi-Site Ready)
            </h3>
            <span style={{ fontSize: '0.75rem', color: '#64748b' }}>1 Sede Operativa / Preparado para Expansión</span>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.875rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-color)', color: '#94a3b8', textTransform: 'uppercase', fontSize: '0.75rem' }}>
                  <th style={{ padding: '0.75rem' }}>Sede</th>
                  <th style={{ padding: '0.75rem' }}>Ubicación</th>
                  <th style={{ padding: '0.75rem' }}>Cavas Monitoreadas</th>
                  <th style={{ padding: '0.75rem' }}>Estado Global</th>
                  <th style={{ padding: '0.75rem', textAlign: 'right' }}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {sites.map((site) => (
                  <tr key={site.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    <td style={{ padding: '1rem 0.75rem', fontWeight: 700, color: '#f8fafc' }}>
                      Sede {site.name} ({site.code})
                    </td>
                    <td style={{ padding: '1rem 0.75rem', color: '#94a3b8' }}>{site.location}</td>
                    <td style={{ padding: '1rem 0.75rem' }} className="font-mono">
                      5 Cavas (2 Ref. / 3 Cong.)
                    </td>
                    <td style={{ padding: '1rem 0.75rem' }}>
                      <StatusBadge status={criticalCount > 0 ? 'CRITICAL' : warningCount > 0 ? 'WARNING' : 'NORMAL'} />
                    </td>
                    <td style={{ padding: '1rem 0.75rem', textAlign: 'right' }}>
                      <button
                        onClick={() => setActiveView('site-cpc')}
                        style={{
                          background: '#3b82f6',
                          color: '#ffffff',
                          border: 'none',
                          padding: '0.4rem 0.875rem',
                          borderRadius: '6px',
                          fontSize: '0.8rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px'
                        }}
                      >
                        <span>Ver Sede CPC</span>
                        <ArrowUpRight size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Quick Cavas List Overview */}
        <div className="glass-panel" style={{ padding: '1.5rem' }}>
          <h3 className="title-md" style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Thermometer size={20} color="#06b6d4" />
            Acceso Rápido a Cavas — Sede CPC
          </h3>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem' }}>
            {cavas.map((cava) => (
              <div
                key={cava.id}
                style={{
                  background: 'rgba(15, 23, 42, 0.6)',
                  padding: '1rem',
                  borderRadius: '8px',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  cursor: 'pointer'
                }}
                onClick={() => {
                  setSelectedCavaId(cava.id);
                  setActiveView('cava-detail');
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, color: '#f8fafc', fontSize: '0.9rem' }}>{cava.name}</div>
                  <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                    Lim: {cava.minTempLimit} ~ {cava.maxTempLimit} °C
                  </div>
                </div>
                <StatusBadge status={cava.status} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
