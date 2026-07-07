import React, { useState, useEffect } from "react";
import "./ModelCenter.css";
import "./AdminOverview.css";

function ModelCenter() {
  const [activeTab, setActiveTab] = useState("training");
  const [activeModel, setActiveModel] = useState("CatBoost");
  
  const [isTraining, setIsTraining] = useState(false);
  const [progress, setProgress] = useState(0);
  const [predictResult, setPredictResult] = useState(null);
  const [datasetStats, setDatasetStats] = useState({ rows: 0, features: 0 });
  const [trainingMetrics, setTrainingMetrics] = useState({ mae: "-", rmse: "-", r2: "-" });
  const [compareModels, setCompareModels] = useState([]);
  const [predictForm, setPredictForm] = useState({
    Brand: "BMW",
    Model: "320i",
    Year: 2021,
    Kilometers: 65000,
    "Transmission Type": "Automatic"
  });
  
  const [registryData, setRegistryData] = useState({ models: [], production_api: false, staging_api: false });
  const [monitorData, setMonitorData] = useState(null);
  const [trainingLogs, setTrainingLogs] = useState([]);
  
  const fetchRegistry = () => {
    fetch("http://localhost:8000/api/admin/model/registry")
      .then(r => r.json())
      .then(data => setRegistryData(data))
      .catch(console.error);
  };
  

  const [hyperparams, setHyperparams] = useState({
    "Random Forest": { n_estimators: 100, max_depth: 8 },
    "XGBoost": { n_estimators: 100, max_depth: 6, learning_rate: 0.1 },
    "CatBoost": { iterations: 1000, depth: 6, learning_rate: 0.03 }
  });

  const [compareSelection, setCompareSelection] = useState([]);
  
  const handleCompareSelect = (modelName) => {
    setCompareSelection(prev => 
      prev.includes(modelName) ? prev.filter(m => m !== modelName) : [...prev, modelName]
    );
  };

  useEffect(() => {
    fetch("http://localhost:8000/api/admin/model/stats")
      .then(r => r.json())
      .then(data => setDatasetStats(data))
      .catch(console.error);
      
    fetch("http://localhost:8000/api/admin/model/compare")
      .then(r => r.json())
      .then(data => {
        if(data.models) setCompareModels(data.models);
      })
      .catch(console.error);
      
    fetch("http://localhost:8000/api/admin/model/monitor")
      .then(r => r.json())
      .then(data => setMonitorData(data))
      .catch(console.error);
      
    fetch("http://localhost:8000/api/admin/model/logs")
      .then(r => r.json())
      .then(data => setTrainingLogs(data.logs || []))
      .catch(console.error);
      
    fetchRegistry();
  }, []);

  useEffect(() => {
    let interval;
    if (isTraining) {
      interval = setInterval(() => {
        fetch("http://localhost:8000/api/admin/model/status")
          .then(r => r.json())
          .then(data => {
            setProgress(data.progress);
            if (data.status === "completed") {
              setIsTraining(false);
              setTrainingMetrics(data.metrics || { mae: "-", rmse: "-", r2: "-" });
              fetchRegistry();
              fetch("http://localhost:8000/api/admin/model/logs").then(r => r.json()).then(d => setTrainingLogs(d.logs || []));
              clearInterval(interval);
            } else if (data.status === "error") {
              setIsTraining(false);
              clearInterval(interval);
              alert("Training Error: " + data.error_msg);
            }
          }).catch(console.error);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isTraining]);

  const handleTrain = () => {
    setIsTraining(true);
    setProgress(0);
    setTrainingMetrics({ mae: "-", rmse: "-", r2: "-" });
    fetch("http://localhost:8000/api/admin/model/train", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model_type: activeModel,
        hyperparameters: hyperparams[activeModel] || {}
      })
    }).catch(e => {
       console.error(e);
       setIsTraining(false);
    });
  };

  const handleSaveConfig = () => {
    fetch("http://localhost:8000/api/admin/model/config", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model_type: activeModel,
        hyperparameters: hyperparams[activeModel] || {}
      })
    }).then(r => r.json()).then(data => {
      alert("Configuration Saved Successfully!");
    }).catch(console.error);
  };

  const handlePredict = (e) => {
    e.preventDefault();
    fetch("http://localhost:8000/api/admin/model/predict", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(predictForm)
    })
      .then(r => r.json())
      .then(data => {
        if (data.error) alert(data.error);
        else setPredictResult(data.price.toLocaleString() + " EGP");
      })
      .catch(console.error);
  };

  const handleDeploy = (version) => {
    fetch("http://localhost:8000/api/admin/model/deploy", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ version })
    }).then(r => r.json()).then(data => {
      if (data.error) alert(data.error);
      else fetchRegistry();
    }).catch(console.error);
  };

  const renderTrainingTab = () => (
    <div className="content-grid">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        <div className="panel">
          <h3>Model Selection</h3>
          <div className="radio-grid">
            {['Random Forest', 'XGBoost', 'CatBoost', 'LightGBM', 'Linear Regression', 'Ensemble'].map(m => (
              <div 
                key={m} 
                className={`radio-card ${activeModel === m ? 'active' : ''}`}
                onClick={() => setActiveModel(m)}
              >
                {m}
              </div>
            ))}
          </div>
          <button className="btn btn-primary" style={{ marginTop: '1rem', width: '200px' }}>Set Active Model</button>
        </div>

        <div className="panel">
          <h3>Hyperparameters ({activeModel})</h3>
          <div className="grid-2col">
            {hyperparams[activeModel] ? Object.keys(hyperparams[activeModel]).map(param => (
              <div className="form-group" key={param}>
                <label>{param.replace("_", " ")}</label>
                <input 
                   type="number" 
                   className="form-input" 
                   value={hyperparams[activeModel][param]} 
                   onChange={e => setHyperparams({...hyperparams, [activeModel]: {...hyperparams[activeModel], [param]: parseFloat(e.target.value)}})} 
                   step={param === 'learning_rate' ? "0.01" : "1"} 
                />
              </div>
            )) : <div style={{ color: '#94a3b8' }}>No specific hyperparameters for this model.</div>}
          </div>
          <button className="btn btn-secondary" onClick={handleSaveConfig} style={{ marginTop: '1rem', width: '200px' }}>Save Configuration</button>
        </div>

        <div className="panel">
          <h3>Hyperparameter Tuning</h3>
          <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem' }}>
            <select className="form-input" style={{ flex: 1 }}>
              <option>Optuna</option>
              <option>Grid Search</option>
              <option>Random Search</option>
              <option>Bayesian Optimization</option>
            </select>
            <input type="number" className="form-input" placeholder="Trials (e.g. 100)" style={{ flex: 1 }} />
          </div>
          <button className="btn btn-secondary">Run Optimization</button>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        <div className="panel">
          <h3>Dataset Used</h3>
          <div style={{ display: 'flex', justifyContent: 'space-between', textAlign: 'center', marginBottom: '1rem' }}>
            <div><span style={{ fontSize: '0.75rem', color: '#cbd5e1' }}>Train Size</span><div style={{ color: '#38bdf8', fontWeight: 'bold' }}>80%</div></div>
            <div><span style={{ fontSize: '0.75rem', color: '#cbd5e1' }}>Validation</span><div style={{ color: '#fbbf24', fontWeight: 'bold' }}>10%</div></div>
            <div><span style={{ fontSize: '0.75rem', color: '#cbd5e1' }}>Test</span><div style={{ color: '#10b981', fontWeight: 'bold' }}>10%</div></div>
          </div>
          
          <div style={{ background: '#000', height: '180px', borderRadius: '0.375rem', marginBottom: '1rem', width: '100%' }}></div>
          
          <div style={{ display: 'flex', justifyContent: 'space-between', textAlign: 'center', color: '#cbd5e1', fontSize: '0.85rem' }}>
            <div><span>📦 Version</span><div style={{ fontWeight: 'bold', color: '#f8fafc' }}>v1.4</div></div>
            <div><span>🗄️ Rows</span><div style={{ fontWeight: 'bold', color: '#f8fafc' }}>{datasetStats.rows ? datasetStats.rows.toLocaleString() : "..."}</div></div>
            <div><span>📊 Features</span><div style={{ fontWeight: 'bold', color: '#f8fafc' }}>{datasetStats.features ? datasetStats.features : "..."}</div></div>
          </div>
        </div>

        <div className="panel">
          <h3>Training Execution</h3>
          
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', fontSize: '0.85rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: isTraining ? '#10b981' : '#64748b' }}></div>
              <span style={{ color: '#cbd5e1' }}>Status: <span style={{ color: isTraining ? '#10b981' : '#64748b' }}>{isTraining ? 'Running' : 'Idle'}</span></span>
            </div>
            <span style={{ color: '#cbd5e1' }}>Epoch {isTraining ? '3 / 5' : '- / -'}</span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', color: '#cbd5e1', fontSize: '0.85rem', marginBottom: '0.25rem' }}>
            <span>Training Progress</span>
            <span>{progress}%</span>
          </div>
          <div className="train-progress" style={{ marginBottom: '1.5rem', height: '10px', background: '#0f172a', borderRadius: '5px' }}>
            <div className="train-fill" style={{ width: `${progress}%`, height: '100%', background: '#3b82f6', borderRadius: '5px', transition: 'width 0.3s' }}></div>
          </div>

          <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem' }}>
            <div style={{ flex: 1, background: '#0f172a', padding: '1rem', borderRadius: '0.5rem', textAlign: 'center' }}>
              <div style={{ fontSize: '0.75rem', color: '#cbd5e1', marginBottom: '0.25rem' }}>RMSE (EGP)</div>
              <div style={{ fontWeight: 'bold', color: '#f8fafc' }}>{trainingMetrics.rmse !== "-" ? trainingMetrics.rmse.toLocaleString() : "-"}</div>
            </div>
            <div style={{ flex: 1, background: '#0f172a', padding: '1rem', borderRadius: '0.5rem', textAlign: 'center' }}>
              <div style={{ fontSize: '0.75rem', color: '#cbd5e1', marginBottom: '0.25rem' }}>MAE (EGP)</div>
              <div style={{ fontWeight: 'bold', color: '#f8fafc' }}>{trainingMetrics.mae !== "-" ? trainingMetrics.mae.toLocaleString() : "-"}</div>
            </div>
            <div style={{ flex: 1, background: '#0f172a', padding: '1rem', borderRadius: '0.5rem', textAlign: 'center' }}>
              <div style={{ fontSize: '0.75rem', color: '#cbd5e1', marginBottom: '0.25rem' }}>ETA</div>
              <div style={{ fontWeight: 'bold', color: '#f8fafc' }}>{isTraining ? 'Running...' : '-'}</div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '1rem' }}>
            <button className="btn btn-primary" onClick={handleTrain} disabled={isTraining} style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
              ▶ Train
            </button>
            <button className="btn" disabled={!isTraining} style={{ flex: 1, background: '#b45309', color: '#fff', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
              ⏸ Pause
            </button>
            <button className="btn" disabled={!isTraining} style={{ flex: 1, background: '#b91c1c', color: '#fff', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
              ⏹ Stop
            </button>
          </div>

          {progress === 100 && trainingMetrics.r2 !== "-" && (
            <div style={{ marginTop: '2rem', padding: '1rem', background: 'rgba(16, 185, 129, 0.1)', border: '1px solid rgba(16, 185, 129, 0.3)', borderRadius: '0.5rem' }}>
              <strong style={{ color: '#10b981' }}>Training Complete!</strong>
              <div style={{ fontSize: '0.9rem', color: '#cbd5e1', marginTop: '0.5rem' }}>R² Score: {trainingMetrics.r2} | MAE: {trainingMetrics.mae.toLocaleString()} EGP</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  const renderEvaluationTab = () => (
    <div className="content-grid" style={{ gridTemplateColumns: 'minmax(0, 2fr) minmax(0, 1fr)', alignItems: 'start' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        <div className="panel">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <h3 style={{ margin: 0 }}>Compare Models</h3>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table" style={{ width: '100%', minWidth: '800px', fontSize: '0.85rem' }}>
              <thead>
                <tr>
                  <th>Model</th>
                  <th>MAE (EGP)</th>
                  <th>RMSE (EGP)</th>
                  <th>R² Score</th>
                  <th>Train Time</th>
                  <th>Inference</th>
                  <th>Size</th>
                  <th>Version</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {compareModels.map((m, idx) => (
                  <tr key={idx}>
                    <td><strong>{m.name}</strong></td>
                    <td style={{ color: m.mae === '71k' || m.mae === '73k' ? '#10b981' : '#f8fafc', fontWeight: 'bold' }}>{m.mae}</td>
                    <td style={{ color: m.rmse === '105k' || m.rmse === '108k' ? '#10b981' : '#f8fafc', fontWeight: 'bold' }}>{m.rmse}</td>
                    <td style={{ color: m.r2 > 0.92 ? '#06b6d4' : '#f8fafc', fontWeight: 'bold' }}>{m.r2}</td>
                    <td style={{ color: m.train_time.includes('m') || parseInt(m.train_time) > 10 ? '#ef4444' : '#10b981' }}>{m.train_time}</td>
                    <td>{m.inference}</td>
                    <td style={{ color: parseInt(m.size) > 50 ? '#ef4444' : '#10b981' }}>{m.size}</td>
                    <td>{m.version}</td>
                    <td>
                      {m.active ? (
                        <span className="badge-prod" style={{ background: '#10b98120', color: '#10b981', padding: '0.3rem 0.6rem', borderRadius: '0.25rem', fontSize: '0.75rem', fontWeight: 'bold', display: 'inline-block', textAlign: 'center', width: '70px' }}>Active</span>
                      ) : (
                        <button className="btn btn-primary" style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem', borderRadius: '0.25rem', width: '70px', background: '#3b82f6', border: 'none', color: 'white', cursor: 'pointer' }}>Activate</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="grid-2col" style={{ alignItems: 'start' }}>
          <div className="panel">
            <h3>Cross Validation (5-Fold)</h3>
            
            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem' }}>
               <div style={{ flex: 1, background: '#0f172a', padding: '0.75rem', borderRadius: '0.5rem', textAlign: 'center' }}>
                 <div style={{ fontSize: '0.65rem', color: '#cbd5e1', textTransform: 'uppercase', marginBottom: '0.25rem' }}>Mean Score</div>
                 <div style={{ fontWeight: 'bold', color: '#10b981', fontSize: '1rem' }}>
                   {trainingMetrics.cv ? (trainingMetrics.cv.reduce((acc, curr) => acc + curr.score, 0) / trainingMetrics.cv.length).toFixed(3) : "-"}
                 </div>
               </div>
               <div style={{ flex: 1, background: '#0f172a', padding: '0.75rem', borderRadius: '0.5rem', textAlign: 'center' }}>
                 <div style={{ fontSize: '0.65rem', color: '#cbd5e1', textTransform: 'uppercase', marginBottom: '0.25rem' }}>Std Dev</div>
                 <div style={{ fontWeight: 'bold', color: '#f8fafc', fontSize: '1rem' }}>
                   {trainingMetrics.cv ? 
                     Math.sqrt(trainingMetrics.cv.reduce((acc, curr) => acc + Math.pow(curr.score - (trainingMetrics.cv.reduce((a, b) => a + b.score, 0) / trainingMetrics.cv.length), 2), 0) / trainingMetrics.cv.length).toFixed(3) 
                   : "-"}
                 </div>
               </div>
               <div style={{ flex: 1, background: '#0f172a', padding: '0.75rem', borderRadius: '0.5rem', textAlign: 'center', borderBottom: '2px solid #38bdf8' }}>
                 <div style={{ fontSize: '0.65rem', color: '#cbd5e1', textTransform: 'uppercase', marginBottom: '0.25rem' }}>Stability</div>
                 <div style={{ fontWeight: 'bold', color: '#38bdf8', fontSize: '0.85rem', marginTop: '0.1rem' }}>
                   {trainingMetrics.cv ? "Excellent" : "-"}
                 </div>
               </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', color: '#cbd5e1', fontSize: '0.85rem' }}>
              {trainingMetrics.cv ? trainingMetrics.cv.map((f, i, arr) => {
                const isBest = f.score === Math.max(...arr.map(x => x.score));
                const isWorst = f.score === Math.min(...arr.map(x => x.score));
                const pct = Math.max(0, Math.min(100, f.score * 100)) + '%';
                return (
                  <div key={f.fold} title={`Train: ${f.train_size} | Val: ${f.val_size}`} style={{ cursor: 'help' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                      <span>
                        Fold {f.fold} 
                        {isBest && <span style={{ color: '#10b981', fontSize: '0.7rem', marginLeft: '0.5rem' }}>(Best)</span>}
                        {isWorst && <span style={{ color: '#ef4444', fontSize: '0.7rem', marginLeft: '0.5rem' }}>(Worst)</span>}
                      </span>
                      <strong style={{ color: isBest ? '#10b981' : (isWorst ? '#ef4444' : '#f8fafc') }}>{f.score}</strong>
                    </div>
                    <div style={{ width: '100%', height: '8px', background: '#0f172a', borderRadius: '4px' }}>
                      <div style={{ width: pct, height: '100%', background: isBest ? '#10b981' : (isWorst ? '#ef4444' : '#3b82f6'), borderRadius: '4px' }}></div>
                    </div>
                  </div>
                );
              }) : <div style={{ textAlign: 'center', color: '#64748b' }}>Train a model to see Cross Validation results.</div>}
            </div>
          </div>
          <div className="panel">
            <h3>Residual Analysis</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', color: '#cbd5e1', fontSize: '0.9rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Average Error</span><strong>{trainingMetrics.residuals ? Math.round(trainingMetrics.residuals.avg_error).toLocaleString() : "-"} EGP</strong></div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Median Error</span><strong>{trainingMetrics.residuals ? Math.round(trainingMetrics.residuals.med_error).toLocaleString() : "-"} EGP</strong></div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Max Error</span><strong style={{ color: '#ef4444' }}>{trainingMetrics.residuals ? Math.round(trainingMetrics.residuals.max_error).toLocaleString() : "-"} EGP</strong></div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Min Error</span><strong style={{ color: '#10b981' }}>{trainingMetrics.residuals ? Math.round(trainingMetrics.residuals.min_error).toLocaleString() : "-"} EGP</strong></div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>MAPE</span><strong>{trainingMetrics.residuals ? trainingMetrics.residuals.mape.toFixed(2) : "-"}%</strong></div>
            </div>
          </div>
        </div>
      </div>

      <div className="panel">
        <h3>Prediction Testing</h3>
        <p style={{ fontSize: '0.85rem', color: '#94a3b8', marginBottom: '1.5rem' }}>Test the active model with mock inputs.</p>
        
        <form onSubmit={handlePredict} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div className="form-group" style={{ margin: 0 }}>
            <label>Brand</label>
            <input type="text" className="form-input" value={predictForm.Brand} onChange={e => setPredictForm({...predictForm, Brand: e.target.value})} required />
          </div>
          <div className="form-group" style={{ margin: 0 }}>
            <label>Model</label>
            <input type="text" className="form-input" value={predictForm.Model} onChange={e => setPredictForm({...predictForm, Model: e.target.value})} required />
          </div>
          <div className="grid-2col" style={{ gap: '1rem' }}>
            <div className="form-group" style={{ margin: 0 }}>
              <label>Year</label>
              <input type="number" className="form-input" value={predictForm.Year} onChange={e => setPredictForm({...predictForm, Year: e.target.value})} required />
            </div>
            <div className="form-group" style={{ margin: 0 }}>
              <label>Mileage (km)</label>
              <input type="number" className="form-input" value={predictForm.Kilometers} onChange={e => setPredictForm({...predictForm, Kilometers: e.target.value})} required />
            </div>
          </div>
          <div className="form-group" style={{ margin: 0 }}>
            <label>Transmission</label>
            <select className="form-input" value={predictForm["Transmission Type"]} onChange={e => setPredictForm({...predictForm, "Transmission Type": e.target.value})}>
              <option>Automatic</option>
              <option>Manual</option>
            </select>
          </div>
          <button type="submit" className="btn btn-primary" style={{ marginTop: '1rem', alignSelf: 'center', width: '250px' }}>Get Prediction</button>
        </form>

        {predictResult && (
          <div className="prediction-result">
            <p>Estimated Price</p>
            <h2>{predictResult}</h2>
          </div>
        )}
      </div>
    </div>
  );

  const renderRegistryTab = () => {
    const activeModel = registryData.models.find(m => m.status === 'Production') || registryData.models[0];
    const metrics = registryData.metrics || {};
    
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        <div className="panel" style={{ padding: '1rem' }}>
          <h3 style={{ marginBottom: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>Model Registry</span>
            <button className="btn btn-primary" style={{ fontSize: '0.75rem', padding: '0.3rem 0.6rem' }}>+ Register Model</button>
          </h3>
          <div style={{ overflowX: 'auto' }}>
            <table className="comparison-table" style={{ fontSize: '0.8rem', whiteSpace: 'nowrap', width: '100%' }}>
              <thead>
                <tr>
                  <th>Version</th>
                  <th>Dataset</th>
                  <th>MAE</th>
                  <th>Duration</th>
                  <th>Size</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {registryData.models.length > 0 ? registryData.models.map((m, idx) => (
                  <tr key={idx}>
                    <td><strong>{m.version}</strong><div style={{ fontSize: '0.7rem', color: '#94a3b8' }}>{m.name}</div></td>
                    <td>{m.dataset_version || 'v1.2'}</td>
                    <td style={{ color: '#10b981' }}>{m.mae}</td>
                    <td>{m.train_time}</td>
                    <td>{m.size}</td>
                    <td>
                      <span className={`badge-${m.status === 'Production' ? 'prod' : (m.status === 'Archived' ? 'archived' : 'warning')}`} style={{ fontSize: '0.7rem', padding: '0.2rem 0.4rem', borderRadius: '0.2rem' }}>
                        {m.status || (m.active ? 'Production' : 'Archived')}
                      </span>
                    </td>
                    <td style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
                      {m.status !== 'Production' && <button className="btn btn-secondary" style={{ fontSize: '0.7rem', padding: '0.2rem 0.4rem' }} onClick={() => handleDeploy(m.version)}>Deploy</button>}
                      {m.status === 'Production' && <button className="btn btn-secondary" style={{ fontSize: '0.7rem', padding: '0.2rem 0.4rem', opacity: 0.5, cursor: 'not-allowed' }} disabled>Deployed</button>}
                      <button className="btn btn-secondary" style={{ fontSize: '0.7rem', padding: '0.2rem 0.4rem' }}>Compare</button>
                      <button className="btn btn-secondary" style={{ fontSize: '0.7rem', padding: '0.2rem 0.4rem' }}>Clone</button>
                      <button className="btn btn-secondary" style={{ fontSize: '0.7rem', padding: '0.2rem 0.4rem', color: '#ef4444' }}>Delete</button>
                    </td>
                  </tr>
                )) : (
                  <tr><td colSpan="7" style={{ textAlign: 'center', padding: '2rem' }}>No models registered.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="content-grid" style={{ gridTemplateColumns: '1fr 1.5fr' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div className="panel" style={{ padding: '1rem' }}>
              <h3 style={{ marginBottom: '1rem', fontSize: '1rem' }}>Deployment Status</h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', fontSize: '0.8rem' }}>
                <div>
                  <div style={{ color: '#94a3b8', fontSize: '0.7rem', textTransform: 'uppercase', marginBottom: '0.2rem' }}>Status</div>
                  <div style={{ color: registryData.production_api ? '#10b981' : '#ef4444', fontWeight: 'bold' }}>
                    {registryData.production_api ? '✔ Healthy' : '✖ Offline'}
                  </div>
                </div>
                <div>
                  <div style={{ color: '#94a3b8', fontSize: '0.7rem', textTransform: 'uppercase', marginBottom: '0.2rem' }}>Current Version</div>
                  <div style={{ color: '#fff', fontWeight: 'bold' }}>{activeModel ? activeModel.version : '-'}</div>
                </div>
                <div>
                  <div style={{ color: '#94a3b8', fontSize: '0.7rem', textTransform: 'uppercase', marginBottom: '0.2rem' }}>Latency</div>
                  <div style={{ color: '#fff', fontWeight: 'bold' }}>{metrics.latency || '-'}</div>
                </div>
                <div>
                  <div style={{ color: '#94a3b8', fontSize: '0.7rem', textTransform: 'uppercase', marginBottom: '0.2rem' }}>Uptime</div>
                  <div style={{ color: '#10b981', fontWeight: 'bold' }}>{metrics.uptime || '-'}</div>
                </div>
                <div>
                  <div style={{ color: '#94a3b8', fontSize: '0.7rem', textTransform: 'uppercase', marginBottom: '0.2rem' }}>Requests / Day</div>
                  <div style={{ color: '#fff', fontWeight: 'bold' }}>{metrics.requests_day || '-'}</div>
                </div>
                <div>
                  <div style={{ color: '#94a3b8', fontSize: '0.7rem', textTransform: 'uppercase', marginBottom: '0.2rem' }}>Error Rate</div>
                  <div style={{ color: '#10b981', fontWeight: 'bold' }}>{metrics.error_rate || '-'}</div>
                </div>
              </div>
            </div>

            <div className="panel" style={{ padding: '1rem' }}>
              <h3 style={{ marginBottom: '1rem', fontSize: '1rem' }}>Environment & API</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.8rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#94a3b8' }}>Endpoint URL</span>
                  <span style={{ color: '#38bdf8', cursor: 'pointer' }}>https://api.cars.ml/v1/predict</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#94a3b8' }}>Docker Image</span>
                  <span style={{ color: '#cbd5e1', fontFamily: 'monospace' }}>us.gcr.io/cars-ml/inference:latest</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid #1e293b', paddingTop: '0.75rem' }}>
                  <span style={{ color: '#94a3b8' }}>Last Rollback</span>
                  <span style={{ color: '#cbd5e1' }}>12 Jun 2026 (v2.0 ➔ v1.9)</span>
                </div>
              </div>
            </div>
          </div>

          <div className="panel" style={{ padding: '1rem' }}>
            <h3 style={{ marginBottom: '1rem', fontSize: '1rem' }}>Model Artifacts ({activeModel ? activeModel.version : '-'})</h3>
            <div style={{ overflowX: 'auto' }}>
              <table className="comparison-table" style={{ fontSize: '0.75rem', width: '100%', whiteSpace: 'nowrap' }}>
                <thead>
                  <tr>
                    <th style={{ textAlign: 'left' }}>File Name</th>
                    <th>Size</th>
                    <th>Checksum</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {activeModel && activeModel.artifacts ? activeModel.artifacts.map((art, i) => {
                    const isObj = typeof art === 'object';
                    return (
                      <tr key={i}>
                        <td style={{ color: '#38bdf8', textAlign: 'left' }}>{isObj ? art.name : art}</td>
                        <td style={{ textAlign: 'center' }}>{isObj ? art.size : '-'}</td>
                        <td style={{ fontFamily: 'monospace', color: '#94a3b8', textAlign: 'center' }}>{isObj ? art.checksum : '-'}</td>
                        <td style={{ textAlign: 'center' }}>
                          <button className="btn btn-secondary" style={{ padding: '0.1rem 0.4rem', fontSize: '0.7rem' }}>Download</button>
                        </td>
                      </tr>
                    )
                  }) : (
                    <tr><td colSpan="4" style={{ textAlign: 'center', padding: '1rem', color: '#64748b' }}>No artifacts available.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderMonitorTab = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Top row: Monitoring Stats & Alerts */}
      <div className="content-grid" style={{ gridTemplateColumns: '1.5fr 1fr' }}>
        <div className="panel" style={{ padding: '1rem' }}>
          <h3 style={{ marginBottom: '1rem', fontSize: '1rem' }}>Prediction Monitoring</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem', fontSize: '0.8rem' }}>
            <div style={{ background: '#0f172a', padding: '0.75rem', borderRadius: '0.5rem' }}>
              <div style={{ color: '#cbd5e1', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '0.2rem' }}>Population Stability (PSI)</div>
              <div style={{ color: '#10b981', fontWeight: 'bold', fontSize: '1rem' }}>{monitorData ? monitorData.psi : '-'}</div>
            </div>
            <div style={{ background: '#0f172a', padding: '0.75rem', borderRadius: '0.5rem' }}>
              <div style={{ color: '#cbd5e1', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '0.2rem' }}>Requests / Day</div>
              <div style={{ color: '#38bdf8', fontWeight: 'bold', fontSize: '1rem' }}>{monitorData ? monitorData.requests_day : '-'}</div>
            </div>
            <div style={{ background: '#0f172a', padding: '0.75rem', borderRadius: '0.5rem' }}>
              <div style={{ color: '#cbd5e1', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '0.2rem' }}>Avg Prediction</div>
              <div style={{ color: '#fff', fontWeight: 'bold', fontSize: '1rem' }}>{monitorData ? monitorData.avg_prediction : '-'}</div>
            </div>
            <div style={{ background: '#0f172a', padding: '0.75rem', borderRadius: '0.5rem' }}>
              <div style={{ color: '#cbd5e1', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '0.2rem' }}>Confidence Score</div>
              <div style={{ color: '#10b981', fontWeight: 'bold', fontSize: '1rem' }}>{monitorData ? monitorData.confidence_score : '-'}</div>
            </div>
            <div style={{ background: '#0f172a', padding: '0.75rem', borderRadius: '0.5rem' }}>
              <div style={{ color: '#cbd5e1', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '0.2rem' }}>Error Rate</div>
              <div style={{ color: '#ef4444', fontWeight: 'bold', fontSize: '1rem' }}>{monitorData ? monitorData.error_rate : '-'}</div>
            </div>
            <div style={{ background: '#0f172a', padding: '0.75rem', borderRadius: '0.5rem' }}>
              <div style={{ color: '#cbd5e1', fontSize: '0.65rem', textTransform: 'uppercase', marginBottom: '0.2rem' }}>Drift Trend (30d)</div>
              <div style={{ display: 'flex', gap: '2px', alignItems: 'flex-end', height: '18px', marginTop: '0.25rem' }}>
                {monitorData && monitorData.drift_timeline.map((d, i) => (
                  <div key={i} style={{ width: '4px', height: `${Math.min(100, d.drift * 500)}%`, background: d.drift > 0.05 ? '#ef4444' : '#10b981' }} title={d.day}></div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="panel" style={{ padding: '1rem' }}>
          <h3 style={{ marginBottom: '1rem', fontSize: '1rem', display: 'flex', justifyContent: 'space-between' }}>
            <span>Alerts</span>
            <span style={{ fontSize: '0.75rem', background: 'rgba(239, 68, 68, 0.2)', color: '#ef4444', padding: '0.1rem 0.5rem', borderRadius: '1rem' }}>2 Active</span>
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {monitorData && monitorData.alerts.map((a, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem', background: a.severity === 'WARNING' ? 'rgba(245, 158, 11, 0.1)' : 'rgba(56, 189, 248, 0.1)', border: `1px solid ${a.severity === 'WARNING' ? 'rgba(245, 158, 11, 0.3)' : 'rgba(56, 189, 248, 0.3)'}`, padding: '0.75rem', borderRadius: '0.25rem' }}>
                <span style={{ fontSize: '0.7rem', fontWeight: 'bold', padding: '0.1rem 0.3rem', borderRadius: '0.1rem', background: a.severity === 'WARNING' ? '#f59e0b' : '#38bdf8', color: '#0f172a' }}>{a.severity}</span>
                <span style={{ fontSize: '0.8rem', color: '#e2e8f0', lineHeight: 1.4 }}>{a.msg}</span>
              </div>
            ))}
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.3)', padding: '0.75rem', borderRadius: '0.25rem' }}>
              <span style={{ fontSize: '0.7rem', fontWeight: 'bold', padding: '0.1rem 0.3rem', borderRadius: '0.1rem', background: '#ef4444', color: '#fff' }}>ACTION</span>
              <span style={{ fontSize: '0.8rem', color: '#e2e8f0', lineHeight: 1.4 }}>Retraining Recommended</span>
            </div>
          </div>
        </div>
      </div>

      {/* Middle Row: Drift Heatmap & Retraining */}
      <div className="content-grid" style={{ gridTemplateColumns: '1.5fr 1fr' }}>
        <div className="panel" style={{ padding: '1rem' }}>
          <h3 style={{ marginBottom: '1rem', fontSize: '1rem' }}>Feature Drift Heatmap</h3>
          <div style={{ overflowX: 'auto' }}>
            <table className="comparison-table" style={{ fontSize: '0.75rem', width: '100%', whiteSpace: 'nowrap' }}>
              <thead>
                <tr>
                  <th style={{ textAlign: 'left' }}>Feature</th>
                  <th>Train Distribution</th>
                  <th>Production Distribution</th>
                  <th>Shift %</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {monitorData && monitorData.heatmap.map((h, i) => (
                  <tr key={i}>
                    <td style={{ textAlign: 'left', fontWeight: 'bold' }}>{h.feature}</td>
                    <td style={{ color: '#cbd5e1' }}>{h.train}</td>
                    <td style={{ color: '#cbd5e1' }}>{h.prod}</td>
                    <td style={{ color: parseFloat(h.shift) > 10 ? '#ef4444' : '#10b981', fontWeight: 'bold' }}>{h.shift}</td>
                    <td>
                      <span style={{ padding: '0.2rem 0.4rem', borderRadius: '0.2rem', fontSize: '0.65rem', background: h.status === 'Stable' ? 'rgba(16, 185, 129, 0.2)' : (h.status === 'Warning' ? 'rgba(245, 158, 11, 0.2)' : 'rgba(239, 68, 68, 0.2)'), color: h.status === 'Stable' ? '#10b981' : (h.status === 'Warning' ? '#f59e0b' : '#ef4444') }}>
                        {h.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="panel" style={{ padding: '1rem' }}>
          <h3 style={{ marginBottom: '1rem', fontSize: '1rem' }}>Retraining Suggestions</h3>
          {monitorData && monitorData.retraining && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ background: '#0f172a', padding: '1rem', borderRadius: '0.5rem', borderLeft: '4px solid #10b981' }}>
                <div style={{ color: '#94a3b8', fontSize: '0.75rem', textTransform: 'uppercase', marginBottom: '0.25rem' }}>Expected Gain</div>
                <div style={{ color: '#10b981', fontWeight: 'bold', fontSize: '1.2rem' }}>{monitorData.retraining.expected_gain}</div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid #1e293b' }}>
                <span style={{ color: '#94a3b8', fontSize: '0.85rem' }}>Estimated R²</span>
                <span style={{ color: '#fff', fontWeight: 'bold', fontSize: '0.85rem' }}>{monitorData.retraining.estimated_r2}</span>
              </div>
              <div>
                <div style={{ color: '#94a3b8', fontSize: '0.8rem', marginBottom: '0.5rem' }}>Suggested Hyperparameters:</div>
                <div style={{ fontFamily: 'monospace', fontSize: '0.75rem', background: '#1e293b', padding: '0.75rem', borderRadius: '0.25rem', color: '#38bdf8' }}>
                  {monitorData.retraining.suggested_params}
                </div>
              </div>
              <button className="btn btn-primary" style={{ marginTop: 'auto', padding: '0.5rem', fontSize: '0.8rem' }} onClick={() => { setActiveTab('training'); }}>Trigger Retraining</button>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Row: Real Training Logs */}
      <div className="panel" style={{ padding: '1rem' }}>
        <h3 style={{ marginBottom: '1rem', fontSize: '1rem', display: 'flex', justifyContent: 'space-between' }}>
          <span>Training Logs</span>
          <button className="btn btn-secondary" style={{ fontSize: '0.7rem', padding: '0.2rem 0.5rem' }} onClick={() => fetch("http://localhost:8000/api/admin/model/logs").then(r => r.json()).then(d => setTrainingLogs(d.logs || []))}>Refresh</button>
        </h3>
        <div style={{ background: '#020617', padding: '1rem', borderRadius: '0.5rem', fontFamily: 'monospace', fontSize: '0.75rem', border: '1px solid #1e293b', height: '200px', overflowY: 'auto' }}>
          {trainingLogs.length > 0 ? trainingLogs.map((log, i) => (
            <div key={i} style={{ display: 'flex', gap: '0.75rem', marginBottom: '0.4rem' }}>
              <span style={{ color: '#64748b', minWidth: '60px' }}>{log.time}</span>
              <span style={{ 
                minWidth: '60px', 
                color: log.level === 'INFO' ? '#38bdf8' : (log.level === 'SUCCESS' ? '#10b981' : (log.level === 'WARNING' ? '#f59e0b' : '#ef4444')),
                fontWeight: 'bold'
              }}>
                [{log.level}]
              </span>
              <span style={{ color: log.level === 'ERROR' ? '#ef4444' : '#e2e8f0' }}>{log.message}</span>
            </div>
          )) : (
            <div style={{ color: '#64748b' }}>No training logs found. Train a model to generate logs.</div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="model-center">
      <header className="model-header">
        <h1>Model Center</h1>
        <p>MLOps Platform for Training, Tuning, and Registry</p>
      </header>

      {/* Top KPIs */}
      <div className="kpi-grid" style={{ marginBottom: '1.5rem' }}>
        <div className="kpi-card info">
          <h3>Current Model</h3>
          <div className="value">CatBoost <span style={{ fontSize: '1rem', color: '#94a3b8' }}>(v3.4)</span></div>
        </div>
        <div className="kpi-card success">
          <h3>Accuracy (R²)</h3>
          <div className="value">92.3%</div>
        </div>
        <div className="kpi-card warning">
          <h3>MAE (EGP)</h3>
          <div className="value">73,000</div>
        </div>
        <div className="kpi-card">
          <h3>RMSE (EGP)</h3>
          <div className="value">108,000</div>
        </div>
      </div>

      <div className="model-tabs">
        <button className={`tab-btn ${activeTab === 'training' ? 'active' : ''}`} onClick={() => setActiveTab('training')}>Training & Tuning</button>
        <button className={`tab-btn ${activeTab === 'evaluation' ? 'active' : ''}`} onClick={() => setActiveTab('evaluation')}>Evaluation & Testing</button>
        <button className={`tab-btn ${activeTab === 'registry' ? 'active' : ''}`} onClick={() => setActiveTab('registry')}>Registry & Deploy</button>
        <button className={`tab-btn ${activeTab === 'monitor' ? 'active' : ''}`} onClick={() => setActiveTab('monitor')}>Monitoring & Drift</button>
      </div>

      <div style={{ flex: 1 }}>
        {activeTab === 'training' && renderTrainingTab()}
        {activeTab === 'evaluation' && renderEvaluationTab()}
        {activeTab === 'registry' && renderRegistryTab()}
        {activeTab === 'monitor' && renderMonitorTab()}
      </div>
    </div>
  );
}

export default ModelCenter;
