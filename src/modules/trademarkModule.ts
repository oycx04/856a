/**
 * 商标检测模块 (图形商标 + 文字商标)
 * 使用 Firecrawl 爬取真实商标数据库进行检索
 * 数据源：Trademarkia, Justia, WIPO, EUIPO, TRO 情报网站等 10+ 个源
 * 
 * 相似度阈值：
 * - 100-70: 疑似侵权 (CRITICAL)
 * - 70-40: 高风险 (HIGH)
 * - <40: 低风险 (LOW)
 * 
 * Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6
 */

import axios from 'axios';
import { config } from '../config';
import { TRADEMARK_DATA_SOURCES, TRO_DATA_SOURCES, KNOWN_TRO_BRANDS, COUNTRY_FLAGS } from '../config/dataSources';
import { SeedResult } from '../models/types';
import {
  GraphicTrademarkDetectionResponse,
  GraphicTrademarkResult,
  GraphicTrademarkFilters,
  TextTrademarkDetectionResponse,
  TextTrademarkResult,
  TextTrademarkSidebarStats,
  TrademarkJurisdiction,
  TimelineItem,
  calculateRiskLevel,
  getRiskLabel,
} from '../models/responses';
import { firecrawlAdapter } from '../adapters/firecrawlAdapter';
import { proxyImageToOSS } from '../services/ossImageProxy';

// 每个数据源爬取的结果数量 - 确保每个模块至少返回 50 个结果
const RESULTS_PER_SOURCE = 8;
const MIN_TOTAL_RESULTS = 50;
const MAX_TOTAL_RESULTS = 100;

interface RawTrademarkData {
  source: string;
  url: string;
  title: string;
  description: string;
  brand: string;
  type: 'text' | 'image';
  logoUrl?: string; // 商标图片 URL
  allLogoUrls?: string[]; // 所有商标图片 URL
}

/**
 * 商标图片 URL 提取规则
 * 根据不同数据源精准提取商标图片
 */
const TRADEMARK_IMAGE_PATTERNS = {
  // Trademarkia: https://static.trademarkia.com/images/{serial_number}
  trademarkia: {
    pattern: /trademarkia\.com\/.*?(\d{8})/i,
    buildUrl: (serial: string) => `https://static.trademarkia.com/images/${serial}`,
  },
  // Justia Trademarks: https://trademarks.justia.com/media/image.php?serial={serial_number}
  justia: {
    pattern: /trademarks\.justia\.com\/.*?(\d{8})/i,
    buildUrl: (serial: string) => `https://trademarks.justia.com/media/image.php?serial=${serial}`,
  },
  // WIPO Global Brand Database
  wipo: {
    pattern: /wipo\.int\/branddb.*?id=(\d+)/i,
    buildUrl: (id: string) => `https://www3.wipo.int/branddb/images/${id}`,
  },
  // EUIPO eSearch Plus
  euipo: {
    pattern: /euipo\.europa\.eu.*?(\d{9})/i,
    buildUrl: (appNo: string) => `https://euipo.europa.eu/eSearch/images/${appNo}`,
  },
  // USPTO TESS
  uspto: {
    pattern: /uspto\.gov.*?serial=(\d+)/i,
    buildUrl: (serial: string) => `https://tsdr.uspto.gov/img/${serial}/large`,
  },
};

