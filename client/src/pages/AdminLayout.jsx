import React, { useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import "./AdminLayout.css";

function AdminLayout() {
  const location = useLocation();

  const navItems = [
    { path: "/admin", label: "Dashboard", icon: "📊" },
    { path: "/admin/dataset", label: "Dataset Management", icon: "🗃️" },
    { path: "/admin/cleaning", label: "Cleaning Center", icon: "🧹" },
    { path: "/admin/scraper", label: "Scraper Management", icon: "🕸️" },
    { path: "/admin/pipeline", label: "Data Pipeline", icon: "⚙️" },
    { path: "/admin/features", label: "Feature Engineering", icon: "🧬" },
    { path: "/admin/model", label: "Model Center", icon: "🧠" },
    { path: "/admin/database", label: "Database Management", icon: "💽" },
    { path: "/admin/versions", label: "Version Control", icon: "🏷️" },
    { path: "/admin/tasks", label: "Tasks Center", icon: "⏱️" },
    { path: "/admin/analytics", label: "Analytics", icon: "📉" },
  ];

  const [isCollapsed, setIsCollapsed] = useState(false);

  return (
    <div className="admin-layout">
      <aside className={`admin-sidebar ${isCollapsed ? 'collapsed' : ''}`}>
        <div className="sidebar-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <h2>AutoVal</h2>
            {!isCollapsed && <span className="badge">Enterprise</span>}
          </div>
          <button className="collapse-toggle" onClick={() => setIsCollapsed(!isCollapsed)} title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}>
            <svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
              <line x1="9" y1="3" x2="9" y2="21"></line>
            </svg>
          </button>
        </div>

        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`nav-item ${location.pathname === item.path ? "active" : ""}`}
            >
              <span className="nav-icon">{item.icon}</span>
              <span className="nav-label">{item.label}</span>
            </Link>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="admin-profile" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div className="profile-icon" style={{ width: '36px', height: '36px', borderRadius: '50%', background: '#38bdf8', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', flexShrink: 0 }}>M</div>
            {!isCollapsed && (
              <div className="profile-info" style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                <span className="profile-name" style={{ fontSize: '0.9rem', fontWeight: 'bold', color: '#f8fafc', whiteSpace: 'nowrap' }}>Mohamed Mina</span>
                <span className="profile-role" style={{ fontSize: '0.75rem', color: '#94a3b8', whiteSpace: 'nowrap' }}>System Admin</span>
              </div>
            )}
          </div>
        </div>
      </aside>
      <main className="admin-main">
        <Outlet />
      </main>
    </div>
  );
}

export default AdminLayout;
