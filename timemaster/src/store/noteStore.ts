import { create } from 'zustand';
import { NoteWithAnalysis, AppSettings, ViewMode } from '../types/note';

// 模拟一些示例数据
const mockNotes: NoteWithAnalysis[] = [
  {
    id: '1',
    url: 'https://www.xiaohongshu.com/explore/xxx123',
    title: '必看！5个让你皮肤变好的小习惯',
    content: '姐妹们，今天来分享一些护肤小技巧...\n\n1. 每天坚持用温水洗脸\n2. 不要熬夜，11点前睡觉\n3. 多喝水，每天8杯水\n4. 注意防晒，紫外线是皮肤杀手\n5. 坚持敷面膜，一周2-3次',
    author: {
      id: 'user1',
      nickname: '护肤达人小美',
      avatar: 'https://img.xiaohongshu.com/avatar/xxx.jpg'
    },
    images: [
      'https://img.xiaohongshu.com/discovery/item/xxx1.jpg',
      'https://img.xiaohongshu.com/discovery/item/xxx2.jpg',
      'https://img.xiaohongshu.com/discovery/item/xxx3.jpg'
    ],
    stats: {
      likes: 15420,
      collects: 8920,
      comments: 456
    },
    publishedAt: '2024-01-15',
    createdAt: '2024-01-15T10:30:00Z',
    analysis: {
      sentiment: {
        positive: 78,
        neutral: 18,
        negative: 4
      },
      keyPoints: [
        '方法简单易行，适合日常坚持',
        '温洗脸对敏感肌很友好',
        '防晒很重要，大部分人忽视了',
        '睡眠对皮肤影响很大',
        '需要长期坚持才能见效'
      ],
      keywords: ['护肤', '生活习惯', '变美', '坚持', '敏感肌'],
      summary: '这篇笔记分享了5个日常护肤小习惯，内容实用简单，受到用户广泛好评。大部分评论表示会尝试这些方法，整体情感倾向积极正面。'
    },
    comments: [
      {
        id: 'c1',
        userId: 'u1',
        nickname: '小红薯123',
        content: '已经坚持了一个月，皮肤真的变好了！',
        likes: 256,
        createdAt: '2024-01-15T12:00:00Z'
      },
      {
        id: 'c2',
        userId: 'u2',
        nickname: '美容爱好者',
        content: '第五条真的很重要，防晒做得好，皮肤老得慢',
        likes: 189,
        createdAt: '2024-01-15T14:30:00Z'
      }
    ]
  },
  {
    id: '2',
    url: 'https://www.xiaohongshu.com/explore/yyy456',
    title: '平价好物分享｜学生党必看！',
    content: '作为学生党，给大家分享一些平价好物...\n\n1. 完美日记唇釉 - 颜色好看还不贵\n2. 悦诗风吟绿茶水乳 - 适合学生党\n3. 芙丽芳丝洗面奶 - 温和不刺激',
    author: {
      id: 'user2',
      nickname: '学生党省钱攻略'
    },
    images: [
      'https://img.xiaohongshu.com/discovery/item/yyy1.jpg',
      'https://img.xiaohongshu.com/discovery/item/yyy2.jpg'
    ],
    stats: {
      likes: 8920,
      collects: 4560,
      comments: 234
    },
    publishedAt: '2024-01-10',
    createdAt: '2024-01-10T08:00:00Z',
    analysis: {
      sentiment: {
        positive: 85,
        neutral: 12,
        negative: 3
      },
      keyPoints: [
        '价格实惠，适合学生党',
        '产品种类丰富',
        '种草效果明显'
      ],
      keywords: ['平价', '学生党', '好物', '护肤', '彩妆'],
      summary: '这是一篇平价好物分享笔记，涵盖护肤和彩妆品类，受到学生党用户的广泛欢迎。'
    }
  },
  {
    id: '3',
    url: 'https://www.xiaohongshu.com/explore/zzz789',
    title: '租房改造｜500块搞定出租屋！',
    content: '租的房子也可以很温馨，今天分享我的租房改造经验...\n\n花费清单：\n- 床品四件套：120元\n- 挂画：80元\n- 地毯：150元\n- 收纳盒：50元\n- 绿植：100元',
    author: {
      id: 'user3',
      nickname: '租房也要精致'
    },
    images: [
      'https://img.xiaohongshu.com/discovery/item/zzz1.jpg',
      'https://img.xiaohongshu.com/discovery/item/zzz2.jpg',
      'https://img.xiaohongshu.com/discovery/item/zzz3.jpg',
      'https://img.xiaohongshu.com/discovery/item/zzz4.jpg'
    ],
    stats: {
      likes: 23500,
      collects: 18900,
      comments: 892
    },
    publishedAt: '2024-01-08',
    createdAt: '2024-01-08T16:00:00Z',
    analysis: {
      sentiment: {
        positive: 92,
        neutral: 6,
        negative: 2
      },
      keyPoints: [
        '改造效果惊艳，颜值很高',
        '花费合理，性价比超高',
        '适合租房党参考',
        '很多单品可以网购',
        '动手能力要求不高'
      ],
      keywords: ['租房改造', '低成本', '温馨', '收纳', '北欧风'],
      summary: '这是一篇非常火的租房改造笔记，作者分享了如何用500元将出租屋变得温馨漂亮。评论区大量用户求链接、求同款，普遍对改造效果表示惊叹和羡慕。'
    }
  }
];

interface NoteStore {
  // 笔记列表
  notes: NoteWithAnalysis[];
  selectedNote: NoteWithAnalysis | null;

  // 视图模式
  viewMode: ViewMode;

  // 设置
  settings: AppSettings;

  // 搜索
  searchQuery: string;

  // Actions
  setViewMode: (mode: ViewMode) => void;
  selectNote: (note: NoteWithAnalysis | null) => void;
  addNote: (note: NoteWithAnalysis) => void;
  deleteNote: (id: string) => void;
  setSearchQuery: (query: string) => void;
  updateSettings: (settings: Partial<AppSettings>) => void;
}

export const useNoteStore = create<NoteStore>((set) => ({
  // 初始状态
  notes: mockNotes,
  selectedNote: null,
  viewMode: 'list',
  searchQuery: '',

  settings: {
    savePath: '',
    apiKey: '',
    apiProvider: 'openai',
    theme: 'light'
  },

  // Actions
  setViewMode: (mode) => set({ viewMode: mode }),

  selectNote: (note) => set({ selectedNote: note, viewMode: note ? 'detail' : 'list' }),

  addNote: (note) => set((state) => ({
    notes: [note, ...state.notes]
  })),

  deleteNote: (id) => set((state) => ({
    notes: state.notes.filter(n => n.id !== id),
    selectedNote: state.selectedNote?.id === id ? null : state.selectedNote
  })),

  setSearchQuery: (query) => set({ searchQuery: query }),

  updateSettings: (newSettings) => set((state) => ({
    settings: { ...state.settings, ...newSettings }
  }))
}));
