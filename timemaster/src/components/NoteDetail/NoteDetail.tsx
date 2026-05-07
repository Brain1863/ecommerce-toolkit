import React, { useState } from 'react';
import { useNoteStore } from '../../store/noteStore';
import './NoteDetail.css';

const NoteDetail: React.FC = () => {
  const { selectedNote, setViewMode, selectNote } = useNoteStore();
  const [activeTab, setActiveTab] = useState<'content' | 'analysis'>('content');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  if (!selectedNote) return null;

  const formatNumber = (num: number) => {
    if (num >= 10000) {
      return (num / 10000).toFixed(1) + 'w';
    }
    return num.toLocaleString();
  };

  return (
    <div className="note-detail">
      <div className="detail-header">
        <button className="back-btn" onClick={() => selectNote(null)}>
          ← 返回列表
        </button>
        <div className="header-actions">
          <button className="action-btn">📋 复制</button>
          <button className="action-btn">💾 导出</button>
        </div>
      </div>

      <div className="detail-content">
        <div className="detail-main">
          <h1 className="detail-title">{selectedNote.title}</h1>

          <div className="detail-author">
            <div className="author-avatar">
              {selectedNote.author.nickname[0]}
            </div>
            <div className="author-info">
              <span className="author-name">{selectedNote.author.nickname}</span>
              <span className="publish-date">{selectedNote.publishedAt}</span>
            </div>
          </div>

          <div className="detail-stats">
            <span>❤️ 点赞 {formatNumber(selectedNote.stats.likes)}</span>
            <span>⭐ 收藏 {formatNumber(selectedNote.stats.collects)}</span>
            <span>💬 评论 {formatNumber(selectedNote.stats.comments)}</span>
          </div>

          <div className="detail-tabs">
            <button
              className={`tab-btn ${activeTab === 'content' ? 'active' : ''}`}
              onClick={() => setActiveTab('content')}
            >
              笔记内容
            </button>
            <button
              className={`tab-btn ${activeTab === 'analysis' ? 'active' : ''}`}
              onClick={() => setActiveTab('analysis')}
            >
              AI分析
            </button>
          </div>

          {activeTab === 'content' && (
            <div className="content-section">
              <div className="detail-text">
                {selectedNote.content.split('\n').map((line, idx) => (
                  <p key={idx}>{line}</p>
                ))}
              </div>

              <div className="detail-images">
                {selectedNote.images.map((img, idx) => (
                  <div
                    key={idx}
                    className="detail-img"
                    onClick={() => setSelectedImage(img)}
                  >
                    <img src={img} alt="" />
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'analysis' && selectedNote.analysis && (
            <div className="analysis-section">
              <div className="sentiment-overview">
                <h4>情感分析</h4>
                <div className="sentiment-chart">
                  <div className="sentiment-item positive">
                    <span className="sentiment-percent">
                      {selectedNote.analysis.sentiment.positive}%
                    </span>
                    <span className="sentiment-label">正面</span>
                    <div
                      className="sentiment-bar"
                      style={{ width: `${selectedNote.analysis.sentiment.positive}%` }}
                    />
                  </div>
                  <div className="sentiment-item neutral">
                    <span className="sentiment-percent">
                      {selectedNote.analysis.sentiment.neutral}%
                    </span>
                    <span className="sentiment-label">中性</span>
                    <div
                      className="sentiment-bar"
                      style={{ width: `${selectedNote.analysis.sentiment.neutral}%` }}
                    />
                  </div>
                  <div className="sentiment-item negative">
                    <span className="sentiment-percent">
                      {selectedNote.analysis.sentiment.negative}%
                    </span>
                    <span className="sentiment-label">负面</span>
                    <div
                      className="sentiment-bar"
                      style={{ width: `${selectedNote.analysis.sentiment.negative}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="key-points">
                <h4>核心观点</h4>
                <ul>
                  {selectedNote.analysis.keyPoints.map((point, idx) => (
                    <li key={idx}>{point}</li>
                  ))}
                </ul>
              </div>

              <div className="keywords-section">
                <h4>关键词</h4>
                <div className="keywords">
                  {selectedNote.analysis.keywords.map((keyword, idx) => (
                    <span key={idx} className="keyword-tag">{keyword}</span>
                  ))}
                </div>
              </div>

              <div className="summary-section">
                <h4>总结</h4>
                <p>{selectedNote.analysis.summary}</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {selectedImage && (
        <div className="image-modal" onClick={() => setSelectedImage(null)}>
          <img src={selectedImage} alt="" />
          <button className="close-modal">✕</button>
        </div>
      )}
    </div>
  );
};

export default NoteDetail;
