import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

export default function ErrorState({ error, onRetry }) {
  const errorMessage = typeof error === 'string' ? error : error?.message || 'An error occurred while loading data.';

  return (
    <div className="state-container">
      <AlertCircle className="state-icon" size={40} color="#ef4444" />
      <h3 className="state-title">Something went wrong</h3>
      <p className="state-description">{errorMessage}</p>
      {onRetry && (
        <button className="btn btn-secondary btn-sm" onClick={onRetry}>
          <RefreshCw size={14} /> Try Again
        </button>
      )}
    </div>
  );
}
