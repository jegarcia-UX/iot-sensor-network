import React from 'react';
import { useIoTStore, ActiveView } from '../stores/useIoTStore';
import { LayoutDashboard, Building, Bell, SlidersHorizontal, Cpu } from 'lucide-react';

export const Sidebar: React.FC = () => {
  const { activeView, setActiveView, activeAlerts } = useIoTStore();

  const navItems: { id: ActiveView; label: string; icon: any; badge?: number }[] = [
    { id: 'dashboard', label: 'Resumen General', icon: LayoutDashboard },
    { id: 'site-cpc', label: 'Sede CPC (5 Cavas)', icon: Building },
    { id: 'alerts', label: 'Centro de Alertas', icon: Bell, badge: activeAlerts.length },
    { id: 'config', label: 'Configuración Cavas', icon: SlidersHorizontal }
  ];

  return (
    <aside
      style={{
        width: '240px',
        background: 'rgba(15, 23, 42, 0.6)',
        borderRight: '1px solid var(--border-color)',
        padding: '1.5rem 1rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.5rem'
      }}
    >
      <div style={{ fontSize: '0.7rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', padding: '0 0.75rem 0.5rem 0.75rem' }}>
        Navegación
      </div>

      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive = activeView === item.id;

        return (
          <button
            key={item.id}
            onClick={() => setActiveView(item.id)}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              width: '100%',
              padding: '0.75rem 1rem',
              borderRadius: '8px',
              border: 'none',
              background: isActive ? 'rgba(59, 130, 246, 0.15)' : 'transparent',
              color: isActive ? '#38bdf8' : '#94a3b8',
              fontWeight: isActive ? 700 : 500,
              fontSize: '0.875rem',
              cursor: 'pointer',
              transition: 'all 0.15s ease-in-out'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <Icon size={18} color={isActive ? '#38bdf8' : '#64748b'} />
              <span>{item.label}</span>
            </div>

            {item.badge !== undefined && item.badge > 0 && (
              <span
                style={{
                  background: '#ef4444',
                  color: '#ffffff',
                  fontSize: '0.7rem',
                  fontWeight: 800,
                  padding: '2px 6px',
                  borderRadius: '10px'
                }}
              >
                {item.badge}
              </span>
            )}
          </button>
        );
      })}

      <div style={{ marginTop: 'auto', paddingTop: '1rem', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
        <div style={{ fontSize: '0.7rem', color: '#64748b', padding: '0 0.75rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
            <Cpu size={14} color="#10b981" />
            <span style={{ fontWeight: 600, color: '#94a3b8' }}>Ingestor MQTT v1.0</span>
          </div>
          <span>Broker: Local / 1883</span>
        </div>
      </div>
    </aside>
  );
};
