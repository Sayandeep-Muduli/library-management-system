import React from 'react';
import { Inbox, Plus } from 'lucide-react';

export default function EmptyState({
  title = 'No records found',
  description = 'No matching data is available in the library database.',
  actionLabel,
  onAction,
  icon: Icon = Inbox,
}) {
  return (
    <div className="state-container">
      <Icon className="state-icon" size={44} />
      <h3 className="state-title">{title}</h3>
      <p className="state-description">{description}</p>
      {actionLabel && onAction && (
        <button className="btn btn-primary btn-sm" onClick={onAction}>
          <Plus size={14} /> {actionLabel}
        </button>
      )}
    </div>
  );
}
