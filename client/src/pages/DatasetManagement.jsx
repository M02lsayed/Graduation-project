import React, { useState, useEffect } from "react";
import ColumnManagerTab from "./ColumnManagerTab";
import BrandModelManagerTab from "./BrandModelManagerTab";
import QueryBuilderTab from "./QueryBuilderTab";
import SnapshotsTab from "./SnapshotsTab";
import "./DatasetManagement.css";
import "./AdminOverview.css"; // Reuse some KPI card styles

function DatasetManagement() {
  const [activeTab, setActiveTab] = useState("table");
  const [data, setData] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState(null);
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [schema, setSchema] = useState([]);

  const fetchDataset = async () => {
    setLoading(true);
    try {
      const res = await fetch(`http://localhost:8000/api/admin/dataset?page=${page}&limit=50&search=${search}`);
      const json = await res.json();
      setData(json.data || []);
      setTotal(json.total || 0);
      setTotalPages(json.totalPages || 1);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const res = await fetch("http://localhost:8000/api/admin/stats");
      const json = await res.json();
      setStats(json);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchSchema = async () => {
    try {
      const res = await fetch("http://localhost:8000/api/admin/dataset/columns");
      const json = await res.json();
      setSchema(json);
    } catch (e) {
      console.error(e);
    }
  };

  const handleSave = async () => {
    try {
      const res = await fetch("http://localhost:8000/api/admin/dataset/save", { method: 'POST' });
      const json = await res.json();
      if(json.status === 'success') {
        alert("Dataset saved successfully!");
      } else {
        alert("Error saving dataset");
      }
    } catch (e) {
      console.error(e);
      alert("Failed to save dataset");
    }
  };

  const handleDiscard = async () => {
    if (!window.confirm("Are you sure you want to discard all unsaved changes?")) return;
    try {
      const res = await fetch("http://localhost:8000/api/admin/dataset/discard", { method: 'POST' });
      if (res.ok) {
        alert("Changes discarded. Reloading dataset...");
        fetchDataset();
        fetchStats();
      }
    } catch (e) {
      console.error(e);
      alert("Failed to discard changes");
    }
  };

  const handleDeleteSelected = async () => {
    if (selectedIds.size === 0) {
      alert("No records selected");
      return;
    }
    if (!window.confirm(`Are you sure you want to delete ${selectedIds.size} selected record(s)?`)) return;
    try {
      const res = await fetch("http://localhost:8000/api/admin/dataset/delete", {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: Array.from(selectedIds) })
      });
      if (res.ok) {
        setSelectedIds(new Set());
        fetchDataset();
        fetchStats();
      }
    } catch (e) {
      console.error(e);
      alert("Failed to delete records");
    }
  };

  const toggleSelection = (id) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };

  const handleSelectAll = (e) => {
    const newSelected = new Set(selectedIds);
    if (e.target.checked) {
      data.forEach(r => newSelected.add(r.ID));
    } else {
      data.forEach(r => newSelected.delete(r.ID));
    }
    setSelectedIds(newSelected);
  };

  useEffect(() => {
    fetchDataset();
  }, [page, search]);

  useEffect(() => {
    fetchStats();
    fetchSchema();
  }, []);

  const handleExport = () => {
    window.open("http://localhost:8000/api/admin/dataset/export", "_blank");
  };

  const renderTableTab = () => (
    <>
      <div className="dataset-toolbar">
        <div className="toolbar-actions">
          <button className="btn btn-secondary" onClick={handleExport}>⬇ Export (CSV)</button>
          <button className="btn btn-danger" onClick={handleDeleteSelected}>🗑 Delete Selected</button>
        </div>
        <div>
          <input 
            type="text" 
            className="search-input" 
            placeholder="Search ID, Brand, Model, Year, Kilometers, Price..." 
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            style={{ width: '350px' }}
          />
        </div>
      </div>

      <div className="table-container">
        {loading ? (
          <div style={{ padding: '2rem', textAlign: 'center', color: '#94a3b8' }}>Loading Data...</div>
        ) : (
          <table className="dataset-table">
            <thead>
              <tr>
                <th>
                  <input 
                    type="checkbox" 
                    checked={data.length > 0 && data.some(r => selectedIds.has(r.ID))}
                    onChange={handleSelectAll} 
                  />
                </th>
                {schema.filter(c => c.visible).map(c => (
                  <th key={c.id}>{c.name === 'URL' ? 'Source' : c.name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.map((row) => (
                <tr key={row.ID || Math.random()}>
                  <td><input type="checkbox" checked={selectedIds.has(row.ID)} onChange={() => toggleSelection(row.ID)} /></td>
                  {schema.filter(c => c.visible).map(c => {
                    if (c.name === 'URL') {
                      return (
                        <td key={c.id}>
                          {row.URL ? <a href={row.URL} target="_blank" rel="noreferrer" className="btn btn-secondary" style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem', textDecoration: 'none' }}>Open Link</a> : "-"}
                        </td>
                      );
                    }
                    let val = row[c.name];
                    if (val === null || val === undefined || val === '') return <td key={c.id}>-</td>;
                    if (typeof val === 'string' && val.startsWith('http')) {
                      return (
                        <td key={c.id}>
                          <a href={val} target="_blank" rel="noreferrer" style={{ color: '#38bdf8', textDecoration: 'underline' }}>Link</a>
                        </td>
                      );
                    }
                    if (typeof val === 'number') val = val.toLocaleString();
                    return <td key={c.id}>{val}</td>;
                  })}
                </tr>
              ))}
              {data.length === 0 && (
                <tr>
                  <td colSpan={schema.filter(c => c.visible).length + 1} style={{ textAlign: 'center', padding: '2rem' }}>No records found.</td>
                </tr>
              )}
            </tbody>
          </table>
        )}
        <div className="pagination-controls">
          <span style={{ color: '#94a3b8' }}>
            Showing {((page - 1) * 50) + 1} to {Math.min(page * 50, total)} of {total.toLocaleString()} entries
          </span>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button 
              className="btn btn-secondary" 
              disabled={page === 1}
              onClick={() => setPage(p => p - 1)}
            >
              Previous
            </button>
            <span style={{ padding: '0.5rem', color: '#fff' }}>Page {page} of {totalPages}</span>
            <button 
              className="btn btn-secondary" 
              disabled={page >= totalPages}
              onClick={() => setPage(p => p + 1)}
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </>
  );

  const renderQualityTab = () => (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
      <div className="quality-panel">
        <h3 style={{ marginTop: 0, marginBottom: '1.5rem' }}>Quality Summary</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #334155', paddingBottom: '0.5rem' }}>
            <span style={{ color: '#cbd5e1' }}>Missing Values</span>
            <strong style={{ color: '#ef4444' }}>{stats?.missingValues?.toLocaleString() || 0}</strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #334155', paddingBottom: '0.5rem' }}>
            <span style={{ color: '#cbd5e1' }}>Duplicate Records</span>
            <strong style={{ color: '#ef4444' }}>{stats?.duplicateRecords?.toLocaleString() || 0}</strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #334155', paddingBottom: '0.5rem' }}>
            <span style={{ color: '#cbd5e1' }}>Invalid Values (Outliers)</span>
            <strong style={{ color: '#f59e0b' }}>{stats?.outliers?.toLocaleString() || 0}</strong>
          </div>
        </div>
        <div style={{ marginTop: '2rem' }}>
          <button className="btn btn-primary" style={{ width: '100%' }}>Open Cleaning Center</button>
        </div>
      </div>

      <div className="quality-panel">
        <h3 style={{ marginTop: 0, marginBottom: '1rem' }}>Dataset Health Score</h3>
        <div style={{ fontSize: '3rem', fontWeight: 'bold', color: '#10b981' }}>
          {stats?.dataHealthScore || 100}%
        </div>
        <div className="health-bar-container">
          <div className="health-bar-fill" style={{ width: `${stats?.dataHealthScore || 100}%` }}></div>
        </div>
        <div style={{ marginTop: '2rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          <h4 style={{ margin: 0, color: '#cbd5e1' }}>Health Metrics Breakdown</h4>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem', background: '#0f172a', borderRadius: '0.25rem' }}>
            <span style={{ fontSize: '0.85rem', color: '#94a3b8' }}>Completeness</span>
            <span style={{ fontSize: '0.85rem', color: '#10b981', fontWeight: 'bold' }}>{stats?.completeness || 0}%</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem', background: '#0f172a', borderRadius: '0.25rem' }}>
            <span style={{ fontSize: '0.85rem', color: '#94a3b8' }}>Uniqueness</span>
            <span style={{ fontSize: '0.85rem', color: '#10b981', fontWeight: 'bold' }}>{stats?.uniqueness || 0}%</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem', background: '#0f172a', borderRadius: '0.25rem' }}>
            <span style={{ fontSize: '0.85rem', color: '#94a3b8' }}>Consistency</span>
            <span style={{ fontSize: '0.85rem', color: '#38bdf8', fontWeight: 'bold' }}>{stats?.consistency || 0}%</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem', background: '#0f172a', borderRadius: '0.25rem' }}>
            <span style={{ fontSize: '0.85rem', color: '#94a3b8' }}>Validity</span>
            <span style={{ fontSize: '0.85rem', color: '#f59e0b', fontWeight: 'bold' }}>{stats?.validity || 0}%</span>
          </div>
        </div>
      </div>
    </div>
  );

  const renderMockupTab = (title, desc) => (
    <div className="mockup-message">
      <h2 style={{ color: '#fff', marginBottom: '1rem' }}>{title}</h2>
      <p>{desc}</p>
      <p style={{ marginTop: '1rem', fontSize: '0.85rem' }}>(This module is slated for implementation in Phase 3 of the Enterprise Plan)</p>
    </div>
  );

  return (
    <div className="dataset-management">
      <header className="dataset-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ margin: 0 }}>Dataset Management</h1>
          <p style={{ margin: 0, marginTop: '0.5rem' }}>Central Hub for Data Exploration and Versioning</p>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          <button className="btn btn-primary" onClick={handleSave} style={{ fontSize: '1rem', padding: '0.75rem 1.5rem', background: '#10b981', borderColor: '#10b981' }}>💾 Save Changes</button>
          <button className="btn btn-danger" onClick={handleDiscard} style={{ fontSize: '0.85rem', padding: '0.5rem 1rem' }}>❌ Discard Changes</button>
        </div>
      </header>

      <div className="dataset-tabs">
        <button className={`tab-btn ${activeTab === 'table' ? 'active' : ''}`} onClick={() => setActiveTab('table')}>Dataset Table</button>
        <button className={`tab-btn ${activeTab === 'quality' ? 'active' : ''}`} onClick={() => setActiveTab('quality')}>Quality & Health</button>
        <button className={`tab-btn ${activeTab === 'columns' ? 'active' : ''}`} onClick={() => setActiveTab('columns')}>Column Manager</button>
        <button className={`tab-btn ${activeTab === 'brands' ? 'active' : ''}`} onClick={() => setActiveTab('brands')}>Brand / Model Manager</button>
        <button className={`tab-btn ${activeTab === 'query' ? 'active' : ''}`} onClick={() => setActiveTab('query')}>Query Builder</button>
        <button className={`tab-btn ${activeTab === 'snapshots' ? 'active' : ''}`} onClick={() => setActiveTab('snapshots')}>Snapshots</button>
      </div>

      <div style={{ flex: 1 }}>
        {activeTab === 'table' && renderTableTab()}
        {activeTab === 'quality' && renderQualityTab()}
        {activeTab === 'columns' && <ColumnManagerTab />}
        {activeTab === 'brands' && <BrandModelManagerTab />}
        {activeTab === 'query' && <QueryBuilderTab />}
        {activeTab === 'snapshots' && <SnapshotsTab />}
      </div>

      <footer style={{ marginTop: '2rem', paddingTop: '1rem', borderTop: '1px solid #334155', display: 'flex', justifyContent: 'space-between', color: '#64748b', fontSize: '0.85rem' }}>
        <div>Source: <strong>Database (cars.db)</strong></div>
        <div>Total Size: <strong>{total.toLocaleString()} Records</strong></div>
        <div>Version: <strong>1.4.2</strong></div>
      </footer>
    </div>
  );
}

export default DatasetManagement;
