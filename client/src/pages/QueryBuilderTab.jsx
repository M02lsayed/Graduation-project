import React, { useState, useEffect, useCallback } from 'react';
import './QueryBuilderTab.css';

function QueryBuilderTab() {
  const [logic, setLogic] = useState('AND');
  const [rules, setRules] = useState([
    { id: 1, field: 'Brand', operator: '=', value: 'Mercedes' }
  ]);
  const [columns, setColumns] = useState([]);
  const [estimate, setEstimate] = useState(0);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [previewData, setPreviewData] = useState([]);

  useEffect(() => {
    fetch("http://localhost:8000/api/admin/dataset/columns")
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          setColumns(data.map(c => c.name || c.id));
        } else if (data && typeof data === 'object') {
          setColumns(Object.keys(data));
        }
      })
      .catch(e => console.error(e));
  }, []);

  const fetchEstimate = useCallback(async (currentLogic, currentRules) => {
    try {
      const res = await fetch("http://localhost:8000/api/admin/dataset/query/count", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ logic: currentLogic, rules: currentRules })
      });
      const data = await res.json();
      setEstimate(data.count || 0);
    } catch (e) {
      console.error(e);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchEstimate(logic, rules);
    }, 500);
    return () => clearTimeout(timer);
  }, [logic, rules, fetchEstimate]);

  const handleAddRule = () => {
    const newId = rules.length ? Math.max(...rules.map(r => r.id)) + 1 : 1;
    setRules([...rules, { id: newId, field: columns[0] || 'ID', operator: '=', value: '' }]);
  };

  const handleRemoveRule = (id) => {
    setRules(rules.filter(r => r.id !== id));
  };

  const handleUpdateRule = (id, field, value) => {
    setRules(rules.map(r => r.id === id ? { ...r, [field]: value } : r));
  };

  const generateSqlPreview = () => {
    if (!rules.length) return "SELECT *\nFROM cars";
    const parts = rules.map(r => `  ${r.field} ${r.operator === 'CONTAINS' ? 'LIKE' : r.operator} '${r.operator === 'CONTAINS' ? '%'+r.value+'%' : r.value}'`);
    return `SELECT *\nFROM cars\nWHERE\n${parts.join(`\n  ${logic} `)}`;
  };

  const generatePandasPreview = () => {
    if (!rules.length) return "df";
    const parts = rules.map(r => {
      if (r.operator === 'CONTAINS') return `df['${r.field}'].str.contains('${r.value}')`;
      let op = r.operator;
      if (op === '=') op = '==';
      const val = isNaN(r.value) || r.value === '' ? `"${r.value}"` : r.value;
      return `(df['${r.field}'] ${op} ${val})`;
    });
    const joiner = logic === 'AND' ? ' & ' : ' | ';
    return `df[\n  ${parts.join(`\n  ${joiner} `)}\n]`;
  };

  const handleRunQuery = async () => {
    try {
      const res = await fetch("http://localhost:8000/api/admin/dataset/query/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ logic, rules })
      });
      const data = await res.json();
      setPreviewData(data.data || []);
      setIsModalOpen(true);
    } catch (e) {
      console.error(e);
    }
  };

  const handleExport = async () => {
    try {
      const res = await fetch("http://localhost:8000/api/admin/dataset/query/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ logic, rules })
      });
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = "query_results.csv";
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (e) {
      console.error(e);
    }
  };

  const sqlPreview = generateSqlPreview();
  const pandasPreview = generatePandasPreview();

  return (
    <div className="qb-container">
      <div className="qb-main">
        <div className="qb-toolbar">
          <h3 style={{ margin: 0, fontSize: '1.1rem' }}>Visual Query Builder</h3>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button className="btn btn-secondary" style={{ height: '32px', fontSize: '0.8rem', padding: '0 0.75rem' }}>Load Query</button>
            <button className="btn btn-primary" style={{ height: '32px', fontSize: '0.8rem', padding: '0 0.75rem' }}>Save Query</button>
          </div>
        </div>
        <div className="qb-editor">
          <div className="qb-group">
            <div className="qb-group-header">
              <button className={`qb-logic-btn ${logic === 'AND' ? 'active' : ''}`} onClick={() => setLogic('AND')}>AND</button>
              <button className={`qb-logic-btn ${logic === 'OR' ? 'active' : ''}`} onClick={() => setLogic('OR')}>OR</button>
            </div>
            {rules.map((rule) => (
              <div key={rule.id} className="qb-rule">
                <select className="qb-select" value={rule.field} onChange={e => handleUpdateRule(rule.id, 'field', e.target.value)} title="اختر اسم العمود (مثلاً: Brand أو Price_EGP)">
                  {columns.map(c => <option key={c} value={c}>{c}</option>)}
                  {columns.length === 0 && <option value={rule.field}>{rule.field}</option>}
                </select>
                <select className="qb-select" value={rule.operator} onChange={e => handleUpdateRule(rule.id, 'operator', e.target.value)} title="اختر العملية (مثلاً: يساوي، أو أكبر من)">
                  <option value="=">Equal (=)</option>
                  <option value="!=">Not Equal (!=)</option>
                  <option value=">">Greater Than (&gt;)</option>
                  <option value="<">Less Than (&lt;)</option>
                  <option value=">=">Greater or Equal (&gt;=)</option>
                  <option value="<=">Less or Equal (&lt;=)</option>
                  <option value="CONTAINS">Contains (يحتوي على)</option>
                </select>
                <input type="text" className="qb-input" value={rule.value} onChange={e => handleUpdateRule(rule.id, 'value', e.target.value)} title="اكتب القيمة هنا (مثلاً: BMW أو 500000)" placeholder="القيمة..." />
                <button className="btn btn-danger" onClick={() => handleRemoveRule(rule.id)} style={{ padding: '0.4rem 0.6rem' }} title="حذف هذا الشرط">X</button>
              </div>
            ))}
            <div style={{ marginTop: '1rem', display: 'flex', gap: '0.5rem' }}>
              <button className="btn btn-secondary" onClick={handleAddRule} style={{ fontSize: '0.8rem', padding: '0.4rem 0.75rem' }}>+ Add Rule</button>
              <button className="btn btn-secondary" style={{ fontSize: '0.8rem', padding: '0.4rem 0.75rem', opacity: 0.5, cursor: 'not-allowed' }} title="Nested groups coming soon">+ Add Group</button>
            </div>
          </div>
        </div>
      </div>

      <div className="qb-sidebar">
        <div className="qb-preview-box">
          <div className="qb-preview-header">
            <span>SQL Preview</span>
            <span style={{ color: '#38bdf8' }}>Copy</span>
          </div>
          <pre className="qb-code sql">{sqlPreview}</pre>
        </div>

        <div className="qb-preview-box">
          <div className="qb-preview-header">
            <span>Pandas Expression</span>
            <span style={{ color: '#a78bfa' }}>Copy</span>
          </div>
          <pre className="qb-code pandas">{pandasPreview}</pre>
        </div>

        <div style={{ background: 'rgba(30, 41, 59, 0.3)', border: '1px solid #334155', borderRadius: '0.5rem', padding: '1rem' }}>
          <h4 style={{ margin: '0 0 1rem 0', color: '#cbd5e1' }}>Results Estimate</h4>
          <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#10b981', marginBottom: '0.5rem' }}>{estimate.toLocaleString()}</div>
          <div style={{ fontSize: '0.85rem', color: '#94a3b8', marginBottom: '1.5rem' }}>Matching rows found in dataset</div>
          <button className="btn btn-primary" onClick={handleRunQuery} style={{ width: '100%', marginBottom: '0.5rem' }}>Run Query & View Data</button>
          <button className="btn btn-secondary" onClick={handleExport} style={{ width: '100%' }}>Export Results (CSV)</button>
        </div>
      </div>

      {isModalOpen && (
        <div className="qb-modal-overlay">
          <div className="qb-modal">
            <div className="qb-modal-header">
              <h3 style={{ margin: 0 }}>Data Preview (Top 50 rows)</h3>
              <button className="btn btn-danger" onClick={() => setIsModalOpen(false)}>Close</button>
            </div>
            <div className="qb-modal-content">
              <table className="qb-table">
                <thead>
                  <tr>
                    {columns.map(c => <th key={c}>{c}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {previewData.map((row, idx) => (
                    <tr key={idx}>
                      {columns.map(c => {
                        let val = row[c];
                        if (val === null || val === undefined) val = "-";
                        if (typeof val === 'string' && val.startsWith('http')) return <td key={c}><a href={val} target="_blank" rel="noreferrer" style={{color: '#38bdf8'}}>Link</a></td>;
                        return <td key={c}>{val}</td>;
                      })}
                    </tr>
                  ))}
                  {previewData.length === 0 && <tr><td colSpan={Math.max(1, columns.length)} style={{textAlign: 'center', padding: '2rem', color: '#94a3b8'}}>No rows matched the query</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default QueryBuilderTab;
