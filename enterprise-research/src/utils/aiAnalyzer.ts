import axios from 'axios';
import type { ExtractedFinancialData } from '../store';

const AI_API_URL = 'https://api.minimaxi.com/anthropic/v1/messages';
const AI_MODEL = 'MiniMax-M2.7';

const SYSTEM_PROMPT = `你是一个专业的企业财务分析师。你的任务是从企业年报文本中提取关键财务数据。

请从文本中提取以下指标（单位：百万元人民币，如果文本中以"万元"或"元"给出，请相应转换）：
- 营业收入（revenue）
- 净利润（netProfit）
- 总资产（totalAssets）
- 总负债（totalLiabilities）
- 净资产/股东权益（shareholdersEquity）
- 资产负债率（debtToAssetRatio）
- 毛利率（grossMargin，百分比）
- 净利率（netMargin，百分比）
- 净资产收益率/ROE（roe，百分比）
- 净资产收益率/ROA（roa，百分比）
- 经营活动现金流（operatingCashFlow）
- 研发费用（rdExpense）
- 自由现金流（freeCashFlow）

同时识别：
- 业务分部收入（segmentRevenue）：列出各业务板块名称和收入金额
- 风险因素（riskFactors）：列出主要风险
- 管理层讨论与分析（managementDiscussion）：简要总结

请以JSON格式输出，字段名为英文。数值字段返回数字（百分比转为小数，如35.5%返回0.355）。如果某项数据无法找到或文本中未提及，返回null。`;

export async function extractWithAI(text: string, apiKey: string): Promise<ExtractedFinancialData> {
  const truncatedText = text.substring(0, 8000);

  const response = await axios.post(
    AI_API_URL,
    {
      model: AI_MODEL,
      messages: [
        { role: 'user', content: `请分析以下年报文本，提取财务数据：\n\n${truncatedText}` }
      ],
      system_prompt: SYSTEM_PROMPT,
      max_tokens: 2048,
    },
    {
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      timeout: 60000,
    }
  );

  const content = response.data.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error('AI 返回内容为空');
  }

  return parseAIResponse(content);
}

function parseAIResponse(content: string): ExtractedFinancialData {
  try {
    const jsonMatch = content.match(/```(?:json)?\s*([\s\S]*?)```/) || [null, content];
    const jsonStr = jsonMatch[1].trim();

    const data = JSON.parse(jsonStr);

    return {
      revenue: data.revenue ?? null,
      netProfit: data.netProfit ?? null,
      totalAssets: data.totalAssets ?? null,
      totalLiabilities: data.totalLiabilities ?? null,
      shareholdersEquity: data.shareholdersEquity ?? null,
      debtToAssetRatio: data.debtToAssetRatio ?? null,
      grossMargin: normalizePercentage(data.grossMargin),
      netMargin: normalizePercentage(data.netMargin),
      roe: normalizePercentage(data.roe),
      roa: normalizePercentage(data.roa),
      operatingCashFlow: data.operatingCashFlow ?? null,
      rdExpense: data.rdExpense ?? null,
      freeCashFlow: data.freeCashFlow ?? null,
      segmentRevenue: data.segmentRevenue ?? null,
      riskFactors: data.riskFactors ?? null,
      managementDiscussion: data.managementDiscussion ?? null,
    };
  } catch (err) {
    console.error('解析 AI 返回失败:', err);
    throw new Error('解析 AI 返回格式失败');
  }
}

function normalizePercentage(value: number | null | undefined): number | null {
  if (value === null || value === undefined) return null;
  if (value > 1) return value / 100;
  return value;
}