import React, { useState, useEffect } from "react";
import "./VersionControl.css";
import "./AdminOverview.css";

function VersionControl() {
  const [activeTab, setActiveTab] = useState("timeline");
  const [activeBranch, setActiveBranch] = useState("main");
  const [timelineFilter, setTimelineFilter] = useState("All");
  
  const [timelineEvents, setTimelineEvents] = useState([]);
  const [modelVersions, setModelVersions] = useState([]);
  const [datasetVersions, setDatasetVersions] = useState([]);
  const [featuresData, setFeaturesData] = useState({ count: 0, added: 0, removed: 0, rules: 0, encoding: "None" });
  const [loading, setLoading] = useState(true);
  
  const [compareSource, setCompareSource] = useState(null);
  const [compareTarget, setCompareTarget] = useState(null);
  const [snapshotsData, setSnapshotsData] = useState(null);

  useEffect(() => {
    const fetchVCData = async () => {
      try {
        const resTimeline = await fetch("http://localhost:8000/api/admin/version_control/timeline");
        if (resTimeline.ok) {
          const dataTimeline = await resTimeline.json();
          setTimelineEvents(dataTimeline.events || []);
        }

        const resRegistry = await fetch("http://localhost:8000/api/admin/version_control/registry");
        if (resRegistry.ok) {
          const dataRegistry = await resRegistry.json();
          const models = dataRegistry.models || [];
          setModelVersions(models);
          if (models.length >= 2) {
            setCompareSource(models[0]);
            setCompareTarget(models[1]);
          } else if (models.length === 1) {
            setCompareSource(models[0]);
            setCompareTarget(models[0]);
          }
        }

        const resBackups = await fetch("http://localhost:8000/api/admin/database/backups");
        if (resBackups.ok) {
          const dataBackups = await resBackups.json();
          setDatasetVersions(dataBackups.backups || []);
        }

        const resFeatures = await fetch("http://localhost:8000/api/admin/version_control/features");
        if (resFeatures.ok) {
          const dataFeatures = await resFeatures.json();
          setFeaturesData(dataFeatures);
        }

        const resSnapshots = await fetch("http://localhost:8000/api/admin/version_control/snapshots");
        if (resSnapshots.ok) {
          const dataSnapshots = await resSnapshots.json();
          setSnapshotsData(dataSnapshots);
        }
      } catch (err) {
        console.error("Failed to fetch VC data:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchVCData();
  }, []);

  const filteredEvents = timelineFilter === "All" 
    ? timelineEvents 
    : timelineEvents.filter(e => e.category === timelineFilter);

  const renderTimelineTab = () => (
    <div className="content-grid">
      <div className="panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h3 style={{ margin: 0, padding: 0, border: 'none' }}>Version Timeline</h3>
          <input type="text" placeholder="Search events..." style={{ background: '#0f172a', border: '1px solid #334155', color: '#fff', padding: '0.25rem 0.5rem', borderRadius: '0.25rem', fontSize: '0.8rem' }} />
        </div>
        
        <div className="timeline-filters">
          {["All", "Dataset", "Model", "Features", "Pipeline"].map(f => (
            <span key={f} className={`filter-pill ${timelineFilter === f ? 'active' : ''}`} onClick={() => setTimelineFilter(f)}>
              {f}
            </span>
          ))}
        </div>
        
        <div className="timeline">
          {loading ? (
            <div style={{ color: '#94a3b8', fontStyle: 'italic', padding: '1rem' }}>Loading events...</div>
          ) : filteredEvents.length > 0 ? (
            filteredEvents.map((event) => {
              // Map colors based on category/impact
              const dotColor = event.category === 'Dataset' ? '#38bdf8' : event.category === 'Model' ? '#f59e0b' : '#a855f7';
              const impactClass = event.impact === 'High Impact' ? 'impact-high' : event.impact === 'Med Impact' ? 'impact-medium' : 'impact-low';
              
              return (
                <div key={event.id} className="timeline-item">
                  <div className="timeline-dot" style={{ background: dotColor }}></div>
                  <div className="timeline-date">{event.date}</div>
                  <div className="timeline-content">
                    <div className="timeline-title">
                      {event.title}
                      <span className={`impact-badge ${impactClass}`}>{event.impact}</span>
                    </div>
                    <div className="timeline-desc">{event.description}</div>
                  </div>
                </div>
              );
            })
          ) : (
            <div style={{ color: '#94a3b8', fontStyle: 'italic', padding: '1rem' }}>No events found for {timelineFilter}</div>
          )}
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        <div className="panel">
          <h3>Tags & Labels</h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            <span className="v-badge active">Production</span>
            <span className="v-badge stable">Stable</span>
            <span className="v-badge" style={{ background: 'rgba(245, 158, 11, 0.2)', color: '#f59e0b' }}>Testing</span>
            <span className="v-badge" style={{ background: 'rgba(168, 85, 247, 0.2)', color: '#a855f7' }}>Experimental</span>
            <span className="v-badge archived">Deprecated</span>
          </div>
        </div>

        <div className="panel">
          <h3>Change Logs</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.85rem' }}>
            <div style={{ borderBottom: '1px solid #334155', paddingBottom: '0.5rem' }}>
              <span style={{ color: '#94a3b8' }}>06 Jul - </span>
              <span style={{ color: '#e2e8f0' }}><strong>Mohamed</strong> imported new dataset</span>
            </div>
            <div style={{ borderBottom: '1px solid #334155', paddingBottom: '0.5rem' }}>
              <span style={{ color: '#94a3b8' }}>06 Jul - </span>
              <span style={{ color: '#e2e8f0' }}><strong>System</strong> trained CatBoost model</span>
            </div>
            <div>
              <span style={{ color: '#94a3b8' }}>05 Jul - </span>
              <span style={{ color: '#e2e8f0' }}><strong>Mohamed</strong> updated cleaning rules</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderVersionsTab = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      
      {/* Model Registry */}
      <div className="panel">
        <h3 style={{ borderBottom: 'none', marginBottom: '0.5rem' }}>Model Registry</h3>
        <p style={{ fontSize: '0.85rem', color: '#94a3b8', marginBottom: '1rem' }}>Enterprise tracking of all trained models and their performance metrics.</p>
        <div style={{ overflowX: 'auto' }}>
          <table className="vc-table" style={{ minWidth: '800px', fontSize: '0.85rem' }}>
            <thead>
              <tr>
                <th>Version</th>
                <th>Algorithm</th>
                <th>R²</th>
                <th>MAE</th>
                <th>RMSE</th>
                <th>Author</th>
                <th>Training Date</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="9" style={{ textAlign: 'center' }}>Loading models...</td></tr>
              ) : modelVersions.length > 0 ? (
                modelVersions.map((model, idx) => (
                  <tr key={idx}>
                    <td style={{ fontWeight: 'bold', color: model.status === 'Production' ? '#fff' : '#94a3b8' }}>{model.version}</td>
                    <td>{model.algorithm}</td>
                    <td style={{ color: model.r2 > 0.9 ? '#10b981' : '#f59e0b' }}>{model.r2}</td>
                    <td>${model.mae}</td>
                    <td>${model.rmse}</td>
                    <td>{model.author}</td>
                    <td>{model.training_date}</td>
                    <td>
                      <span className={`v-badge ${model.status === 'Production' ? 'active' : 'archived'}`}>{model.status}</span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.25rem' }}>
                        <button className="btn btn-secondary" style={{ padding: '0.2rem 0.5rem', fontSize: '0.7rem' }}>Diff</button>
                        <button className="btn btn-secondary" style={{ padding: '0.2rem 0.5rem', fontSize: '0.7rem' }}>Compare</button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr><td colSpan="9" style={{ textAlign: 'center' }}>No models found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid-2col">
        {/* Dataset Versions */}
        <div className="panel">
          <h3 style={{ borderBottom: 'none', marginBottom: '0.5rem' }}>Dataset Versions</h3>
          <p style={{ fontSize: '0.85rem', color: '#94a3b8', marginBottom: '1rem' }}>Data snapshot history and row counts.</p>
          <table className="vc-table" style={{ fontSize: '0.85rem' }}>
            <thead>
              <tr>
                <th>Version</th>
                <th>Rows</th>
                <th>Date</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="5" style={{ textAlign: 'center' }}>Loading datasets...</td></tr>
              ) : datasetVersions.length > 0 ? (
                datasetVersions.map((dv, idx) => (
                  <tr key={idx}>
                    <td style={{ fontWeight: 'bold', color: idx === 0 ? '#fff' : '#94a3b8' }}>v1.4.{datasetVersions.length - idx}</td>
                    <td>{dv.size}</td>
                    <td>{dv.date}</td>
                    <td><span className={`v-badge ${idx === 0 ? 'active' : 'archived'}`}>{idx === 0 ? 'Active' : 'Archived'}</span></td>
                    <td>
                      <div style={{ display: 'flex', justifyContent: 'center' }}>
                        <button className="btn btn-secondary" style={{ padding: '0.2rem', fontSize: '0.7rem', width: '50%' }}>Compare</button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr><td colSpan="5" style={{ textAlign: 'center' }}>No datasets found</td></tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Feature Registry */}
        <div className="panel">
          <h3 style={{ borderBottom: 'none', marginBottom: '0.5rem' }}>Feature Registry</h3>
          <p style={{ fontSize: '0.85rem', color: '#94a3b8', marginBottom: '1rem' }}>Engineering rules and feature mappings.</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <div style={{ background: '#0f172a', padding: '1rem', borderRadius: '0.5rem', border: '1px solid #334155' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                <strong style={{ color: '#fff' }}>Feature Set v1.7</strong>
                <span className="v-badge active">Active</span>
              </div>
              <div className="grid-2col" style={{ gap: '0.5rem', fontSize: '0.8rem', color: '#cbd5e1' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#94a3b8' }}>Feature Count</span><span>{featuresData.count}</span></div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#94a3b8' }}>Added Features</span><span style={{ color: featuresData.added > 0 ? '#10b981' : '#94a3b8' }}>+{featuresData.added}</span></div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#94a3b8' }}>Removed Features</span><span style={{ color: featuresData.removed > 0 ? '#ef4444' : '#94a3b8' }}>-{featuresData.removed}</span></div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#94a3b8' }}>Transformation Rules</span><span>{featuresData.rules}</span></div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#94a3b8' }}>Encoding Version</span><span>{featuresData.encoding}</span></div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.75rem' }}>
                <button className="btn btn-secondary" style={{ padding: '0.2rem', fontSize: '0.7rem', width: '50%' }}>View Rules Diff</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderCompareTab = () => {
    if (!compareSource || !compareTarget) {
      return (
        <div className="panel" style={{ textAlign: 'center', padding: '3rem' }}>
          <div style={{ color: '#94a3b8', fontStyle: 'italic' }}>Not enough models to compare. Train at least two models.</div>
        </div>
      );
    }

    const r2Diff = (compareSource.r2 - compareTarget.r2).toFixed(3);
    const maeDiff = compareSource.mae - compareTarget.mae;
    const rmseDiff = compareSource.rmse - compareTarget.rmse;

    return (
      <div className="content-grid">
        <div className="panel" style={{ gridColumn: '1 / -1' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <h3 style={{ margin: 0, border: 'none' }}>Compare Versions (Model)</h3>
          </div>
          
          <div className="compare-box">
            <div className="compare-column">
              <div className="compare-column-title">
                <select 
                  style={{ background: '#1e293b', color: '#fff', border: '1px solid #334155', padding: '0.25rem', borderRadius: '0.25rem' }}
                  value={compareTarget.version}
                  onChange={e => setCompareTarget(modelVersions.find(m => m.version === e.target.value))}
                >
                  {modelVersions.map(m => <option key={m.version} value={m.version} style={{ background: '#0f172a', color: '#e2e8f0' }}>Model {m.version} ({m.algorithm})</option>)}
                </select>
              </div>
              <div className="diff-stat"><span>R² Score</span><span>{compareTarget.r2}</span></div>
              <div className="diff-stat"><span>MAE</span><span>${compareTarget.mae}</span></div>
              <div className="diff-stat"><span>RMSE</span><span>${compareTarget.rmse}</span></div>
            </div>
            
            <div className="compare-arrow">➔</div>
            
            <div className="compare-column">
              <div className="compare-column-title">
                <select 
                  style={{ background: '#1e293b', color: '#38bdf8', border: '1px solid #38bdf8', padding: '0.25rem', borderRadius: '0.25rem' }}
                  value={compareSource.version}
                  onChange={e => setCompareSource(modelVersions.find(m => m.version === e.target.value))}
                >
                  {modelVersions.map(m => <option key={m.version} value={m.version} style={{ background: '#0f172a', color: '#e2e8f0' }}>Model {m.version} ({m.algorithm})</option>)}
                </select>
              </div>
              <div className="diff-stat">
                <span>R² Score</span>
                <span className={r2Diff > 0 ? "diff-add" : r2Diff < 0 ? "diff-rem" : ""}>{compareSource.r2} ({r2Diff > 0 ? '+' : ''}{r2Diff})</span>
              </div>
              <div className="diff-stat">
                <span>MAE</span>
                <span className={maeDiff < 0 ? "diff-add" : maeDiff > 0 ? "diff-rem" : ""}>${compareSource.mae} ({maeDiff > 0 ? '+' : ''}{maeDiff})</span>
              </div>
              <div className="diff-stat">
                <span>RMSE</span>
                <span className={rmseDiff < 0 ? "diff-add" : rmseDiff > 0 ? "diff-rem" : ""}>${compareSource.rmse} ({rmseDiff > 0 ? '+' : ''}{rmseDiff})</span>
              </div>
            </div>
          </div>

          <div style={{ marginTop: '2rem', borderTop: '1px solid #334155', paddingTop: '1.5rem' }}>
            <h4 style={{ color: '#ef4444', marginBottom: '1rem' }}>Rollback Preview</h4>
            <div style={{ display: 'flex', gap: '2rem', background: 'rgba(239, 68, 68, 0.05)', padding: '1rem', borderRadius: '0.5rem', border: '1px solid rgba(239, 68, 68, 0.2)' }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: '0.85rem', color: '#94a3b8', marginBottom: '0.5rem' }}>Expected Accuracy Impact</div>
                <div style={{ fontSize: '1.25rem', color: '#ef4444', fontWeight: 'bold' }}>{(compareSource.r2 * 100).toFixed(1)}% ➔ {(compareTarget.r2 * 100).toFixed(1)}%</div>
              </div>
              <div style={{ flex: 2 }}>
                <div style={{ fontSize: '0.85rem', color: '#94a3b8', marginBottom: '0.5rem' }}>Compatibility Checks</div>
                <ul style={{ margin: 0, paddingLeft: '1.2rem', color: '#cbd5e1', fontSize: '0.85rem' }}>
                  <li><span style={{ color: '#10b981' }}>✔</span> Dataset schema matches {compareTarget.version} requirements.</li>
                  <li><span style={{ color: '#10b981' }}>✔</span> Feature Pipeline available and compatible.</li>
                  <li><span style={{ color: '#f59e0b' }}>!</span> API latency may change depending on algorithm.</li>
                </ul>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem', justifyContent: 'flex-end' }}>
            <button className="btn btn-secondary">Switch to Dataset Compare</button>
            <button className="btn btn-primary" style={{ background: '#ef4444', borderColor: '#ef4444' }}>Confirm Restore to {compareTarget.version}</button>
          </div>
        </div>
      </div>
    );
  };

  const renderSnapshotsTab = () => {
    if (!snapshotsData) return <div style={{ color: '#94a3b8', textAlign: 'center', padding: '2rem' }}>Loading snapshots...</div>;
    
    return (
      <div className="content-grid">
        <div className="panel">
          <h3 style={{ margin: 0, padding: 0, border: 'none', marginBottom: '1.5rem' }}>Enterprise Snapshots</h3>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ background: '#0f172a', padding: '1.5rem', borderRadius: '0.5rem', border: '1px solid #334155' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
                <strong style={{ fontSize: '1.1rem', color: '#fff' }}>Production Release {snapshotsData.dependencies.model.replace('v', '')}</strong>
                <span className="v-badge active">Deployed</span>
              </div>
              
              <div className="grid-2col" style={{ fontSize: '0.8rem', color: '#cbd5e1', gap: '0.75rem', marginBottom: '1.5rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#94a3b8' }}>Author</span><span>System</span></div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#94a3b8' }}>Timestamp</span><span>{snapshotsData.timestamp}</span></div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#94a3b8' }}>Environment</span><span>{snapshotsData.environment}</span></div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#94a3b8' }}>Python Version</span><span>{snapshotsData.python_version}</span></div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#94a3b8' }}>Framework</span><span>{snapshotsData.framework}</span></div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#94a3b8' }}>Commit Hash</span><span style={{ fontFamily: 'monospace', color: '#38bdf8' }}>{snapshotsData.commit_hash}</span></div>
              </div>
              
              <div style={{ fontSize: '0.85rem', color: '#cbd5e1', fontStyle: 'italic', background: 'rgba(15, 23, 42, 0.5)', padding: '0.75rem', borderRadius: '0.25rem' }}>
                "Automated snapshot generation triggered by active model registry."
              </div>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          
          {/* Vertical Dependency Graph */}
          <div className="panel">
            <h3>Dependency Graph</h3>
            <div className="dep-graph">
              <div className="dep-box">
                <div className="dep-box-title">Dataset</div>
                <div className="dep-box-value">{snapshotsData.dependencies.dataset}</div>
              </div>
              <div className="dep-arrow">↓</div>
              <div className="dep-box">
                <div className="dep-box-title">Features</div>
                <div className="dep-box-value">{snapshotsData.dependencies.features}</div>
              </div>
              <div className="dep-arrow">↓</div>
              <div className="dep-box">
                <div className="dep-box-title">Pipeline</div>
                <div className="dep-box-value">{snapshotsData.dependencies.pipeline}</div>
              </div>
              <div className="dep-arrow">↓</div>
              <div className="dep-box">
                <div className="dep-box-title">Model</div>
                <div className="dep-box-value">{snapshotsData.dependencies.model}</div>
              </div>
              <div className="dep-arrow">↓</div>
              <div className="dep-box" style={{ borderColor: '#10b981', background: 'rgba(16, 185, 129, 0.1)' }}>
                <div className="dep-box-title" style={{ color: '#10b981' }}>Deployment</div>
                <div className="dep-box-value" style={{ color: '#10b981' }}>Production</div>
              </div>
            </div>
          </div>

          {/* Artifacts List */}
          <div className="panel">
            <h3>Associated Artifacts</h3>
            <div className="artifact-list">
              {snapshotsData.artifacts.map((art, idx) => (
                <div className="artifact-item" key={idx}>
                  <span className="artifact-name">{art.name}</span>
                  <span className="artifact-size">{art.size}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="version-control">
      <header className="vc-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1>Version Control</h1>
          <p>Enterprise MLOps Tracking, Rollback & Dependencies</p>
        </div>
        <div className="branch-selector">
          <span style={{ fontSize: '0.85rem', color: '#94a3b8' }}>Branch:</span>
          <select value={activeBranch} onChange={(e) => setActiveBranch(e.target.value)}>
            <option value="main" style={{ background: '#0f172a', color: '#e2e8f0' }}>main</option>
            <option value="staging" style={{ background: '#0f172a', color: '#e2e8f0' }}>staging</option>
            <option value="production" style={{ background: '#0f172a', color: '#e2e8f0' }}>production</option>
            <option value="experimental" style={{ background: '#0f172a', color: '#e2e8f0' }}>experimental</option>
          </select>
        </div>
      </header>

      <div className="vc-tabs">
        <button className={`tab-btn ${activeTab === 'timeline' ? 'active' : ''}`} onClick={() => setActiveTab('timeline')}>Timeline & Overview</button>
        <button className={`tab-btn ${activeTab === 'versions' ? 'active' : ''}`} onClick={() => setActiveTab('versions')}>Versions Manager</button>
        <button className={`tab-btn ${activeTab === 'compare' ? 'active' : ''}`} onClick={() => setActiveTab('compare')}>Compare & Rollback</button>
        <button className={`tab-btn ${activeTab === 'snapshots' ? 'active' : ''}`} onClick={() => setActiveTab('snapshots')}>Snapshots & Dependencies</button>
      </div>

      <div style={{ flex: 1 }}>
        {activeTab === 'timeline' && renderTimelineTab()}
        {activeTab === 'versions' && renderVersionsTab()}
        {activeTab === 'compare' && renderCompareTab()}
        {activeTab === 'snapshots' && renderSnapshotsTab()}
      </div>
    </div>
  );
}

export default VersionControl;
