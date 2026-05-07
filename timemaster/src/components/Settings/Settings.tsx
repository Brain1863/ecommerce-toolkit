import React from 'react';
import { useNoteStore } from '../../store/noteStore';
import './Settings.css';

const Settings: React.FC = () => {
  const { settings, updateSettings } = useNoteStore();

  return (
    <div className="settings-page">
      <h2>设置</h2>

      <div className="settings-section">
        <h3>AI 配置</h3>

        <div className="setting-item">
          <label>API 提供商</label>
          <select
            value={settings.apiProvider}
            onChange={(e) => updateSettings({ apiProvider: e.target.value as any })}
          >
            <option value="openai">OpenAI</option>
            <option value="claude">Claude</option>
            <option value="custom">自定义</option>
          </select>
        </div>

        <div className="setting-item">
          <label>API Key</label>
          <input
            type="password"
            value={settings.apiKey}
            onChange={(e) => updateSettings({ apiKey: e.target.value })}
            placeholder="请输入API Key"
          />
          <span className="setting-hint">API Key仅保存在本地，不会上传</span>
        </div>
      </div>

      <div className="settings-section">
        <h3>存储设置</h3>

        <div className="setting-item">
          <label>笔记保存路径</label>
          <input
            type="text"
            value={settings.savePath}
            onChange={(e) => updateSettings({ savePath: e.target.value })}
            placeholder="选择保存路径..."
          />
          <button className="browse-btn">浏览</button>
        </div>
      </div>

      <div className="settings-section">
        <h3>外观</h3>

        <div className="setting-item">
          <label>主题</label>
          <select
            value={settings.theme}
            onChange={(e) => updateSettings({ theme: e.target.value as any })}
          >
            <option value="light">浅色</option>
            <option value="dark">深色</option>
            <option value="system">跟随系统</option>
          </select>
        </div>
      </div>

      <div className="settings-section">
        <h3>关于</h3>
        <p className="about-text">
          小红书笔记整合器 v1.0.0<br />
          帮助您收藏和整理小红书优质内容
        </p>
      </div>
    </div>
  );
};

export default Settings;
