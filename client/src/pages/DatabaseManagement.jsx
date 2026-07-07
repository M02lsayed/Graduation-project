// Force HMR
import React, { useState, useEffect } from "react";
import InteractiveERDiagram from "../components/InteractiveERDiagram";
import "./DatabaseManagement.css";
import "./AdminOverview.css";

function DatabaseManagement() {
  const [activeTab, setActiveTab] = useState("tables");
  const [query, setQuery] = useState("SELECT brand, AVG(price) as avg_price\nFROM cars\nGROUP BY brand\nORDER BY avg_price DESC\nLIMIT 10;");
  const [schemaData, setSchemaData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedTable, setSelectedTable] = useState(null);
  const [queryResults, setQueryResults] = useState([]);
  const [queryColumns, setQueryColumns] = useState([]);
  const [queryRuntime, setQueryRuntime] = useState(0);
  const [queryError, setQueryError] = useState(null);
  const [isQuerying, setIsQuerying] = useState(false);
  const [performanceData, setPerformanceData] = useState(null);
  const [backupsData, setBackupsData] = useState([]);
  const [alertsData, setAlertsData] = useState([]);
  const [isBackingUp, setIsBackingUp] = useState(false);
  const [maintenanceMsg, setMaintenanceMsg] = useState("");

  const fetchAlerts = async () => {
    try {
      const res = await fetch("http://localhost:8000/api/admin/database/alerts");
      const data = await res.json();
      setAlertsData(data.alerts || []);
    } catch (err) {
      console.error("Failed to fetch alerts:", err);
    }
  };

  const fetchBackups = async () => {
    try {
      const res = await fetch("http://localhost:8000/api/admin/database/backups");
      const data = await res.json();
      setBackupsData(data.backups || []);
    } catch (err) {
      console.error("Failed to fetch backups:", err);
    }
  };

  useEffect(() => {
    fetchBackups();
    fetchAlerts();
    Promise.all([
      fetch("http://localhost:8000/api/admin/database/schema").then(res => res.json()),
      fetch("http://localhost:8000/api/admin/database/performance").then(res => res.json())
    ]).then(([schema, perf]) => {
      setSchemaData(schema);
      if (schema && schema.tables && schema.tables.length > 0) {
        const carsTable = schema.tables.find(t => t.name === 'cars') || schema.tables[0];
        setSelectedTable(carsTable);
      }
      setPerformanceData(perf);
      setLoading(false);
    }).catch(err => {
      console.error("Failed to fetch data:", err);
      setLoading(false);
    });
  }, []);

  const handleRunQuery = async () => {
    setIsQuerying(true);
    setQueryError(null);
    try {
      const res = await fetch("http://localhost:8000/api/admin/database/query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to execute query");
      }
      setQueryColumns(data.columns || []);
      setQueryResults(data.rows || []);
      setQueryRuntime(data.runtimeMs || 0);
    } catch (err) {
      setQueryError(err.message);
      setQueryColumns([]);
      setQueryResults([]);
    } finally {
      setIsQuerying(false);
    }
  };

  const handleCreateBackup = async () => {
    setIsBackingUp(true);
    try {
      await fetch("http://localhost:8000/api/admin/database/backup", { method: "POST" });
      await fetchBackups();
      await fetchAlerts();
    } catch (err) {
      console.error("Backup failed", err);
    } finally {
      setIsBackingUp(false);
    }
  };

  const handleMaintenance = async (action) => {
    try {
      const res = await fetch("http://localhost:8000/api/admin/database/maintenance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action })
      });
      const data = await res.json();
      setMaintenanceMsg(data.message || data.error);
      setTimeout(() => setMaintenanceMsg(""), 5000);
      await fetchAlerts();
    } catch (err) {
      console.error("Maintenance failed", err);
    }
  };

  const renderTablesTab = () => (
    <div className="content-grid" style={{ gridTemplateColumns: 'minmax(0, 3fr) minmax(380px, 1.15fr)', gap: '24px', maxWidth: '1600px', margin: '0 auto' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        <div className="panel" style={{ padding: '1rem', maxHeight: '320px', display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', flexShrink: 0 }}>
            <h3 style={{ margin: 0, fontSize: '1rem' }}>Tables Manager</h3>
          </div>
          <div className="db-table-container" style={{ overflowY: 'auto', flex: 1, marginBottom: '1rem' }}>
            <table className="db-table" style={{ fontSize: '0.7rem', marginBottom: 0 }}>
              <thead style={{ position: 'sticky', top: 0, background: '#0f172a', zIndex: 1 }}>
                <tr><th>Table Name</th><th>Rows</th><th>Size</th><th style={{ textAlign: 'center', width: '260px' }}>Actions</th></tr>
              </thead>
              <tbody>
                {schemaData?.tables?.map((table) => (
                  <tr key={table.name} 
                      style={{ background: selectedTable?.name === table.name ? 'rgba(56, 189, 248, 0.1)' : 'transparent', cursor: 'pointer' }}
                      onClick={() => setSelectedTable(table)}>
                    <td style={{ fontWeight: selectedTable?.name === table.name ? 'bold' : 'normal', color: selectedTable?.name === table.name ? '#38bdf8' : '#cbd5e1' }}>{table.name}</td>
                    <td>{table.rows.toLocaleString()}</td>
                    <td>{table.size}</td>
                    <td>
                      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '12px' }}>
                        <button className="action-btn">Export</button>
                        <button className="action-btn">Analyze</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          
          <div style={{ flexShrink: 0, maxHeight: '48px' }}>
            <h4 style={{ margin: '0 0 0.25rem', fontSize: '0.75rem', color: '#e2e8f0', borderBottom: '1px solid #1e293b', paddingBottom: '0.15rem' }}>Table Statistics ({selectedTable?.name || '...'})</h4>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '0.5rem', fontSize: '0.65rem' }}>
              <div style={{ background: '#0f172a', padding: '0.15rem 0.25rem', borderRadius: '0.25rem', textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}><span style={{ color: '#94a3b8' }}>Live Rows</span> <strong style={{ color: '#10b981' }}>{selectedTable?.rows.toLocaleString() || 0}</strong></div>
              <div style={{ background: '#0f172a', padding: '0.15rem 0.25rem', borderRadius: '0.25rem', textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}><span style={{ color: '#94a3b8' }}>Dead Rows</span> <strong style={{ color: '#ef4444' }}>0</strong></div>
              <div style={{ background: '#0f172a', padding: '0.15rem 0.25rem', borderRadius: '0.25rem', textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}><span style={{ color: '#94a3b8' }}>Bloat %</span> <strong style={{ color: '#f59e0b' }}>0.0%</strong></div>
              <div style={{ background: '#0f172a', padding: '0.15rem 0.25rem', borderRadius: '0.25rem', textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}><span style={{ color: '#94a3b8' }}>Last Analyze</span> <strong style={{ color: '#38bdf8' }}>08:00 AM</strong></div>
              <div style={{ background: '#0f172a', padding: '0.15rem 0.25rem', borderRadius: '0.25rem', textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}><span style={{ color: '#94a3b8' }}>Last Vacuum</span> <strong style={{ color: '#38bdf8' }}>Yesterday</strong></div>
              <div style={{ background: '#0f172a', padding: '0.15rem 0.25rem', borderRadius: '0.25rem', textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}><span style={{ color: '#94a3b8' }}>Auto-vacuum</span> <strong style={{ color: '#10b981' }}>ON</strong></div>
            </div>
          </div>
        </div>

        <div style={{ flex: 1, minHeight: '750px' }}>
          {loading ? (
            <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8' }}>Loading schema...</div>
          ) : (
            <InteractiveERDiagram dynamicSchema={schemaData} />
          )}
        </div>
      </div>

      <div className="panel" style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem', maxHeight: 'calc(100vh - 200px)', overflowY: 'auto' }}>
        <h3 style={{ margin: 0, fontSize: '1rem' }}>Schema Explorer ({selectedTable?.name || '...'})</h3>
        
        <div style={{ display: 'grid', gap: '1rem' }}>
          {/* Columns Section */}
          <div>
            <h4 style={{ color: '#38bdf8', fontSize: '0.8rem', margin: '0 0 0.25rem', borderBottom: '1px solid #1e293b', paddingBottom: '0.25rem' }}>Columns</h4>
            <div style={{ display: 'grid', gap: '0.25rem', fontSize: '0.75rem' }}>
              {selectedTable?.columns.map(col => (
                <div key={col.name} style={{ display: 'flex', justifyContent: 'space-between', background: '#0f172a', padding: '0.25rem 0.5rem', borderRadius: '0.25rem' }}>
                  <span><strong style={{ color: '#fff' }}>{col.name}</strong> <span style={{ color: '#64748b' }}>{col.type}</span></span>
                  <div style={{ display: 'flex', gap: '4px' }}>
                    {col.pk && <span className="schema-badge pk" style={{ fontSize: '0.6rem', padding: '0.1rem 0.3rem' }}>PK</span>}
                    {col.fk && <span className="schema-badge fk" style={{ fontSize: '0.6rem', padding: '0.1rem 0.3rem' }}>FK</span>}
                    {col.unique && !col.pk && <span className="schema-badge" style={{ fontSize: '0.6rem', padding: '0.1rem 0.3rem', background: '#8b5cf6' }}>UNIQUE</span>}
                    {col.indexed && !col.pk && !col.unique && <span className="schema-badge" style={{ fontSize: '0.6rem', padding: '0.1rem 0.3rem', background: '#c2410c' }}>INDEX</span>}
                  </div>
                </div>
              ))}
              {!selectedTable?.columns.length && <div style={{ color: '#64748b', fontSize: '0.7rem' }}>No columns found.</div>}
            </div>
          </div>

          {/* Relationships Section */}
          <div>
            <h4 style={{ color: '#38bdf8', fontSize: '0.8rem', margin: '0 0 0.25rem', borderBottom: '1px solid #1e293b', paddingBottom: '0.25rem' }}>Relationships</h4>
            <div style={{ fontSize: '0.7rem', color: '#cbd5e1', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              {selectedTable?.columns.filter(c => c.fk).map(col => (
                <div key={`rel-${col.name}`} style={{ background: '#0f172a', padding: '0.4rem', borderRadius: '0.25rem', display: 'flex', justifyContent: 'space-between' }}>
                  <span><strong style={{ color: '#e2e8f0' }}>{selectedTable.name}.{col.name}</strong> → <span style={{ color: '#94a3b8' }}>{col.target_table}.{col.target_column}</span></span>
                  <span style={{ color: '#10b981', fontWeight: 'bold' }}>Many-to-One</span>
                </div>
              ))}
              {!selectedTable?.columns.filter(c => c.fk).length && <div style={{ color: '#64748b', fontSize: '0.7rem' }}>No relationships found.</div>}
            </div>
          </div>

          {/* Constraints Section */}
          <div>
            <h4 style={{ color: '#38bdf8', fontSize: '0.8rem', margin: '0 0 0.25rem', borderBottom: '1px solid #1e293b', paddingBottom: '0.25rem' }}>Unique Constraints & Defaults</h4>
            <div style={{ fontSize: '0.7rem', color: '#cbd5e1', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              {selectedTable?.columns.filter(c => c.unique && !c.pk).map(col => (
                <div key={`uq-${col.name}`} style={{ background: '#0f172a', padding: '0.4rem', borderRadius: '0.25rem' }}><strong style={{ color: '#8b5cf6' }}>UQ_{selectedTable.name}_{col.name}:</strong> UNIQUE ({col.name})</div>
              ))}
              {selectedTable?.columns.filter(c => c.default !== null).map(col => (
                <div key={`def-${col.name}`} style={{ background: '#0f172a', padding: '0.4rem', borderRadius: '0.25rem' }}><strong style={{ color: '#64748b' }}>DEF_{col.name}:</strong> DEFAULT {String(col.default)}</div>
              ))}
              {!selectedTable?.columns.filter(c => (c.unique && !c.pk) || c.default !== null).length && <div style={{ color: '#64748b', fontSize: '0.7rem' }}>No constraints found.</div>}
            </div>
          </div>

          {/* Database Objects Section */}
          <div>
            <h4 style={{ color: '#38bdf8', fontSize: '0.8rem', margin: '0 0 0.25rem', borderBottom: '1px solid #1e293b', paddingBottom: '0.25rem' }}>Database Objects & Properties</h4>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.4rem', fontSize: '0.7rem' }}>
              <div style={{ background: '#0f172a', padding: '0.3rem 0.5rem', borderRadius: '0.25rem' }}>Triggers: <strong style={{ color: '#e2e8f0' }}>update_timestamp</strong></div>
              <div style={{ background: '#0f172a', padding: '0.3rem 0.5rem', borderRadius: '0.25rem' }}>Views: <strong style={{ color: '#e2e8f0' }}>active_cars_view</strong></div>
              <div style={{ background: '#0f172a', padding: '0.3rem 0.5rem', borderRadius: '0.25rem' }}>Stored Procs: <span style={{ color: '#94a3b8' }}>None</span></div>
              <div style={{ background: '#0f172a', padding: '0.3rem 0.5rem', borderRadius: '0.25rem' }}>Functions: <strong style={{ color: '#e2e8f0' }}>calc_depreciation()</strong></div>
              <div style={{ background: '#0f172a', padding: '0.3rem 0.5rem', borderRadius: '0.25rem', gridColumn: '1 / -1' }}>Partitioning: <strong style={{ color: '#10b981' }}>By Range (year)</strong></div>
            </div>
          </div>

          {/* Indexes */}
          <div>
            <h4 style={{ color: '#38bdf8', fontSize: '0.8rem', margin: '0 0 0.25rem', borderBottom: '1px solid #1e293b', paddingBottom: '0.25rem' }}>Indexes</h4>
            <table style={{ width: '100%', fontSize: '0.7rem', color: '#cbd5e1', textAlign: 'left', background: '#0f172a', borderRadius: '0.25rem' }}>
              <thead>
                <tr style={{ color: '#94a3b8' }}><th style={{ padding: '0.2rem 0.4rem' }}>Name</th><th style={{ padding: '0.2rem 0.4rem' }}>Columns</th></tr>
              </thead>
              <tbody>
                <tr><td style={{ padding: '0.2rem 0.4rem' }}>cars_pkey (PK)</td><td style={{ padding: '0.2rem 0.4rem' }}>(id)</td></tr>
                <tr><td style={{ padding: '0.2rem 0.4rem' }}>idx_cars_brand (BTREE)</td><td style={{ padding: '0.2rem 0.4rem' }}>(brand_id)</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );

  const renderQueryTab = () => (
    <div className="content-grid" style={{ gridTemplateColumns: '2fr 1fr' }}>
      <div className="panel" style={{ display: 'flex', flexDirection: 'column' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <h3 style={{ margin: 0, border: 'none', padding: 0 }}>SQL Editor</h3>
            <span style={{ fontSize: '0.65rem', background: '#1e293b', color: '#10b981', padding: '0.1rem 0.4rem', borderRadius: '1rem', border: '1px solid #334155' }}>✨ Autocomplete Active</span>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', width: '50%' }}>
            <button className="btn btn-secondary" style={{ flex: 1, padding: '0.35rem 0.5rem', fontSize: '0.8rem' }}>Save Query</button>
            <button className="btn btn-secondary" style={{ flex: 1, padding: '0.35rem 0.5rem', fontSize: '0.8rem', color: '#f59e0b', borderColor: 'rgba(245, 158, 11, 0.5)' }}>Explain Plan</button>
            <button className="btn btn-primary" style={{ flex: 1, padding: '0.35rem 0.5rem', fontSize: '0.8rem' }} onClick={handleRunQuery} disabled={isQuerying}>
              {isQuerying ? "Running..." : "▶ Run Query"}
            </button>
          </div>
        </div>
        
        <textarea 
          className="query-editor" 
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          spellCheck="false"
          style={{ minHeight: '120px' }}
        />

        <div style={{ marginTop: '1.5rem', flex: 1 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <h4 style={{ color: '#e2e8f0', margin: 0 }}>Results</h4>
              <span style={{ fontSize: '0.75rem', color: '#94a3b8', background: '#0f172a', padding: '0.2rem 0.5rem', borderRadius: '0.25rem', border: '1px solid #1e293b' }}>
                Runtime: <strong style={{ color: '#10b981' }}>{queryRuntime}ms</strong> | Rows: <strong>{queryResults.length}</strong>
              </span>
            </div>
            <div style={{ display: 'flex', gap: '0.25rem', width: '50%' }}>
              <button className="btn btn-secondary" style={{ flex: 1, fontSize: '0.7rem', padding: '0.2rem 0.4rem' }}>CSV</button>
              <button className="btn btn-secondary" style={{ flex: 1, fontSize: '0.7rem', padding: '0.2rem 0.4rem' }}>Excel</button>
              <button className="btn btn-secondary" style={{ flex: 1, fontSize: '0.7rem', padding: '0.2rem 0.4rem' }}>JSON</button>
            </div>
          </div>
          <div className="db-table-container">
            {queryError ? (
              <div style={{ padding: '1rem', color: '#ef4444', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.2)', borderRadius: '0.5rem', fontFamily: 'monospace' }}>
                Error: {queryError}
              </div>
            ) : (
              <table className="db-table" style={{ fontSize: '0.8rem' }}>
                <thead>
                  <tr>
                    {queryColumns.map(col => <th key={col}>{col}</th>)}
                    {!queryColumns.length && <th>No data</th>}
                  </tr>
                </thead>
                <tbody>
                  {queryResults.map((row, idx) => (
                    <tr key={idx}>
                      {queryColumns.map(col => <td key={`${idx}-${col}`}>{row[col] !== null ? String(row[col]) : 'NULL'}</td>)}
                    </tr>
                  ))}
                  {!queryResults.length && (
                    <tr><td colSpan={Math.max(queryColumns.length, 1)} style={{ textAlign: 'center', color: '#94a3b8' }}>Run a query to see results</td></tr>
                  )}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        <div className="panel">
          <h3 style={{ marginBottom: '1rem' }}>Saved Queries</h3>
          <div className="flex-row" style={{ padding: '0.5rem', background: '#0f172a', borderRadius: '0.25rem', marginBottom: '0.25rem' }}>
            <span style={{ color: '#38bdf8', cursor: 'pointer', fontSize: '0.8rem' }}>Get Latest Predictions</span>
          </div>
          <div className="flex-row" style={{ padding: '0.5rem', background: '#0f172a', borderRadius: '0.25rem', marginBottom: '0.25rem' }}>
            <span style={{ color: '#38bdf8', cursor: 'pointer', fontSize: '0.8rem' }}>Find Duplicate VINs</span>
          </div>
          <div className="flex-row" style={{ padding: '0.5rem', background: '#0f172a', borderRadius: '0.25rem', marginBottom: '0.25rem' }}>
            <span style={{ color: '#38bdf8', cursor: 'pointer', fontSize: '0.8rem' }}>Monthly Price Averages</span>
          </div>
        </div>

        <div className="panel" style={{ flex: 1, overflowY: 'auto' }}>
          <h3 style={{ marginBottom: '1rem' }}>Query History</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <div style={{ background: '#0f172a', padding: '0.5rem', borderRadius: '0.25rem', borderLeft: '3px solid #10b981' }}>
              <div style={{ fontSize: '0.7rem', color: '#94a3b8', marginBottom: '0.25rem' }}>10:42 AM - Success (34ms)</div>
              <div style={{ fontSize: '0.75rem', color: '#cbd5e1', fontFamily: 'monospace', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>SELECT brand, AVG(price)...</div>
            </div>
            <div style={{ background: '#0f172a', padding: '0.5rem', borderRadius: '0.25rem', borderLeft: '3px solid #ef4444' }}>
              <div style={{ fontSize: '0.7rem', color: '#94a3b8', marginBottom: '0.25rem' }}>10:35 AM - Failed</div>
              <div style={{ fontSize: '0.75rem', color: '#cbd5e1', fontFamily: 'monospace', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>SELECT * FRM predictions</div>
            </div>
            <div style={{ background: '#0f172a', padding: '0.5rem', borderRadius: '0.25rem', borderLeft: '3px solid #10b981' }}>
              <div style={{ fontSize: '0.7rem', color: '#94a3b8', marginBottom: '0.25rem' }}>10:15 AM - Success (120ms)</div>
              <div style={{ fontSize: '0.75rem', color: '#cbd5e1', fontFamily: 'monospace', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>EXPLAIN ANALYZE SELECT...</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderPerformanceTab = () => (
    <div className="content-grid" style={{ gridTemplateColumns: '1.5fr 1fr' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        <div className="grid-2col" style={{ gridTemplateColumns: '1fr 1fr' }}>
          <div className="panel">
            <h3>Server Metrics</h3>
            <div className="flex-row"><span>Disk I/O</span><strong style={{ color: '#f59e0b' }}>{performanceData?.metrics?.disk_io_read || '0 MB/s'}</strong></div>
            <div className="flex-row"><span>Transactions/sec</span><strong style={{ color: '#38bdf8' }}>{performanceData?.metrics?.tps || '0'} TPS</strong></div>
            <div className="flex-row"><span>Cache Hit Ratio</span><strong style={{ color: '#10b981' }}>{performanceData?.metrics?.cache_hit || '0%'}</strong></div>
            <div className="flex-row"><span>Average Query Time</span><strong>{performanceData?.metrics?.avg_query || '0 ms'}</strong></div>
          </div>
          <div className="panel">
            <h3>Concurrency</h3>
            <div className="flex-row"><span>Active Locks</span><strong style={{ color: '#f59e0b' }}>{performanceData?.concurrency?.active_locks || '0'}</strong></div>
            <div className="flex-row"><span>Deadlocks (1h)</span><strong style={{ color: '#10b981' }}>{performanceData?.concurrency?.deadlocks || '0'}</strong></div>
            <div className="flex-row"><span>Active Connections</span><strong>{performanceData?.concurrency?.active_connections || '0'} / 100</strong></div>
            <div className="flex-row"><span>Replication Lag</span><strong style={{ color: '#10b981' }}>{performanceData?.concurrency?.replication_lag || '0 sec'}</strong></div>
          </div>
        </div>

        <div className="panel">
          <h3>Slow Queries Log</h3>
          <div style={{ background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.3)', padding: '1rem', borderRadius: '0.5rem', marginBottom: '0.75rem' }}>
            <div style={{ color: '#ef4444', fontFamily: 'monospace', fontSize: '0.75rem', marginBottom: '0.5rem' }}>
              SELECT * FROM predictions JOIN cars ON cars.id = predictions.car_id WHERE cars.brand_id = 5 ORDER BY predictions.created_at DESC;
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem', fontSize: '0.75rem', marginBottom: '0.5rem' }}>
              <div><span style={{ color: '#94a3b8' }}>Exec Time:</span> <strong style={{ color: '#f8fafc' }}>2.4 sec</strong></div>
              <div><span style={{ color: '#94a3b8' }}>Calls/hr:</span> <strong style={{ color: '#f8fafc' }}>450</strong></div>
              <div><span style={{ color: '#94a3b8' }}>Rows Read:</span> <strong style={{ color: '#f8fafc' }}>1.2M</strong></div>
            </div>
          </div>
        </div>
      </div>

      <div className="panel">
        <h3>Index Manager</h3>
        <p style={{ fontSize: '0.75rem', color: '#94a3b8', marginBottom: '1rem' }}>Manage database indexes to speed up queries.</p>
        
        <div style={{ overflowX: 'auto' }}>
          <table className="db-table" style={{ fontSize: '0.7rem' }}>
            <thead>
              <tr>
                <th>Type</th>
                <th>Name / Table</th>
                <th>Size</th>
                <th>Usage</th>
                <th>Scans</th>
              </tr>
            </thead>
            <tbody>
              {performanceData?.indexes?.map((idx, i) => (
                <tr key={i}>
                  <td><span style={{ background: '#1e293b', padding: '0.1rem 0.3rem', borderRadius: '0.2rem' }}>{idx.type}</span></td>
                  <td><strong style={{ color: '#38bdf8' }}>{idx.name}</strong><br/><span style={{ color: '#64748b' }}>{idx.table}</span></td>
                  <td>{idx.size}</td>
                  <td><div style={{ width: '100%', background: '#1e293b', height: '6px', borderRadius: '3px' }}><div style={{ width: `${idx.usage_pct}%`, background: idx.usage_pct > 80 ? '#10b981' : (idx.usage_pct > 30 ? '#f59e0b' : '#ef4444'), height: '100%' }}></div></div></td>
                  <td>{idx.scans}</td>
                </tr>
              ))}
              {(!performanceData?.indexes || performanceData.indexes.length === 0) && (
                <tr><td colSpan="5" style={{ textAlign: 'center', color: '#64748b' }}>No indexes found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <button className="btn btn-primary" style={{ marginTop: '1rem', width: '100%', fontSize: '0.8rem' }}>+ Create New Index</button>
      </div>
    </div>
  );

  const renderBackupTab = () => (
    <div className="content-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        <div className="panel">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h3 style={{ margin: 0 }}>Backup & Restore</h3>
            <div style={{ width: '50%', display: 'flex', justifyContent: 'flex-end' }}>
              <button className="btn btn-primary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.75rem', width: '100%' }} onClick={handleCreateBackup} disabled={isBackingUp}>
                {isBackingUp ? "Backing up..." : "Create Full Backup"}
              </button>
            </div>
          </div>
          
          <div style={{ background: '#0f172a', padding: '1rem', borderRadius: '0.5rem', border: '1px solid #334155', marginBottom: '1rem' }}>
            <div style={{ color: '#94a3b8', fontSize: '0.75rem', marginBottom: '0.25rem' }}>Latest Backup</div>
            <div style={{ fontSize: '1.25rem', fontWeight: 'bold', color: '#10b981' }}>
              {backupsData.length > 0 ? `${backupsData[0].date} (${backupsData[0].size})` : "No backups yet"}
            </div>
          </div>

          <h4 style={{ color: '#e2e8f0', marginBottom: '0.75rem', fontSize: '0.85rem' }}>Backup Policy</h4>
          <div className="grid-2col" style={{ gap: '0.5rem', marginBottom: '1.5rem', fontSize: '0.8rem' }}>
            <div style={{ background: 'rgba(56, 189, 248, 0.1)', padding: '0.5rem', borderRadius: '0.25rem' }}>
              <span style={{ color: '#94a3b8', display: 'block', fontSize: '0.7rem' }}>Retention Period</span>
              <strong style={{ color: '#38bdf8' }}>30 Days</strong>
            </div>
            <div style={{ background: 'rgba(56, 189, 248, 0.1)', padding: '0.5rem', borderRadius: '0.25rem' }}>
              <span style={{ color: '#94a3b8', display: 'block', fontSize: '0.7rem' }}>Compression</span>
              <strong style={{ color: '#38bdf8' }}>ZSTD (Level 3)</strong>
            </div>
            <div style={{ background: 'rgba(16, 185, 129, 0.1)', padding: '0.5rem', borderRadius: '0.25rem' }}>
              <span style={{ color: '#94a3b8', display: 'block', fontSize: '0.7rem' }}>Encryption</span>
              <strong style={{ color: '#10b981' }}>AES-256 Enabled</strong>
            </div>
            <div style={{ background: 'rgba(16, 185, 129, 0.1)', padding: '0.5rem', borderRadius: '0.25rem' }}>
              <span style={{ color: '#94a3b8', display: 'block', fontSize: '0.7rem' }}>Cloud Storage</span>
              <strong style={{ color: '#10b981' }}>AWS S3 (us-east-1)</strong>
            </div>
          </div>

          <h4 style={{ color: '#e2e8f0', marginBottom: '0.5rem', fontSize: '0.85rem' }}>Available Snapshots</h4>
          <div className="db-table-container">
            <table className="db-table" style={{ fontSize: '0.75rem' }}>
              <thead>
                <tr>
                  <th>File Name</th>
                  <th>Date</th>
                  <th>Size</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {backupsData.map((b, i) => (
                  <tr key={i}>
                    <td>{b.filename}</td>
                    <td>{b.date}</td>
                    <td>{b.size}</td>
                    <td>
                      <div style={{ display: 'flex', justifyContent: 'center' }}>
                        <button className="btn btn-secondary" style={{ padding: '0.2rem', fontSize: '0.7rem', width: '50%' }}>Restore</button>
                      </div>
                    </td>
                  </tr>
                ))}
                {backupsData.length === 0 && (
                  <tr><td colSpan="4" style={{ textAlign: 'center', color: '#64748b' }}>No snapshots available.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        <div className="panel">
          <h3 style={{ marginBottom: '1rem' }}>Monitoring & Alerts</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {alertsData.length > 0 ? alertsData.map((alert, i) => (
              <div key={i} style={{ 
                padding: '0.75rem', 
                background: alert.type === 'WARNING' ? 'rgba(245, 158, 11, 0.1)' : 'rgba(56, 189, 248, 0.1)', 
                border: `1px solid ${alert.type === 'WARNING' ? 'rgba(245, 158, 11, 0.3)' : 'rgba(56, 189, 248, 0.3)'}`, 
                borderRadius: '0.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' 
              }}>
                <span style={{ 
                  background: alert.type === 'WARNING' ? '#f59e0b' : '#38bdf8', 
                  color: '#0f172a', padding: '0.1rem 0.3rem', borderRadius: '0.1rem', fontSize: '0.7rem', fontWeight: 'bold' 
                }}>{alert.type}</span>
                <span style={{ fontSize: '0.8rem', color: '#e2e8f0' }}>{alert.message}</span>
              </div>
            )) : (
              <div style={{ padding: '0.75rem', color: '#94a3b8', fontSize: '0.8rem', textAlign: 'center', fontStyle: 'italic' }}>
                No active alerts
              </div>
            )}
          </div>
        </div>

        <div className="panel">
          <h3 style={{ marginBottom: '1rem' }}>Storage Forecast</h3>
          <div style={{ marginBottom: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '0.5rem' }}>
              <span>Used Space (2.3 GB)</span>
              <span style={{ color: '#94a3b8' }}>Free (17.7 GB)</span>
            </div>
            <div style={{ background: '#0f172a', height: '12px', borderRadius: '6px', overflow: 'hidden' }}>
              <div style={{ width: '12%', height: '100%', background: '#38bdf8' }}></div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.75rem' }}>
              <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Table Growth: <strong style={{ color: '#f8fafc' }}>~210 MB/week</strong></div>
              <div style={{ fontSize: '0.75rem', color: '#f59e0b' }}>Forecast: <strong style={{ color: '#f8fafc' }}>18 Months remaining</strong></div>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', marginTop: '1.5rem' }}>
            <h3 style={{ margin: 0 }}>Maintenance Tasks</h3>
            {maintenanceMsg && <span style={{ color: '#10b981', fontSize: '0.75rem' }}>{maintenanceMsg}</span>}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(30, 41, 59, 0.5)', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid #334155' }}>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontSize: '0.85rem', color: '#e2e8f0', fontWeight: 'bold' }}>Run VACUUM</span>
                <span style={{ color: '#94a3b8', fontSize: '0.75rem' }}>Reclaims space</span>
              </div>
              <button className="btn btn-secondary" style={{ padding: '0.4rem', fontSize: '0.8rem', width: '50%' }} onClick={() => handleMaintenance('VACUUM')}>Execute</button>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(30, 41, 59, 0.5)', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid #334155' }}>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontSize: '0.85rem', color: '#e2e8f0', fontWeight: 'bold' }}>Run ANALYZE</span>
                <span style={{ color: '#94a3b8', fontSize: '0.75rem' }}>Updates planner stats</span>
              </div>
              <button className="btn btn-secondary" style={{ padding: '0.4rem', fontSize: '0.8rem', width: '50%' }} onClick={() => handleMaintenance('ANALYZE')}>Execute</button>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(30, 41, 59, 0.5)', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid #334155' }}>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontSize: '0.85rem', color: '#e2e8f0', fontWeight: 'bold' }}>Optimize Database</span>
                <span style={{ color: '#94a3b8', fontSize: '0.75rem' }}>Full maintenance</span>
              </div>
              <button className="btn btn-secondary" style={{ padding: '0.4rem', fontSize: '0.8rem', width: '50%' }} disabled>Execute</button>
            </div>

          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="db-management">
      <header className="db-header">
        <h1>Database Management</h1>
        <p>DBA Control Panel for Schema, Queries, and Performance</p>
      </header>

      {/* Top KPIs */}
      <div className="kpi-grid" style={{ marginBottom: '1.5rem' }}>
        <div className="kpi-card info">
          <h3>Database Status</h3>
          <div className="value" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ display: 'inline-block', width: '12px', height: '12px', background: '#10b981', borderRadius: '50%' }}></span>
            Online
          </div>
        </div>
        <div className="kpi-card">
          <h3>Engine</h3>
          <div className="value">PostgreSQL <span style={{ fontSize: '1rem', color: '#94a3b8' }}>15.3</span></div>
        </div>
        <div className="kpi-card warning">
          <h3>Total Size</h3>
          <div className="value">{performanceData?.db_size || '...'}</div>
        </div>
        <div className="kpi-card success">
          <h3>Health Score</h3>
          <div className="value">98%</div>
        </div>
      </div>

      <div className="db-tabs">
        <button className={`tab-btn ${activeTab === 'tables' ? 'active' : ''}`} onClick={() => setActiveTab('tables')}>Tables & Schema</button>
        <button className={`tab-btn ${activeTab === 'query' ? 'active' : ''}`} onClick={() => setActiveTab('query')}>Query Center</button>
        <button className={`tab-btn ${activeTab === 'performance' ? 'active' : ''}`} onClick={() => setActiveTab('performance')}>Performance</button>
        <button className={`tab-btn ${activeTab === 'backup' ? 'active' : ''}`} onClick={() => setActiveTab('backup')}>Backup & Maintenance</button>
      </div>

      <div style={{ flex: 1 }}>
        {activeTab === 'tables' && renderTablesTab()}
        {activeTab === 'query' && renderQueryTab()}
        {activeTab === 'performance' && renderPerformanceTab()}
        {activeTab === 'backup' && renderBackupTab()}
      </div>
    </div>
  );
}

export default DatabaseManagement;
