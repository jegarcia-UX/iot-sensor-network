import React from 'react';
import { LucideIcon } from 'lucide-react';

interface MetricCardProps {
  title: string;
  value: string | number;
  unit: string;
  subtitle?: string;
  icon: LucideIcon;
  trend?: 'up' | 'down' | 'stable';
  color?: string;
  limitText?: string;
  outOfRange?: boolean;
}

export const MetricCard: React.FC<MetricCardProps> = ({
  title,
  value,
  unit,
  subtitle,
  icon: Icon,
  color = '#3b82f6',
  limitText,
  outOfRange = false
}) => {
  return (
    <div
      className="glass-panel"
      style={{
        padding: '1.25rem',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        position: 'relative',
        overflow: 'hidden',
        borderLeft: outOfRange ? '4px solid #ef4444' : `4px solid ${color}`
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <span style={{ fontSize: '0.8rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 }}>
            {title}
          </span>
          {subtitle && (
            <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '2px' }}>
              {subtitle}
            </div>
          )}
        </div>
        <div
          style={{
            background: 'rgba(255, 255, 255, 0.05)',
            padding: '8px',
            borderRadius: '8px',
            color: outOfRange ? '#ef4444' : color
          }}
        >
          <Icon size={20} />
        </div>
      </div>

      <div style={{ margin: '1rem 0 0.5rem 0', display: 'flex', alignItems: 'baseline', gap: '0.5rem' }}>
        <span
          className="font-mono"
          style={{
            fontSize: '2.25rem',
            fontWeight: 800,
            color: outOfRange ? '#ef4444' : '#f8fafc',
            lineHeight: 1
          }}
        >
          {value}
        </span>
        <span style={{ fontSize: '1rem', color: '#94a3b8', fontWeight: 600 }}>{unit}</span>
      </div>

      {limitText && (
        <div style={{ fontSize: '0.75rem', color: '#64748b', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>Límites configurados:</span>
          <span className="font-mono" style={{ color: '#cbd5e1', fontWeight: 500 }}>
            {limitText}
          </span>
        </div>
      )}
    </div>
  );
};
