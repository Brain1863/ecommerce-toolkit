import React, { useState } from 'react';
import { FileText, Upload, BarChart3, Settings } from 'lucide-react';
import { useAppStore } from '../store';
import { extractWithAI } from '../utils/aiAnalyzer';

export function CompanyDetail() {
  const { companies, currentCompanyId, reports, addReport, isLoading, setLoading, setError } = useAppStore();
  const [pdfText, setPdfText] = useState('');
  const [showUploader, setShowUploader] = useState(false);
  const [apiKey, setApiKey] = useState(localStorage.getItem('ai_api_key') || '');
  const [showSettings, setShowSettings] = useState(false);

  const company = companies.find((c) => c.id === currentCompanyId);
  const companyReports = reports.filter((r) => r.companyId === currentCompanyId);

  if (!company) {
    return (
      <div className="company-detail empty">
        <FileText size={48} opacity={0.3} />
        <p>选择左侧企业查看详情</p>
      </div>
    );
  }

  const handleSaveApiKey = () => {
    localStorage.setItem('ai_api_key', apiKey);
    setShowSettings(false);
  };

  const handleAnalyze = async () => {
    if (!pdfText.trim()) {
      setError('请先粘贴年报文本');
      return;
    }
    if (!apiKey.trim()) {
      setError('请先配置 API Key（点击右上角设置）');
      return;
    }
    setLoading(true);
    setError(null);

    try {
      const extractedData = await extractWithAI(pdfText, apiKey);

      const report = addReport({
        companyId: company.id,
        companyName: company.name,
        year: new Date().getFullYear(),
        title: `${company.name} - ${new Date().getFullYear()}年度研究报告`,
        content: pdfText.substring(0, 5000) + (pdfText.length > 5000 ? '...[内容已截断]' : ''),
        extractedData,
        sourceType: 'pdf',
      });

      setPdfText('');
      setShowUploader(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI 解析失败，请检查 API Key 或网络');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="company-detail">
      <div className="detail-header">
        <h1>{company.name}</h1>
        {company.stockCode && <span className="badge">{company.stockCode}</span>}
        <button className="btn-icon" onClick={() => setShowSettings(!showSettings)} title="设置">
          <Settings size={16} />
        </button>
      </div>

      {showSettings && (
        <div className="uploader-panel">
          <p className="hint">配置 AI API Key（用于年报智能解析）：</p>
          <input
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="输入 API Key..."
            style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px' }}
          />
          <button className="btn-primary" onClick={handleSaveApiKey}>保存</button>
          <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '8px' }}>
            API Key 仅保存在本地浏览器
          </p>
        </div>
      )}

      <div className="detail-actions">
        <button className="btn-primary" onClick={() => setShowUploader(!showUploader)}>
          <Upload size={16} /> 上传年报解析
        </button>
      </div>

      {showUploader && !isLoading && (
        <div className="uploader-panel">
          <p className="hint">粘贴年报文本内容（从PDF复制或网页复制）：</p>
          <textarea
            value={pdfText}
            onChange={(e) => setPdfText(e.target.value)}
            placeholder="粘贴企业年报文本内容..."
            rows={10}
          />
          <button className="btn-primary" onClick={handleAnalyze} disabled={isLoading}>
            {isLoading ? <><span className="spinner"></span> AI 解析中...</> : 'AI 智能解析'}
          </button>
        </div>
      )}

      {isLoading && (
        <div className="loading-overlay">
          <span className="spinner spinner-dark"></span>
          <span>AI 正在解析年报，请稍候...</span>
        </div>
      )}

      <div className="reports-section">
        <h3><BarChart3 size={16} /> 研究报告</h3>
        {companyReports.length === 0 ? (
          <div className="empty-state">暂无报告，点击上方上传年报</div>
        ) : (
          <div className="report-cards">
            {companyReports.map((report) => (
              <div key={report.id} className="report-card">
                <h4>{report.title}</h4>
                <span className="report-meta">
                  {report.year} · {report.sourceType === 'pdf' ? 'PDF解析' : 'API数据'}
                </span>
                {report.extractedData && (
                  <div className="report-preview">
                    {report.extractedData.revenue && (
                      <div className="metric">
                        <span>营业收入</span>
                        <strong>{report.extractedData.revenue.toLocaleString()} 百万元</strong>
                      </div>
                    )}
                    {report.extractedData.netProfit && (
                      <div className="metric">
                        <span>净利润</span>
                        <strong>{report.extractedData.netProfit.toLocaleString()} 百万元</strong>
                      </div>
                    )}
                    {report.extractedData.totalAssets && (
                      <div className="metric">
                        <span>总资产</span>
                        <strong>{report.extractedData.totalAssets.toLocaleString()} 百万元</strong>
                      </div>
                    )}
                    {report.extractedData.totalLiabilities && (
                      <div className="metric">
                        <span>总负债</span>
                        <strong>{report.extractedData.totalLiabilities.toLocaleString()} 百万元</strong>
                      </div>
                    )}
                    {report.extractedData.grossMargin && (
                      <div className="metric">
                        <span>毛利率</span>
                        <strong>{(report.extractedData.grossMargin * 100).toFixed(1)}%</strong>
                      </div>
                    )}
                    {report.extractedData.netMargin && (
                      <div className="metric">
                        <span>净利率</span>
                        <strong>{(report.extractedData.netMargin * 100).toFixed(1)}%</strong>
                      </div>
                    )}
                    {report.extractedData.roe && (
                      <div className="metric">
                        <span>ROE</span>
                        <strong>{(report.extractedData.roe * 100).toFixed(1)}%</strong>
                      </div>
                    )}
                  </div>
                )}

                {report.extractedData.segmentRevenue && Array.isArray(report.extractedData.segmentRevenue) && (
                  <div style={{ marginTop: '12px', paddingTop: '12px', borderTop: '1px solid var(--border)' }}>
                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '8px' }}>业务分部</div>
                    {report.extractedData.segmentRevenue.slice(0, 3).map((seg: any, idx: number) => (
                      <div key={idx} className="metric">
                        <span>{seg.segment || `分部${idx + 1}`}</span>
                        <strong>{seg.revenue?.toLocaleString() || '-'} 百万元</strong>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
