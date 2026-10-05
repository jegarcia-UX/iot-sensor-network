import React, { useEffect } from 'react';
import { useIoTStore } from './stores/useIoTStore';
import { getSocket } from './services/socket';
import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { AlertBanner } from './components/AlertBanner';
import { DashboardOverview } from './modules/DashboardOverview';
import { SiteCPCView } from './modules/SiteCPCView';
import { CavaDetailView } from './modules/CavaDetailView';
import { AlertsCenterView } from './modules/AlertsCenterView';
import { ConfigView } from './modules/ConfigView';
import './styles/global.css';

export const App: React.FC = () => {
  const {
    activeView,
    activeAlerts,
    loadInitialData,
    setConnected,
    handleNewTelemetry,
    handleNewAlert,
    handleCavaStatusChange,
    isLoading,
    error
  } = useIoTStore();

  useEffect(() => {
    loadInitialData();

    const socket = getSocket();

    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));
    socket.on('telemetry:new', (reading) => handleNewTelemetry(reading));
    socket.on('alert:new', (alert) => handleNewAlert(alert));
    socket.on('cava:status', (payload) => handleCavaStatusChange(payload));

    return () => {
      socket.off('connect');
      socket.off('disconnect');
      socket.off('telemetry:new');
      socket.off('alert:new');
      socket.off('cava:status');
    };
  }, []);

  const renderActiveView = () => {
    switch (activeView) {
      case 'dashboard':
        return <DashboardOverview />;
      case 'site-cpc':
        return <SiteCPCView />;
      case 'cava-detail':
        return <CavaDetailView />;
      case 'alerts':
        return <AlertsCenterView />;
      case 'config':
        return <ConfigView />;
      default:
        return <SiteCPCView />;
    }
  };

  return (
    <div className="app-container">
      <Navbar />

      <div className="app-main">
        <Sidebar />

        <main className="app-content">
          {activeAlerts.length > 0 && <AlertBanner alerts={activeAlerts} />}

          {isLoading && cavasLengthZero() ? (
            <div style={{ textAlign: 'center', padding: '4rem', color: '#94a3b8' }}>
              <div style={{ fontSize: '1.2rem', fontWeight: 600, marginBottom: '0.5rem' }}>
                Conectando con la Plataforma Mercaldas IoT...
              </div>
              <div style={{ fontSize: '0.875rem', color: '#64748b' }}>Cargando telemetría de cavas y estado del sistema.</div>
            </div>
          ) : error ? (
            <div style={{ padding: '1.5rem', background: 'rgba(239, 68, 68, 0.15)', border: '1px solid #ef4444', borderRadius: '8px', color: '#f8fafc' }}>
              <h3>Error de Conexión</h3>
              <p>{error}</p>
              <button onClick={() => loadInitialData()} style={{ marginTop: '1rem', padding: '0.5rem 1rem', background: '#ef4444', border: 'none', borderRadius: '4px', color: '#fff', cursor: 'pointer' }}>
                Reintentar Conexión
              </button>
            </div>
          ) : (
            renderActiveView()
          )}
        </main>
      </div>
    </div>
  );
};

function cavasLengthZero() {
  const cavas = useIoTStore.getState().cavas;
  return cavas.length === 0;
}

export default App;
