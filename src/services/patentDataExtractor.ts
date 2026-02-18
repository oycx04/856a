/**
 * 专利数据提取器
 * 从各数据源爬取专利信息，输出符合 API-Data-Models-Backup.md 定义的 JSON 格式
 */

import { FirecrawlAdapter, ScrapeResult } from '../adapters/firecrawlAdapter';

// ============ 类型定义 (符合 API-Data-Models-Backup.md) ============

export interface PatentRiskTag {
  label: string;
  level: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  color: 'red' | 'orange' | 'yellow' | 'green';
}

export interface PatentCardView {
  id: string;
  title_en: string;
  title_cn?: string;
  patent_no: string;
  country_code: string;
  country_name: string;
  thumbnail_url: string;
  thumbnail_unavailable_reason?: string;
  risk_tags: PatentRiskTag[];
}

export interface PatentTimeline {
  date: string;
  title: string;
  sub_info?: string;
  is_highlight?: boolean;
  is_future?: boolean;
  status: 'completed' | 'current' | 'future';
  step?: number;
}

export interface PatentDetailView {
  status_badge: {
    label: string;
    color: string;
  };
  visual_comparison?: {
    user_upload_crop: string;
    patent_drawing: string;
    similarity_score: number;
  };
  timeline: PatentTimeline[];
  classification_info: {
    type: string;
    jurisdiction: string;
    class_code: string;
    class_desc: string;
    sub_class_desc?: string;
  };
  people: {
    assignee: string[];
    applicant: string[];
  };
  all_drawings: string[];
}

export interface PatentResult {
  card_view: PatentCardView;
  detail_view?: PatentDetailView;
}

// ============ 数据源配置 ============

interface DataSourceConfig {
  name: string;
  searchUrl: (query: string) => string;
  detailUrlPattern: RegExp;
  extractLinks: (markdown: string, html: string) => string[];
  extractPatentData: (markdown: string, html: string, url: string, images: string[]) => Partial<PatentResult> | null;
}

// Google Patents 配置
const GOOGLE_PATENTS_CONFIG: DataSourceConfig = {
  name: 'Google Patents',
  searchUrl: (q) => `https://patents.google.com/?q=${encodeURIComponent(q)}&type=DESIGN`,
  detailUrlPattern: /patents\.google\.com\/patent\/([A-Z0-9]+)/i,
  
  extractLinks: (markdown, html) => {
    const links: string[] = [];
    // 从 markdown 中提取专利链接
    const linkRegex = /https:\/\/patents\.google\.com\/patent\/([A-Z0-9]+)(?:\/[a-z]{2})?/gi;
    let match;
    while ((match = linkRegex.exec(markdown + html)) !== null) {
      const url = match[0].replace(/\/[a-z]{2}$/, '/en'); // 统一使用英文版
      if (!links.includes(url)) {
        links.push(url);
      }
    }
    return links;
  },
  
  extractPatentData: (markdown, html, url, images) => {
    // 提取专利号
    const patentNoMatch = url.match(/\/patent\/([A-Z0-9]+)/i);
    if (!patentNoMatch) return null;
    const patentNo = patentNoMatch[1];
    
    // 提取国家代码
    const countryCode = patentNo.substring(0, 2);
    const countryMap: Record<string, string> = {
      'US': '美国', 'CN': '中国', 'EP': '欧盟', 'JP': '日本',
      'KR': '韩国', 'DE': '德国', 'GB': '英国', 'FR': '法国',
    };
    
    // 提取标题
    const titleMatch = markdown.match(/^#\s*(.+?)(?:\n|$)/m) ||
                       markdown.match(/Title[:\s]+([^\n]+)/i);
    const title = titleMatch ? titleMatch[1].trim() : patent