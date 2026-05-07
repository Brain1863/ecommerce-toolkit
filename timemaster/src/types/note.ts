// 小红书笔记类型定义

export interface Author {
  id: string;
  nickname: string;
  avatar?: string;
}

export interface NoteStats {
  likes: number;
  collects: number;
  comments: number;
}

export interface Note {
  id: string;
  url: string;
  title: string;
  content: string;
  author: Author;
  images: string[];
  stats: NoteStats;
  publishedAt: string;
  createdAt: string;
}

export interface Comment {
  id: string;
  userId: string;
  nickname: string;
  avatar?: string;
  content: string;
  likes: number;
  createdAt: string;
  replies?: Comment[];
}

export interface SentimentAnalysis {
  positive: number;
  neutral: number;
  negative: number;
}

export interface NoteAnalysis {
  sentiment: SentimentAnalysis;
  keyPoints: string[];
  keywords: string[];
  summary: string;
}

export interface NoteWithAnalysis extends Note {
  analysis?: NoteAnalysis;
  comments?: Comment[];
}

export interface AppSettings {
  savePath: string;
  apiKey: string;
  apiProvider: 'openai' | 'claude' | 'custom';
  theme: 'light' | 'dark' | 'system';
}

export type ViewMode = 'list' | 'create' | 'detail' | 'settings';
