import React from 'react';
import { Link } from 'react-router-dom';
import { Home } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="state-container" style={{ minHeight: '50vh' }}>
      <h1 style={{ fontSize: '3rem', fontWeight: 800, color: 'var(--color-navy)', marginBottom: '0.5rem' }}>404</h1>
      <h2 className="state-title" style={{ fontSize: '1.25rem' }}>Page Not Found</h2>
      <p className="state-description">
        The requested administration page does not exist or has been relocated.
      </p>
      <Link to="/" className="btn btn-primary btn-sm">
        <Home size={14} /> Return to Dashboard
      </Link>
    </div>
  );
}
