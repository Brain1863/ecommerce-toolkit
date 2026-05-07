import { useState, useRef } from 'react';
import { FileText, BarChart3, FileUp } from 'lucide-react';
import { useAppStore } from '../store';
import { extractWithAI } from '../utils/aiAnalyzer';
import * as pdfjsLib from 'pdfjs-dist';

pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`;

interface CompanyDetailProps {
  apiKey: string;
}

export function CompanyDetail({ apiKey }: CompanyDetailProps) {
  const { companies, currentCompanyId, reports, addReport, isLoading, setLoading, setError } = useAppStore();
  const [uploadProgress, setUploadProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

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

  const extractTextFromPdf = async (file: File): Promise<string> => {
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    const textParts: string[] = [];

    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      const pageText = textContent.items
        .map((item: any) => item.str)
        .join(' ');
      textParts.push(pageText);
      setUploadProgress(Math.round((i / pdf.numPages) * 50));
    }

    return textParts.join('\n\n');
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.pdf')) {
      setError('请选择 PDF 文件');
      return;
    }

    if (!apiKey) {
      setError('请先在顶部设置 API Key');
      return;
    }

    setUploadProgress(0);

    try {
      setLoading(true);
      setError(null);
      setUploadProgress(10);

      const text = await extractTextFromPdf(file);
      setUploadProgress(60);

      const extractedData = await extractWithAI(text, apiKey);
      setUploadProgress(90);

      addReport({
        companyId: company.id,
        companyName: company.name,
        year: new Date().getFullYear(),
        title: `${company.name} - ${new Date().getFullYear()}年度研究报告`,
        content: text.substring(0, 5000) + (text.length > 5000 ? '...[内容已截断]' : ''),
        extractedData,
        sourceType: 'pdf',
      });

      setUploadProgress(100);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'PDF 解析失败，请检查 API Key 或网络');
    } finally {
      setLoading(false);
      setUploadProgress(0);
    }
  };

  return (
    <div className="company-detail">
      <div className="detail-header">
        <h1>{company.name}</h1>
        {company.stockCode && <span className="badge">{company.stockCode}</span>}
      </div>

      <div className="detail-actions">
        <input
          type="file"
          accept=".pdf"
          ref={fileInputRef}
          onChange={handleFileSelect}
          style={{ display: 'none' }}
        />
        <button
          className="btn-primary"
          onClick={() => fileInputRef.current?.click()}
          disabled={isLoading}
        >
          {isLoading ? (
            <>
              <span className="spinner"></span>
              解析中... {uploadProgress}%
            </>
          ) : (
            <>
              <FileUp size={16} /> 上传年报 PDF
            </>
          )}
        </button>
      </div>

      {isLoading && (
        <div className="upload-progress">
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${uploadProgress}%` }}></div>
          </div>
          <p className="progress-text">
            {uploadProgress < 50 ? '正在提取 PDF 文本...' : '正在调用 AI 分析...'}
          </p>
        </div>
      )}

      <div className="reports-section">
        <h3><BarChart3 size={16} /> 研究报告</h3>
        {companyReports.length === 0 ? (
          <div className="empty-state">暂无报告，点击上方上传年报 PDF</div>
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
