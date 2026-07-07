import React, { useState, useRef, useEffect, useMemo } from 'react';

// Schema Definition
const SCHEMA = {
  tables: [
    { id: 'brands', name: 'brands', x: 50, y: 50, columns: [
      { name: 'id', type: 'integer', pk: true, indexed: true },
      { name: 'name', type: 'varchar', unique: true }
    ]},
    { id: 'models', name: 'models', x: 50, y: 250, columns: [
      { name: 'id', type: 'integer', pk: true, indexed: true },
      { name: 'brand_id', type: 'integer', fk: true },
      { name: 'name', type: 'varchar' }
    ]},
    { id: 'cars', name: 'cars', x: 350, y: 100, columns: [
      { name: 'id', type: 'integer', pk: true, indexed: true },
      { name: 'brand_id', type: 'integer', fk: true },
      { name: 'model_id', type: 'integer', fk: true },
      { name: 'vin', type: 'varchar', unique: true },
      { name: 'price', type: 'numeric', nullable: false },
      { name: 'year', type: 'integer' },
      { name: 'created_at', type: 'timestamp', default: 'now()' }
    ]},
    { id: 'predictions', name: 'predictions', x: 650, y: 50, columns: [
      { name: 'id', type: 'integer', pk: true, indexed: true },
      { name: 'car_id', type: 'integer', fk: true },
      { name: 'predicted_val', type: 'numeric' },
      { name: 'confidence', type: 'numeric' }
    ]},
    { id: 'users', name: 'users', x: 50, y: 450, columns: [
      { name: 'id', type: 'integer', pk: true, indexed: true },
      { name: 'email', type: 'varchar', unique: true },
      { name: 'role', type: 'varchar', default: "'viewer'" }
    ]},
    { id: 'logs', name: 'logs', x: 350, y: 450, columns: [
      { name: 'id', type: 'integer', pk: true },
      { name: 'user_id', type: 'integer', fk: true },
      { name: 'action', type: 'varchar' },
      { name: 'timestamp', type: 'timestamp' }
    ]},
    { id: 'model_versions', name: 'model_versions', x: 650, y: 250, columns: [
      { name: 'id', type: 'integer', pk: true, indexed: true },
      { name: 'version_name', type: 'varchar', unique: true },
      { name: 'status', type: 'varchar' }
    ]},
    { id: 'snapshots', name: 'snapshots', x: 950, y: 50, columns: [
      { name: 'id', type: 'integer', pk: true, indexed: true },
      { name: 's3_path', type: 'varchar' },
      { name: 'size_mb', type: 'numeric' }
    ]},
    { id: 'training_runs', name: 'training_runs', x: 950, y: 250, columns: [
      { name: 'id', type: 'integer', pk: true, indexed: true },
      { name: 'model_id', type: 'integer', fk: true },
      { name: 'snapshot_id', type: 'integer', fk: true },
      { name: 'mae', type: 'numeric' }
    ]}
  ],
  relationships: [
    { id: 'fk_cars_brand', source: 'cars', target: 'brands', sourceCol: 'brand_id', targetCol: 'id', type: '1:N', constraint: 'FK_cars_brand', onDelete: 'CASCADE', onUpdate: 'RESTRICT' },
    { id: 'fk_cars_model', source: 'cars', target: 'models', sourceCol: 'model_id', targetCol: 'id', type: '1:N', constraint: 'FK_cars_model', onDelete: 'CASCADE', onUpdate: 'RESTRICT' },
    { id: 'fk_pred_car', source: 'predictions', target: 'cars', sourceCol: 'car_id', targetCol: 'id', type: '1:N', constraint: 'FK_predictions_car', onDelete: 'CASCADE', onUpdate: 'RESTRICT' },
    { id: 'fk_logs_user', source: 'logs', target: 'users', sourceCol: 'user_id', targetCol: 'id', type: '1:N', constraint: 'FK_logs_user', onDelete: 'SET NULL', onUpdate: 'CASCADE' },
    { id: 'fk_train_model', source: 'training_runs', target: 'model_versions', sourceCol: 'model_id', targetCol: 'id', type: '1:N', constraint: 'FK_train_model', onDelete: 'CASCADE', onUpdate: 'CASCADE' },
    { id: 'fk_train_snap', source: 'training_runs', target: 'snapshots', sourceCol: 'snapshot_id', targetCol: 'id', type: '1:N', constraint: 'FK_train_snap', onDelete: 'RESTRICT', onUpdate: 'CASCADE' },
  ]
};

