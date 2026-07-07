import React, { useState, useEffect } from "react";
import "./CleaningCenter.css";
import "./AdminOverview.css";

function CleaningCenter() {
  const [activeTab, setActiveTab] = useState("missing");
  const [suggestions, setSuggestions] = useState(null);
  const [rules, setRules] = useState([]);
  const [saving, setSaving] = useState(false);
  const [isCleaning, setIsCleaning] = useState(false);
  const [ignoredColumns, setIgnoredColumns] = useState([]);
  const [previewData, setPreviewData] = useState(null);

  useEffect(() => {
    fetchSuggestions();
  }, []);

  const fetchSuggestions = async () => {
    try {
      const res = await fetch("http://localhost:8000/api/admin/cleaning/suggestions");
      const data = await res.json();
      setSuggestions(data);
    } catch (e) {
      console.error(e);
    }
  };

  const handleAddRule = (column, action, value = null) => {
    const newRule = { id: Date.now(), column, action, value };
    setRules([...rules, newRule]);
  };

  const handleRemoveRule = (id) => {
    setRules(rules.filter(r => r.id !== id));
  };

  const handleSaveProfile = async () => {
    setSaving(true);
    try {
      await fetch("http://localhost:8000/api/admin/cleaning/rules", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profileName: "Custom Pipeline", rules })
      });
      alert("تم حفظ القواعد بنجاح! جاهز لتشغيل التنظيف (Run Cleaning Pipeline)");
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(false);
    }
  };

  const handleRunPipeline = async () => {
    setIsCleaning(true);
    try {
      const res = await fetch("http://localhost:8000/api/admin/cleaning/run", {
        method: "POST"
      });
      const data = await res.json();
      if (data.status === "success") {
        alert("Pipeline executed successfully! Database updated.");
        
        const newlyIgnored = rules
          .filter(r => r.action === "fill_missing" && r.value === "ignore")
          .map(r => r.column);
        setIgnoredColumns(prev => [...prev, ...newlyIgnored]);

        fetchSuggestions(); // refresh data metrics
        setRules([]); // Clear the queued rules
      } else {
        alert("Error: " + data.error);
      }
    } catch (e) {
      console.error(e);
      alert("Pipeline execution failed.");
    } finally {
      setIsCleaning(false);
    }
  };

  const fetchPreview = async (endpoint, method = "GET", body = null) => {
    try {
      const opts = { method };
      if (body) {
        opts.headers = { "Content-Type": "application/json" };
        opts.body = JSON.stringify(body);
      }
      const res = await fetch(`http://localhost:8000${endpoint}`, opts);
      const data = await res.json();
      setPreviewData(data.data || []);
    } catch (e) {
      console.error(e);
      alert("Failed to fetch preview data.");
    }
  };

  const renderPreviewModal = () => {
    if (!previewData) return null;
    return (
      <div className="sched-modal-overlay" style={{ zIndex: 9999 }}>
        <div className="sched-modal" style={{ width: '80%', maxWidth: '800px', maxHeight: '80vh', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          <div className="sched-modal-header" style={{ display: 'flex', justifyContent: 'space-between', padding: '1rem', borderBottom: '1px solid #334155' }}>
            <h2 style={{ margin: 0 }}>Data Preview (Top 50 Rows)</h2>
            <button className="btn btn-secondary" onClick={() => setPreviewData(null)} style={{ padding: '0.2rem 0.6rem' }}>X</button>
          </div>
          <div className="sched-modal-body" style={{ padding: '1rem', overflowY: 'auto', flex: 1, background: '#0f172a' }}>
            {previewData.length === 0 ? (
              <div style={{ color: '#94a3b8' }}>No data matching the criteria.</div>
            ) : (
              <table style={{ width: '100%', color: '#e2e8f0', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                <thead>
                  <tr style={{ background: '#1e293b', textAlign: 'left' }}>
                    <th style={{ padding: '0.5rem', border: '1px solid #334155' }}>Brand</th>
                    <th style={{ padding: '0.5rem', border: '1px solid #334155' }}>Model</th>
                    <th style={{ padding: '0.5rem', border: '1px solid #334155' }}>Year</th>
                    <th style={{ padding: '0.5rem', border: '1px solid #334155' }}>Price_EGP</th>
                  </tr>
                </thead>
                <tbody>
                  {previewData.map((row, i) => (
                    <tr key={i}>
                      <td style={{ padding: '0.5rem', border: '1px solid #334155' }}>{row.Brand}</td>
                      <td style={{ padding: '0.5rem', border: '1px solid #334155' }}>{row.Model}</td>
                      <td style={{ padding: '0.5rem', border: '1px solid #334155' }}>{row.Year}</td>
                      <td style={{ padding: '0.5rem', border: '1px solid #334155' }}>{row.Price_EGP}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    );
  };

  const renderMissingValues = () => (
    <div className="cleaning-panel">
      <h3>Missing Values Resolution</h3>
      {suggestions?.missingColumns?.filter(col => !ignoredColumns.includes(col.column)).map((col, idx) => (
        <div className="action-row" key={idx}>
          <div className="action-row-left">
            <span className="action-title">{col.column}</span>
            <span className="action-subtitle">{col.missing.toLocaleString()} missing rows ({col.percentage}%)</span>
          </div>
          <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-end' }}>
            <select className="action-select" id={`select-${col.column}`}>
              <option value="ignore">Nothing</option>
              <option value="median">Fill Median</option>
              <option value="mean">Fill Mean</option>
              <option value="mode">Fill Mode</option>
              <option value="drop">Delete Rows</option>
            </select>
            <button className="btn btn-primary" onClick={() => {
              const sel = document.getElementById(`select-${col.column}`).value;
              handleAddRule(col.column, "fill_missing", sel);
            }} style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem', whiteSpace: 'nowrap', width: 'auto', flex: 'none' }}>Apply</button>
          </div>
        </div>
      ))}
      {!suggestions?.missingColumns?.length && <div style={{ color: '#94a3b8' }}>No missing values found!</div>}
    </div>
  );

  const renderDuplicates = () => (
    <div className="cleaning-panel">
      <h3>Duplicate Records</h3>
      <div className="action-row">
        <div className="action-row-left">
          <span className="action-title">Total Duplicates Found</span>
          <span className="action-subtitle">{suggestions?.duplicates?.toLocaleString() || 0} identical rows across all columns.</span>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-end' }}>
          <select className="action-select" id="dup-action">
            <option value="keep_first">Keep First</option>
            <option value="keep_last">Keep Last</option>
            <option value="drop_all">Drop All</option>
          </select>
          <button className="btn btn-secondary" onClick={() => fetchPreview('/api/admin/cleaning/preview/duplicates')} style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem', whiteSpace: 'nowrap', width: 'auto', flex: 'none' }}>👁 View Data</button>
          <button className="btn btn-primary" onClick={() => {
            const sel = document.getElementById("dup-action").value;
            handleAddRule("ALL_COLUMNS", "handle_duplicates", sel);
          }} style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem', whiteSpace: 'nowrap', width: 'auto', flex: 'none' }}>Apply</button>
        </div>
      </div>
    </div>
  );

  const renderOutliers = () => (
    <div className="cleaning-panel">
      <h3>Outliers Detection</h3>
      <div className="action-row">
        <div className="action-row-left">
          <span className="action-title">Price_EGP</span>
          <span className="action-subtitle">{suggestions?.outliers?.toLocaleString() || 0} outliers detected (Z-Score > 3)</span>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-end' }}>
          <select className="action-select" id="outlier-action">
            <option value="remove">Remove Rows</option>
            <option value="cap_iqr">Cap Values (IQR)</option>
            <option value="replace_median">Replace with Median</option>
          </select>
          <button className="btn btn-secondary" onClick={() => fetchPreview('/api/admin/cleaning/preview/outliers')} style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem', whiteSpace: 'nowrap', width: 'auto', flex: 'none' }}>👁 View Data</button>
          <button className="btn btn-primary" onClick={() => {
            const sel = document.getElementById("outlier-action").value;
            handleAddRule("Price_EGP", "handle_outliers", sel);
          }} style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem', whiteSpace: 'nowrap', width: 'auto', flex: 'none' }}>Apply</button>
        </div>
      </div>
    </div>
  );

  const renderNormalization = () => (
    <div className="cleaning-panel">
      <h3>Category Normalization</h3>
      <p style={{ color: '#94a3b8', fontSize: '0.9rem', marginBottom: '1rem' }}>
        Define rules to merge inconsistent names into a single standard format.
      </p>
      <div className="action-row" style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'flex-end' }}>
        <input type="text" id="norm-target" className="action-select" placeholder="Target Name (e.g. Mercedes-Benz)" style={{ flex: 1, minWidth: '150px' }} />
        <input type="text" id="norm-sources" className="action-select" placeholder="Sources (e.g. مرسيدس, mercedes)" style={{ flex: 2, minWidth: '200px' }} />
        <button className="btn btn-secondary" onClick={() => {
          const sources = document.getElementById("norm-sources").value;
          if (sources) {
            fetchPreview('/api/admin/cleaning/preview/normalization', 'POST', { sources: sources.split(',').map(s => s.trim()) });
          } else {
            alert("Please enter sources to preview.");
          }
        }} style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem', whiteSpace: 'nowrap', width: 'auto', flex: 'none' }}>👁 Preview Matches</button>
        <button className="btn btn-primary" onClick={() => {
            const target = document.getElementById("norm-target").value;
            const sources = document.getElementById("norm-sources").value;
            if (target && sources) {
              handleAddRule("Brand", "normalize", { target, sources: sources.split(',').map(s => s.trim()) });
              document.getElementById("norm-target").value = "";
              document.getElementById("norm-sources").value = "";
            }
          }} style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem', whiteSpace: 'nowrap', width: 'auto', flex: 'none' }}>Add Mapping</button>
      </div>
    </div>
  );

  return (
    <div className="cleaning-center">
      <header className="cleaning-header">
        <h1>Cleaning Center</h1>
        <p>Improve Data Quality & Fix Inconsistencies</p>
      </header>

      {/* KPI Overview */}
      <div className="kpi-grid" style={{ marginBottom: '1.5rem' }}>
        <div className="kpi-card danger">
          <h3>Missing Values</h3>
          <div className="value">{suggestions?.missingColumns?.reduce((a, b) => a + b.missing, 0).toLocaleString() || 0}</div>
        </div>
        <div className="kpi-card warning">
          <h3>Duplicates</h3>
          <div className="value">{suggestions?.duplicates?.toLocaleString() || 0}</div>
        </div>
        <div className="kpi-card info">
          <h3>Outliers</h3>
          <div className="value">{suggestions?.outliers?.toLocaleString() || 0}</div>
        </div>
        <div className="kpi-card success">
          <h3>Health Score</h3>
          <div className="value">{suggestions?.healthScore || 100}%</div>
        </div>
      </div>

      <div className="content-grid">
        {/* Left Column: Interactive Cleaning */}
        <div>
          <div className="dataset-tabs" style={{ marginBottom: '1rem' }}>
            <button className={`tab-btn ${activeTab === 'missing' ? 'active' : ''}`} onClick={() => setActiveTab('missing')}>Missing Values</button>
            <button className={`tab-btn ${activeTab === 'duplicates' ? 'active' : ''}`} onClick={() => setActiveTab('duplicates')}>Duplicates</button>
            <button className={`tab-btn ${activeTab === 'outliers' ? 'active' : ''}`} onClick={() => setActiveTab('outliers')}>Outliers</button>
            <button className={`tab-btn ${activeTab === 'normalization' ? 'active' : ''}`} onClick={() => setActiveTab('normalization')}>Normalization</button>
          </div>

          <div style={{ minHeight: '400px' }}>
            {activeTab === 'missing' && renderMissingValues()}
            {activeTab === 'duplicates' && renderDuplicates()}
            {activeTab === 'outliers' && renderOutliers()}
            {activeTab === 'normalization' && renderNormalization()}
          </div>
        </div>

        {/* Right Column: Smart Suggestions & Cleaning Rules */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          
          {/* Cleaning Rules Profile */}
          <div className="cleaning-panel" style={{ flex: 1 }}>
            <h3>Cleaning Rules Profile</h3>
            <p style={{ fontSize: '0.85rem', color: '#94a3b8', marginBottom: '1rem' }}>
              Steps queued for the pipeline execution.
            </p>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '2rem', maxHeight: '250px', overflowY: 'auto' }}>
              {rules.length === 0 ? (
                <div style={{ padding: '1rem', textAlign: 'center', background: '#0f172a', borderRadius: '0.5rem', color: '#64748b', fontSize: '0.85rem' }}>
                  No rules defined yet.
                </div>
              ) : (
                rules.map((rule, idx) => (
                  <div key={rule.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#0f172a', padding: '0.75rem', borderRadius: '0.5rem', borderLeft: '3px solid #38bdf8' }}>
                    <div style={{ fontSize: '0.85rem' }}>
                      <span style={{ color: '#e2e8f0', fontWeight: 'bold' }}>{idx + 1}. {rule.action}</span>
                      <div style={{ color: '#94a3b8', marginTop: '0.2rem' }}>
                        Column: {rule.column} {rule.value ? `(${typeof rule.value === 'object' ? rule.value.target : rule.value})` : ''}
                      </div>
                    </div>
                    <button onClick={() => handleRemoveRule(rule.id)} style={{ background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: '1.2rem' }}>×</button>
                  </div>
                ))
              )}
            </div>

            <button 
              className="btn btn-secondary" 
              style={{ width: '100%', marginBottom: '1rem' }}
              onClick={handleSaveProfile}
              disabled={rules.length === 0 || saving}
            >
              {saving ? "Saving..." : "💾 Save Cleaning Profile"}
            </button>

            <button 
              className="btn-run" 
              onClick={handleRunPipeline}
              disabled={isCleaning}
              style={{ opacity: isCleaning ? 0.7 : 1, cursor: isCleaning ? 'not-allowed' : 'pointer' }}
            >
              {isCleaning ? "⏳ Running Pipeline..." : "▶ Run Cleaning Pipeline"}
            </button>
          </div>

        </div>
      </div>
      {renderPreviewModal()}
    </div>
  );
}

export default CleaningCenter;
