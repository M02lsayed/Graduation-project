import React, { useState, useEffect } from "react";
import "./FeatureEngineering.css";
import "./AdminOverview.css";

function FeatureEngineering() {
  const [activeTab, setActiveTab] = useState("overview");
  const [showModal, setShowModal] = useState(false);
  const [newFeatureType, setNewFeatureType] = useState("price_per_km");
  
  const [stats, setStats] = useState({
    totalFeatures: 0,
    generatedFeatures: 0,
    encodedColumns: 0,
    scaledColumns: 0,
    features: []
  });
  
  const fetchStats = async () => {
    try {
      const res = await fetch("http://localhost:8000/api/admin/features/stats");
      const data = await res.json();
      setStats(data);
    } catch (e) {
      console.error("Failed to fetch feature stats", e);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const handleAction = async (actionName) => {
    try {
      const res = await fetch(`http://localhost:8000/api/admin/features/action/${actionName}`, {
        method: "POST"
      });
      if (res.ok) {
        fetchStats();
      }
    } catch (e) {
      console.error("Failed to perform action", e);
    }
  };

  const handleDeleteFeature = async (featureName) => {
    if (!window.confirm(`Are you sure you want to delete the feature: ${featureName}?`)) return;
    try {
      const res = await fetch(`http://localhost:8000/api/admin/features/${featureName}`, {
        method: "DELETE"
      });
      if (res.ok) {
        fetchStats();
      } else {
        const error = await res.json();
        alert(error.error || "Failed to delete feature");
      }
    } catch (e) {
      console.error("Failed to delete feature", e);
    }
  };

  const [customFeatureName, setCustomFeatureName] = useState("");
  const [customFeatureFormula, setCustomFeatureFormula] = useState("");

  const [activeRules, setActiveRules] = useState([]);
  const [catFeature, setCatFeature] = useState("");
  const [catEncoding, setCatEncoding] = useState("One-Hot Encoding");
  const [numFeature, setNumFeature] = useState("");
  const [numScaling, setNumScaling] = useState("StandardScaler");

  const [analysisData, setAnalysisData] = useState({ correlations: [], full_matrix: {}, importance: [] });

  const fetchAnalysis = async () => {
    try {
      const res = await fetch("http://localhost:8000/api/admin/features/analysis");
      const data = await res.json();
      setAnalysisData(data);
    } catch(e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetch("http://localhost:8000/api/admin/features/pipeline")
      .then(res => res.json())
      .then(data => {
        if (data.rules) setActiveRules(data.rules);
      })
      .catch(console.error);
  }, []);

  const addRule = (feature, method, type) => {
    if(!feature) {
      alert("Please select a feature first!");
      return;
    }
    setActiveRules(prev => [...prev, { feature, method, type }]);
  };

  const removeRule = (idx) => {
    setActiveRules(prev => prev.filter((_, i) => i !== idx));
  };

  const savePipeline = async () => {
    try {
      const res = await fetch("http://localhost:8000/api/admin/features/pipeline", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rules: activeRules })
      });
      if (res.ok) alert("Pipeline saved successfully!");
    } catch(e) {
      console.error(e);
      alert("Failed to save pipeline");
    }
  };

  const handleCustomFeature = async () => {
    if (!customFeatureName || !customFeatureFormula) {
      alert("Please provide both name and formula");
      return;
    }
    try {
      const res = await fetch("http://localhost:8000/api/admin/features/custom", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: customFeatureName, formula: customFeatureFormula })
      });
      if (res.ok) {
        setCustomFeatureName("");
        setCustomFeatureFormula("");
        fetchStats();
        alert(`Successfully generated custom feature: ${customFeatureName}`);
      } else {
        const err = await res.json();
        alert(err.error || "Failed to generate custom feature");
      }
    } catch (e) {
      console.error("Custom feature error", e);
    }
  };

  const handleDerivedToggle = async (featureName, actionName) => {
    const isEnabled = stats.features.some(f => f.name === featureName);
    if (isEnabled) {
      // Turn OFF
      try {
        const res = await fetch(`http://localhost:8000/api/admin/features/${featureName}`, { method: "DELETE" });
        if (res.ok) fetchStats();
      } catch (e) { console.error(e); }
    } else {
      // Turn ON
      handleAction(actionName);
    }
  };

  const renderOverviewTab = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      
      <div className="kpi-grid">
        <div className="kpi-card info">
          <h3>Total Features</h3>
          <div className="value">{stats.totalFeatures}</div>
        </div>
        <div className="kpi-card">
          <h3>Generated Features</h3>
          <div className="value">{stats.generatedFeatures}</div>
        </div>
        <div className="kpi-card warning">
          <h3>Encoded Columns</h3>
          <div className="value">{stats.encodedColumns}</div>
        </div>
        <div className="kpi-card success">
          <h3>Scaled Columns</h3>
          <div className="value">{stats.scaledColumns}</div>
        </div>
      </div>

      <div className="content-grid">
        <div className="panel" style={{ flex: 2 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h3 style={{ border: 'none', margin: 0 }}>Feature List</h3>
          </div>
          <table className="feature-table">
            <thead>
              <tr>
                <th>Feature</th>
                <th>Type</th>
                <th>Source</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {stats.features.map((feat, idx) => (
                <tr key={idx}>
                  <td>{feat.name}</td>
                  <td><span className={`badge ${feat.type === 'NUMERIC' ? 'badge-numeric' : 'badge-category'}`}>{feat.type}</span></td>
                  <td>{feat.source}</td>
                  <td><span className="badge active">{feat.status}</span></td>
                  <td style={{ textAlign: 'right' }}>
                    <button className="btn btn-danger" style={{ padding: '0.2rem 0.6rem', fontSize: '0.75rem' }} onClick={() => handleDeleteFeature(feat.name)}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
              {stats.features.length === 0 && (
                <tr>
                  <td colSpan="5" style={{ textAlign: 'center', padding: '1rem' }}>No features available.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', flex: 1 }}>
          <div className="panel">
            <h3>Create New Feature</h3>
            <p style={{ fontSize: '0.85rem', color: '#94a3b8', marginBottom: '1rem' }}>Select a predefined feature calculation to apply to your dataset.</p>
            <div className="form-group" style={{ marginBottom: '1rem' }}>
              <select 
                className="form-control" 
                value={newFeatureType} 
                onChange={(e) => setNewFeatureType(e.target.value)}
                style={{ background: '#1e293b', border: '1px solid #334155', color: 'white', padding: '0.6rem', borderRadius: '0.5rem', width: '100%', fontSize: '0.9rem' }}
              >
                <option value="price_per_km">Price per Kilometer</option>
                <option value="luxury_score">Luxury Score</option>
                <option value="calculate_age">Calculate Car Age</option>
                <option value="encode_categoricals">Auto-Encode Categoricals</option>
              </select>
            </div>
            <button className="btn btn-primary" style={{ width: '100%' }} onClick={() => handleAction(newFeatureType)}>
              Create Feature
            </button>
          </div>

          <div className="panel">
            <h3>Feature Pipeline</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.9rem', color: '#cbd5e1' }}>
              <div>1. Raw Dataset</div>
              <div style={{ paddingLeft: '1rem', color: '#475569' }}>↓</div>
              <div>2. Derived Features</div>
              <div style={{ paddingLeft: '1rem', color: '#475569' }}>↓</div>
              <div>3. Encoding</div>
              <div style={{ paddingLeft: '1rem', color: '#475569' }}>↓</div>
              <div>4. Scaling</div>
              <div style={{ paddingLeft: '1rem', color: '#475569' }}>↓</div>
              <div>5. Final Dataset</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderGeneratorTab = () => (
    <div className="content-grid">
      <div className="panel">
        <h3>Derived Features (Auto Generators)</h3>
        <p style={{ fontSize: '0.85rem', color: '#94a3b8', marginBottom: '1.5rem' }}>Toggle standard automotive features generated dynamically from your data.</p>
        
        <div className="toggle-row">
          <div className="toggle-info">
            <span className="toggle-title">Car Age</span>
            <span className="toggle-desc">Calculates (Current Year - Manufacturing Year)</span>
          </div>
          <label className="switch">
            <input type="checkbox" checked={stats.features.some(f => f.name === 'CarAge')} onChange={() => handleDerivedToggle('CarAge', 'calculate_age')} />
            <span className="slider"></span>
          </label>
        </div>

        <div className="toggle-row">
          <div className="toggle-info">
            <span className="toggle-title">Depreciation Rate</span>
            <span className="toggle-desc">Calculates expected value loss per year</span>
          </div>
          <label className="switch">
            <input type="checkbox" checked={stats.features.some(f => f.name === 'DepreciationRate')} onChange={() => handleDerivedToggle('DepreciationRate', 'calculate_depreciation')} />
            <span className="slider"></span>
          </label>
        </div>

        <div className="toggle-row">
          <div className="toggle-info">
            <span className="toggle-title">Luxury Flag</span>
            <span className="toggle-desc">Binary flag for premium brands (BMW, Mercedes, etc.)</span>
          </div>
          <label className="switch">
            <input type="checkbox" checked={stats.features.some(f => f.name === 'LuxuryFlag')} onChange={() => handleDerivedToggle('LuxuryFlag', 'luxury_flag')} />
            <span className="slider"></span>
          </label>
        </div>

        <div className="toggle-row">
          <div className="toggle-info">
            <span className="toggle-title">Mileage Ratio</span>
            <span className="toggle-desc">Mileage per Year indicator</span>
          </div>
          <label className="switch">
            <input type="checkbox" checked={stats.features.some(f => f.name === 'MileageRatio')} onChange={() => handleDerivedToggle('MileageRatio', 'mileage_ratio')} />
            <span className="slider"></span>
          </label>
        </div>
      </div>

      <div className="panel">
        <h3>Custom Math Transform</h3>
        <p style={{ fontSize: '0.85rem', color: '#94a3b8', marginBottom: '1rem' }}>Create a custom feature using mathematical formulas.</p>
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', color: '#cbd5e1', fontSize: '0.9rem' }}>Feature Name</label>
            <input type="text" className="select-input" value={customFeatureName} onChange={e => setCustomFeatureName(e.target.value)} style={{ width: '100%', boxSizing: 'border-box' }} placeholder="e.g. Price_Per_CC" />
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', color: '#cbd5e1', fontSize: '0.9rem' }}>Formula (Pandas syntax)</label>
            <input type="text" className="select-input" value={customFeatureFormula} onChange={e => setCustomFeatureFormula(e.target.value)} style={{ width: '100%', boxSizing: 'border-box', fontFamily: 'monospace' }} placeholder="Price_EGP / Kilometers" />
          </div>
          <button className="btn btn-primary" onClick={handleCustomFeature}>Generate Custom Feature</button>
        </div>
      </div>
    </div>
  );

  const renderTransformationsTab = () => {
    const catOptions = stats.features.filter(f => f.type !== 'NUMERIC');
    const numOptions = stats.features.filter(f => f.type === 'NUMERIC');

    return (
    <div className="content-grid">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
        <div className="panel">
          <h3>Categorical Encoding</h3>
          <p style={{ fontSize: '0.85rem', color: '#94a3b8', marginBottom: '1rem' }}>Convert text labels to numeric values for ML algorithms.</p>
          
          <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-end' }}>
            <select className="select-input" style={{ flex: 1 }} value={catFeature} onChange={e => setCatFeature(e.target.value)}>
              <option value="">-- Select Feature --</option>
              {catOptions.map(f => <option key={f.name} value={f.name}>{f.name}</option>)}
            </select>
            <span style={{ color: '#475569' }}>→</span>
            <select className="select-input" style={{ flex: 1 }} value={catEncoding} onChange={e => setCatEncoding(e.target.value)}>
              <option>One-Hot Encoding</option>
              <option>Label Encoding</option>
              <option>Target Encoding</option>
            </select>
            <button className="btn btn-primary" onClick={() => addRule(catFeature, catEncoding, 'categorical')}>Add Rule</button>
          </div>
        </div>

        <div className="panel">
          <h3>Numeric Scaling</h3>
          <p style={{ fontSize: '0.85rem', color: '#94a3b8', marginBottom: '1rem' }}>Standardize numerical distributions.</p>
          
          <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-end' }}>
            <select className="select-input" style={{ flex: 1 }} value={numFeature} onChange={e => setNumFeature(e.target.value)}>
              <option value="">-- Select Feature --</option>
              {numOptions.map(f => <option key={f.name} value={f.name}>{f.name}</option>)}
            </select>
            <span style={{ color: '#475569' }}>→</span>
            <select className="select-input" style={{ flex: 1 }} value={numScaling} onChange={e => setNumScaling(e.target.value)}>
              <option>StandardScaler</option>
              <option>MinMaxScaler</option>
              <option>RobustScaler</option>
            </select>
            <button className="btn btn-primary" onClick={() => addRule(numFeature, numScaling, 'numeric')}>Add Rule</button>
          </div>
        </div>
      </div>

      <div className="panel">
        <h3>Active Transformations</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '1rem' }}>
          {activeRules.map((rule, idx) => (
            <div key={idx} style={{ background: '#0f172a', padding: '0.75rem', borderRadius: '0.5rem', borderLeft: `3px solid ${rule.type === 'categorical' ? '#38bdf8' : '#10b981'}`, fontSize: '0.9rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div><strong style={{ color: '#e2e8f0' }}>{rule.feature}</strong> : {rule.method}</div>
              <button className="btn btn-danger" style={{ padding: '0.2rem 0.5rem', fontSize: '0.7rem' }} onClick={() => removeRule(idx)}>X</button>
            </div>
          ))}
          {activeRules.length === 0 && <div style={{ color: '#94a3b8', fontSize: '0.85rem' }}>No active transformations added.</div>}
        </div>
        
        <button className="btn btn-secondary" style={{ width: '100%', marginTop: '2rem' }} onClick={savePipeline}>💾 Save Feature Pipeline</button>
      </div>
    </div>
    );
  };

  const getCorrColorClass = (val) => {
    if (val >= 0.7) return 'corr-dark-green';
    if (val >= 0.3) return 'corr-light-green';
    if (val > -0.3) return 'corr-gray';
    if (val > -0.7) return 'corr-light-red';
    return 'corr-dark-red';
  };

  const getCorrInterpretation = (val) => {
    if (val >= 0.7) return 'Strong Positive Correlation';
    if (val >= 0.3) return 'Weak Positive Correlation';
    if (val > -0.3) return 'Weak/No Correlation';
    if (val > -0.7) return 'Weak Negative Correlation';
    return 'Strong Negative Correlation';
  };

  const renderAnalysisTab = () => {
    const numericFeatures = Object.keys(analysisData.full_matrix || {});

    return (
    <div className="content-grid">
      <div className="panel">
        <h3>Feature Importance (Random Forest Estimate)</h3>
        <p style={{ fontSize: '0.85rem', color: '#94a3b8', marginBottom: '1.5rem' }}>Top predictors based on live model training with current features.</p>
        
        {analysisData.importance.length === 0 ? (
          <div style={{ color: '#94a3b8', padding: '1rem 0' }}>Not enough numeric features generated to estimate importance.</div>
        ) : (
          analysisData.importance.map((item, i) => (
            <div key={i} className="importance-bar-container">
              <div className="importance-label">{item.feature}</div>
              <div className="importance-track"><div className="importance-fill" style={{ width: `${item.value}%` }}></div></div>
              <div className="importance-val">{item.value}%</div>
            </div>
          ))
        )}
      </div>

      <div className="panel">
        <div className="heatmap-controls">
          <div>
            <h3>Correlation Matrix</h3>
            <p style={{ fontSize: '0.85rem', color: '#94a3b8', marginTop: '0.25rem' }}>Identify highly correlated features.</p>
          </div>
        </div>
        
        {numericFeatures.length === 0 ? (
          <div style={{ color: '#94a3b8', padding: '1rem 0' }}>No numeric features available for matrix.</div>
        ) : (
          <div style={{ overflowX: 'auto', paddingBottom: '1rem' }}>
            <div className="mock-matrix" style={{ gridTemplateColumns: `100px repeat(${numericFeatures.length}, minmax(60px, 1fr))` }}>
                <div className="matrix-cell corr-gray" style={{ padding: '0.5rem' }}></div>
                {numericFeatures.map(f => (
                  <div key={`header-${f}`} className="matrix-cell corr-gray" style={{ padding: '0.5rem', fontSize: '0.7rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {f.length > 6 ? f.substring(0, 5) : f}
                  </div>
                ))}
                
                {numericFeatures.map(rowFeature => (
                  <React.Fragment key={`row-${rowFeature}`}>
                    <div className="matrix-cell corr-gray" style={{ padding: '0.5rem', fontSize: '0.75rem', display: 'flex', alignItems: 'center' }}>
                      {rowFeature.length > 10 ? rowFeature.substring(0, 9) + '..' : rowFeature}
                    </div>
                    {numericFeatures.map(colFeature => {
                      const val = analysisData.full_matrix[rowFeature][colFeature];
                      return (
                        <div key={`cell-${rowFeature}-${colFeature}`} className={`matrix-cell ${getCorrColorClass(val)}`} style={{ padding: '0.5rem' }}>
                          <span>{val.toFixed(2)}</span>
                          <div className="matrix-tooltip">
                            <strong>{rowFeature} vs {colFeature}</strong>
                            Correlation: {val.toFixed(2)}<br/>
                            <span style={{ color: '#94a3b8', fontSize: '0.7rem' }}>{getCorrInterpretation(val)}</span>
                          </div>
                        </div>
                      );
                    })}
                  </React.Fragment>
                ))}
              </div>
            </div>
        )}
      </div>
    </div>
    );
  };

  return (
    <div className="feature-engineering">
      <header className="feature-header">
        <h1>Feature Engineering</h1>
        <p>Transform Data into Machine Learning Predictors</p>
      </header>

      <div className="feature-tabs">
        <button className={`tab-btn ${activeTab === 'overview' ? 'active' : ''}`} onClick={() => setActiveTab('overview')}>Overview & Store</button>
        <button className={`tab-btn ${activeTab === 'generator' ? 'active' : ''}`} onClick={() => setActiveTab('generator')}>Feature Generator</button>
        <button className={`tab-btn ${activeTab === 'transformations' ? 'active' : ''}`} onClick={() => setActiveTab('transformations')}>Transformations</button>
        <button className={`tab-btn ${activeTab === 'analysis' ? 'active' : ''}`} onClick={() => { setActiveTab('analysis'); fetchAnalysis(); }}>Selection & Analysis</button>
      </div>

      <div style={{ flex: 1 }}>
        {activeTab === 'overview' && renderOverviewTab()}
        {activeTab === 'generator' && renderGeneratorTab()}
        {activeTab === 'transformations' && renderTransformationsTab()}
        {activeTab === 'analysis' && renderAnalysisTab()}
      </div>
    </div>
  );
}

export default FeatureEngineering;
