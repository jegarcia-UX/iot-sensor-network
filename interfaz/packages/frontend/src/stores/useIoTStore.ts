import { create } from 'zustand';
import { Site, Cava, TelemetryReading, AlertEvent, CavaStatus } from '../types';
import * as api from '../services/api';

export type ActiveView = 'dashboard' | 'site-cpc' | 'cava-detail' | 'alerts' | 'config';

interface IoTState {
  activeView: ActiveView;
  selectedSiteCode: string;
  selectedCavaId: string | null;
  sites: Site[];
  cavas: Cava[];
  latestTelemetryMap: Record<string, Record<string, TelemetryReading>>; // cavaId -> variable -> reading
  activeAlerts: AlertEvent[];
  isConnected: boolean;
  isLoading: boolean;
  error: string | null;

  // Actions
  setActiveView: (view: ActiveView) => void;
  setSelectedCavaId: (cavaId: string | null) => void;
  setSelectedSiteCode: (siteCode: string) => void;
  setConnected: (connected: boolean) => void;

  loadInitialData: () => Promise<void>;
  handleNewTelemetry: (reading: TelemetryReading) => void;
  handleNewAlert: (alert: AlertEvent) => void;
  handleCavaStatusChange: (payload: { cavaId: string; status: CavaStatus }) => void;
  acknowledgeAlert: (alertId: string, notes?: string) => Promise<void>;
}

export const useIoTStore = create<IoTState>((set, get) => ({
  activeView: 'site-cpc',
  selectedSiteCode: 'CPC',
  selectedCavaId: null,
  sites: [],
  cavas: [],
  latestTelemetryMap: {},
  activeAlerts: [],
  isConnected: false,
  isLoading: false,
  error: null,

  setActiveView: (view) => set({ activeView: view }),
  setSelectedCavaId: (cavaId) => set({ selectedCavaId: cavaId }),
  setSelectedSiteCode: (siteCode) => set({ selectedSiteCode: siteCode }),
  setConnected: (connected) => set({ isConnected: connected }),

  loadInitialData: async () => {
    set({ isLoading: true, error: null });
    try {
      const [sites, cavas, activeAlerts] = await Promise.all([
        api.fetchSites(),
        api.fetchCavas('CPC'),
        api.fetchActiveAlerts()
      ]);

      const telemetryMap: Record<string, Record<string, TelemetryReading>> = {};

      for (const cava of cavas) {
        const latestReadings = await api.fetchLatestTelemetry(cava.id);
        telemetryMap[cava.id] = {};
        for (const r of latestReadings) {
          telemetryMap[cava.id][r.variable] = r;
        }
      }

      set({
        sites,
        cavas,
        activeAlerts,
        latestTelemetryMap: telemetryMap,
        isLoading: false
      });
    } catch (err: any) {
      set({ error: err.message || 'Error cargando datos del sistema', isLoading: false });
    }
  },

  handleNewTelemetry: (reading) => {
    set((state) => {
      const cavaId = reading.cavaId;
      const cavaReadings = state.latestTelemetryMap[cavaId] || {};
      const updatedCavaReadings = {
        ...cavaReadings,
        [reading.variable]: reading
      };

      // Actualizar la fecha de comunicación en la cava correspondiente
      const updatedCavas = state.cavas.map((c) =>
        c.id === cavaId ? { ...c, lastCommunicationAt: reading.timestamp } : c
      );

      return {
        latestTelemetryMap: {
          ...state.latestTelemetryMap,
          [cavaId]: updatedCavaReadings
        },
        cavas: updatedCavas
      };
    });
  },

  handleNewAlert: (alert) => {
    set((state) => ({
      activeAlerts: [alert, ...state.activeAlerts.filter((a) => a.id !== alert.id)]
    }));
  },

  handleCavaStatusChange: ({ cavaId, status }) => {
    set((state) => ({
      cavas: state.cavas.map((c) => (c.id === cavaId ? { ...c, status } : c))
    }));
  },

  acknowledgeAlert: async (alertId, notes) => {
    await api.acknowledgeAlert(alertId, 'Operador Mercaldas', notes);
    const updatedAlerts = await api.fetchActiveAlerts();
    set({ activeAlerts: updatedAlerts });
  }
}));
