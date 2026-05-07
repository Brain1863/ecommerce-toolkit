import { useState, useEffect } from 'react';
import { CompanyList } from './components/CompanyList';
import { CompanyDetail } from './components/CompanyDetail';
import { useAppStore } from './store';
import { Settings } from 'lucide-react';
import './App.css';

function App() {
  const { error, setError } = useAppStore();
  const [apiKey, setApiKey] = useState(localStorage.getItem('ai_api_key') || '');
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => {
    if (apiKey) {
      localStorage.setItem('ai_api_key', apiKey);
    }
  }, [apiKey]);

  return (
    <div className="app">
      <header className="app-header">
        <h1>Enterprise Research</h1>
        <span className="subtitle">企业研究自动化助手</span>
        <button className="btn-icon settings-btn" onClick={() => setShowSettings(!showSettings)} title="API 设置">
          <Settings size={16} />
        </button>
      </header>

      {showSettings && (
        <div className="api-settings-panel">
          <div className="api-settings-content">
            <h3>AI API Key 配置</h3>
            <p className="settings-hint">输入 API Key 用于年报智能解析（所有年报共用）</p>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="输入 API Key..."
              className="api-key-input"
            />
            <div className="settings-actions">
              <button className="btn-primary" onClick={() => setShowSettings(false)}>保存</button>
              <span className="settings-note">API Key 仅保存在本地浏览器</span>
            </div>
          </div>
        </div>
      )}

      {error && (
        <div className="error-banner">
          {error}
          <button onClick={() => setError(null)}>×</button>
        </div>
      )}

      <main className="app-main">
        <aside className="sidebar">
          <CompanyList />
        </aside>
        <section className="content">
          <CompanyDetail apiKey={apiKey} />
        </section>
      </main>
    </div>
  );
}

export default App;
