import React, { useState, useEffect } from 'react';
import './SnapshotsTab.css';

function SnapshotsTab() {
  const [snapshots, setSnapshots] = useState([]);
  const [activeSnapId, setActiveSnapId] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchSnapshots = async () => {
    try {
      const res = await fetch("http://localhost:8000/api/admin/dataset/snapshots");
      const data = await res.json();
      setSnapshots(data);
      if (data.length > 0 && !activeSnapId) {
        setActiveSnapId(data[0].id);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSnapshots();
  }, []);

  const handleCreateSnapshot = async () => {
    try {
      const res = await fetch("http://localhost:8000/api/admin/dataset/save", { method: 'POST' });
      const json = await res.json();
      if(json.status === 'success') {
        alert("Snapshot created successfully!");
        fetchSnapshots();
        if (json.snapshot) setActiveSnapId(json.snapshot.id);
      } else {
        alert("Error creating snapshot");
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleRestore = async () => {
    if (!window.confirm("Are you sure you want to restore this snapshot? This will overwrite your current dataset!")) return;
    try {
      const res = await fetch(`http://localhost:8000/api/admin/dataset/snapshots/restore/${activeSnapId}`, { method: 'POST' });
      const json = await res.json();
      if(json.status === 'success') {
        alert("Snapshot restored successfully!");
        window.location.reload(); // Quick way to reset all states
      } else {
        alert("Error restoring snapshot");
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleDownload = () => {
    window.location.href = `http://localhost:8000/api/admin/dataset/snapshots/download/${activeSnapId}`;
  };

  const activeSnap = snapshots.find(s => s.id === activeSnapId);
  const isLatest = snapshots.length > 0 && activeSnapId === snapshots[0].id;
  const isOldest = snapshots.length > 0 && activeSnapId === snapshots[snapshots.length - 1].id;

  if (loading) return <div style={{padding: '2rem'}}>Loading snapshots...</div>;
  if (!snapshots.length) return (
    <div className="snap-container">
      <div className="snap-main" style={{display: 'flex', justifyContent: 'center', alignItems: 'center', flexDirection: 'column'}}>
        <h3 style={{color: '#94a3b8'}}>No snapshots found.</h3>
        <button className="btn btn-primary" onClick={handleCreateSnapshot} style={{marginTop: '1rem'}}>+ Create Initial Snapshot</button>
      </div>
    </div>
  );

  return (
    <div className="snap-container">
      <div className="snap-main">
        <div className="snap-toolbar">
          <h3 style={{ margin: 0, fontSize: '1.1rem' }}>Dataset Snapshots</h3>
          <button className="btn btn-primary" onClick={handleCreateSnapshot} style={{ height: '32px', fontSize: '0.8rem', padding: '0 0.75rem' }}>+ Create Snapshot</button>
        </div>
        
        <div className="snap-timeline">
          {snapshots.map(snap => (
            <div 
              key={snap.id} 
              className={`snap-item ${snap.id === activeSnapId ? 'active' : ''}`}
              onClick={() => setActiveSnapId(snap.id)}
            >
              <div className="snap-dot"></div>
              <div className="snap-content">
                <div className="snap-header">
                  <div className="snap-title">
                    {snap.name}
                    {snap.tag && <span className="snap-tag">{snap.tag}</span>}
                  </div>
                  <div className="snap-date">{snap.date}</div>
                </div>
                <div className="snap-desc">{snap.desc}</div>
                <div className="snap-stats">
                  <div className="snap-stat">
                    <strong>Rows:</strong> {snap.rows ? snap.rows.toLocaleString() : 0}
                  </div>
                  <div className="snap-stat">
                    <strong>Cols:</strong> {snap.cols}
                  </div>
                  <div className="snap-stat">
                    <strong>Health:</strong> {snap.health}%
                  </div>
                  <div className="snap-stat">
                    <strong>By:</strong> {snap.user}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {activeSnap && (
        <div className="snap-sidebar">
          <div>
            <h4 style={{ margin: '0 0 1rem 0', color: '#cbd5e1' }}>Snapshot Details</h4>
            <h3 style={{ margin: '0 0 0.5rem 0', color: '#f8fafc' }}>{activeSnap.name}</h3>
            <p style={{ margin: '0 0 1.5rem 0', fontSize: '0.85rem', color: '#94a3b8' }}>Created on {activeSnap.date} by {activeSnap.user}</p>
            
            <h4 style={{ margin: '0 0 0.75rem 0', color: '#cbd5e1', fontSize: '0.9rem' }}>Changes since previous version</h4>
            <div className="snap-diff">
              <div className="snap-diff-row">
                <span className="snap-diff-label">Rows Added</span>
                <span className="snap-diff-val positive">{activeSnap.diff?.rows_added || '-'}</span>
              </div>
              <div className="snap-diff-row">
                <span className="snap-diff-label">Rows Deleted</span>
                <span className="snap-diff-val negative">{activeSnap.diff?.rows_deleted || '-'}</span>
              </div>
              <div className="snap-diff-row">
                <span className="snap-diff-label">Columns Added</span>
                <span className="snap-diff-val neutral">{activeSnap.diff?.cols_added || '-'}</span>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: 'auto' }}>
            <button className="btn btn-primary" onClick={handleRestore} disabled={isLatest}>Restore to this Version</button>
            <button className="btn btn-secondary" onClick={handleDownload}>Download as CSV</button>
          </div>
        </div>
      )}
    </div>
  );
}

export default SnapshotsTab;
