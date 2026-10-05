import React, { useState } from 'react';
import { Cava } from '../types';
import { X, Save, Sliders } from 'lucide-react';
import * as api from '../services/api';
import { useIoTStore } from '../stores/useIoTStore';

interface CavaConfigModalProps {
  cava: Cava;
  onClose: () => void;
}

export const CavaConfigModal: React.FC<CavaConfigModalProps> = ({ cava, onClose }) => {
  const loadInitialData = useIoTStore((state) => state.loadInitialData);

  const [minTemp, setMinTemp] = useState(cava.minTempLimit);
  const [maxTemp, setMaxTemp] = useState(cava.maxTempLimit);
  const [minHum, setMinHum] = useState(cava.minHumidityLimit ?? 60);
  const [maxHum, setMaxHum] = useState(cava.maxHumidityLimit ?? 85);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setError(null);
    try {
      await api.updateCavaLimits(
        cava.id,
        Number(minTemp),
        Number(maxTemp),
        cava.type === 'REFRIGERATION' ? Number(minHum) : undefined,
        cava.type === 'REFRIGERATION' ? Number(maxHum) : undefined
      );
      await loadInitialData();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Error guardando configuración');
      setIsSaving(false);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(0, 0, 0, 0.75)',
        backdropFilter: 'blur(6px)',
        zIndex: 100,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem'
      }}
    >
      <div
        className="glass-panel"
        style={{
          width: '100%',
          maxWidth: '500px',
          padding: '1.5rem',
          background: '#111827',
          borderRadius: '12px'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Sliders size={20} color="#3b82f6" />
            <h3 className="title-md" style={{ color: '#f8fafc' }}>
              Configurar Limites: {cava.name}
            </h3>
          </div>
          <button
            onClick={onClose}
            style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer' }}
          >
            <X size={20} />
          </button>
        </div>

        {error && (
          <div style={{ padding: '0.75rem', background: 'rgba(239,68,68,0.2)', border: '1px solid #ef4444', borderRadius: '6px', color: '#f8fafc', fontSize: '0.875rem', marginBottom: '1rem' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSave}>
          <div style={{ marginBottom: '1.25rem' }}>
            <label style={{ display: 'block', fontSize: '0.8rem', color: '#cbd5e1', fontWeight: 600, marginBottom: '0.5rem' }}>
              Límites de Temperatura (°C)
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div>
                <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Mínimo (°C)</span>
                <input
                  type="number"
                  step="0.1"
                  value={minTemp}
                  onChange={(e) => setMinTemp(parseFloat(e.target.value))}
                  style={{
                    width: '100%',
                    padding: '0.5rem',
                    background: '#1f293d',
                    border: '1px solid #334155',
                    borderRadius: '6px',
                    color: '#f8fafc',
                    marginTop: '4px',
                    fontFamily: 'var(--font-mono)'
                  }}
                  required
                />
              </div>
              <div>
                <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Máximo (°C)</span>
                <input
                  type="number"
                  step="0.1"
                  value={maxTemp}
                  onChange={(e) => setMaxTemp(parseFloat(e.target.value))}
                  style={{
                    width: '100%',
                    padding: '0.5rem',
                    background: '#1f293d',
                    border: '1px solid #334155',
                    borderRadius: '6px',
                    color: '#f8fafc',
                    marginTop: '4px',
                    fontFamily: 'var(--font-mono)'
                  }}
                  required
                />
              </div>
            </div>
          </div>

          {cava.type === 'REFRIGERATION' && (
            <div style={{ marginBottom: '1.25rem' }}>
              <label style={{ display: 'block', fontSize: '0.8rem', color: '#cbd5e1', fontWeight: 600, marginBottom: '0.5rem' }}>
                Límites de Humedad Relativa (%)
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Mínimo (%)</span>
                  <input
                    type="number"
                    step="1"
                    value={minHum}
                    onChange={(e) => setMinHum(parseFloat(e.target.value))}
                    style={{
                      width: '100%',
                      padding: '0.5rem',
                      background: '#1f293d',
                      border: '1px solid #334155',
                      borderRadius: '6px',
                      color: '#f8fafc',
                      marginTop: '4px',
                      fontFamily: 'var(--font-mono)'
                    }}
                  />
                </div>
                <div>
                  <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Máximo (%)</span>
                  <input
                    type="number"
                    step="1"
                    value={maxHum}
                    onChange={(e) => setMaxHum(parseFloat(e.target.value))}
                    style={{
                      width: '100%',
                      padding: '0.5rem',
                      background: '#1f293d',
                      border: '1px solid #334155',
                      borderRadius: '6px',
                      color: '#f8fafc',
                      marginTop: '4px',
                      fontFamily: 'var(--font-mono)'
                    }}
                  />
                </div>
              </div>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: '0.5rem 1rem',
                background: '#1e293b',
                border: '1px solid #334155',
                borderRadius: '6px',
                color: '#cbd5e1',
                cursor: 'pointer'
              }}
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSaving}
              style={{
                padding: '0.5rem 1.25rem',
                background: '#3b82f6',
                border: 'none',
                borderRadius: '6px',
                color: '#ffffff',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              <Save size={16} />
              {isSaving ? 'Guardando...' : 'Guardar Cambios'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
