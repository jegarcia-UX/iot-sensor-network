import React from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine,
  CartesianGrid
} from 'recharts';
import { TelemetryReading } from '../types';

interface TemperatureChartProps {
  data: TelemetryReading[];
  minLimit: number;
  maxLimit: number;
  variableName?: string;
  unit?: string;
}

export const TemperatureChart: React.FC<TemperatureChartProps> = ({
  data,
  minLimit,
  maxLimit,
  variableName = 'Temperatura',
  unit = '°C'
}) => {
  const chartData = data.map((d) => ({
    time: new Date(d.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    fullTime: new Date(d.timestamp).toLocaleString(),
    value: d.value,
    minLimit,
    maxLimit
  }));

  const values = chartData.map((d) => d.value);
  const minVal = Math.min(...values, minLimit) - 2;
  const maxVal = Math.max(...values, maxLimit) + 2;

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const dataPoint = payload[0].payload;
      const isOutOfRange = dataPoint.value < minLimit || dataPoint.value > maxLimit;

      return (
        <div
          style={{
            background: 'rgba(15, 23, 42, 0.95)',
            border: isOutOfRange ? '1px solid #ef4444' : '1px solid #334155',
            borderRadius: '8px',
            padding: '10px 14px',
            boxShadow: '0 4px 12px rgba(0,0,0,0.5)'
          }}
        >
          <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginBottom: '4px' }}>
            {dataPoint.fullTime}
          </div>
          <div style={{ fontSize: '1.1rem', fontWeight: 700, color: isOutOfRange ? '#ef4444' : '#38bdf8' }}>
            {variableName}: <span className="font-mono">{dataPoint.value} {unit}</span>
          </div>
          <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '4px' }}>
            Límites: [{minLimit} .. {maxLimit}] {unit}
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div style={{ width: '100%', height: '320px' }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData} margin={{ top: 15, right: 20, left: -10, bottom: 0 }}>
          <defs>
            <linearGradient id="tempGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
          <XAxis dataKey="time" stroke="#64748b" fontSize={11} tickLine={false} />
          <YAxis domain={[Math.floor(minVal), Math.ceil(maxVal)]} stroke="#64748b" fontSize={11} tickLine={false} />
          <Tooltip content={<CustomTooltip />} />

          {/* Reference Lines for Min & Max Threshold Limits */}
          <ReferenceLine
            y={maxLimit}
            stroke="#ef4444"
            strokeDasharray="4 4"
            label={{ value: `Máx (${maxLimit} ${unit})`, fill: '#ef4444', fontSize: 10, position: 'top' }}
          />
          <ReferenceLine
            y={minLimit}
            stroke="#3b82f6"
            strokeDasharray="4 4"
            label={{ value: `Mín (${minLimit} ${unit})`, fill: '#3b82f6', fontSize: 10, position: 'bottom' }}
          />

          <Area
            type="monotone"
            dataKey="value"
            stroke="#3b82f6"
            strokeWidth={2.5}
            fillOpacity={1}
            fill="url(#tempGradient)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};
