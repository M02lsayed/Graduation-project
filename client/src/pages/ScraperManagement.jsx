import React, { useState, useEffect, useRef } from "react";
import SchedulerTab from "./SchedulerTab";
import "./ScraperManagement.css";
import "./AdminOverview.css";

function ScraperManagement() {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [status, setStatus] = useState({ isRunning: false, logs: "" });
  
  // Config state
  const [targetRecords, setTargetRecords] = useState(500);
  const [delay, setDelay] = useState(2);
  const [workers, setWorkers] = useState(4);
  const [retries, setRetries] = useState(3);
  const [timeout, setTimeoutVal] = useState(10);
  const [source, setSource] = useState("Hatla2ee");
  
  // Advanced settings state
  const [userAgent, setUserAgent] = useState("Chrome 138");
  const [rotateUserAgents, setRotateUserAgents] = useState(true);
  const [useProxy, setUseProxy] = useState(false);
  const [proxyUrl, setProxyUrl] = useState("");
  
  // Missed schedule state
  const [missedSchedule, setMissedSchedule] = useState(null);

  const logsEndRef = useRef(null);

  const checkStatus = async () => {
    try {
      const res = await fetch("http://localhost:8000/api/admin/scraper/status");
      const data = await res.json();
      setStatus(data);
    } catch (e) {
      console.error(e);
    }
  };

  const checkMissedSchedules = async () => {
    try {
      const res = await fetch("http://localhost:8000/api/admin/scraper/schedules");
      const data = await res.json();
      const missed = data.find(s => s.status === 'Missed');
      if (missed && !missedSchedule) {
        setMissedSchedule(missed);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const loadConfig = async () => {
    try {
      const res = await fetch("http://localhost:8000/api/admin/scraper/config");
      const data = await res.json();
      if (data.targetRecords) setTargetRecords(data.targetRecords);
      if (data.delay) setDelay(data.delay);
      if (data.workers) setWorkers(data.workers);
      if (data.retries) setRetries(data.retries);
      if (data.timeout) setTimeoutVal(data.timeout);
      if (data.source) setSource(data.source);
      if (data.userAgent) setUserAgent(data.userAgent);
      if (data.rotateUserAgents !== undefined) setRotateUserAgents(data.rotateUserAgents);
      if (data.useProxy !== undefined) setUseProxy(data.useProxy);
      if (data.proxyUrl) setProxyUrl(data.proxyUrl);
    } catch (e) {
      console.error("Failed to load config", e);
    }
  };

  useEffect(() => {
    loadConfig();
    checkStatus();
    checkMissedSchedules();
    const interval = setInterval(() => {
      checkStatus();
      checkMissedSchedules();
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (logsEndRef.current && activeTab === 'developer') {
      logsEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [status.logs, activeTab]);

  const handleStart = async () => {
    try {
      await fetch("http://localhost:8000/api/admin/scraper/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetRecords, delay, source, workers, retries, timeout, userAgent, rotateUserAgents, useProxy, proxyUrl })
      });
      checkStatus();
      setActiveTab("developer");
    } catch (e) {
      console.error("Failed to start scraper", e);
    }
  };

  const handleCommand = async (cmd) => {
    try {
      await fetch("http://localhost:8000/api/admin/scraper/command", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ command: cmd })
      });
      checkStatus();
    } catch (e) {
      console.error(`Failed to send ${cmd} command`, e);
    }
  };

  const handleSaveConfig = async () => {
    try {
      await fetch("http://localhost:8000/api/admin/scraper/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetRecords, delay, source, workers, retries, timeout, userAgent, rotateUserAgents, useProxy, proxyUrl })
      });
      alert("Configuration saved successfully!");
    } catch (e) {
      console.error("Failed to save config", e);
      alert("Failed to save configuration.");
    }
  };

  const handleMissedScheduleAction = async (action) => {
    if (!missedSchedule) return;
    
    try {
      if (action === 'run') {
        await fetch(`http://localhost:8000/api/admin/scraper/schedules/${missedSchedule.id}/run`, { method: "POST" });
        setActiveTab('developer');
      } else {
        await fetch(`http://localhost:8000/api/admin/scraper/schedules/${missedSchedule.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: "Dismissed" })
        });
      }
      setMissedSchedule(null);
    } catch (e) {
      console.error("Failed to handle missed schedule", e);
    }
  };

  const renderDashboardTab = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      <div className="kpi-grid">
        <div className="kpi-card info">
          <h3>Status</h3>
          <div className="value" style={{ color: status.isRunning ? '#10b981' : '#94a3b8' }}>
            {status.isRunning ? '🟢 Running' : '⚫ Idle'}
          </div>
        </div>
        <div className="kpi-card">
          <h3>Sources Active</h3>
          <div className="value">1</div>
        </div>
        <div className="kpi-card warning">
          <h3>Pages Scraped</h3>
          <div className="value">{status.state?.last_page || 0}</div>
        </div>
        <div className="kpi-card success">
          <h3>Records Added</h3>
          <div className="value">{status.state?.total_scraped || 0}</div>
        </div>
      </div>

      <div className="grid-2col">
        <div className="panel">
          <h3>Current Session Progress</h3>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
            <span>Records {status.state?.total_scraped || 0} / {status.state?.targetRecords || targetRecords}</span>
            <span>{Math.min(100, Math.round(((status.state?.total_scraped || 0) / (status.state?.targetRecords || targetRecords || 1)) * 100))}%</span>
          </div>
          <div className="progress-container">
            <div className="progress-fill" style={{ width: `${Math.min(100, Math.round(((status.state?.total_scraped || 0) / (status.state?.targetRecords || targetRecords || 1)) * 100))}%` }}></div>
          </div>
          
          <div style={{ marginTop: '2rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #334155', paddingBottom: '0.5rem' }}>
              <span style={{ color: '#cbd5e1' }}>Current Source</span>
              <strong style={{ color: '#fff' }}>{source}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #334155', paddingBottom: '0.5rem' }}>
              <span style={{ color: '#cbd5e1' }}>Cars Scraped (This Session)</span>
              <strong style={{ color: '#fff' }}>{status.state?.total_scraped || 0}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #334155', paddingBottom: '0.5rem' }}>
              <span style={{ color: '#cbd5e1' }}>Current Page</span>
              <strong style={{ color: '#fff' }}>{status.state?.last_page || 0}</strong>
            </div>
          </div>
        </div>

        <div className="panel">
          <h3>Sources Overview</h3>
          <table className="table-simple">
            <thead>
              <tr>
                <th>Source</th>
                <th>Status</th>
                <th>Last Run</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Hatla2ee</td>
                <td style={{ color: '#10b981' }}>Supported</td>
                <td>700 Pages (2 days ago)</td>
              </tr>
              <tr>
                <td>ContactCars</td>
                <td style={{ color: '#ef4444' }}>Planned</td>
                <td>-</td>
              </tr>
              <tr>
                <td>OLX</td>
                <td style={{ color: '#ef4444' }}>Planned</td>
                <td>-</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  const renderConfigTab = () => (
    <div className="grid-2col">
      <div className="panel">
        <h3>General Configuration</h3>
        <div className="config-item">
          <label>Source Platform</label>
          <select className="config-input" value={source} onChange={e => setSource(e.target.value)}>
            <option value="Hatla2ee">Hatla2ee</option>
            <option value="ContactCars">ContactCars</option>
            <option value="OLX">OLX</option>
          </select>
        </div>
        <div className="config-item">
          <label>Target Records</label>
          <input type="number" className="config-input" value={targetRecords} onChange={e => setTargetRecords(e.target.value)} />
        </div>
        <div className="config-item">
          <label>Delay Between Requests (Seconds)</label>
          <input type="number" className="config-input" value={delay} onChange={e => setDelay(e.target.value)} />
        </div>
        <div className="config-item">
          <label>Workers (Concurrency)</label>
          <input type="number" className="config-input" value={workers} onChange={e => setWorkers(e.target.value)} />
        </div>
        <div className="config-item">
          <label>Timeout (Seconds)</label>
          <input type="number" className="config-input" value={timeout} onChange={e => setTimeoutVal(e.target.value)} />
        </div>
        <div className="config-item">
          <label>Retry Attempts</label>
          <input type="number" className="config-input" value={retries} onChange={e => setRetries(e.target.value)} />
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
        <div className="panel">
          <h3>Advanced Settings</h3>
          <div className="config-item">
            <label>User-Agent</label>
            <input type="text" className="config-input" value={userAgent} onChange={e => setUserAgent(e.target.value)} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
            <input type="checkbox" id="rotate-ua" checked={rotateUserAgents} onChange={e => setRotateUserAgents(e.target.checked)} />
            <label htmlFor="rotate-ua">Rotate User Agents</label>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: useProxy ? '1rem' : '0' }}>
            <input type="checkbox" id="use-proxy" checked={useProxy} onChange={e => setUseProxy(e.target.checked)} />
            <label htmlFor="use-proxy">Enable Proxy Server</label>
          </div>
          {useProxy && (
            <div className="config-item">
              <label>Proxy URL (e.g. http://user:pass@ip:port)</label>
              <input type="text" className="config-input" value={proxyUrl} onChange={e => setProxyUrl(e.target.value)} />
            </div>
          )}
          
          <div style={{ display: 'flex', justifyContent: 'center', marginTop: '2rem', paddingTop: '1rem', borderTop: '1px solid #334155' }}>
            <button className="btn btn-primary" onClick={handleSaveConfig} style={{ padding: '0.75rem 2rem', fontSize: '1rem' }}>
              💾 Save Configuration
            </button>
          </div>
        </div>

      </div>
    </div>
  );

  const isPaused = status.command === 'pause';

  const renderDeveloperTab = () => (
    <div className="panel" style={{ display: 'flex', flexDirection: 'column', minHeight: '600px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h3 style={{ margin: 0, border: 'none' }}>Live Scraper Logs</h3>
        <span style={{ fontSize: '0.85rem', color: status.isRunning ? (isPaused ? '#f59e0b' : '#10b981') : '#94a3b8' }}>
          {status.isRunning ? (isPaused ? 'Paused' : 'Active Connection') : 'Offline'}
        </span>
      </div>
      <div className="logs-terminal" style={{ flex: 1, maxHeight: 'none' }}>
        {status.logs || "Waiting for output..."}
        <div ref={logsEndRef} />
      </div>
      <div className="controls-bar" style={{ marginTop: '1rem' }}>
        <button className="btn-icon btn-play" onClick={handleStart} disabled={status.isRunning}>
          ▶ Start
        </button>
        <button className="btn-icon btn-pause" disabled={!status.isRunning} onClick={() => handleCommand(isPaused ? 'run' : 'pause')}>
          {isPaused ? '▶ Resume' : '⏸ Pause'}
        </button>
        <button className="btn-icon btn-stop" disabled={!status.isRunning} onClick={() => handleCommand('stop')}>
          ⏹ Stop
        </button>
      </div>
    </div>
  );

  const renderSchedulerTab = () => (
    <SchedulerTab setActiveTab={setActiveTab} />
  );

  return (
    <div className="scraper-management">
      <header className="scraper-header">
        <h1>Scraper Management</h1>
        <p>Mission Control for Data Acquisition</p>
      </header>

      <div className="scraper-tabs">
        <button className={`tab-btn ${activeTab === 'dashboard' ? 'active' : ''}`} onClick={() => setActiveTab('dashboard')}>Dashboard</button>
        <button className={`tab-btn ${activeTab === 'config' ? 'active' : ''}`} onClick={() => setActiveTab('config')}>Configuration</button>
        <button className={`tab-btn ${activeTab === 'developer' ? 'active' : ''}`} onClick={() => setActiveTab('developer')}>Developer & Logs</button>
        <button className={`tab-btn ${activeTab === 'scheduler' ? 'active' : ''}`} onClick={() => setActiveTab('scheduler')}>Scheduler & Queue</button>
      </div>

      <div style={{ flex: 1 }}>
        {activeTab === 'dashboard' && renderDashboardTab()}
        {activeTab === 'config' && renderConfigTab()}
        {activeTab === 'developer' && renderDeveloperTab()}
        {activeTab === 'scheduler' && renderSchedulerTab()}
      </div>

      {missedSchedule && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999 }}>
          <div className="panel" style={{ width: '500px', padding: '2rem', border: '2px solid #f59e0b', boxShadow: '0 0 20px rgba(245, 158, 11, 0.2)' }}>
            <h2 style={{ color: '#f59e0b', marginTop: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              ⚠️ Scheduled Task Reminder
            </h2>
            <p style={{ fontSize: '1.1rem', lineHeight: '1.6' }}>
              You missed a scheduled scraper task:
            </p>
            <div style={{ background: '#0f172a', padding: '1rem', borderRadius: '0.5rem', margin: '1rem 0' }}>
              <strong>Task:</strong> {missedSchedule.name} <br/>
              <strong>Source:</strong> {missedSchedule.source} <br/>
              <strong>Target:</strong> {missedSchedule.targetRecords} cars <br/>
              <strong>Scheduled For:</strong> {new Date(missedSchedule.datetime).toLocaleString('en-US')}
            </div>
            <p>Do you want to start this task now?</p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '2rem' }}>
              <button className="btn btn-secondary" onClick={() => handleMissedScheduleAction('skip')}>⏭ Skip / Dismiss</button>
              <button className="btn btn-primary" onClick={() => handleMissedScheduleAction('run')} style={{ background: '#f59e0b', borderColor: '#f59e0b', color: '#000' }}>▶ Start Now</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ScraperManagement;
