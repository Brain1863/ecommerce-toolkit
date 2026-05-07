import React from 'react';
import { useNoteStore } from '../../store/noteStore';
import { ViewMode } from '../../types/note';
import './Sidebar.css';

const Sidebar: React.FC = () => {
  const { viewMode, setViewMode, notes } = useNoteStore();

  const navItems: { id: ViewMode; label: string; icon: string; count?: number }[] = [
    { id: 'list', label: '笔记列表', icon: '📝', count: notes.length },
    { id: 'create', label: '新建笔记', icon: '➕' },
    { id: 'settings', label: '设置', icon: '⚙️' },
  ];

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <h1 className="app-title">小红书笔记</h1>
        <span className="app-subtitle">整合管理器</span>
      </div>

      <nav className="sidebar-nav">
        {navItems.map((item) => (
          <button
            key={item.id}
            className={`nav-item ${viewMode === item.id ? 'active' : ''}`}
            onClick={() => setViewMode(item.id)}
          >
            <span className="nav-icon">{item.icon}</span>
            <span className="nav-label">{item.label}</span>
            {item.count !== undefined && (
              <span className="nav-count">{item.count}</span>
            )}
          </button>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="version">v1.0.0</div>
      </div>
    </aside>
  );
};

export default Sidebar;
