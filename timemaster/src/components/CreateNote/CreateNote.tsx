import React, { useState } from 'react';
import { useNoteStore } from '../../store/noteStore';
import { v4 as uuidv4 } from 'uuid';
import './CreateNote.css';

const CreateNote: React.FC = () => {
  const { addNote, setViewMode, setSearchQuery } = useNoteStore();
  const [url, setUrl] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [progress, setProgress] = useState(0);

  const validateUrl = (inputUrl: string) => {
    const pattern = /^https:\/\/www\.xiaohongshu\.com\/explore\/[a-zA-Z0-9]+/;
    return pattern.test(inputUrl);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!url.trim()) {
      setError('请输入小红书笔记URL');
      return;
    }

    if (!validateUrl(url)) {
      setError('请输入有效的小红书笔记URL，格式：https://www.xiaohongshu.com/explore/xxxxx');
      return;
    }

    setIsLoading(true);
    setProgress(10);

    // 模拟抓取过程
    try {
      // 模拟网络延迟
      await new Promise(resolve => setTimeout(resolve, 1000));
      setProgress(30);

      await new Promise(resolve => setTimeout(resolve, 800));
      setProgress(50);

      await new Promise(resolve => setTimeout(resolve, 600));
      setProgress(70);

      // 模拟抓取成功，创建新笔记
      const newNote = {
        id: uuidv4(),
        url,
        title: '新抓取的笔记 - ' + new Date().toLocaleDateString(),
        content: '这是一篇新抓取的小红书笔记内容...\n\n实际抓取时，这里会显示笔记的正文内容。',
        author: {
          id: 'new_user',
          nickname: '新用户'
        },
        images: [],
        stats: {
          likes: 0,
          collects: 0,
          comments: 0
        },
        publishedAt: new Date().toLocaleDateString(),
        createdAt: new Date().toISOString(),
        analysis: {
          sentiment: {
            positive: 0,
            neutral: 0,
            negative: 0
          },
          keyPoints: [],
          keywords: [],
          summary: '暂无分析数据'
        }
      };

      await new Promise(resolve => setTimeout(resolve, 500));
      setProgress(100);

      addNote(newNote);
      setSearchQuery('');

      setTimeout(() => {
        setIsLoading(false);
        setUrl('');
        setProgress(0);
        setViewMode('list');
      }, 500);

    } catch (err) {
      setError('抓取失败，请检查URL是否正确');
      setIsLoading(false);
      setProgress(0);
    }
  };

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      setUrl(text);
    } catch (err) {
      console.log('无法读取剪贴板');
    }
  };

  return (
    <div className="create-note">
      <div className="create-header">
        <button className="back-btn" onClick={() => setViewMode('list')}>
          ← 返回
        </button>
        <h2>新建笔记</h2>
      </div>

      <div className="create-form">
        <div className="url-input-group">
          <label>小红书笔记URL</label>
          <div className="input-wrapper">
            <input
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://www.xiaohongshu.com/explore/xxxxx"
              disabled={isLoading}
            />
            <button
              className="paste-btn"
              onClick={handlePaste}
              disabled={isLoading}
              title="从剪贴板粘贴"
            >
              📋
            </button>
          </div>
          {error && <p className="error-message">{error}</p>}
        </div>

        {isLoading && (
          <div className="progress-section">
            <div className="progress-bar">
              <div className="progress-fill" style={{ width: `${progress}%` }} />
            </div>
            <p className="progress-text">
              {progress < 30 && '正在验证URL...'}
              {progress >= 30 && progress < 50 && '正在抓取笔记内容...'}
              {progress >= 50 && progress < 70 && '正在下载图片...'}
              {progress >= 70 && progress < 100 && '正在分析评论...'}
              {progress === 100 && '完成！'}
            </p>
          </div>
        )}

        <button
          className="submit-btn"
          onClick={handleSubmit}
          disabled={isLoading || !url.trim()}
        >
          {isLoading ? '抓取中...' : '开始抓取'}
        </button>
      </div>

      <div className="tips-section">
        <h4>💡 使用提示</h4>
        <ul>
          <li>支持抓取公开的小红书笔记</li>
          <li>笔记URL格式：https://www.xiaohongshu.com/explore/xxxxx</li>
          <li>点击📋按钮可一键从剪贴板粘贴URL</li>
          <li>抓取完成后会自动保存到本地</li>
        </ul>
      </div>
    </div>
  );
};

export default CreateNote;