export default function InteractiveERDiagram({ dynamicSchema }) {
  const [nodes, setNodes] = useState([]);
  const [relationships, setRelationships] = useState([]);
  const [transform, setTransform] = useState({ x: 0, y: 0, scale: 1 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragNodeId, setDragNodeId] = useState(null);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  const [hoveredRel, setHoveredRel] = useState(null);
  
  useEffect(() => {
    if (dynamicSchema && dynamicSchema.tables) {
      const newNodes = dynamicSchema.tables.map((t, idx) => ({
        id: t.name,
        name: t.name,
        x: (idx % 3) * 350 + 50,
        y: Math.floor(idx / 3) * 250 + 50,
        columns: t.columns
      }));
      setNodes(newNodes);
      
      const newRels = [];
      dynamicSchema.tables.forEach(t => {
        t.columns.forEach(c => {
          if (c.fk && c.target_table) {
            newRels.push({
              id: `fk_${t.name}_${c.name}`,
              source: t.name,
              target: c.target_table,
              sourceCol: c.name,
              targetCol: c.target_column || 'id',
              type: '1:N',
              constraint: `FK_${t.name}_${c.target_table}`
            });
          }
        });
      });
      setRelationships(newRels);
    } else {
      setNodes(SCHEMA.tables);
      setRelationships(SCHEMA.relationships);
    }
  }, [dynamicSchema]);
  const containerRef = useRef(null);

  // Mouse Handlers for Background (Panning)
  const handleMouseDown = (e) => {
    if (e.target.closest('.er-node') || e.target.closest('.er-toolbar')) return;
    setIsDragging(true);
    setPanStart({ x: e.clientX - transform.x, y: e.clientY - transform.y });
  };

  const handleMouseMove = (e) => {
    if (isDragging && !dragNodeId) {
      setTransform(prev => ({
        ...prev,
        x: e.clientX - panStart.x,
        y: e.clientY - panStart.y
      }));
    } else if (dragNodeId) {
      setNodes(prev => prev.map(n => 
        n.id === dragNodeId ? { ...n, x: (e.clientX - panStart.x) / transform.scale, y: (e.clientY - panStart.y) / transform.scale } : n
      ));
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    setDragNodeId(null);
  };

  // Node Dragging
  const handleNodeMouseDown = (e, id, currentX, currentY) => {
    e.stopPropagation();
    setDragNodeId(id);
    const rect = containerRef.current.getBoundingClientRect();
    // Calculate offset inside the scaled container
    const mouseX = (e.clientX - rect.left - transform.x) / transform.scale;
    const mouseY = (e.clientY - rect.top - transform.y) / transform.scale;
    setPanStart({ x: e.clientX - currentX * transform.scale, y: e.clientY - currentY * transform.scale });
  };

  // Zooming
  const handleWheel = (e) => {
    e.preventDefault();
    const scaleAdjust = e.deltaY > 0 ? 0.9 : 1.1;
    setTransform(prev => {
      const newScale = Math.min(Math.max(prev.scale * scaleAdjust, 0.2), 3);
      return { ...prev, scale: newScale };
    });
  };

  useEffect(() => {
    const el = containerRef.current;
    if (el) {
      el.addEventListener('wheel', handleWheel, { passive: false });
      return () => el.removeEventListener('wheel', handleWheel);
    }
  }, []);

  // Compute Edges (basic straight line between node centers)
  const NODE_WIDTH = 220;
  const HEADER_HEIGHT = 30;
  const ROW_HEIGHT = 26;

  const renderRelationships = () => {
    return relationships.map((rel) => {
      const sourceNode = nodes.find(n => n.id === rel.source);
      const targetNode = nodes.find(n => n.id === rel.target);
      if (!sourceNode || !targetNode) return null;

      // Find Y offset based on column index
      const srcIdx = sourceNode.columns.findIndex(c => c.name === rel.sourceCol);
      const tgtIdx = targetNode.columns.findIndex(c => c.name === rel.targetCol);
      
      const sourceHeight = HEADER_HEIGHT + (sourceNode.columns.length * ROW_HEIGHT);
      const targetHeight = HEADER_HEIGHT + (targetNode.columns.length * ROW_HEIGHT);

      const x1 = sourceNode.x + NODE_WIDTH / 2;
      const y1 = sourceNode.y + HEADER_HEIGHT + (srcIdx >= 0 ? srcIdx * ROW_HEIGHT + ROW_HEIGHT/2 : sourceHeight/2);
      
      const x2 = targetNode.x + NODE_WIDTH / 2;
      const y2 = targetNode.y + HEADER_HEIGHT + (tgtIdx >= 0 ? tgtIdx * ROW_HEIGHT + ROW_HEIGHT/2 : targetHeight/2);

      return { ...rel, x1, y1, x2, y2 };
    }).filter(Boolean);
  };
  // Toolbar actions
  const handleAutoLayout = () => {
    // Simple grid layout
    setNodes(prev => prev.map((n, i) => ({
      ...n,
      x: 50 + (i % 3) * 300,
      y: 50 + Math.floor(i / 3) * 250
    })));
    setTransform({ x: 0, y: 0, scale: 1 });
  };
  
  const handleFitView = () => {
      setTransform({ x: 0, y: 0, scale: 0.8 });
  };

  const handleZoomIn = () => setTransform(p => ({ ...p, scale: Math.min(p.scale * 1.2, 3) }));
  const handleZoomOut = () => setTransform(p => ({ ...p, scale: Math.max(p.scale * 0.8, 0.2) }));

  // Color mappings
  const getColor = (col) => {
    if (col.pk) return '#38bdf8'; // Blue
    if (col.fk) return '#10b981'; // Green
    if (col.unique) return '#a855f7'; // Purple
    if (col.indexed) return '#f97316'; // Orange
    return '#94a3b8';
  };

  const getBadge = (col) => {
    if (col.pk) return <span style={{ background: '#0284c7', color: '#fff', padding: '2px 4px', borderRadius: '4px', fontSize: '10px', marginLeft: '4px' }}>PK</span>;
    if (col.fk) return <span style={{ background: '#059669', color: '#fff', padding: '2px 4px', borderRadius: '4px', fontSize: '10px', marginLeft: '4px' }}>FK</span>;
    if (col.unique) return <span style={{ background: '#7e22ce', color: '#fff', padding: '2px 4px', borderRadius: '4px', fontSize: '10px', marginLeft: '4px' }}>UQ</span>;
    if (col.indexed) return <span style={{ background: '#c2410c', color: '#fff', padding: '2px 4px', borderRadius: '4px', fontSize: '10px', marginLeft: '4px' }}>IDX</span>;
    return null;
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: '#020617', border: '1px solid #1e293b', borderRadius: '8px', overflow: 'hidden', position: 'relative' }}>
      
      {/* Top Toolbar */}
      <div className="er-toolbar" style={{ display: 'flex', flexDirection: 'column', gap: '8px', padding: '12px 16px', background: '#0f172a', borderBottom: '1px solid #1e293b', zIndex: 10 }}>
        {/* Row 1 */}
        <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-end', justifyContent: 'space-between' }}>
          <input type="text" placeholder="Search Table..." style={{ flex: 1, height: '36px', background: '#1e293b', border: '1px solid #334155', color: '#fff', padding: '0 12px', borderRadius: '6px', fontSize: '13px', outline: 'none' }} />
          <button className="btn btn-secondary" style={{ flex: 1, height: '36px', padding: '0 16px', fontSize: '13px', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center', whiteSpace: 'nowrap' }}>Show Connected Only</button>
          <button className="btn btn-secondary" style={{ flex: 1, height: '36px', padding: '0 16px', fontSize: '13px', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center', whiteSpace: 'nowrap' }}>Collapse Columns</button>
          <button className="btn btn-secondary" style={{ flex: 1, height: '36px', padding: '0 16px', fontSize: '13px', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center', whiteSpace: 'nowrap' }} onClick={handleAutoLayout}>Auto Layout</button>
        </div>
        {/* Row 2 */}
        <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-end', justifyContent: 'space-between' }}>
          <button className="btn btn-secondary" style={{ flex: 1, height: '36px', padding: '0 16px', fontSize: '13px', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center', whiteSpace: 'nowrap' }} onClick={handleFitView}>Fit View</button>
          <button className="btn btn-secondary" style={{ flex: 1, height: '36px', padding: '0', fontSize: '16px', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center' }} onClick={handleZoomOut}>-</button>
          <div style={{ flex: 1, height: '36px', background: '#1e293b', color: '#cbd5e1', padding: '0 12px', textAlign: 'center', borderRadius: '6px', fontSize: '13px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {Math.round(transform.scale * 100)}%
          </div>
          <button className="btn btn-secondary" style={{ flex: 1, height: '36px', padding: '0', fontSize: '16px', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center' }} onClick={handleZoomIn}>+</button>
        </div>
      </div>

      {/* Canvas */}
      <div 
        ref={containerRef}
        style={{ flex: 1, position: 'relative', overflow: 'hidden', cursor: isDragging ? 'grabbing' : 'grab' }}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      >
        <div style={{ transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.scale})`, transformOrigin: '0 0', width: '100%', height: '100%', position: 'absolute' }}>
          
          {/* SVG Edges */}
          <svg style={{ position: 'absolute', top: 0, left: 0, width: '10000px', height: '10000px', pointerEvents: 'none', overflow: 'visible' }}>
            <defs>
              <marker id="crow-1-n" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="10" markerHeight="10" orient="auto">
                <path d="M 0 0 L 10 5 L 0 10 M 5 0 L 5 10" fill="none" stroke="#10b981" strokeWidth="1.5" />
              </marker>
              <marker id="crow-1-1" viewBox="0 0 10 10" refX="0" refY="5" markerWidth="10" markerHeight="10" orient="auto">
                <path d="M 0 0 L 0 10 M 5 0 L 5 10" fill="none" stroke="#38bdf8" strokeWidth="1.5" />
              </marker>
            </defs>
            
            {renderRelationships().map((edge, i) => {
              const isHovered = hoveredRel === edge.id;
              // Simple bezier curve for routing
              const midX = (edge.x1 + edge.x2) / 2;
              const path = `M ${edge.x1} ${edge.y1} C ${midX} ${edge.y1}, ${midX} ${edge.y2}, ${edge.x2} ${edge.y2}`;
              
              return (
                <g key={edge.id} style={{ pointerEvents: 'stroke', cursor: 'pointer' }} onMouseEnter={() => setHoveredRel(edge.id)} onMouseLeave={() => setHoveredRel(null)}>
                  {/* Invisible wide stroke for easier hovering */}
                  <path d={path} fill="none" stroke="transparent" strokeWidth="20" />
                  <path 
                    d={path} 
                    fill="none" 
                    stroke={isHovered ? '#10b981' : '#334155'} 
                    strokeWidth={isHovered ? "2.5" : "1.5"}
                    markerStart="url(#crow-1-1)"
                    markerEnd="url(#crow-1-n)"
                  />
                  {/* Cardinality Labels on path */}
                  <text x={edge.x1 + (edge.x2 > edge.x1 ? 15 : -25)} y={edge.y1 - 5} fill="#94a3b8" fontSize="10">1</text>
                  <text x={edge.x2 + (edge.x1 > edge.x2 ? 15 : -25)} y={edge.y2 - 5} fill="#10b981" fontSize="10">N</text>
                </g>
              );
            })}
          </svg>

          {/* Nodes */}
          {nodes.map(node => (
            <div 
              key={node.id} 
              className="er-node"
              style={{ 
                position: 'absolute', 
                left: node.x, 
                top: node.y, 
                width: `${NODE_WIDTH}px`, 
                background: '#0f172a', 
                border: '1px solid #334155', 
                borderRadius: '6px', 
                boxShadow: '0 4px 12px rgba(0,0,0,0.5)',
                userSelect: 'none'
              }}
              onMouseDown={(e) => handleNodeMouseDown(e, node.id, node.x, node.y)}
            >
              <div style={{ height: `${HEADER_HEIGHT}px`, background: '#1e293b', borderBottom: '1px solid #334155', borderRadius: '6px 6px 0 0', display: 'flex', alignItems: 'center', padding: '0 12px', fontWeight: 'bold', fontSize: '12px', color: '#f8fafc', cursor: 'pointer' }}>
                {node.name}
              </div>
              <div style={{ padding: '4px 0' }}>
                {node.columns.map(col => (
                  <div key={col.name} style={{ height: `${ROW_HEIGHT}px`, display: 'flex', alignItems: 'center', padding: '0 12px', fontSize: '11px', color: '#cbd5e1', borderBottom: '1px solid rgba(51,65,85,0.4)' }}>
                    <div style={{ flex: 1, display: 'flex', alignItems: 'center' }}>
                      <strong style={{ color: getColor(col) }}>{col.name}</strong>
                      {getBadge(col)}
                    </div>
                    <div style={{ color: '#64748b', fontSize: '10px' }}>
                      {col.type} {col.nullable === false ? 'NOT NULL' : ''} {col.default ? `DEF: ${col.default}` : ''}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}

        </div>
      </div>

      {/* Floating Info Box for Hovered Relation */}
      {hoveredRel && (
        <div style={{ position: 'absolute', bottom: '50px', right: '16px', background: '#1e293b', border: '1px solid #38bdf8', borderRadius: '6px', padding: '12px', boxShadow: '0 10px 25px rgba(0,0,0,0.5)', zIndex: 20, width: '220px' }}>
          <h4 style={{ margin: '0 0 8px 0', fontSize: '12px', color: '#f8fafc' }}>Relation Details</h4>
          {(() => {
            const rel = SCHEMA.relationships.find(r => r.id === hoveredRel);
            return (
              <div style={{ fontSize: '11px', color: '#cbd5e1', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <div><strong style={{ color: '#94a3b8' }}>Constraint:</strong> <span style={{ color: '#38bdf8' }}>{rel.constraint}</span></div>
                <div><strong style={{ color: '#94a3b8' }}>Source:</strong> {rel.source}.{rel.sourceCol}</div>
                <div><strong style={{ color: '#94a3b8' }}>Target:</strong> {rel.target}.{rel.targetCol}</div>
                <div><strong style={{ color: '#94a3b8' }}>On Delete:</strong> <span style={{ color: '#ef4444' }}>{rel.onDelete}</span></div>
                <div><strong style={{ color: '#94a3b8' }}>On Update:</strong> <span style={{ color: '#f59e0b' }}>{rel.onUpdate}</span></div>
              </div>
            );
          })()}
        </div>
      )}

      {/* Bottom Statistics Panel */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 16px', background: '#0f172a', borderTop: '1px solid #1e293b', zIndex: 10, fontSize: '11px', color: '#94a3b8' }}>
        <div style={{ display: 'flex', gap: '16px' }}>
          <div>Tables: <strong style={{ color: '#fff' }}>9</strong></div>
          <div>Relations: <strong style={{ color: '#fff' }}>6</strong></div>
          <div>Primary Keys: <strong style={{ color: '#38bdf8' }}>9</strong></div>
          <div>Foreign Keys: <strong style={{ color: '#10b981' }}>6</strong></div>
          <div>Unique: <strong style={{ color: '#a855f7' }}>3</strong></div>
          <div>Indexes: <strong style={{ color: '#f97316' }}>7</strong></div>
        </div>
        <div>
          Powered by AntiGravity DBA Engine
        </div>
      </div>
    </div>
  );
}
