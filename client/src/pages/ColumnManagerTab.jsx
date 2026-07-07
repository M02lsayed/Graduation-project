import React, { useState, useEffect } from 'react';
import './ColumnManagerTab.css';

function ColumnManagerTab() {
  const [columns, setColumns] = useState([]);
  const [activeColId, setActiveColId] = useState(null);

  const fetchColumns = async () => {
    try {
      const res = await fetch("http://localhost:8000/api/admin/dataset/columns");
      const data = await res.json();
      setColumns(data);
      if (data.length > 0 && (!activeColId || !data.find(c => c.id === activeColId))) {
        setActiveColId(data[0].id);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchColumns();
  }, []);

  const activeCol = columns.find(c => c.id === activeColId);

  const handleAddColumn = async () => {
    const name = window.prompt("Enter new column name:");
    if (!name) return;
    const type = window.prompt("Enter data type (String, Integer, Float, Boolean, Date):", "String");
    if (!type) return;
    
    try {
      await fetch("http://localhost:8000/api/admin/dataset/columns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, type })
      });
      fetchColumns();
    } catch (e) {
      console.error(e);
      alert("Failed to add column");
    }
  };

  const handleRename = async (col) => {
    const newName = window.prompt("Enter new name for column:", col.name);
    if (!newName || newName === col.name) return;
    try {
      await fetch(`http://localhost:8000/api/admin/dataset/columns/${col.name}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newName, type: col.type, nullable: col.nullable, unique: col.unique, visible: col.visible })
      });
      fetchColumns();
    } catch (e) {
      console.error(e);
    }
  };

  const handleDelete = async (colName) => {
    if (!window.confirm(`Are you sure you want to delete the column '${colName}'?`)) return;
    try {
      await fetch(`http://localhost:8000/api/admin/dataset/columns/${colName}`, { method: "DELETE" });
      fetchColumns();
    } catch (e) {
      console.error(e);
    }
  };

  const handleTypeChange = async (col, newType) => {
    try {
      await fetch(`http://localhost:8000/api/admin/dataset/columns/${col.name}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: col.name, type: newType, nullable: col.nullable, unique: col.unique, visible: col.visible })
      });
      fetchColumns();
    } catch (e) {
      console.error(e);
    }
  };

  const handleToggle = async (col, field) => {
    const updated = { ...col, [field]: !col[field] };
    try {
      await fetch(`http://localhost:8000/api/admin/dataset/columns/${col.name}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: updated.name, type: updated.type, nullable: updated.nullable, unique: updated.unique, visible: updated.visible })
      });
      fetchColumns();
    } catch (e) {
      console.error(e);
    }
  };

  const handleAddConstraint = async () => {
    if (!activeCol) return;
    const rule = window.prompt(`Enter a validation rule (e.g., \`${activeCol.name}\` > 0):`);
    if (!rule) return;
    try {
      await fetch(`http://localhost:8000/api/admin/dataset/columns/${activeCol.name}/constraints`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ constraint: rule })
      });
      fetchColumns();
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteConstraint = async (index) => {
    if (!activeCol) return;
    if (!window.confirm("Delete this constraint?")) return;
    try {
      await fetch(`http://localhost:8000/api/admin/dataset/columns/${activeCol.name}/constraints/${index}`, {
        method: "DELETE"
      });
      fetchColumns();
    } catch (e) {
      console.error(e);
    }
  };

  const handleReorder = async (index, direction) => {
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === columns.length - 1) return;
    
    const newCols = [...columns];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    
    // Swap
    [newCols[index], newCols[targetIndex]] = [newCols[targetIndex], newCols[index]];
    
    // Optimistically update UI
    setColumns(newCols);
    
    // Send to backend
    try {
      await fetch("http://localhost:8000/api/admin/dataset/columns/reorder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ columns: newCols.map(c => c.name) })
      });
    } catch (e) {
      console.error(e);
      fetchColumns(); // Revert on failure
    }
  };

  return (
    <div className="cm-container">
      <div className="cm-main">
        <div className="cm-toolbar">
          <h3 style={{ margin: 0, fontSize: '1.1rem' }}>Dataset Columns</h3>
          <button className="btn btn-primary" onClick={handleAddColumn} style={{ height: '32px', fontSize: '0.8rem', padding: '0 0.75rem' }}>+ Add New Column</button>
        </div>
        <div className="cm-table-wrapper">
          <table className="cm-table">
            <thead>
              <tr>
                <th>Column Name</th>
                <th>Data Type</th>
                <th>Nullable</th>
                <th>Unique</th>
                <th>Visible</th>
                <th style={{ textAlign: 'center' }}>Order</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {columns.map((col, index) => (
                <tr key={col.id} className={col.id === activeColId ? 'active' : ''} onClick={() => setActiveColId(col.id)}>
                  <td style={{ fontWeight: 600 }}>{col.name}</td>
                  <td>
                    <select className="cm-select" value={col.type} onChange={(e) => handleTypeChange(col, e.target.value)} onClick={e => e.stopPropagation()}>
                      <option value="String">String</option>
                      <option value="Integer">Integer</option>
                      <option value="Float">Float</option>
                      <option value="Boolean">Boolean</option>
                      <option value="Date">Date</option>
                      <option value="Category">Category</option>
                    </select>
                  </td>
                  <td>
                    <label className="toggle-switch" onClick={e => e.stopPropagation()}>
                      <input type="checkbox" checked={col.nullable} onChange={() => handleToggle(col, 'nullable')} />
                      <span className="toggle-slider"></span>
                    </label>
                  </td>
                  <td>
                    <label className="toggle-switch" onClick={e => e.stopPropagation()}>
                      <input type="checkbox" checked={col.unique} onChange={() => handleToggle(col, 'unique')} />
                      <span className="toggle-slider"></span>
                    </label>
                  </td>
                  <td>
                    <label className="toggle-switch" onClick={e => e.stopPropagation()}>
                      <input type="checkbox" checked={col.visible} onChange={() => handleToggle(col, 'visible')} />
                      <span className="toggle-slider"></span>
                    </label>
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <button className="btn btn-secondary" disabled={index === 0} style={{ padding: '0.1rem 0.3rem', fontSize: '0.75rem', height: 'auto', marginRight: '0.2rem' }} onClick={(e) => { e.stopPropagation(); handleReorder(index, 'up'); }}>▲</button>
                    <button className="btn btn-secondary" disabled={index === columns.length - 1} style={{ padding: '0.1rem 0.3rem', fontSize: '0.75rem', height: 'auto' }} onClick={(e) => { e.stopPropagation(); handleReorder(index, 'down'); }}>▼</button>
                  </td>
                  <td>
                    <button className="btn btn-secondary" style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem', height: 'auto', marginRight: '0.5rem' }} onClick={(e) => { e.stopPropagation(); handleRename(col); }}>Rename</button>
                    <button className="btn btn-danger" style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem', height: 'auto' }} onClick={(e) => { e.stopPropagation(); handleDelete(col.name); }}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="cm-sidebar">
        {activeCol ? (
          <>
            <div>
              <h3 style={{ margin: '0 0 0.5rem 0' }}>{activeCol.name} Details</h3>
              <p style={{ margin: 0, fontSize: '0.85rem', color: '#94a3b8' }}>Type: {activeCol.type}</p>
            </div>
            
            <div>
              <h4 style={{ margin: '0 0 0.75rem 0', color: '#cbd5e1' }}>Constraints</h4>
              {activeCol.constraints.length > 0 ? (
                <div className="cm-constraints">
                  {activeCol.constraints.map((c, i) => (
                    <span key={i} className="cm-constraint-badge" onClick={() => handleDeleteConstraint(i)} title="Click to delete" style={{ cursor: 'pointer' }}>
                      {c} &times;
                    </span>
                  ))}
                </div>
              ) : (
                <div style={{ fontSize: '0.85rem', color: '#64748b' }}>No constraints defined.</div>
              )}
              <button className="btn btn-secondary" onClick={handleAddConstraint} style={{ width: '100%', marginTop: '1rem', height: '32px', fontSize: '0.8rem' }}>+ Add Constraint</button>
            </div>

            <div>
              <h4 style={{ margin: '0 0 0.75rem 0', color: '#cbd5e1' }}>Statistics</h4>
              <div className="cm-stat-box">
                <div className="cm-stat-row">
                  <span className="cm-stat-label">Min</span>
                  <span className="cm-stat-value">{activeCol.stats.min}</span>
                </div>
                <div className="cm-stat-row">
                  <span className="cm-stat-label">Max</span>
                  <span className="cm-stat-value">{activeCol.stats.max}</span>
                </div>
                <div className="cm-stat-row">
                  <span className="cm-stat-label">Mean</span>
                  <span className="cm-stat-value">{activeCol.stats.mean}</span>
                </div>
                <div className="cm-stat-row">
                  <span className="cm-stat-label">Missing %</span>
                  <span className="cm-stat-value" style={{ color: activeCol.stats.missing === '0%' ? '#10b981' : '#f59e0b' }}>{activeCol.stats.missing}</span>
                </div>
                <div className="cm-stat-row">
                  <span className="cm-stat-label">Unique Values</span>
                  <span className="cm-stat-value">{activeCol.stats.unique.toLocaleString()}</span>
                </div>
              </div>
            </div>
          </>
        ) : (
          <div style={{ color: '#94a3b8', textAlign: 'center', marginTop: '3rem' }}>Select a column to view details.</div>
        )}
      </div>
    </div>
  );
}

export default ColumnManagerTab;
