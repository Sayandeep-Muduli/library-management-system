import React from 'react';
import { Menu, Database, ExternalLink } from 'lucide-react';

export default function Topbar({ onToggleSidebar }) {
  return (
    <header className="app-topbar">
      <div className="topbar-left">
        <button
          type="button"
          className="mobile-toggle btn-icon"
          onClick={onToggleSidebar}
          aria-label="Toggle navigation menu"
        >
          <Menu size={20} />
        </button>
        <span className="topbar-title">Central Administration Console</span>
      </div>

      <div className="topbar-right">
        <div className="badge-db">
          <span className="db-indicator" />
          <span>PRAGMA Foreign Keys: ON</span>
        </div>

        <a
          href="http://127.0.0.1:8000/docs"
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-secondary btn-sm"
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.375rem' }}
          title="Open FastAPI Swagger Interactive Documentation"
        >
          <span>FastAPI Docs</span>
          <ExternalLink size={12} />
        </a>
      </div>
    </header>
  );
}
