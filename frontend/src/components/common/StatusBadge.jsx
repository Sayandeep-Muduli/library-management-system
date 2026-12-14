import React from 'react';

export default function StatusBadge({ status, type }) {
  if (!status) return null;

  const normalized = String(status).toLowerCase();
  let badgeClass = 'status-badge';

  if (['available', 'paid', 'returned'].includes(normalized)) {
    badgeClass += ' available';
  } else if (['loaned', 'active'].includes(normalized)) {
    badgeClass += ' loaned';
  } else if (['maintenance', 'unpaid'].includes(normalized)) {
    badgeClass += ' maintenance';
  } else if (['overdue', 'danger'].includes(normalized)) {
    badgeClass += ' overdue';
  } else {
    badgeClass += ' loaned';
  }

  return <span className={badgeClass}>{status}</span>;
}
