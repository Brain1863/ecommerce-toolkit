import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface Company {
  id: string;
  name: string;
  stockCode?: string;
  industry?: string;
  createdAt: string;
}

export interface Report {
  id: string;
  companyId: string;
  companyName: string;
  year: number;
  title: string;
  content: string;
  extractedData: ExtractedFinancialData | null;
  sourceType: 'pdf' | 'api';
  createdAt: string;
}

export interface ExtractedFinancialData {
  revenue?: number;
  netProfit?: number;
  totalAssets?: number;
  totalLiabilities?: number;
  shareholdersEquity?: number;
  debtToAssetRatio?: number;
  grossMargin?: number;
  netMargin?: number;
  roe?: number;
  roa?: number;
  operatingCashFlow?: number;
  rdExpense?: number;
  freeCashFlow?: number;
  segmentRevenue?: Array<{
    segment: string;
    revenue: number;
    yoyChangePct?: number;
    sharePct?: number;
  }>;
  riskFactors?: string[];
  managementDiscussion?: string;
}

interface AppState {
  companies: Company[];
  reports: Report[];
  currentCompanyId: string | null;
  isLoading: boolean;
  error: string | null;

  // Actions
  addCompany: (name: string, stockCode?: string) => Company;
  removeCompany: (id: string) => void;
  setCurrentCompany: (id: string | null) => void;
  addReport: (report: Omit<Report, 'id' | 'createdAt'>) => Report;
  removeReport: (id: string) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      companies: [],
      reports: [],
      currentCompanyId: null,
      isLoading: false,
      error: null,

      addCompany: (name, stockCode) => {
        const company: Company = {
          id: crypto.randomUUID(),
          name,
          stockCode,
          createdAt: new Date().toISOString(),
        };
        set((state) => ({ companies: [...state.companies, company] }));
        return company;
      },

      removeCompany: (id) => {
        set((state) => ({
          companies: state.companies.filter((c) => c.id !== id),
          reports: state.reports.filter((r) => r.companyId !== id),
          currentCompanyId: state.currentCompanyId === id ? null : state.currentCompanyId,
        }));
      },

      setCurrentCompany: (id) => set({ currentCompanyId: id }),

      addReport: (reportData) => {
        const report: Report = {
          ...reportData,
          id: crypto.randomUUID(),
          createdAt: new Date().toISOString(),
        };
        set((state) => ({ reports: [...state.reports, report] }));
        return report;
      },

      removeReport: (id) => {
        set((state) => ({
          reports: state.reports.filter((r) => r.id !== id),
        }));
      },

      setLoading: (loading) => set({ isLoading: loading }),
      setError: (error) => set({ error }),
    }),
    {
      name: 'enterprise-research-storage',
      partialize: (state) => ({
        companies: state.companies,
        reports: state.reports,
      }),
    }
  )
);
