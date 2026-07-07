import React, { useState } from 'react';
import './BrandModelManagerTab.css';

const initialDictionary = [
  { id: 1, type: 'Brand', aliases: ['MERCEDES', 'مرسيدس', 'Mercedes', 'Merc'], target: 'Mercedes-Benz' },
  { id: 2, type: 'Brand', aliases: ['BMW', 'bmw', 'Bmw', 'بى ام', 'بي ام دبليو'], target: 'BMW' },
  { id: 3, type: 'Model', aliases: ['C180', 'C 180', 'C-180', 'C180 AMG'], target: 'C180' },
  { id: 4, type: 'Brand', aliases: ['hyundai', 'هيونداي', 'هونداي'], target: 'Hyundai' },
  { id: 5, type: 'Brand', aliases: ['تويوتا', 'Toyota', 'TOYOTA'], target: 'Toyota' },
];

const suggestions = [
  { id: 101, source: 'Chevy', target: 'Chevrolet', similarity: 92, type: 'Brand' },
  { id: 102, source: 'Landcruiser', target: 'Land Cruiser', similarity: 96, type: 'Model' }
];

function BrandModelManagerTab() {
  const [dictionary, setDictionary] = useState([]);
  const [stats, setStats] = useState({ totalBrands: 0, totalModels: 0, activeRules: 0, suspicious: 0 });

  const fetchNormalization = async () => {
    try {
      const res = await fetch("http://localhost:8000/api/admin/dataset/normalization");
      const json = await res.json();
      setDictionary(json.rules || []);
      setStats(json.stats || { totalBrands: 0, totalModels: 0, activeRules: 0, suspicious: 0 });
    } catch (e) {
      console.error(e);
    }
  };

  React.useEffect(() => {
    fetchNormalization();
  }, []);

  const handleAddRule = async () => {
    const type = window.prompt("Type (Brand or Model):", "Brand");
    if (!type) return;
    const target = window.prompt("Target (Normalized Name):", "");
    if (!target) return;
    const aliasesStr = window.prompt("Aliases (comma-separated):", "");
    if (!aliasesStr) return;
    
    const aliases = aliasesStr.split(',').map(a => a.trim()).filter(a => a);
    
    try {
      await fetch("http://localhost:8000/api/admin/dataset/normalization", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, target, aliases })
      });
      fetchNormalization();
    } catch (e) {
      console.error(e);
    }
  };

  const handleEditRule = async (rule) => {
    const aliasesStr = window.prompt("Edit Aliases (comma-separated):", rule.aliases.join(", "));
    if (aliasesStr === null) return;
    const aliases = aliasesStr.split(',').map(a => a.trim()).filter(a => a);
    
    try {
      await fetch(`http://localhost:8000/api/admin/dataset/normalization/${rule.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...rule, aliases })
      });
      fetchNormalization();
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteRule = async (ruleId) => {
    if (!window.confirm("Delete this rule?")) return;
    try {
      await fetch(`http://localhost:8000/api/admin/dataset/normalization/${ruleId}`, {
        method: "DELETE"
      });
      fetchNormalization();
    } catch (e) {
      console.error(e);
    }
  };

  const handleBulkReplace = async () => {
    try {
      await fetch("http://localhost:8000/api/admin/dataset/normalization/apply", { method: "POST" });
      alert("Bulk replace applied to the dataset!");
      fetchNormalization(); // Refresh stats after apply
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="bmm-container">
      <div className="bmm-main">
        <div className="bmm-toolbar">
          <h3 style={{ margin: 0, fontSize: '1.1rem' }}>Alias Dictionary (Normalization)</h3>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button className="btn btn-secondary" onClick={handleBulkReplace} style={{ height: '32px', fontSize: '0.8rem', padding: '0 0.75rem' }}>Bulk Replace</button>
            <button className="btn btn-primary" onClick={handleAddRule} style={{ height: '32px', fontSize: '0.8rem', padding: '0 0.75rem' }}>+ Add Merge Rule</button>
          </div>
        </div>
        <div className="bmm-list-wrapper">
          <table className="bmm-table">
            <thead>
              <tr>
                <th style={{ width: '40px' }}><input type="checkbox" /></th>
                <th>Type</th>
                <th>Aliases (Original Variations)</th>
                <th>Target (Normalized Name)</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {dictionary.map(item => (
                <tr key={item.id}>
                  <td><input type="checkbox" /></td>
                  <td style={{ fontWeight: 600, color: item.type === 'Brand' ? '#38bdf8' : '#a78bfa' }}>{item.type}</td>
                  <td>
                    {item.aliases.map((alias, i) => (
                      <span key={i} className="bmm-alias-badge">{alias}</span>
                    ))}
                  </td>
                  <td>
                    <span className="bmm-target-badge">{item.target}</span>
                  </td>
                  <td>
                    <button className="btn btn-secondary" onClick={() => handleEditRule(item)} style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem', height: 'auto', marginRight: '0.5rem' }}>Edit</button>
                    <button className="btn btn-danger" onClick={() => handleDeleteRule(item.id)} style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem', height: 'auto' }}>Delete</button>
                  </td>
                </tr>
              ))}
              {dictionary.length === 0 && (
                <tr>
                  <td colSpan="5" style={{ textAlign: 'center', padding: '2rem' }}>No rules configured.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bmm-sidebar">


        <div>
          <h4 style={{ margin: '0 0 0.75rem 0', color: '#cbd5e1' }}>Normalization Stats</h4>
          <div className="bmm-stat-box">
            <div className="bmm-stat-row">
              <span className="bmm-stat-label">Total Brands</span>
              <span className="bmm-stat-value">{stats.totalBrands}</span>
            </div>
            <div className="bmm-stat-row">
              <span className="bmm-stat-label">Total Models</span>
              <span className="bmm-stat-value">{stats.totalModels}</span>
            </div>
            <div className="bmm-stat-row">
              <span className="bmm-stat-label">Merge Rules Active</span>
              <span className="bmm-stat-value">{stats.activeRules}</span>
            </div>
            <div className="bmm-stat-row">
              <span className="bmm-stat-label">Suspicious Names</span>
              <span className="bmm-stat-value" style={{ color: '#ef4444' }}>{stats.suspicious}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default BrandModelManagerTab;
