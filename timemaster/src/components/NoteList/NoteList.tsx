import React from 'react';
import { useNoteStore } from '../../store/noteStore';
import { NoteWithAnalysis } from '../../types/note';
import './NoteList.css';

const NoteList: React.FC = () => {
  const { notes, searchQuery, selectNote, deleteNote, setViewMode } = useNoteStore();

  const filteredNotes = notes.filter(note =>
    note.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    note.author.nickname.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const formatNumber = (num: number) => {
    if (num >= 10000) {
      return (num / 10000).toFixed(1) + 'w';
    }
    return num.toString();
  };

  const handleDelete = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (confirm('确定要删除这条笔记吗？')) {
      deleteNote(id);
    }
  };

  return (
    <div className="note-list">
      <div className="note-list-header">
        <h2>我的笔记</h2>
        <div className="search-box">
          <input
            type="text"
            placeholder="搜索笔记..."
            value={searchQuery}
            onChange={(e) => useNoteStore.getState().setSearchQuery(e.target.value)}
          />
          <span className="search-icon">🔍</span>
        </div>
      </div>

      <div className="note-cards">
        {filteredNotes.map((note) => (
          <div
            key={note.id}
            className="note-card"
            onClick={() => selectNote(note)}
          >
            <div className="note-card-images">
              {note.images.slice(0, 3).map((img, idx) => (
                <div key={idx} className="note-card-img">
                  <img src={img} alt="" />
                  {idx === 2 && note.images.length > 3 && (
                    <div className="more-overlay">+{note.images.length - 3}</div>
                  )}
                </div>
              ))}
            </div>

            <div className="note-card-content">
              <h3 className="note-card-title">{note.title}</h3>
              <p className="note-card-author">
                <span className="author-avatar">{note.author.nickname[0]}</span>
                {note.author.nickname}
              </p>

              <div className="note-card-stats">
                <span>❤️ {formatNumber(note.stats.likes)}</span>
                <span>⭐ {formatNumber(note.stats.collects)}</span>
                <span>💬 {formatNumber(note.stats.comments)}</span>
              </div>

              {note.analysis && (
                <div className="note-card-sentiment">
                  <div className="sentiment-bar">
                    <div
                      className="sentiment-positive"
                      style={{ width: `${note.analysis.sentiment.positive}%` }}
                    />
                    <div
                      className="sentiment-neutral"
                      style={{ width: `${note.analysis.sentiment.neutral}%` }}
                    />
                    <div
                      className="sentiment-negative"
                      style={{ width: `${note.analysis.sentiment.negative}%` }}
                    />
                  </div>
                  <span className="sentiment-label">
                    正面 {note.analysis.sentiment.positive}%
                  </span>
                </div>
              )}

              <div className="note-card-actions">
                <span className="note-date">{note.publishedAt}</span>
                <button
                  className="delete-btn"
                  onClick={(e) => handleDelete(e, note.id)}
                >
                  🗑️
                </button>
              </div>
            </div>
          </div>
        ))}

        {filteredNotes.length === 0 && (
          <div className="empty-state">
            <p>暂无笔记</p>
            <button onClick={() => setViewMode('create')}>开始抓取第一条笔记</button>
          </div>
        )}
      </div>
    </div>
  );
};

export default NoteList;
