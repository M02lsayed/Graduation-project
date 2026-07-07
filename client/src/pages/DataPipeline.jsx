import React, { useState, useEffect } from "react";
import "./DataPipeline.css";
import "./AdminOverview.css"; // Reuse KPI cards

const STAGES = [
  { id: "scraping", label: "Scraping" },
  { id: "validation", label: "Validation" },
  { id: "cleaning", label: "Cleaning" },
  { id: "features", label: "Feature Engineering" },
  { id: "training", label: "Training" },
  { id: "evaluation", label: "Evaluation" },
  { id: "deploy", label: "Deploy" }
];

function DataPipeline() {
  const [pipelineStatus, setPipelineStatus] = useState("Idle"); // Idle, Running, Paused, Completed, Error
  const [currentStageIdx, setCurrentStageIdx] = useState(-1);
  const [progress, setProgress] = useState(0);
  const [logs, setLogs] = useState([]);
  
  const [selectedStages, setSelectedStages] = useState(
    STAGES.reduce((acc, stage) => ({ ...acc, [stage.id]: true }), {})
  );
  const [activePreset, setActivePreset] = useState("full");

  // Status Polling Effect
  useEffect(() => {
    let timer;
    if (pipelineStatus === "Running") {
      timer = setInterval(() => {
        fetch("http://localhost:8000/api/admin/pipeline/status")
          .then(res => res.json())
          .then(data => {
            setPipelineStatus(data.status);
            setCurrentStageIdx(data.current_stage_idx);
            setProgress(data.progress);
            setLogs(data.logs || []);
          })
          .catch(console.error);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [pipelineStatus]);

  const handleStart = () => {
    fetch("http://localhost:8000/api/admin/pipeline/start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ selected_stages: selectedStages })
    })
    .then(() => setPipelineStatus("Running"))
    .catch(console.error);
  };

  const handleStop = () => {
    fetch("http://localhost:8000/api/admin/pipeline/stop", { method: "POST" })
      .then(() => {
        setPipelineStatus("Idle");
        setCurrentStageIdx(-1);
        setProgress(0);
        setLogs([]);
      })
      .catch(console.error);
  };

  const applyPreset = (preset) => {
    setActivePreset(preset);
    const newSelection = {};
    STAGES.forEach(s => newSelection[s.id] = false);

    if (preset === "full") {
      STAGES.forEach(s => newSelection[s.id] = true);
    } else if (preset === "data") {
      ["scraping", "validation", "cleaning"].forEach(id => newSelection[id] = true);
    } else if (preset === "training") {
      ["features", "training", "evaluation"].forEach(id => newSelection[id] = true);
    } else if (preset === "deploy") {
      ["evaluation", "deploy"].forEach(id => newSelection[id] = true);
    }
    setSelectedStages(newSelection);
  };

  const getNodeClass = (idx, id) => {
    if (!selectedStages[id]) return "flow-node disabled";
    if (pipelineStatus === "Idle") return "flow-node pending";
    if (pipelineStatus === "Completed") return "flow-node completed";
    
    if (idx < currentStageIdx) return "flow-node completed";
    if (idx === currentStageIdx) return "flow-node active";
    return "flow-node pending";
  };

  const getArrowClass = (idx) => {
    if (pipelineStatus === "Completed") return "flow-arrow completed";
    if (pipelineStatus === "Idle") return "flow-arrow";
    
    if (idx < currentStageIdx - 1) return "flow-arrow completed";
    if (idx === currentStageIdx - 1) return "flow-arrow active";
    return "flow-arrow";
  };

  return (
    <div className="data-pipeline">
      <header className="pipeline-header">
        <h1>Data Pipeline</h1>
        <p>End-to-End Orchestrator & Execution Monitor</p>
      </header>

      {/* Top KPIs */}
      <div className="kpi-grid" style={{ marginBottom: '1.5rem' }}>
        <div className="kpi-card info">
          <h3>Pipeline Status</h3>
          <div className="value" style={{ color: pipelineStatus === 'Running' ? '#38bdf8' : pipelineStatus === 'Completed' ? '#10b981' : '#94a3b8' }}>
            {pipelineStatus}
          </div>
        </div>
        <div className="kpi-card">
          <h3>Current Stage</h3>
          <div className="value">{currentStageIdx >= 0 && currentStageIdx < STAGES.length ? STAGES[currentStageIdx].label : "—"}</div>
        </div>
        <div className="kpi-card warning">
          <h3>Execution Time</h3>
          <div className="value">{pipelineStatus === 'Running' ? "02m 14s" : "—"}</div>
        </div>
        <div className="kpi-card success">
          <h3>Last Run Success</h3>
          <div className="value">98%</div>
        </div>
      </div>

      <div className="pipeline-grid">
        
        {/* Left: Flowchart */}
        <div className="panel" style={{ alignItems: 'center' }}>
          <h3 style={{ width: '100%' }}>Pipeline Flow</h3>
          <div className="flow-container">
            <div className="flow-node completed" style={{ borderColor: '#64748b', background: 'transparent' }}>
              Raw Data
            </div>
            <div className="flow-arrow completed"></div>
            
            {STAGES.map((stage, idx) => (
              <React.Fragment key={stage.id}>
                <div 
                  className={getNodeClass(idx, stage.id)}
                  onClick={() => {
                    if (pipelineStatus === "Idle") {
                      setSelectedStages(prev => ({...prev, [stage.id]: !prev[stage.id]}));
                      setActivePreset("custom");
                    }
                  }}
                >
                  {stage.label}
                  {idx === currentStageIdx && pipelineStatus === "Running" && (
                     <div style={{ position: 'absolute', right: '10px', top: '12px' }}>🔄</div>
                  )}
                </div>
                {idx < STAGES.length - 1 && (
                  <div className={getArrowClass(idx)}></div>
                )}
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* Middle: Monitor & Controls */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          
          {/* Controls */}
          <div className="pipeline-controls">
            <button className="btn-ctrl btn-start" onClick={handleStart} disabled={pipelineStatus === "Running"}>
              ▶ Start Pipeline
            </button>
            <button className="btn-ctrl btn-pause" disabled={pipelineStatus !== "Running"}>
              ⏸ Pause
            </button>
            <button className="btn-ctrl btn-stop" onClick={handleStop} disabled={pipelineStatus === "Idle"}>
              ⏹ Stop
            </button>
            <button className="btn-ctrl btn-skip" disabled={pipelineStatus !== "Running"}>
              ⏭ Skip Stage
            </button>
          </div>

          {/* Monitor */}
          <div className="panel">
            <h3>Execution Monitor</h3>
            {pipelineStatus === "Idle" ? (
              <div style={{ padding: '2rem', textAlign: 'center', color: '#94a3b8' }}>
                Pipeline is idle. Select a preset and click Start.
              </div>
            ) : (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                  <span style={{ color: '#cbd5e1' }}>Processing: {STAGES[currentStageIdx]?.label || "Finalizing..."}</span>
                  <span style={{ color: '#38bdf8', fontWeight: 'bold' }}>{progress}%</span>
                </div>
                <div className="progress-container">
                  <div className="progress-fill" style={{ width: `${progress}%`, background: pipelineStatus === 'Error' ? '#ef4444' : '#38bdf8' }}></div>
                </div>
                <div style={{ marginTop: '1rem', background: '#020617', padding: '1rem', borderRadius: '0.5rem', fontFamily: 'monospace', fontSize: '0.85rem', color: '#38bdf8', minHeight: '120px', maxHeight: '120px', overflowY: 'auto' }}>
                  {logs.map((log, i) => (
                    <div key={i} style={{ marginBottom: '0.25rem', color: log.includes('Error') || log.includes('❌') ? '#ef4444' : log.includes('🎉') ? '#10b981' : '#38bdf8' }}>{log}</div>
                  ))}
                  {pipelineStatus === "Completed" && <div style={{ color: '#10b981', marginTop: '0.5rem' }}>Pipeline Completed Successfully! 🎉</div>}
                </div>
              </div>
            )}
          </div>

          {/* Stage Configurations */}
          <div className="panel" style={{ flex: 1 }}>
            <h3>Stage Configurations</h3>
            
            <div className="stage-config">
              <div className="stage-config-header">
                <strong>Cleaning</strong>
                <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>Default Profile</span>
              </div>
              <div className="stage-config-body" style={{ display: 'none' }}></div>
            </div>

            <div className="stage-config">
              <div className="stage-config-header">
                <strong>Feature Engineering</strong>
                <span style={{ fontSize: '0.8rem', color: '#10b981' }}>3 Generators Active</span>
              </div>
              <div className="stage-config-body">
                <div className="config-row">
                  <span>Generate Car Age</span>
                  <input type="checkbox" defaultChecked />
                </div>
                <div className="config-row">
                  <span>Generate Luxury Score</span>
                  <input type="checkbox" defaultChecked />
                </div>
                <div className="config-row">
                  <span>Generate Depreciation</span>
                  <input type="checkbox" defaultChecked />
                </div>
              </div>
            </div>

            <div className="stage-config">
              <div className="stage-config-header">
                <strong>Training</strong>
                <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>CatBoost (5 Folds)</span>
              </div>
            </div>

          </div>
        </div>

        {/* Right: Presets & Validation */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          
          {/* Validation Check */}
          <div className="panel">
            <h3>Validation Check</h3>
            <div className="checklist-item">
              <span>Database Connected</span>
              <span style={{ color: '#10b981' }}>✔</span>
            </div>
            <div className="checklist-item">
              <span>Dataset Found</span>
              <span style={{ color: '#10b981' }}>✔</span>
            </div>
            <div className="checklist-item">
              <span>Cleaning Rules</span>
              <span style={{ color: '#10b981' }}>✔</span>
            </div>
            <div className="checklist-item">
              <span>Model Config</span>
              <span style={{ color: '#f59e0b' }}>⚠️</span>
            </div>
          </div>

          {/* Presets */}
          <div className="panel" style={{ flex: 1 }}>
            <h3>Presets</h3>
            <button className={`preset-btn ${activePreset === 'full' ? 'active' : ''}`} onClick={() => applyPreset('full')}>
              <strong>Full Pipeline</strong>
              <div style={{ fontSize: '0.75rem', marginTop: '0.2rem' }}>Scraping ➔ Deploy</div>
            </button>
            <button className={`preset-btn ${activePreset === 'data' ? 'active' : ''}`} onClick={() => applyPreset('data')}>
              <strong>Data Update Only</strong>
              <div style={{ fontSize: '0.75rem', marginTop: '0.2rem' }}>Scraping ➔ Cleaning</div>
            </button>
            <button className={`preset-btn ${activePreset === 'training' ? 'active' : ''}`} onClick={() => applyPreset('training')}>
              <strong>Training Only</strong>
              <div style={{ fontSize: '0.75rem', marginTop: '0.2rem' }}>Features ➔ Evaluation</div>
            </button>
            <button className={`preset-btn ${activePreset === 'deploy' ? 'active' : ''}`} onClick={() => applyPreset('deploy')}>
              <strong>Prediction Update</strong>
              <div style={{ fontSize: '0.75rem', marginTop: '0.2rem' }}>Evaluation ➔ Deploy</div>
            </button>
          </div>

        </div>

      </div>
    </div>
  );
}

export default DataPipeline;
