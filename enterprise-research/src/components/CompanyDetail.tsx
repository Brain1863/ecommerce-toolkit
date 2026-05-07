import React, { useState } from 'react';
import { FileText, Upload, BarChart3, AlertTriangle } from 'lucide-react';
import { useAppStore } from '../store';

export function CompanyDetail() {
  const { companies, currentCompanyId, reports, addReport, isLoading, setLoading, setError } = useAppStore();
  const [pdfText, setPdfText] = useState('');
  const [showUploader, setShowUploader] = useState(false);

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

  // 模拟AI解析（后续替换为真实API调用）
  const handleAnalyze = async () => {
    if (!pdfText.trim()) {
      setError('请先粘贴年报文本');
      return;
    }
    setLoading(true);
    setError(null);

    try {
      // 模拟异步解析
      await new Promise((resolve) => setTimeout(resolve, 1500));

      // 安全地提取财务数据
      let extractedData = null;
      try {
        extractedData = extractFinancialData(pdfText);
      } catch (extractErr) {
        console.warn('财务数据提取失败:', extractErr);
        extractedData = null;
      }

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
      setError(err instanceof Error ? err.message : '解析失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="company-detail">
      <div className="detail-header">
        <h1>{company.name}</h1>
        {company.stockCode && <span className="badge">{company.stockCode}</span>}
      </div>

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
            {isLoading ? <><span className="spinner"></span> 解析中...</> : 'AI 解析生成报告'}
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
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// MVP版本的简单数据提取
function extractFinancialData(text: string) {
  const data: any = {};

  // 支持"营业收入"或"销售收入"
  const revenueMatch = text.match(/(?:营业|销售)收入[：:]\s*(?:人民币\s*)?([\d,\.]+)\s*(?:百万元|万元|元)/);
  if (revenueMatch) data.revenue = parseFloat(revenueMatch[1].replace(/,/g, ''));

  const profitMatch = text.match(/净利润[：:]\s*(?:人民币\s*)?([\d,\.]+)\s*(?:百万元|万元|元)/);
  if (profitMatch) data.netProfit = parseFloat(profitMatch[1].replace(/,/g, ''));

  const assetsMatch = text.match(/总资产[：:]\s*(?:人民币\s*)?([\d,\.]+)\s*(?:百万元|万元|元)/);
  if (assetsMatch) data.totalAssets = parseFloat(assetsMatch[1].replace(/,/g, ''));

  const liabilitiesMatch = text.match(/总负债[：:]\s*(?:人民币\s*)?([\d,\.]+)\s*(?:百万元|万元|元)/);
  if (liabilitiesMatch) data.totalLiabilities = parseFloat(liabilitiesMatch[1].replace(/,/g, ''));

  // 支持"净资产收益率"或"ROE"
  const roeMatch = text.match(/(?:净资产收益率|ROE)[：:]\s*([\d\.]+)\s*%/);
  if (roeMatch) data.roe = parseFloat(roeMatch[1]) / 100;

  const grossMarginMatch = text.match(/毛利率[：:]\s*([\d\.]+)\s*%/);
  if (grossMarginMatch) data.grossMargin = parseFloat(grossMarginMatch[1]) / 100;

  const netMarginMatch = text.match(/净利率[：:]\s*([\d\.]+)\s*%/);
  if (netMarginMatch) data.netMargin = parseFloat(netMarginMatch[1]) / 100;

  // 提取风险因素（简单实现）
  const riskSection = text.match(/风险因素[\s\S]*?(?=\n\n|\n#|$)/i);
  if (riskSection) {
    data.riskFactors = riskSection[0]
      .split('\n')
      .filter((line) => line.trim().match(/^\d+\./))
      .map((line) => line.replace(/^\d+\.\s*/, '').trim())
      .slice(0, 5);
  }

  return data;
}
