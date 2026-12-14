import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  BookOpen,
  Copy,
  Users,
  Building2,
  Tags,
  UserCheck,
  ShieldCheck,
  ArrowLeftRight,
  BookmarkCheck,
  Receipt,
  Library,
} from 'lucide-react';

const NAV_ITEMS = [
  { section: 'Overview' },
  { path: '/', label: 'Dashboard', icon: LayoutDashboard },
  
  { section: 'Catalog Management' },
  { path: '/books', label: 'Books', icon: BookOpen },
  { path: '/copies', label: 'Physical Copies', icon: Copy },
  { path: '/authors', label: 'Authors', icon: Users },
  { path: '/publishers', label: 'Publishers', icon: Building2 },
  { path: '/categories', label: 'Categories', icon: Tags },
  
  { section: 'Circulation & Users' },
  { path: '/members', label: 'Members', icon: UserCheck },
  { path: '/librarians', label: 'Librarians', icon: ShieldCheck },
  { path: '/loans', label: 'Loans', icon: ArrowLeftRight },
  { path: '/reservations', label: 'Reservations', icon: BookmarkCheck },
  { path: '/fines', label: 'Fines', icon: Receipt },
];

export default function Sidebar({ isOpen, onClose }) {
  return (
    <>
      {isOpen && <div className="sidebar-backdrop" onClick={onClose} />}
      <aside className={`app-sidebar ${isOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <div className="sidebar-logo-icon">
            <Library size={20} />
          </div>
          <div>
            <div className="sidebar-title">BiblioCore</div>
            <span className="sidebar-subtitle">Library Management System</span>
          </div>
        </div>

        <nav className="sidebar-nav">
          {NAV_ITEMS.map((item, idx) => {
            if (item.section) {
              return (
                <div key={idx} className="nav-section-title">
                  {item.section}
                </div>
              );
            }
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === '/'}
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                onClick={onClose}
              >
                <Icon size={16} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <span>Relational DBMS Mode</span>
          <span style={{ fontSize: '0.6875rem', color: '#10b981', fontWeight: 600 }}>SQLite3</span>
        </div>
      </aside>
    </>
  );
}
