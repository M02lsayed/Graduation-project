import React, { useState, useEffect } from "react";
import "./TasksCenter.css";
import "./AdminOverview.css";

function TasksCenter() {
  const [activeTab, setActiveTab] = useState("queue");
  const [metrics, setMetrics] = useState({ cpu: 0, ram: 0, disk: 0 });
  const [trainingStatus, setTrainingStatus] = useState({ status: 'idle', progress: 0 });
  const [schedules, setSchedules] = useState([]);
  const [newTask, setNewTask] = useState({ name: '', datetime: '', targetRecords: 500, source: 'Hatla2ee' });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const resMetrics = await fetch("http://localhost:8000/api/admin/system/metrics");
        if (resMetrics.ok) setMetrics(await resMetrics.json());

        const resTrain = await fetch("http://localhost:8000/api/train/status");
        if (resTrain.ok) setTrainingStatus(await resTrain.json());

        const resSchedules = await fetch("http://localhost:8000/api/admin/scraper/schedules");
        if (resSchedules.ok) setSchedules(await resSchedules.json());
      } catch (err) {
        console.error(err);
      }
    };
    fetchData();
    const interval = setInterval(fetchData, 2000);
    return () => clearInterval(interval);
  }, []);

  const renderQueueTab = () => (
    <div className="content-grid">
      <div className="panel" style={{ gridColumn: '1 / -1' }}>
        <h3>Currently Running Task</h3>
        
        {trainingStatus.status === 'training' ? (
          <div className="running-task-box">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ color: '#38bdf8', fontWeight: 'bold', fontSize: '1.2rem', marginBottom: '0.25rem' }}>Full Model Retraining</div>
                <div style={{ color: '#94a3b8', fontSize: '0.9rem' }}>Training in progress...</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#fff' }}>{trainingStatus.progress}%</div>
                <div style={{ color: '#10b981', fontSize: '0.85rem' }}>Running</div>
              </div>
            </div>
            
            <div className="progress-bar-container">
              <div className="progress-bar-fill" style={{ width: `${trainingStatus.progress}%` }}></div>
            </div>
            
            <div style={{ display: 'flex', gap: '1rem' }}>
              <button className="btn btn-secondary" style={{ padding: '0.3rem 0.6rem', fontSize: '0.8rem', color: '#ef4444', borderColor: 'rgba(239,68,68,0.3)' }} onClick={() => fetch('http://localhost:8000/api/train/abort', {method: 'POST'})}>⏹ Abort</button>
            </div>
          </div>
        ) : (
          <div className="running-task-box" style={{ textAlign: 'center', padding: '2rem', background: 'rgba(15, 23, 42, 0.5)' }}>
            <div style={{ color: '#94a3b8', fontSize: '1rem' }}>System Idle. No training tasks running.</div>
          </div>
        )}
      </div>

      <div className="panel">
        <h3>Pending Queue</h3>
        <p style={{ fontSize: '0.85rem', color: '#94a3b8', marginBottom: '1rem' }}>Tasks waiting to be executed.</p>
        
        <div className="queue-list">
          {schedules.filter(s => s.status === 'Waiting').length > 0 ? schedules.filter(s => s.status === 'Waiting').map((s, idx) => (
            <div className="queue-item" key={s.id}>
              <div className="queue-number">{idx + 1}</div>
              <div style={{ flex: 1 }}>
                <strong style={{ display: 'block', color: '#e2e8f0' }}>{s.name}</strong>
                <span style={{ fontSize: '0.8rem', color: '#64748b' }}>Target: {s.target_records} records</span>
              </div>
              <span className="t-badge" style={{ background: '#334155', color: '#94a3b8' }}>Pending</span>
            </div>
          )) : (
            <div style={{ color: '#64748b', fontStyle: 'italic', padding: '1rem 0' }}>Queue is empty.</div>
          )}
        </div>
      </div>

      <div className="panel">
        <h3>Resource Usage</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '0.5rem' }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '0.25rem' }}><span>CPU</span><span style={{color: '#f59e0b'}}>{metrics.cpu}%</span></div>
            <div className="progress-bar-container" style={{ margin: 0, height: '6px' }}><div className="progress-bar-fill" style={{ width: `${metrics.cpu}%`, background: '#f59e0b', transition: 'width 0.5s ease' }}></div></div>
          </div>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '0.25rem' }}><span>RAM</span><span style={{color: '#38bdf8'}}>{metrics.ram}%</span></div>
            <div className="progress-bar-container" style={{ margin: 0, height: '6px' }}><div className="progress-bar-fill" style={{ width: `${metrics.ram}%`, transition: 'width 0.5s ease' }}></div></div>
          </div>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '0.25rem' }}><span>Disk I/O</span><span style={{color: '#10b981'}}>{metrics.disk}%</span></div>
            <div className="progress-bar-container" style={{ margin: 0, height: '6px' }}><div className="progress-bar-fill" style={{ width: `${metrics.disk}%`, background: '#10b981', transition: 'width 0.5s ease' }}></div></div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderManagerTab = () => (
    <div className="content-grid">
      <div className="panel" style={{ gridColumn: '1 / -1' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h3 style={{ margin: 0, padding: 0, border: 'none' }}>Tasks Manager</h3>
          <button className="btn btn-primary" onClick={() => setActiveTab('create')}>+ Create Task</button>
        </div>
        
        <table className="tc-table">
          <thead>
            <tr>
              <th>Task Name</th>
              <th>Category</th>
              <th>Schedule Time</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {schedules.map(s => (
              <tr key={s.id}>
                <td style={{ fontWeight: 'bold', color: '#fff' }}>{s.name}</td>
                <td>Scraper</td>
                <td style={{ fontFamily: 'monospace', color: '#38bdf8' }}>{s.datetime ? new Date(s.datetime).toLocaleString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-'}</td>
                <td>
                  <span className={`t-badge ${s.status === 'Running' ? 'running' : s.status === 'Waiting' ? 'paused' : 'active'}`}>
                    {s.status}
                  </span>
                </td>
                <td>
                  <button className="btn btn-secondary" style={{ padding: '0.2rem 0.5rem', fontSize: '0.75rem', marginRight: '0.5rem' }} onClick={async () => {
                    await fetch(`http://localhost:8000/api/admin/scraper/schedules/${s.id}/run`, { method: "POST" });
                  }}>▶</button>
                  <button className="btn btn-secondary" style={{ padding: '0.2rem 0.5rem', fontSize: '0.75rem', color: '#ef4444', borderColor: 'rgba(239,68,68,0.3)' }} onClick={async () => {
                    await fetch(`http://localhost:8000/api/admin/scraper/schedules/${s.id}`, { method: "DELETE" });
                  }}>🗑</button>
                </td>
              </tr>
            ))}
            {schedules.length === 0 && (
              <tr><td colSpan="5" style={{ textAlign: 'center', color: '#64748b', padding: '2rem' }}>No tasks scheduled</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="panel" style={{ gridColumn: '1 / -1' }}>
        <h3>Smart Recommendations</h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
          <div style={{ background: 'rgba(56, 189, 248, 0.1)', border: '1px solid rgba(56, 189, 248, 0.3)', padding: '1rem', borderRadius: '0.5rem' }}>
            <strong style={{ color: '#38bdf8', display: 'block', marginBottom: '0.5rem' }}>Schedule Retraining Weekly</strong>
            <div style={{ fontSize: '0.85rem', color: '#cbd5e1', marginBottom: '0.5rem' }}>Data growth exceeds 500 rows/week. Model accuracy may degrade without frequent updates.</div>
            <button className="btn btn-secondary" style={{ padding: '0.2rem 0.5rem', fontSize: '0.75rem' }}>Apply</button>
          </div>
          <div style={{ background: 'rgba(245, 158, 11, 0.1)', border: '1px solid rgba(245, 158, 11, 0.3)', padding: '1rem', borderRadius: '0.5rem' }}>
            <strong style={{ color: '#f59e0b', display: 'block', marginBottom: '0.5rem' }}>Increase Backup Frequency</strong>
            <div style={{ fontSize: '0.85rem', color: '#cbd5e1', marginBottom: '0.5rem' }}>Database growth is accelerating. Consider twice-daily backups.</div>
            <button className="btn btn-secondary" style={{ padding: '0.2rem 0.5rem', fontSize: '0.75rem' }}>Apply</button>
          </div>
        </div>
      </div>
    </div>
  );

  const handleCreateTask = async () => {
    if (!newTask.name || !newTask.datetime) {
      alert("Please fill in Task Name and Schedule Time.");
      return;
    }
    try {
      await fetch("http://localhost:8000/api/admin/scraper/schedules", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newTask)
      });
      setNewTask({ name: '', datetime: '', targetRecords: 500, source: 'Hatla2ee' });
      setActiveTab('manager');
    } catch (e) {
      console.error(e);
    }
  };

  const renderCreateTab = () => (
    <div className="content-grid">
      <div className="panel">
        <h3>Create Automation Task</h3>
        
        <div style={{ marginBottom: '1.5rem' }}>
          <label style={{ display: 'block', color: '#94a3b8', fontSize: '0.85rem', marginBottom: '0.5rem' }}>Task Name</label>
          <input type="text" className="query-editor" style={{ width: '100%', minHeight: 'auto', padding: '0.5rem' }} value={newTask.name} onChange={e => setNewTask({...newTask, name: e.target.value})} placeholder="e.g. Weekly Retraining" />
        </div>

        <div style={{ marginBottom: '1.5rem' }}>
          <label style={{ display: 'block', color: '#94a3b8', fontSize: '0.85rem', marginBottom: '0.5rem' }}>Category / Source</label>
          <select className="query-editor" style={{ width: '100%', minHeight: 'auto', padding: '0.5rem', background: '#0f172a', color: '#e2e8f0' }} value={newTask.source} onChange={e => setNewTask({...newTask, source: e.target.value})}>
            <option value="Hatla2ee">Scraper - Hatla2ee</option>
            <option value="ContactCars">Scraper - ContactCars</option>
          </select>
        </div>

        <div style={{ marginBottom: '1.5rem' }}>
          <label style={{ display: 'block', color: '#94a3b8', fontSize: '0.85rem', marginBottom: '0.5rem' }}>Schedule Time</label>
          <input type="text" className="query-editor" style={{ width: '100%', minHeight: 'auto', padding: '0.5rem', color: '#38bdf8' }} value={newTask.datetime} onChange={e => setNewTask({...newTask, datetime: e.target.value})} placeholder="YYYY-MM-DD HH:MM" />
          <div style={{ fontSize: '0.8rem', color: '#10b981', marginTop: '0.25rem' }}>Format: YYYY-MM-DD HH:MM (e.g. 2026-12-31 14:30)</div>
        </div>

        <div style={{ marginBottom: '1.5rem' }}>
          <label style={{ display: 'block', color: '#94a3b8', fontSize: '0.85rem', marginBottom: '0.5rem' }}>Target Records (If Scraper)</label>
          <input type="text" inputMode="numeric" pattern="[0-9]*" className="query-editor" style={{ width: '100%', minHeight: 'auto', padding: '0.5rem' }} value={newTask.targetRecords} onChange={e => setNewTask({...newTask, targetRecords: parseInt(e.target.value) || 0})} />
        </div>

        <button className="btn btn-primary" style={{ alignSelf: 'flex-start' }} onClick={handleCreateTask}>Save Automation</button>
      </div>

      <div className="panel">
        <h3>Task Dependencies</h3>
        <p style={{ fontSize: '0.85rem', color: '#94a3b8', marginBottom: '1rem' }}>Define the execution pipeline order.</p>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', background: '#0f172a', padding: '1.5rem', borderRadius: '0.5rem', border: '1px solid #334155' }}>
          <div className="dep-box" style={{ borderColor: '#64748b' }}>Weekly Scrape</div>
          <div className="dep-arrow">↓</div>
          <div className="dep-box" style={{ borderColor: '#64748b' }}>Data Cleaning</div>
          <div className="dep-arrow">↓</div>
          <div className="dep-box" style={{ borderColor: '#64748b' }}>Generate Features</div>
          <div className="dep-arrow">↓</div>
          <div className="dep-box" style={{ borderColor: '#38bdf8', boxShadow: '0 0 10px rgba(56,189,248,0.2)' }}>Weekly Retraining (Current)</div>
          <div className="dep-arrow">↓</div>
          <div className="dep-box" style={{ borderColor: '#10b981' }}>Deploy Best Model</div>
        </div>
      </div>
    </div>
  );

  const renderHistoryTab = () => {
    const failedSchedules = schedules.filter(s => s.status === 'Failed' || s.status === 'Missed');
    const successfulSchedules = schedules.filter(s => s.status === 'Completed');

    return (
      <div className="content-grid">
        <div className="panel" style={{ gridColumn: '1 / -1' }}>
          <h3>Execution Logs (Training & System)</h3>
          
          <div className="log-box" style={{ minHeight: '200px' }}>
            {trainingStatus.logs && trainingStatus.logs.length > 0 ? (
              trainingStatus.logs.map((log, idx) => (
                <div key={idx} className="log-line">
                  <span className="log-time">{new Date().toLocaleTimeString('en-US', { hour12: false })}</span> 
                  {log.includes('Error') || log.includes('Failed') ? (
                    <span className="log-error">[ERROR]</span>
                  ) : log.includes('Success') || log.includes('Completed') ? (
                    <span className="log-success">[SUCCESS]</span>
                  ) : (
                    <span style={{color: '#94a3b8'}}>[INFO]</span>
                  )} {log}
                </div>
              ))
            ) : (
              <div style={{ color: '#64748b', fontStyle: 'italic', padding: '1rem' }}>No execution logs available yet. Start a task to see logs.</div>
            )}
          </div>
        </div>

        <div className="panel">
          <h3>Failed Tasks Tracker</h3>
          <table className="tc-table">
            <thead>
              <tr>
                <th>Task Name</th>
                <th>Error Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {failedSchedules.length > 0 ? (
                failedSchedules.map(s => (
                  <tr key={s.id}>
                    <td style={{ color: '#fff' }}>{s.name}</td>
                    <td style={{ color: '#ef4444', fontSize: '0.85rem' }}>{s.status}</td>
                    <td>
                      <button className="btn btn-secondary" style={{ padding: '0.2rem 0.5rem', fontSize: '0.75rem' }} onClick={async () => {
                        await fetch(`http://localhost:8000/api/admin/scraper/schedules/${s.id}/run`, { method: "POST" });
                      }}>Retry</button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="3" style={{ textAlign: 'center', color: '#10b981', padding: '1.5rem' }}>All tasks are running smoothly!</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="panel">
          <h3>Statistics (Today)</h3>
          <div className="grid-2col">
            <div style={{ textAlign: 'center', background: '#0f172a', padding: '1rem', borderRadius: '0.5rem', border: '1px solid #334155' }}>
              <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#10b981' }}>{successfulSchedules.length}</div>
              <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>Successful Tasks</div>
            </div>
            <div style={{ textAlign: 'center', background: '#0f172a', padding: '1rem', borderRadius: '0.5rem', border: '1px solid #334155' }}>
              <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#ef4444' }}>{failedSchedules.length}</div>
              <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>Failed Tasks</div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="tasks-center">
      <header className="tc-header">
        <h1>Tasks Center</h1>
        <p>Automation, Cron Jobs, and Background Task Orchestration</p>
      </header>

      {/* Top KPIs */}
      <div className="kpi-grid" style={{ marginBottom: '1.5rem' }}>
        <div className="kpi-card info">
          <h3>Active Tasks</h3>
          <div className="value">{schedules.length + (trainingStatus.status === 'training' ? 1 : 0)}</div>
        </div>
        <div className="kpi-card warning">
          <h3>Scheduled</h3>
          <div className="value">{schedules.filter(s => s.status === 'Waiting').length}</div>
        </div>
        <div className="kpi-card" style={{ borderLeft: '4px solid #38bdf8' }}>
          <h3>Running Now</h3>
          <div className="value">{schedules.filter(s => s.status === 'Running').length + (trainingStatus.status === 'training' ? 1 : 0)}</div>
        </div>
        <div className="kpi-card success">
          <h3>Success Rate</h3>
          <div className="value">100%</div>
        </div>
      </div>

      <div className="tc-tabs">
        <button className={`tab-btn ${activeTab === 'queue' ? 'active' : ''}`} onClick={() => setActiveTab('queue')}>Queue & Running</button>
        <button className={`tab-btn ${activeTab === 'manager' ? 'active' : ''}`} onClick={() => setActiveTab('manager')}>Tasks Manager</button>
        <button className={`tab-btn ${activeTab === 'create' ? 'active' : ''}`} onClick={() => setActiveTab('create')}>Create Automation</button>
        <button className={`tab-btn ${activeTab === 'history' ? 'active' : ''}`} onClick={() => setActiveTab('history')}>History & Logs</button>
      </div>

      <div style={{ flex: 1 }}>
        {activeTab === 'queue' && renderQueueTab()}
        {activeTab === 'manager' && renderManagerTab()}
        {activeTab === 'create' && renderCreateTab()}
        {activeTab === 'history' && renderHistoryTab()}
      </div>
    </div>
  );
}

export default TasksCenter;
