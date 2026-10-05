import React from 'react';
import { CavaStatus } from '../types';

interface StatusBadgeProps {
  status: CavaStatus;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status }) => {
  const getLabel = () => {
    switch (status) {
      case 'NORMAL':
        return 'NORMAL';
      case 'WARNING':
        return 'ADVERTENCIA';
      case 'CRITICAL':
        return 'CRÍTICO';
      case 'OFFLINE':
        return 'DESCONECTADO';
      default:
        return 'SIN DATOS';
    }
  };

  const getClassName = () => {
    switch (status) {
      case 'NORMAL':
        return 'normal';
      case 'WARNING':
        return 'warning';
      case 'CRITICAL':
        return 'critical';
      case 'OFFLINE':
        return 'offline';
      default:
        return 'offline';
    }
  };

  return (
    <span className={`badge-status ${getClassName()}`}>
      <span className="status-dot"></span>
      {getLabel()}
    </span>
  );
};
