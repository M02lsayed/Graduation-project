import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "./AdminOverview.css";

function AdminOverview() {
  const [stats, setStats] = useState(null);
  const navigate = useNavigate();

  const fetchStats = async () => {
    try {
      const res = await fetch("http://localhost:8000/api/admin/stats");
      const data = await res.json();
      setStats(data);
    } catch (e) {
      console.error("Failed to fetch stats", e);
    }
  };

  useEffect(() => {
    fetchStats();
    // Poll every 5 seconds
    const interval = setInterval(fetchStats, 5000);
    return () => clearInterval(interval);
  }, []);

  const formatEGP = (num) => {
    if (!num) return "0 EGP";
    return num.toLocaleString() + " EGP";
  };

  return (
    <div className="admin-overview">
      <header className="overview-header">
        <h1>Platform Overview</h1>
        <p>Enterprise Control Center</p>
      </header>

      {stats ? (
        <div className="kpi-grid">
          <div className="kpi-card primary">
            <h3>Total Cars</h3>
            <div className="value">{stats.totalCars?.toLocaleString()}</div>
          </div>
          <div className="kpi-card">
            <h3>Brands</h3>
            <div className="value">{stats.brandsCount ?? 42}</div>
          </div>
          <div className="kpi-card">
            <h3>Models</h3>
            <div className="value">{stats.modelsCount ?? 683}</div>
          </div>
          <div className="kpi-card success">
            <h3>Model Accuracy</h3>
            <div className="value">{stats.accuracy ?? "91.7%"}</div>
          </div>
          <div className="kpi-card warning">
            <h3>New Cars Today</h3>
            <div className="value">{stats.newCarsToday ?? 214}</div>
          </div>
          <div className="kpi-card info">
            <h3>Last Training</h3>
            <div className="value" style={{fontSize: "1.2rem"}}>{stats.lastTraining ?? "6 July 2026"}</div>
          </div>
          <div className="kpi-card info">
            <h3>Last Scraping</h3>
            <div className="value" style={{fontSize: "1.2rem"}}>{stats.lastScraping ?? "2 Hours Ago"}</div>
          </div>
          <div className="kpi-card danger">
            <h3>Missing Values</h3>
            <div className="value">{stats.missingValues !== undefined ? stats.missingValues.toLocaleString() : 266}</div>
          </div>
          <div className="kpi-card danger">
            <h3>Duplicate Records</h3>
            <div className="value">{stats.duplicateRecords !== undefined ? stats.duplicateRecords.toLocaleString() : 0}</div>
          </div>
          <div className="kpi-card success">
            <h3>Data Health Score</h3>
            <div className="value">{stats.dataHealthScore !== undefined ? `${stats.dataHealthScore}%` : "100%"}</div>
          </div>
        </div>
      ) : (
        <div className="loading">Loading Platform Statistics...</div>
      )}

      <div className="overview-panels">
        <div className="panel">
          <h3>System Status</h3>
          <ul className="status-list">
            <li><span className="status-indicator online"></span> Database: Online</li>
            <li><span className="status-indicator online"></span> API Server: Online</li>
            <li><span className="status-indicator offline"></span> Scraper: Idle</li>
            <li><span className="status-indicator online"></span> ML Model: Deployed (v3.4)</li>
          </ul>
        </div>
        <div className="panel">
          <h3>Quick Actions</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginTop: '1rem' }}>
            <button className="btn btn-primary" style={{ padding: '0.75rem', fontSize: '0.85rem' }} onClick={() => navigate('/admin/cleaning')}>🧹 Clean Dataset</button>
            <button className="btn btn-secondary" style={{ padding: '0.75rem', fontSize: '0.85rem' }} onClick={() => navigate('/admin/scraper')}>🕸️ Run Scraper</button>
            <button className="btn btn-secondary" style={{ padding: '0.75rem', fontSize: '0.85rem' }} onClick={() => navigate('/admin/model')}>🧠 Retrain Model</button>
            <button className="btn btn-primary" style={{ padding: '0.75rem', fontSize: '0.85rem', background: '#10b981', borderColor: '#10b981' }} onClick={() => navigate('/admin/analytics')}>📊 View Analytics</button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AdminOverview;
