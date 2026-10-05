import React from 'react';
import { useIoTStore } from '../stores/useIoTStore';
import { Activity, Bell, Building2, UserCheck, ShieldCheck } from 'lucide-react';

export const Navbar: React.FC = () => {
  const { isConnected, sites, selectedSiteCode, setSelectedSiteCode, activeAlerts, setActiveView } =
    useIoTStore();

  const criticalCount = activeAlerts.filter((a) => a.severity === 'CRITICAL').length;

  return (
    <header
      style={{
        background: 'rgba(15, 23, 42, 0.9)',
        backdropFilter: 'blur(12px)',
        borderBottom: '1px solid var(--border-color)',
        padding: '0.875rem 2rem',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        position: 'sticky',
        top: 0,
        zIndex: 50
      }}
    >
      {/* Brand & Title */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
        <div
          style={{
            background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
            padding: '8px 12px',
            borderRadius: '10px',
            boxShadow: '0 0 15px rgba(16, 185, 129, 0.3)',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}
        >
          <Activity color="#ffffff" size={22} />
          <span style={{ fontWeight: 800, fontSize: '1.1rem', color: '#ffffff', letterSpacing: '-0.02em' }}>
            MERCALDAS <span style={{ color: '#a7f3d0', fontWeight: 400 }}>IoT</span>
          </span>
        </div>

        <div style={{ height: '24px', width: '1px', background: 'var(--border-color)' }} />

        {/* Site Selector Dropdown */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Building2 size={16} color="#94a3b8" />
          <select
            value={selectedSiteCode}
            onChange={(e) => setSelectedSiteCode(e.target.value)}
            style={{
              background: '#1e293b',
              border: '1px solid #334155',
              borderRadius: '6px',
              color: '#f8fafc',
              padding: '0.35rem 0.75rem',
              fontSize: '0.875rem',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            {sites.map((site) => (
              <option key={site.id} value={site.code}>
                Sede {site.code} ({site.name})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Right Controls */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
        {/* Realtime Socket Status Indicator */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            fontSize: '0.75rem',
            color: isConnected ? '#10b981' : '#ef4444',
            background: isConnected ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
            padding: '4px 10px',
            borderRadius: '20px',
            border: isConnected ? '1px solid rgba(16, 185, 129, 0.3)' : '1px solid rgba(239, 68, 68, 0.3)'
          }}
        >
          <span className="status-dot" />
          <span style={{ fontWeight: 600 }}>{isConnected ? 'TIEMPO REAL CONECTADO' : 'DESCONECTADO'}</span>
        </div>

        {/* Active Alerts Bell Badge */}
        <button
          onClick={() => setActiveView('alerts')}
          style={{
            position: 'relative',
            background: '#1e293b',
            border: '1px solid #334155',
            padding: '8px',
            borderRadius: '8px',
            color: '#f8fafc',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center'
          }}
        >
          <Bell size={18} />
          {activeAlerts.length > 0 && (
            <span
              style={{
                position: 'absolute',
                top: '-5px',
                right: '-5px',
                background: criticalCount > 0 ? '#ef4444' : '#f59e0b',
                color: '#ffffff',
                fontSize: '0.7rem',
                fontWeight: 800,
                padding: '2px 6px',
                borderRadius: '10px',
                lineHeight: 1
              }}
            >
              {activeAlerts.length}
            </span>
          )}
        </button>

        {/* User Badge */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', paddingLeft: '8px' }}>
          <div style={{ background: '#3b82f6', borderRadius: '50%', padding: '6px', display: 'flex' }}>
            <UserCheck size={16} color="#ffffff" />
          </div>
          <div>
            <div style={{ fontSize: '0.8rem', fontWeight: 600, color: '#f8fafc' }}>Operador Industrial</div>
            <div style={{ fontSize: '0.7rem', color: '#10b981', display: 'flex', alignItems: 'center', gap: '2px' }}>
              <ShieldCheck size={12} /> Sede CPC
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
