import React from 'react';
import { Badge } from './Badge';

interface StatusBadgeProps {
  status: 'paid' | 'unpaid' | 'approved' | 'rejected' | 'pending' | string;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const normalized = status.toLowerCase();
  
  if (normalized === 'paid' || normalized === 'approved') {
    return <Badge label={status.toUpperCase()} variant="success" />;
  }
  if (normalized === 'pending') {
    return <Badge label={status.toUpperCase()} variant="warning" />;
  }
  if (normalized === 'rejected' || normalized === 'unpaid') {
    return <Badge label={status.toUpperCase()} variant="danger" />;
  }
  return <Badge label={status.toUpperCase()} variant="info" />;
}
