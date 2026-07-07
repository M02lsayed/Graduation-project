import React, { useState } from "react";
import "./AnalyticsCenter.css";
import "./AdminOverview.css";

function AnalyticsCenter() {
  const [activeTab, setActiveTab] = useState("market");
  const [marketData, setMarketData] = useState(null);
  const [priceData, setPriceData] = useState(null);
  const [systemData, setSystemData] = useState(null);
  const [customReportPeriod, setCustomReportPeriod] = useState("last_7_days");

  React.useEffect(() => {
    fetch("http://localhost:8000/api/admin/analytics/market")
      .then(res => res.json())
      .then(data => setMarketData(data))
      .catch(console.error);
    fetch("http://localhost:8000/api/admin/analytics/price")
      .then(res => res.json())
      .then(data => setPriceData(data))
      .catch(console.error);
    fetch("http://localhost:8000/api/admin/analytics/system")
      .then(res => res.json())
      .then(data => setSystemData(data))
      .catch(console.error);
  }, []);

  const formatEGP = (num) => {
    if (num >= 1000000) return (num / 1000000).toFixed(2) + 'M EGP';
    if (num >= 1000) return (num / 1000).toFixed(0) + 'k EGP';
    return Math.round(num) + ' EGP';
  };

  const renderMarketTab = () => {
    if (!marketData) return <div style={{ color: '#94a3b8', padding: '2rem' }}>Loading analytics...</div>;
    
    const brands = marketData.average_price_by_brand || [];
    const maxPrice = brands.length > 0 ? Math.max(...brands.map(b => b.avg_price)) : 1;
    const { economy, mid_range, luxury } = marketData.market_segmentation || { economy: 0, mid_range: 0, luxury: 0 };
    const pieStyle = { background: `conic-gradient(#10b981 0% ${economy}%, #38bdf8 ${economy}% ${economy + mid_range}%, #f59e0b ${economy + mid_range}% 100%)` };

    return (
      <div className="content-grid">
        <div className="panel">
          <h3>Average Price by Brand</h3>
          <p style={{ fontSize: '0.85rem', color: '#94a3b8', marginBottom: '1.5rem' }}>Top 5 most expensive brands in the dataset.</p>
          
          {brands.map((b, i) => (
            <div className="data-bar-row" key={b.brand}>
              <div className="data-bar-label"><span>{b.brand}</span><span>{formatEGP(b.avg_price)}</span></div>
              <div className="data-bar-container"><div className="data-bar-fill" style={{ width: `${Math.round((b.avg_price / maxPrice) * 100)}%`, background: i < 3 ? '#38bdf8' : '#94a3b8' }}></div></div>
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div className="panel">
            <h3>Market Segmentation</h3>
            <div className="css-pie" style={pieStyle}></div>
            <div style={{ marginTop: '1rem' }}>
              <div className="legend-item"><div className="legend-color" style={{ background: '#10b981' }}></div> Economy Cars ({economy}%)</div>
              <div className="legend-item"><div className="legend-color" style={{ background: '#38bdf8' }}></div> Mid Range ({mid_range}%)</div>
              <div className="legend-item"><div className="legend-color" style={{ background: '#f59e0b' }}></div> Luxury Cars ({luxury}%)</div>
            </div>
          </div>

          <div className="panel">
            <h3>Top Models</h3>
            {marketData.top_models && marketData.top_models.map((m, i) => (
              <div className="flex-row" key={m.name}><span>{i + 1}. {m.name}</span><span style={{ color: '#94a3b8' }}>{m.count} listings</span></div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  const renderPriceTab = () => {
    if (!priceData) return <div style={{ color: '#94a3b8', padding: '2rem' }}>Loading analytics...</div>;

    const years = priceData.average_price_by_year || [];
    const maxYearPrice = years.length > 0 ? Math.max(...years.map(y => y.avg_price)) : 1;
    const dist = priceData.price_distribution || { tier1: 0, tier2: 0, tier3: 0, tier4: 0, tier5: 0 };
    const trends = priceData.market_trends || [];
    const corr = priceData.correlation_analysis || { year: 0, mileage: 0, engine_cap: 0 };

    return (
      <div className="content-grid">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div className="panel">
            <h3>Average Price by Year</h3>
            <p style={{ fontSize: '0.85rem', color: '#94a3b8', marginBottom: '1rem' }}>Impact of manufacturing year on price.</p>
            
            {years.map(y => (
              <div className="data-bar-row" key={y.year}>
                <div className="data-bar-label"><span>{y.year}</span><span>{formatEGP(y.avg_price)}</span></div>
                <div className="data-bar-container"><div className="data-bar-fill" style={{ width: `${Math.round((y.avg_price / maxYearPrice) * 100)}%`, background: '#10b981' }}></div></div>
              </div>
            ))}
          </div>

          <div className="panel">
            <h3>Price Distribution</h3>
            <div className="flex-row"><span>0 – 500k EGP</span><strong>{dist.tier1}%</strong></div>
            <div className="flex-row"><span>500k – 1M EGP</span><strong>{dist.tier2}%</strong></div>
            <div className="flex-row"><span>1M – 2M EGP</span><strong>{dist.tier3}%</strong></div>
            <div className="flex-row"><span>2M – 4M EGP</span><strong>{dist.tier4}%</strong></div>
            <div className="flex-row"><span>4M+ EGP</span><strong>{dist.tier5}%</strong></div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div className="panel">
            <h3>Market Trends</h3>
            {trends.map(t => (
              <div className="flex-row" key={t.brand}>
                <span>{t.brand}</span>
                <span className={t.trend > 0 ? 'trend-up' : 'trend-down'}>
                  {t.trend > 0 ? '↑' : '↓'} {t.trend > 0 ? '+' : ''}{t.trend}%
                </span>
              </div>
            ))}
          </div>

          <div className="panel">
            <h3>Correlation Analysis</h3>
            <div className="flex-row"><span>Price ↔ Year</span><strong style={{ color: corr.year > 0 ? '#10b981' : '#ef4444' }}>{corr.year > 0 ? '+' : ''}{corr.year}</strong></div>
            <div className="flex-row"><span>Price ↔ Mileage</span><strong style={{ color: corr.mileage > 0 ? '#10b981' : '#ef4444' }}>{corr.mileage > 0 ? '+' : ''}{corr.mileage}</strong></div>
            <div className="flex-row"><span>Price ↔ Engine Cap</span><strong style={{ color: corr.engine_cap > 0 ? '#10b981' : '#ef4444' }}>{corr.engine_cap > 0 ? '+' : ''}{corr.engine_cap}</strong></div>
          </div>
        </div>
      </div>
    );
  };

  const renderSystemTab = () => {
    if (!systemData) return <div style={{ color: '#94a3b8', padding: '2rem' }}>Loading analytics...</div>;

    const { transmission, fuel, dataset_growth, model_analytics } = systemData;
    const transStyle = { background: `conic-gradient(#3b82f6 0% ${transmission.automatic}%, #f59e0b ${transmission.automatic}% ${transmission.automatic + transmission.manual}%, #10b981 ${transmission.automatic + transmission.manual}% ${transmission.automatic + transmission.manual + transmission.cvt}%, #a855f7 ${transmission.automatic + transmission.manual + transmission.cvt}% 100%)` };
    const fuelStyle = { background: `conic-gradient(#3b82f6 0% ${fuel.gasoline}%, #f59e0b ${fuel.gasoline}% ${fuel.gasoline + fuel.diesel}%, #10b981 ${fuel.gasoline + fuel.diesel}% ${fuel.gasoline + fuel.diesel + fuel.hybrid}%, #a855f7 ${fuel.gasoline + fuel.diesel + fuel.hybrid}% 100%)` };

    return (
      <div className="content-grid">
        <div className="panel">
          <h3>Transmission & Fuel Analytics</h3>
          <div className="grid-2col">
            <div>
              <h4 style={{ color: '#94a3b8', marginBottom: '1rem' }}>Transmission</h4>
              <div className="css-pie" style={transStyle}></div>
              <div className="legend-item"><div className="legend-color" style={{ background: '#3b82f6' }}></div> Automatic ({transmission.automatic}%)</div>
              <div className="legend-item"><div className="legend-color" style={{ background: '#f59e0b' }}></div> Manual ({transmission.manual}%)</div>
              <div className="legend-item"><div className="legend-color" style={{ background: '#10b981' }}></div> CVT ({transmission.cvt}%)</div>
              <div className="legend-item"><div className="legend-color" style={{ background: '#a855f7' }}></div> DCT ({transmission.dct}%)</div>
            </div>
            <div>
              <h4 style={{ color: '#94a3b8', marginBottom: '1rem' }}>Fuel Type</h4>
              <div className="css-pie" style={fuelStyle}></div>
              <div className="legend-item"><div className="legend-color" style={{ background: '#3b82f6' }}></div> Gasoline ({fuel.gasoline}%)</div>
              <div className="legend-item"><div className="legend-color" style={{ background: '#f59e0b' }}></div> Diesel ({fuel.diesel}%)</div>
              <div className="legend-item"><div className="legend-color" style={{ background: '#10b981' }}></div> Hybrid ({fuel.hybrid}%)</div>
              <div className="legend-item"><div className="legend-color" style={{ background: '#a855f7' }}></div> Electric ({fuel.electric}%)</div>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div className="panel">
            <h3>Dataset Growth</h3>
            <div className="flex-row"><span>Rows Added Today</span><strong style={{ color: '#10b981' }}>+{dataset_growth.today.toLocaleString()}</strong></div>
            <div className="flex-row"><span>Rows This Week</span><strong>+{dataset_growth.week.toLocaleString()}</strong></div>
            <div className="flex-row"><span>Rows This Month</span><strong>+{dataset_growth.month.toLocaleString()}</strong></div>
          </div>

          <div className="panel">
            <h3>Model & Feature Analytics</h3>
            <div className="flex-row"><span>Current Accuracy</span><strong style={{ color: '#38bdf8' }}>{(model_analytics.accuracy * 100).toFixed(1)}%</strong></div>
            <div className="flex-row"><span>Current MAE</span><strong>{formatEGP(model_analytics.mae)}</strong></div>
            <div className="flex-row"><span>Top Feature</span><strong>{model_analytics.top_feature}</strong></div>
          </div>
        </div>
      </div>
    );
  };

  const renderReportsTab = () => (
    <div className="content-grid">
      <div className="panel" style={{ gridColumn: '1 / -1' }}>
        <h3>Export & Reporting</h3>
        <p style={{ fontSize: '0.85rem', color: '#94a3b8', marginBottom: '1.5rem' }}>Generate comprehensive business reports for stakeholders.</p>
        
        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: '200px', background: '#0f172a', padding: '1.5rem', borderRadius: '0.5rem', border: '1px solid #334155', textAlign: 'center' }}>
            <h4 style={{ color: '#e2e8f0', marginBottom: '1rem' }}>Executive Summary</h4>
            <button className="btn btn-secondary" style={{ width: '100%', marginBottom: '0.5rem' }} onClick={() => window.location.href = 'http://localhost:8000/api/admin/export/summary'}>Download Summary</button>
          </div>
          
          <div style={{ flex: 1, minWidth: '200px', background: '#0f172a', padding: '1.5rem', borderRadius: '0.5rem', border: '1px solid #334155', textAlign: 'center' }}>
            <h4 style={{ color: '#e2e8f0', marginBottom: '1rem' }}>Raw Analytics Data</h4>
            <button className="btn btn-secondary" style={{ width: '100%', marginBottom: '0.5rem' }} onClick={() => window.location.href = 'http://localhost:8000/api/admin/export/excel'}>Export to Excel</button>
            <button className="btn btn-secondary" style={{ width: '100%' }} onClick={() => window.location.href = 'http://localhost:8000/api/admin/export/csv'}>Export CSV</button>
          </div>

          <div style={{ flex: 1, minWidth: '200px', background: '#0f172a', padding: '1.5rem', borderRadius: '0.5rem', border: '1px solid #334155', textAlign: 'center' }}>
            <h4 style={{ color: '#e2e8f0', marginBottom: '1rem' }}>Custom Report</h4>
            <select className="query-editor" style={{ width: '100%', minHeight: 'auto', padding: '0.5rem', marginBottom: '0.5rem' }} value={customReportPeriod} onChange={e => setCustomReportPeriod(e.target.value)}>
              <option value="last_7_days">Last 7 Days</option>
              <option value="this_month">This Month</option>
              <option value="year_to_date">Year to Date</option>
            </select>
            <button className="btn btn-primary" style={{ width: '100%' }} onClick={() => window.location.href = `http://localhost:8000/api/admin/export/custom?period=${customReportPeriod}`}>Generate</button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="analytics-center">
      <header className="ac-header">
        <h1>Analytics</h1>
        <p>Business Intelligence, Market Trends, and System Metrics</p>
      </header>

      {/* Top KPIs */}
      <div className="kpi-grid" style={{ marginBottom: '1.5rem' }}>
        <div className="kpi-card info">
          <h3>Total Cars in DB</h3>
          <div className="value">{marketData ? marketData.total_cars.toLocaleString() : '...'}</div>
        </div>
        <div className="kpi-card">
          <h3>Average Price</h3>
          <div className="value">{marketData ? formatEGP(marketData.average_price).replace(' EGP', '') : '...'} <span style={{ fontSize: '1rem' }}>EGP</span></div>
        </div>
        <div className="kpi-card success">
          <h3>Dataset Growth (Month)</h3>
          <div className="value">+{marketData ? marketData.dataset_growth.toLocaleString() : '...'}</div>
        </div>
        <div className="kpi-card warning">
          <h3>Current Model Accuracy</h3>
          <div className="value">{marketData && marketData.current_model_accuracy ? (marketData.current_model_accuracy * 100).toFixed(1) + '%' : '...'}</div>
        </div>
      </div>

      <div className="ac-tabs">
        <button className={`tab-btn ${activeTab === 'market' ? 'active' : ''}`} onClick={() => setActiveTab('market')}>Market Insights</button>
        <button className={`tab-btn ${activeTab === 'price' ? 'active' : ''}`} onClick={() => setActiveTab('price')}>Price Analytics</button>
        <button className={`tab-btn ${activeTab === 'system' ? 'active' : ''}`} onClick={() => setActiveTab('system')}>System Analytics</button>
        <button className={`tab-btn ${activeTab === 'reports' ? 'active' : ''}`} onClick={() => setActiveTab('reports')}>Export & Reporting</button>
      </div>

      <div style={{ flex: 1 }}>
        {activeTab === 'market' && renderMarketTab()}
        {activeTab === 'price' && renderPriceTab()}
        {activeTab === 'system' && renderSystemTab()}
        {activeTab === 'reports' && renderReportsTab()}
      </div>
    </div>
  );
}

export default AnalyticsCenter;
