import React, { useState, useEffect } from 'react';
import './SchedulerTab.css';

function SchedulerTab({ setActiveTab }) {
  const [activeInnerTab, setActiveInnerTab] = useState('schedules');
  const [schedules, setSchedules] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [newSchedule, setNewSchedule] = useState({ name: '', source: 'Hatla2ee', targetRecords: 500, datetime: '' });

  const fetchSchedules = async () => {
    try {
      const res = await fetch("http://localhost:8000/api/admin/scraper/schedules");
      const data = await res.json();
      setSchedules(data);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchSchedules();
    const interval = setInterval(fetchSchedules, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleSaveSchedule = async () => {
    try {
      await fetch("http://localhost:8000/api/admin/scraper/schedules", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newSchedule)
      });
      setShowModal(false);
      setNewSchedule({ name: '', source: 'Hatla2ee', targetRecords: 500, datetime: '' });
      fetchSchedules();
    } catch (e) {
      console.error("Failed to save schedule", e);
    }
  };

  const handleRun = async (id) => {
    await fetch(`http://localhost:8000/api/admin/scraper/schedules/${id}/run`, { method: "POST" });
    fetchSchedules();
    if (setActiveTab) {
      setActiveTab('developer');
    }
  };

  const handleDelete = async (id) => {
    await fetch(`http://localhost:8000/api/admin/scraper/schedules/${id}`, { method: "DELETE" });
    fetchSchedules();
  };

  const getBadgeClass = (status) => {
    switch(status) {
      case 'Running': return 'badge badge-running';
      case 'Waiting': return 'badge badge-waiting';
      case 'Completed': return 'badge badge-completed';
      case 'Missed': return 'badge badge-failed';
      default: return 'badge';
    }
  };

  const formatTime = (isoString) => {
    if (!isoString) return "-";
    return new Date(isoString).toLocaleString('en-US');
  };

  return (
    <div className="sched-container">
      <div className="sched-kpi-grid" style={{ marginBottom: '2rem' }}>
        <div className="sched-kpi-card">
          <span className="sched-kpi-title">Total Scheduled Jobs</span>
          <span className="sched-kpi-value">{schedules.length}</span>
        </div>
        <div className="sched-kpi-card">
          <span className="sched-kpi-title" style={{ color: '#38bdf8' }}>Running Jobs</span>
          <span className="sched-kpi-value">{schedules.filter(s => s.status === 'Running').length}</span>
        </div>
        <div className="sched-kpi-card">
          <span className="sched-kpi-title" style={{ color: '#a78bfa' }}>Waiting Jobs</span>
          <span className="sched-kpi-value">{schedules.filter(s => s.status === 'Waiting').length}</span>
        </div>
        <div className="sched-kpi-card">
          <span className="sched-kpi-title" style={{ color: '#ef4444' }}>Missed (Failed)</span>
          <span className="sched-kpi-value">{schedules.filter(s => s.status === 'Missed').length}</span>
        </div>
        <div className="sched-kpi-card">
          <span className="sched-kpi-title" style={{ color: '#10b981' }}>Completed</span>
          <span className="sched-kpi-value">{schedules.filter(s => s.status === 'Completed').length}</span>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '1rem', borderBottom: '1px solid #334155', paddingBottom: '0.5rem', marginBottom: '1.5rem' }}>
        <button 
          style={{ background: 'none', border: 'none', color: activeInnerTab === 'schedules' ? '#f8fafc' : '#94a3b8', fontWeight: activeInnerTab === 'schedules' ? 'bold' : 'normal', cursor: 'pointer', fontSize: '1rem' }}
          onClick={() => setActiveInnerTab('schedules')}
        >
          Scheduled Tasks
        </button>
        <button 
          style={{ background: 'none', border: 'none', color: activeInnerTab === 'queue' ? '#f8fafc' : '#94a3b8', fontWeight: activeInnerTab === 'queue' ? 'bold' : 'normal', cursor: 'pointer', fontSize: '1rem' }}
          onClick={() => setActiveInnerTab('queue')}
        >
          Queue & Monitor
        </button>
      </div>

      {activeInnerTab === 'schedules' && (
        <>
          <div className="sched-section-header">
            <h3>Scheduled Tasks</h3>
            <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Create New Schedule</button>
          </div>
          
          <div className="sched-table-wrapper">
            <table className="sched-table">
          <thead>
            <tr>
              <th>Task Name</th>
              <th>Source</th>
              <th>Target Records</th>
              <th>Scheduled Time</th>
              <th>Status</th>
              <th>Last Run</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {schedules.filter(s => ['Waiting', 'Running', 'Missed'].includes(s.status)).map(job => (
              <tr key={job.id}>
                <td style={{ fontWeight: 600 }}>{job.name}</td>
                <td>{job.source}</td>
                <td>{job.targetRecords}</td>
                <td>{formatTime(job.datetime)}</td>
                <td><span className={getBadgeClass(job.status)}>{job.status}</span></td>
                <td>{formatTime(job.lastRun)}</td>
                <td>
                  <button className="btn btn-secondary" onClick={() => handleRun(job.id)} style={{ padding: '0.2rem 0.5rem', fontSize: '0.75rem', marginRight: '0.5rem' }}>Run Now</button>
                  <button className="btn btn-danger" onClick={() => handleDelete(job.id)} style={{ padding: '0.2rem 0.5rem', fontSize: '0.75rem' }}>Delete</button>
                </td>
              </tr>
            ))}
            {schedules.filter(s => ['Waiting', 'Running', 'Missed'].includes(s.status)).length === 0 && (
              <tr>
                <td colSpan="7" style={{ textAlign: 'center', padding: '2rem' }}>No scheduled or running tasks.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      </>
      )}

      {activeInnerTab === 'queue' && (
        <div className="sched-section">
          <div className="sched-section-header">
            <h3>Queue Manager</h3>
          </div>
          <div className="sched-table-wrapper" style={{ padding: '1rem' }}>
            {schedules.filter(s => ['Running', 'Completed', 'Failed'].includes(s.status)).map((q) => (
              <div key={q.id} style={{ background: '#0f172a', border: '1px solid #334155', borderRadius: '0.5rem', padding: '1rem', marginBottom: '1rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center' }}>
                    <span className="queue-drag-handle" style={{ marginRight: '0.5rem', cursor: 'grab', color: '#64748b' }}>☰</span>
                    <strong style={{ color: '#f8fafc', marginRight: '1rem' }}>{q.name}</strong>
                    <span className={getBadgeClass(q.status)}>{q.status}</span>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    {q.status === 'Running' && <button className="btn btn-danger" style={{ padding: '0.2rem 0.5rem', fontSize: '0.75rem' }} onClick={() => handleDelete(q.id)}>Stop & Cancel</button>}
                  </div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', color: '#94a3b8', marginBottom: '0.5rem' }}>
                  <span>Source: {q.source}</span>
                  <span>Target: {q.targetRecords}</span>
                  <span>Scheduled: {formatTime(q.datetime)}</span>
                </div>
                {q.status === 'Running' && (
                  <>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: '#38bdf8' }}>
                      <span>Progress</span>
                      <span>Active</span>
                    </div>
                    <div className="sched-progress-bar-container" style={{ background: '#1e293b', height: '6px', borderRadius: '3px', marginTop: '4px', overflow: 'hidden' }}>
                      <div className="sched-progress-bar" style={{ width: `100%`, background: '#38bdf8', height: '100%', animation: 'pulse 2s infinite' }}></div>
                    </div>
                  </>
                )}
              </div>
            ))}
            {schedules.filter(s => ['Running', 'Completed', 'Failed'].includes(s.status)).length === 0 && (
              <div style={{ textAlign: 'center', padding: '2rem', color: '#94a3b8' }}>
                No active or finished jobs in queue history.
              </div>
            )}
          </div>
        </div>
      )}

      {showModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div className="panel" style={{ width: '400px', padding: '2rem' }}>
            <h3 style={{ marginTop: 0 }}>Create New Schedule</h3>
            
            <div className="config-item">
              <label>Task Name</label>
              <input type="text" className="config-input" value={newSchedule.name} onChange={e => setNewSchedule({...newSchedule, name: e.target.value})} placeholder="e.g. Daily Sync" />
            </div>
            
            <div className="config-item">
              <label>Source Platform</label>
              <select className="config-input" value={newSchedule.source} onChange={e => setNewSchedule({...newSchedule, source: e.target.value})}>
                <option value="Hatla2ee">Hatla2ee</option>
                <option value="ContactCars">ContactCars</option>
              </select>
            </div>
            
            <div className="config-item">
              <label>Target Records</label>
              <input type="number" className="config-input" value={newSchedule.targetRecords} onChange={e => setNewSchedule({...newSchedule, targetRecords: parseInt(e.target.value)})} />
            </div>
            
            <div className="config-item">
              <label>Date & Time</label>
              <input type="datetime-local" className="config-input" value={newSchedule.datetime} onChange={e => setNewSchedule({...newSchedule, datetime: e.target.value})} />
            </div>
            
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '2rem' }}>
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSaveSchedule}>💾 Save Schedule</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default SchedulerTab;
