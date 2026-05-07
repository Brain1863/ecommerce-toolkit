import React, { useState } from 'react';
import { Building2, Plus, Trash2 } from 'lucide-react';
import { useAppStore } from '../store';

export function CompanyList() {
  const { companies, currentCompanyId, setCurrentCompany, addCompany, removeCompany } = useAppStore();
  const [newName, setNewName] = useState('');
  const [newCode, setNewCode] = useState('');
  const [showForm, setShowForm] = useState(false);

  const handleAdd = () => {
    if (!newName.trim()) return;
    addCompany(newName.trim(), newCode.trim() || undefined);
    setNewName('');
    setNewCode('');
    setShowForm(false);
  };

  return (
    <div className="company-list">
      <div className="list-header">
        <h2><Building2 size={18} /> 企业列表</h2>
        <button className="btn-icon" onClick={() => setShowForm(!showForm)}>
          <Plus size={16} />
        </button>
      </div>

      {showForm && (
        <div className="add-form">
          <input
            type="text"
            placeholder="企业名称"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
          />
          <input
            type="text"
            placeholder="股票代码 (可选)"
            value={newCode}
            onChange={(e) => setNewCode(e.target.value)}
          />
          <button className="btn-primary" onClick={handleAdd}>添加</button>
        </div>
      )}

      <div className="company-items">
        {companies.map((company) => (
          <div
            key={company.id}
            className={`company-item ${currentCompanyId === company.id ? 'active' : ''}`}
            onClick={() => setCurrentCompany(company.id)}
          >
            <div className="company-info">
              <span className="company-name">{company.name}</span>
              {company.stockCode && (
                <span className="company-code">{company.stockCode}</span>
              )}
            </div>
            <button
              className="btn-icon danger"
              onClick={(e) => {
                e.stopPropagation();
                removeCompany(company.id);
              }}
            >
              <Trash2 size={14} />
            </button>
          </div>
        ))}
        {companies.length === 0 && (
          <div className="empty-state">暂无企业，点击 + 添加</div>
        )}
      </div>
    </div>
  );
}