export class TrademarkModule {
  private apiClient = axios.create({
    baseURL: config.gemini.baseUrl,
    timeout: 120000,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${config.gemini.apiKey}`,
    },
  });

  /**
   * 图形商标检测 - 基于用户裁剪的 Logo 图片
   */
  async analyzeGraphic(seedResult: SeedResult, cropImage?: string): Promise<GraphicTrademarkDetectionResponse> {
    try {
      // 1. 提取品牌信息
      const brandInfo = this.extractBrandInfo(seedResult);
      console.log(`[TrademarkModule] 检测到品牌: ${brandInfo.brands.join(', ')}`);

      // 2. 搜索所有商标数据源
      const rawResults = await this.searchGraphicTrademarks(brandInfo);
      console.log(`[TrademarkModule] 图形商标搜索结果: ${rawResults.length} 条`);

      // 3. 检查 TRO 风险
      const troInfo = await this.checkTroRisk(brandInfo.brands);

      // 4. AI 分析并结构化
      const analyzedResults = await this.analyzeGraphicResults(rawResults, brandInfo, troInfo);

      // 5. 代理图片到 OSS
      const proxiedResults = await this.proxyGraphicResultImages(analyzedResults);

      // 6. 生成筛选器
      const filters = this.generateGraphicFilters(proxiedResults);

      return {
        module: 'graphic_trademark_detection',
        status: 'completed',
        data: {
          user_context: {
            original_image: seedResult.mainImageUrl || '',
            crop_image: cropImage || seedResult.mainImageUrl || '',
            detected_text: brandInfo.brands[0] || '',
            detected_class: 'Class 09 (Electronics)',
            search_query_used: `${brandInfo.brands[0]} trademark owner class 9`,
          },
          filters,
          results: proxiedResults,
        },
      };
    } catch (error) {
      console.error('[TrademarkModule] 图形商标分析错误:', error);
      return this.emptyGraphicResponse();
    }
  }

  /**
   * 文字商标检测 - 基于产品描述全文
   */
  async analyzeText(seedResult: SeedResult): Promise<TextTrademarkDetectionResponse> {
    try {
      // 1. 获取完整文本
      const fullText = this.getFullText(seedResult);
      console.log(`[TrademarkModule] 文本长度: ${fullText.length} 字符`);

      // 2. 提取关键词
      const keywords = await this.extractKeywordsFromText(fullText);
      console.log(`[TrademarkModule] 提取关键词: ${keywords.length} 个`);

      // 3. 并发搜索每个关键词
      const results: TextTrademarkResult[] = [];
      for (const keyword of keywords.slice(0, 20)) {
        const result = await this.searchKeywordTrademark(keyword, fullText);
        if (result) {
          results.push(result);
        }
      }

      // 4. 生成统计
      const sidebarStats = this.generateSidebarStats(results);

      return {
        module: 'text_trademark_detection',
        status: 'completed',
        data: {
          user_context: {
            full_text: fullText,
            total_suggestions: results.filter(r => r.ai_suggestion).length,
          },
          sidebar_stats: sidebarStats,
          results,
        },
      };
    } catch (error) {
      console.error('[TrademarkModule] 文字商标分析错误:', error);
      return this.emptyTextResponse();
    }
  }

  /**
   * 综合分析 (兼容旧接口)
   */
  async analyze(seedResult: SeedResult): Promise<GraphicTrademarkDetectionResponse> {
    return this.analyzeGraphic(seedResult);
  }

  /**
   * 提取品牌信息
   */
  private extractBrandInfo(seedResult: SeedResult): { brands: string[]; logoDesc: string } {
    const brands: string[] = [];
    let logoDesc = '';

    if (seedResult.textFeatures) {
      if (seedResult.textFeatures.brand) {
        brands.push(seedResult.textFeatures.brand);
      }
      const titleWords = seedResult.textFeatures.title.split(/\s+/);
      brands.push(...titleWords.filter(w => w.length > 2 && /^[A-Z]/.test(w)));
      brands.push(...seedResult.textFeatures.keywords.slice(0, 3));
    }

    if (seedResult.visualFeatures) {
      if (seedResult.visualFeatures.logoText) {
        brands.push(seedResult.visualFeatures.logoText);
      }
      brands.push(...seedResult.visualFeatures.textContent.filter(t => t.length > 2));
      logoDesc = seedResult.visualFeatures.designElements.join(' ');
    }

    const uniqueBrands = [...new Set(brands.map(b => b.toLowerCase()))].slice(0, 5);
    return { brands: uniqueBrands, logoDesc };
  }

  /**
   * 搜索图形商标数据源
   * 使用精准的图片 URL 提取规则
   * 使用 extractTrademarkDataFromMarkdown 从 markdown 中提取结构化数据
   * 改进版：添加直接爬取数据源网站功能
   */
  private async searchGraphicTrademarks(brandInfo: { brands: string[]; logoDesc: string }): Promise<RawTrademarkData[]> {
    const allResults: RawTrademarkData[] = [];
    const searchPromises: Promise<void>[] = [];

    // 1. 直接爬取商标数据源网站
    // 搜索 URL 格式说明：
    // - Trademarkia: https://www.trademarkia.com/search?q=关键词
    // - Justia Trademarks: https://trademarks.justia.com/search?q=关键词
    // - EUIPO eSearch: https://euipo.europa.eu/eSearch/#basic/1+1+1+1/100+100+100+100/关键词
    const directCrawlConfigs = [
      {
        name: 'Trademarkia (直接爬取)',
        baseUrl: 'https://www.trademarkia.com',
        searchPath: '/search?q={query}',
      },
      {
        name: 'Justia Trademarks (直接爬取)',
        baseUrl: 'https://trademarks.justia.com',
        searchPath: '/search?q={query}',
      },
    ];

    // 直接爬取数据源
    for (const brand of brandInfo.brands.slice(0, 2)) {
      for (const config of directCrawlConfigs) {
        const promise = (async () => {
          try {
            console.log(`[TrademarkModule] 直接爬取数据源: ${config.name} - ${brand}`);
            
            const crawlResult = await firecrawlAdapter.crawlDataSourceSearch(
              config.baseUrl,
              config.searchPath,
              brand,
              {
                maxResults: 10,
                timeout: 20000,
                waitFor: 3000,
                extractPatentData: false,
              }
            );

            if (crawlResult.success && crawlResult.results.length > 0) {
              for (const item of crawlResult.results) {
                const logoUrls = this.extractTrademarkImages(item.url, item.markdown, config.name);
                const extractedData = firecrawlAdapter.extractTrademarkDataFromMarkdown(item.markdown, item.url);
                const extractedName = Array.isArray(extractedData.name) ? extractedData.name[0] : extractedData.name;
                
                allResults.push({
                  source: config.name,
                  url: item.url,
                  title: extractedName || item.title || '',
                  description: item.description || '',
                  brand: extractedName || brand,
                  type: 'text',
                  logoUrl: logoUrls[0] || '',
                  allLogoUrls: logoUrls,
                });
              }
              console.log(`[TrademarkModule] ${config.name} 直接爬取返回 ${crawlResult.results.length} 条`);
            }
          } catch (error) {
            console.warn(`[TrademarkModule] ${config.name} 直接爬取失败:`, error);
          }
        })();
        searchPromises.push(promise);
      }
    }

    // 2. 搜索文字商标源（通过搜索引擎）
    for (const brand of brandInfo.brands) {
      for (const source of TRADEMARK_DATA_SOURCES.text) {
        const promise = (async () => {
          try {
            const query = source.searchQuery(brand);
            const result = await firecrawlAdapter.search(query, { 
              limit: RESULTS_PER_SOURCE, 
              timeout: 12000,
              scrapeContent: true, // 获取 markdown, html, links
            });
            if (result.success) {
              for (const item of result.results) {
                // 避免重复
                if (allResults.some(r => r.url === item.url)) continue;
                
                // 精准提取商标图片 URL
                const logoUrls = this.extractTrademarkImages(item.url, item.markdown || '', source.name);
                const mainLogo = logoUrls[0] || '';
                
                // 使用 firecrawlAdapter 的新方法从 markdown 中提取结构化商标数据
                const extractedData = firecrawlAdapter.extractTrademarkDataFromMarkdown(
                  item.markdown || '', 
                  item.url
                );
                
                // 确保提取的数据是字符串类型
                const extractedName = Array.isArray(extractedData.name) ? extractedData.name[0] : extractedData.name;
                const extractedGoods = Array.isArray(extractedData.goodsServices) ? extractedData.goodsServices[0] : extractedData.goodsServices;
                
                allResults.push({
                  source: source.name,
                  url: item.url,
                  title: extractedName || item.title,
                  description: item.description || extractedGoods || '',
                  brand: extractedName || brand,
                  type: 'text',
                  logoUrl: mainLogo,
                  allLogoUrls: logoUrls,
                });
              }
            }
          } catch {
            // 忽略单个源错误
          }
        })();
        searchPromises.push(promise);
      }
    }

    // 3. 搜索图形商标源
    for (const source of TRADEMARK_DATA_SOURCES.image) {
      const promise = (async () => {
        try {
          const query = source.searchQuery(brandInfo.logoDesc);
          const result = await firecrawlAdapter.search(query, { 
            limit: RESULTS_PER_SOURCE, 
            timeout: 12000,
            scrapeContent: true,
          });
          if (result.success) {
            for (const item of result.results) {
              const logoUrls = this.extractTrademarkImages(item.url, item.markdown || '', source.name);
              
              // 使用 firecrawlAdapter 的新方法从 markdown 中提取结构化商标数据
              const extractedData = firecrawlAdapter.extractTrademarkDataFromMarkdown(
                item.markdown || '', 
                item.url
              );
              
              // 确保提取的数据是字符串类型
              const extractedName = Array.isArray(extractedData.name) ? extractedData.name[0] : extractedData.name;
              const extractedGoods = Array.isArray(extractedData.goodsServices) ? extractedData.goodsServices[0] : extractedData.goodsServices;
              
              allResults.push({
                source: source.name,
                url: item.url,
                title: extractedName || item.title,
                description: item.description || extractedGoods || '',
                brand: extractedName || 'logo',
                type: 'image',
                logoUrl: logoUrls[0] || '',
                allLogoUrls: logoUrls,
              });
            }
          }
        } catch {
          // 忽略错误
        }
      })();
      searchPromises.push(promise);
    }

    await Promise.all(searchPromises);

    // 补充搜索
    if (allResults.length < MIN_TOTAL_RESULTS) {
      await this.supplementTrademarkSearch(brandInfo.brands[0], allResults);
    }

    return allResults;
  }

  /**
   * 精准提取商标图片 URL
   * 根据不同数据源使用不同的提取规则
   */
  private extractTrademarkImages(url: string, markdown: string, sourceName: string): string[] {
    const images: string[] = [];
    
    // 1. 尝试从 URL 推断商标图片
    for (const [key, rule] of Object.entries(TRADEMARK_IMAGE_PATTERNS)) {
      const match = url.match(rule.pattern);
      if (match && match[1]) {
        const inferredUrl = rule.buildUrl(match[1]);
        images.push(inferredUrl);
        console.log(`[TrademarkModule] 从 ${key} URL 推断图片: ${inferredUrl}`);
        break;
      }
    }
    
    // 2. 从 markdown 中提取商标图片
    if (markdown) {
      const imageRegex = /!\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
      let match;
      
      while ((match = imageRegex.exec(markdown)) !== null) {
        let imgUrl = match[2];
        const alt = match[1].toLowerCase();
        
        // 跳过无效图片
        if (imgUrl.startsWith('data:')) continue;
        if (imgUrl.includes('pixel') || imgUrl.includes('sprite') || imgUrl.includes('icon')) continue;
        if (imgUrl.includes('logo') && !this.isTrademarkImageDomain(imgUrl)) continue;
        
        // 处理相对 URL
        if (imgUrl.startsWith('//')) {
          imgUrl = 'https:' + imgUrl;
        }
        
        // 优先选择商标图片域名
        const isTrademarkImage = this.isTrademarkImageDomain(imgUrl) ||
          alt.includes('trademark') ||
          alt.includes('logo') ||
          alt.includes('mark') ||
          alt.includes('brand');
        
        if (isTrademarkImage && !images.includes(imgUrl)) {
          images.push(imgUrl);
        }
      }
    }
    
    // 3. 特殊处理：从 og:image 元数据提取
    const ogImageMatch = markdown.match(/og:image['":\s]+([^'"\s]+)/i);
    if (ogImageMatch && ogImageMatch[1] && !images.includes(ogImageMatch[1])) {
      images.push(ogImageMatch[1]);
    }
    
    return images;
  }
  
  /**
   * 判断是否是商标图片域名
   */
  private isTrademarkImageDomain(url: string): boolean {
    const trademarkDomains = [
      'static.trademarkia.com',
      'trademarks.justia.com/media',
      'wipo.int/branddb',
      'euipo.europa.eu',
      'tsdr.uspto.gov',
      'ipo.gov.uk',
      'tmdn.org',
    ];
    return trademarkDomains.some(domain => url.includes(domain));
  }

  /**
   * 补充商标搜索
   */
  private async supplementTrademarkSearch(brand: string, results: RawTrademarkData[]): Promise<void> {
    const queries = [
      `"${brand}" trademark registration worldwide`,
      `"${brand}" brand owner intellectual property`,
    ];

    for (const query of queries) {
      if (results.length >= MIN_TOTAL_RESULTS) break;
      try {
        const result = await firecrawlAdapter.search(query, { limit: 10, timeout: 10000 });
        if (result.success) {
          for (const item of result.results) {
            if (results.length >= MIN_TOTAL_RESULTS) break;
            results.push({
              source: 'Supplemental',
              url: item.url,
              title: item.title,
              description: item.description || '',
              brand,
              type: 'text',
            });
          }
        }
      } catch {
        // 忽略
      }
    }
  }

  /**
   * 检查 TRO 风险
   */
  private async checkTroRisk(brands: string[]): Promise<{ troHit: boolean; troLawFirm?: string; troRiskLevel?: string }> {
    // 首先检查已知品牌数据库
    for (const brand of brands) {
      const knownBrand = KNOWN_TRO_BRANDS[brand.toLowerCase()];
      if (knownBrand) {
        console.log(`[TrademarkModule] 命中已知 TRO 品牌: ${brand}`);
        return {
          troHit: true,
          troLawFirm: knownBrand.lawFirm,
          troRiskLevel: knownBrand.riskLevel,
        };
      }
    }

    // 搜索 TRO 情报源
    for (const brand of brands.slice(0, 2)) {
      for (const source of TRO_DATA_SOURCES.slice(0, 5)) {
        try {
          const query = source.searchQuery(brand);
          const result = await firecrawlAdapter.search(query, { limit: 3, timeout: 10000 });
          if (result.success && result.results.length > 0) {
            const troAnalysis = await this.analyzeTroResults(brand, result.results);
            if (troAnalysis.isTro) {
              return { troHit: true, troLawFirm: troAnalysis.lawFirm, troRiskLevel: 'high' };
            }
          }
        } catch {
          // 忽略
        }
      }
    }

    return { troHit: false };
  }

  /**
   * 分析 TRO 搜索结果
   */
  private async analyzeTroResults(brand: string, results: { url: string; title: string; description?: string }[]): Promise<{ isTro: boolean; lawFirm?: string }> {
    const resultsText = results.map(r => `${r.title}: ${r.description || ''}`).join('\n');

    const prompt = `分析以下搜索结果，判断品牌 "${brand}" 是否有 TRO（临时限制令）记录。

搜索结果:
${resultsText}

返回 JSON: { "isTro": true/false, "lawFirm": "律所名称或null" }`;

    try {
      const response = await this.apiClient.post('/chat/completions', {
        model: config.gemini.model,
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.3,
        max_tokens: 400000,
      });
      const text = response.data.choices[0]?.message?.content || '';
      const match = text.match(/\{[\s\S]*\}/);
      if (match) {
        const parsed = JSON.parse(match[0]);
        if (parsed.isTro) return { isTro: true, lawFirm: parsed.lawFirm };
      }
    } catch {
      // 忽略
    }
    return { isTro: false };
  }

  /**
   * AI 分析图形商标结果
   */
  private async analyzeGraphicResults(
    rawResults: RawTrademarkData[],
    _brandInfo: { brands: string[] },
    troInfo: { troHit: boolean; troLawFirm?: string }
  ): Promise<GraphicTrademarkResult[]> {
    if (rawResults.length === 0) return [];

    const batchSize = 15;
    const results: GraphicTrademarkResult[] = [];
    const seenRegNos = new Set<string>(); // 用于去重

    for (let i = 0; i < rawResults.length; i += batchSize) {
      const batch = rawResults.slice(i, i + batchSize);
      const batchResults = await this.analyzeGraphicBatch(batch, troInfo);
      
      // 去重：确保注册号唯一，跳过重复的商标
      for (const result of batchResults) {
        const regNo = result.card_view.reg_no;
        
        // 如果注册号已存在，跳过该结果（不添加到结果中）
        if (seenRegNos.has(regNo)) {
          console.log(`[TrademarkModule] 跳过重复注册号: ${regNo}`);
          continue; // 跳过，不添加到结果中
        }
        
        seenRegNos.add(regNo);
        results.push(result);
      }
    }

    return results;
  }

  /**
   * 分析一批图形商标
   */
  private async analyzeGraphicBatch(
    batch: RawTrademarkData[],
    troInfo: { troHit: boolean; troLawFirm?: string }
  ): Promise<GraphicTrademarkResult[]> {
    const batchText = batch.map((r, i) =>
      `${i + 1}. [${r.source}] ${r.title}\n   品牌: ${r.brand}\n   描述: ${r.description.substring(0, 150)}`
    ).join('\n\n');

    const prompt = `分析以下商标搜索结果，提取结构化信息。

搜索结果:
${batchText}

返回 JSON 数组：
[
  {
    "index": 1,
    "brand_name": "品牌名",
    "owner": "权利人",
    "reg_no": "注册号",
    "country_code": "US/EU/CN等",
    "status": "已注册/申请中/终止",
    "confidence": 0-100,
    "nice_classes": ["09", "25"],
    "filing_date": "YYYY-MM-DD",
    "registration_date": "YYYY-MM-DD"
  }
]`;

    try {
      const response = await this.apiClient.post('/chat/completions', {
        model: config.gemini.model,
        messages: [
          { role: 'system', content: '你是商标分析专家。返回严格 JSON 格式。' },
          { role: 'user', content: prompt },
        ],
        temperature: 0.3,
        max_tokens: 400000,
      });

      const text = response.data.choices[0]?.message?.content || '';
      const match = text.match(/\[[\s\S]*\]/);
      if (!match) return [];

      const parsed = JSON.parse(match[0]);
      return parsed.map((item: Record<string, unknown>, idx: number) => {
        const rawItem = batch[typeof item.index === 'number' ? (item.index as number) - 1 : idx] || batch[idx];
        return this.buildGraphicResult(item, rawItem, troInfo);
      });
    } catch {
      return [];
    }
  }

  /**
   * 构建图形商标结果
   */
  private buildGraphicResult(
    aiData: Record<string, unknown>,
    rawData: RawTrademarkData,
    troInfo: { troHit: boolean; troLawFirm?: string }
  ): GraphicTrademarkResult {
    const confidence = typeof aiData.confidence === 'number' ? aiData.confidence : 50;
    const countryCode = String(aiData.country_code || 'US').toUpperCase();
    const status = String(aiData.status || '已注册');
    const isTro = troInfo.troHit && rawData.brand.toLowerCase() === (aiData.brand_name as string)?.toLowerCase();

    // 使用统一的风险计算函数
    const riskLevel = calculateRiskLevel(confidence);

    // 生成注册号 - 如果 AI 没有提取到，尝试从 URL 推断
    let regNo = String(aiData.reg_no || '');
    if (!regNo || regNo === 'N/A' || regNo === 'Unknown') {
      regNo = this.inferRegNoFromUrl(rawData.url) || `TM-${Date.now().toString(36).toUpperCase()}`;
    }

    // 生成时间轴 - 确保日期不为 null
    const filingDate = aiData.filing_date ? String(aiData.filing_date) : null;
    const regDate = aiData.registration_date ? String(aiData.registration_date) : null;
    
    const timeline: TimelineItem[] = [
      { step: 1, title: '注册申请', date: filingDate, status: 'completed' },
      { step: 2, title: '已注册', date: regDate, status: status === '已注册' ? 'current' : 'future' },
      { step: 3, title: '终止', date: null, status: 'future' },
    ];

    // 获取 logo URL - 优先使用已提取的 URL
    const logoUrl = rawData.logoUrl || rawData.url;

    return {
      card_view: {
        id: regNo,
        brand_name: String(aiData.brand_name || rawData.brand),
        logo_url: logoUrl,
        owner: String(aiData.owner || '权利人待查'),
        reg_no: regNo,
        jurisdiction: {
          code: countryCode,
          name: this.getCountryName(countryCode),
          flag: COUNTRY_FLAGS[countryCode] || '🏳️',
        },
        risk_tag: {
          label: riskLevel === 'CRITICAL' ? '疑似侵权' : riskLevel === 'HIGH' ? '高风险' : '',
          is_flagged: riskLevel === 'CRITICAL' || isTro,
        },
      },
      detail_view: {
        header: { title: '商标详情' },
        intelligent_summary: {
          status_text: `${status} (1)`,
          items: [{ flag: COUNTRY_FLAGS[countryCode] || '🏳️', text: `${countryCode} ${regNo}` }],
        },
        fields: [
          { label: '申请号', value: regNo, copyable: true },
          { label: '注册号', value: regNo },
          { label: '权利人', value: String(aiData.owner || '权利人待查') },
          { label: '状态', value: status, tag_color: status === '已注册' ? 'green' : 'gray' },
          { label: '受理局', value: `${COUNTRY_FLAGS[countryCode] || ''} ${countryCode} ${this.getCountryName(countryCode)}` },
          { label: '国际分类', value: this.formatNiceClasses(aiData.nice_classes as string[] || ['09']) },
        ],
        timeline,
      },
    };
  }

  /**
   * 从 URL 推断注册号
   */
  private inferRegNoFromUrl(url: string): string | null {
    // Trademarkia: /trademark/{serial_number}
    const trademarkiaMatch = url.match(/trademarkia\.com\/.*?(\d{8})/i);
    if (trademarkiaMatch) return trademarkiaMatch[1];
    
    // Justia: /trademark/{serial_number}
    const justiaMatch = url.match(/trademarks\.justia\.com\/.*?(\d{8})/i);
    if (justiaMatch) return justiaMatch[1];
    
    // USPTO: serial={serial_number}
    const usptoMatch = url.match(/serial=(\d+)/i);
    if (usptoMatch) return usptoMatch[1];
    
    // EUIPO: {9-digit number}
    const euipoMatch = url.match(/(\d{9})/);
    if (euipoMatch) return euipoMatch[1];
    
    return null;
  }

  /**
   * 获取完整文本
   */
  private getFullText(seedResult: SeedResult): string {
    const parts: string[] = [];
    if (seedResult.textFeatures) {
      parts.push(seedResult.textFeatures.title);
      parts.push(seedResult.textFeatures.description);
      parts.push(seedResult.textFeatures.rawText);
      if (seedResult.textFeatures.bulletPoints) {
        parts.push(...seedResult.textFeatures.bulletPoints);
      }
    }
    return parts.join(' ');
  }

  /**
   * 从文本提取关键词
   */
  private async extractKeywordsFromText(text: string): Promise<string[]> {
    const prompt = `从以下产品描述中提取可能涉及商标侵权的关键词（品牌名、专有名词等）。

文本:
${text.substring(0, 2000)}

返回 JSON 数组: ["keyword1", "keyword2", ...]
只返回可能是商标的词，不要普通词汇。`;

    try {
      const response = await this.apiClient.post('/chat/completions', {
        model: config.gemini.model,
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.3,
        max_tokens: 400000,
      });
      const responseText = response.data.choices[0]?.message?.content || '';
      const match = responseText.match(/\[[\s\S]*\]/);
      if (match) return JSON.parse(match[0]);
    } catch {
      // 忽略
    }
    return [];
  }

  /**
   * 搜索单个关键词的商标信息
   */
  private async searchKeywordTrademark(keyword: string, fullText: string): Promise<TextTrademarkResult | null> {
    // 检查是否是已知 TRO 品牌
    const knownTro = KNOWN_TRO_BRANDS[keyword.toLowerCase()];
    const isTro = !!knownTro;

    // 搜索商标数据库
    const jurisdictions: TrademarkJurisdiction[] = [];
    const countries = ['US', 'EU', 'GB', 'CN'];

    for (const country of countries) {
      try {
        const query = `"${keyword}" trademark ${country} registered`;
        const result = await firecrawlAdapter.search(query, { limit: 3, timeout: 8000 });
        if (result.success && result.results.length > 0) {
          const rights = await this.parseTrademarkRights(keyword, country, result.results, isTro);
          if (rights.length > 0) {
            jurisdictions.push({
              region_code: country,
              region_name: this.getCountryName(country),
              flag: COUNTRY_FLAGS[country] || '🏳️',
              rights,
            });
          }
        }
      } catch {
        // 忽略
      }
    }

    if (jurisdictions.length === 0) return null;

    // 使用统一的风险计算函数 - 基于司法管辖区数量估算风险
    const estimatedSimilarity = isTro ? 85 : jurisdictions.length >= 3 ? 60 : 35;
    const riskLevel = calculateRiskLevel(estimatedSimilarity);
    const riskLabel = getRiskLabel(estimatedSimilarity);

    // 查找关键词在文本中的位置
    const indices: { start: number; end: number }[] = [];
    let pos = 0;
    while ((pos = fullText.toLowerCase().indexOf(keyword.toLowerCase(), pos)) !== -1) {
      indices.push({ start: pos, end: pos + keyword.length });
      pos += keyword.length;
    }

    return {
      keyword,
      risk_level: riskLevel,
      risk_label: riskLabel,
      tags: isTro ? [{ text: 'TRO权利人', style: 'gold_badge' }] : [{ text: '商标风险', style: 'default' }],
      ai_suggestion: riskLevel === 'CRITICAL' ? `建议删除或替换 "${keyword}"` : riskLevel === 'HIGH' ? `请复核 "${keyword}" 的使用` : undefined,
      text_indices: indices,
      detail_view: { jurisdictions },
    };
  }

  /**
   * 解析商标权利信息
   */
  private async parseTrademarkRights(
    keyword: string,
    country: string,
    results: { url: string; title: string; description?: string }[],
    isTro: boolean
  ): Promise<{ owner: string; is_tro: boolean; reg_no: string; status: string; nice_classes: { code: string; desc: string }[] }[]> {
    const prompt = `从以下搜索结果提取 "${keyword}" 在 ${country} 的商标权利信息。

${results.map(r => `${r.title}: ${r.description || ''}`).join('\n')}

返回 JSON 数组: [{ "owner": "权利人", "reg_no": "注册号", "status": "有效/失效", "nice_classes": [{"code": "09", "desc": "电子产品"}] }]`;

    try {
      const response = await this.apiClient.post('/chat/completions', {
        model: config.gemini.model,
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.3,
        max_tokens: 400000,
      });
      const text = response.data.choices[0]?.message?.content || '';
      const match = text.match(/\[[\s\S]*\]/);
      if (match) {
        const parsed = JSON.parse(match[0]);
        return parsed.map((item: Record<string, unknown>) => ({
          owner: String(item.owner || 'Unknown'),
          is_tro: isTro,
          reg_no: String(item.reg_no || ''),
          status: String(item.status || '有效'),
          nice_classes: Array.isArray(item.nice_classes) ? item.nice_classes : [{ code: '09', desc: '电子产品' }],
        }));
      }
    } catch {
      // 忽略
    }
    return [];
  }

  /**
   * 生成图形商标筛选器
   */
  private generateGraphicFilters(results: GraphicTrademarkResult[]): GraphicTrademarkFilters {
    const statusMap = new Map<string, number>();
    const jurisdictionMap = new Map<string, number>();

    for (const r of results) {
      // 统计状态
      const status = r.detail_view.fields.find(f => f.label === '状态')?.value || '已注册';
      statusMap.set(status, (statusMap.get(status) || 0) + 1);

      // 统计受理局
      const code = r.card_view.jurisdiction.code;
      jurisdictionMap.set(code, (jurisdictionMap.get(code) || 0) + 1);
    }

    return {
      status: [
        { label: '已注册 (Registered)', count: statusMap.get('已注册') || 0, value: 'live', checked: true },
        { label: '注册申请中 (Pending)', count: statusMap.get('申请中') || 0, value: 'pending' },
        { label: '终止 (Dead)', count: statusMap.get('终止') || 0, value: 'dead' },
      ],
      nice_class: [
        { label: '[09类] 3C、电动工具、科研仪器', count: results.length, value: '09' },
      ],
      jurisdiction: Array.from(jurisdictionMap.entries()).map(([code, count]) => ({
        label: `${COUNTRY_FLAGS[code] || ''} ${code} ${this.getCountryName(code)}`,
        count,
        value: code,
      })),
    };
  }

  /**
   * 生成文字商标统计
   */
  private generateSidebarStats(results: TextTrademarkResult[]): TextTrademarkSidebarStats {
    const high = results.filter(r => r.risk_level === 'CRITICAL');
    const medium = results.filter(r => r.risk_level === 'HIGH' || r.risk_level === 'MEDIUM');
    const low = results.filter(r => r.risk_level === 'LOW');

    // 确保 keywords 数组不为空 - 如果没有高风险词，添加占位符
    const highKeywords = high.map(r => r.keyword);
    const mediumKeywords = medium.map(r => r.keyword);
    const lowKeywords = low.map(r => r.keyword);

    return {
      high_risk: { 
        count: high.length, 
        label: '高风险词', 
        keywords: highKeywords.length > 0 ? highKeywords : ['无高风险词'] 
      },
      medium_risk: { 
        count: medium.length, 
        label: '中风险词', 
        keywords: mediumKeywords.length > 0 ? mediumKeywords : ['无中风险词'] 
      },
      ignored: { 
        count: low.length, 
        label: '已过滤低风险词', 
        keywords: lowKeywords.length > 0 ? lowKeywords : ['无低风险词'] 
      },
    };
  }

  /**
   * 格式化尼斯分类
   */
  private formatNiceClasses(classes: string[]): string {
    const classNames: Record<string, string> = {
      '09': '3C、电动工具、科研仪器设备',
      '25': '服装、鞋、帽',
      '41': '教育、娱乐、文体活动',
    };
    return classes.map(c => `[${c}类] ${classNames[c] || '其他'}`).join(', ');
  }

  /**
   * 获取国家名称
   */
  private getCountryName(code: string): string {
    const names: Record<string, string> = {
      US: '美国', CN: '中国', EU: '欧盟', JP: '日本', KR: '韩国',
      GB: '英国', DE: '德国', FR: '法国', AU: '澳大利亚', CA: '加拿大', MX: '墨西哥',
    };
    return names[code] || code;
  }

  /**
   * 空响应
   */
  private emptyGraphicResponse(): GraphicTrademarkDetectionResponse {
    return {
      module: 'graphic_trademark_detection',
      status: 'failed',
      data: {
        user_context: { original_image: '', crop_image: '', detected_text: '', detected_class: '', search_query_used: '' },
        filters: { status: [], nice_class: [], jurisdiction: [] },
        results: [],
      },
    };
  }

  private emptyTextResponse(): TextTrademarkDetectionResponse {
    return {
      module: 'text_trademark_detection',
      status: 'failed',
      data: {
        user_context: { full_text: '', total_suggestions: 0 },
        sidebar_stats: { high_risk: { count: 0, label: '', keywords: [] }, medium_risk: { count: 0, label: '', keywords: [] }, ignored: { count: 0, label: '', keywords: [] } },
        results: [],
      },
    };
  }

  /**
   * 代理图形商标结果中的图片到 OSS
   */
  private async proxyGraphicResultImages(results: GraphicTrademarkResult[]): Promise<GraphicTrademarkResult[]> {
    const proxiedResults: GraphicTrademarkResult[] = [];
    
    for (const result of results) {
      const proxiedResult = { ...result };
      
      // 代理 Logo 图片
      if (result.card_view.logo_url) {
        const proxyResult = await proxyImageToOSS(result.card_view.logo_url);
        if (proxyResult.success && proxyResult.url) {
          proxiedResult.card_view = {
            ...proxiedResult.card_view,
            logo_url: proxyResult.url,
          };
        }
      }
      
      proxiedResults.push(proxiedResult);
    }
    
    return proxiedResults;
  }
}

export const trademarkModule = new TrademarkModule();
