/**
 * 完整 SOP 测试脚本
 * 
 * 流程：
 * 1. 输入商品 URL (如 Amazon)
 * 2. SeedLayer 爬取商品信息 + Gemini Vision 分析图片
 * 3. 提取关键词和搜索策略
 * 4. SearchCrawler 搜索各模块数据源
 * 5. Extractor 结构化提取
 * 6. Formatter 格式化输出
 * 7. 输出完整 JSON
 */

import { seedLayer } from './services/seedLayer';
import { SeedResult } from './models/types';
import { SearchCrawlerService, DetailUrlResult, DetailPageContent } from './services/searchCrawler';
import { DesignPatentExtractor, DesignPatentResult } from './extractors/designPatentExtractor';
import { InventionPatentExtractor, InventionPatentResult } from './extractors/inventionPatentExtractor';
import { GraphicTrademarkExtractor, GraphicTrademarkResult } from './extractors/graphicTrademarkExtractor';
import { TextTrademarkExtractor, TextTrademarkResult } from './extractors/textTrademarkExtractor';
import { PolicyExtractor, PolicyResult } from './extractors/policyExtractor';
import { CopyrightExtractor, CopyrightResult } from './extractors/copyrightExtractor';
import { designPatentFormatter } from './formatters/designPatentFormatter';
import { inventionPatentFormatter } from './formatters/inventionPatentFormatter';
import { graphicTrademarkFormatter } from './formatters/graphicTrademarkFormatter';
import { textTrademarkFormatter } from './formatters/textTrademarkFormatter';
import { policyFormatter } from './formatters/policyFormatter';
import { copyrightFormatter } from './formatters/copyrightFormatter';
import { radarFormatter } from './formatters/radarFormatter';

// 初始化服务
const searchCrawler = new SearchCrawlerService();

// 测试配置
const TEST_URL = process.argv[2] || 'https://www.amazon.com/-/zh/dp/B07DWKNXNY';
const SEARCH_LIMIT = 3;

interface ModuleOutput {
  module: string;
  enabled: boolean;
  reason?: string;
  searchCount: number;
  scrapeCount: number;
  extractCount: number;
  duration: number;
  output: unknown;
}

/**
 * 外观专利模块
 */
async function runDesignPatentModule(keywords: string[]): Promise<ModuleOutput> {
  const startTime = Date.now();
  const query = keywords.join(' ');
  console.error(`\n[外观专利] 搜索关键词: ${query}`);
  
  const searchResults = await searchCrawler.searchAndGetDetailUrls(query, 'design_patent', { limit: SEARCH_LIMIT });
  console.error(`[外观专利] 搜索到 ${searchResults.length} 个 URL`);
  
  if (searchResults.length === 0) {
    return { module: 'design_patent', enabled: true, searchCount: 0, scrapeCount: 0, extractCount: 0, duration: Date.now() - startTime, output: null };
  }
  
  const detailPages = await searchCrawler.scrapeDetailPages(searchResults, { concurrency: 3 });
  const successPages = detailPages.filter(p => p.success);
  console.error(`[外观专利] 爬取成功 ${successPages.length}/${detailPages.length}`);
  
  const extractor = new DesignPatentExtractor();
  const results: DesignPatentResult[] = [];
  for (const page of successPages) {
    try {
      const extracted = await extractor.extract(page);
      if (extracted) results.push(extracted);
    } catch (e) { /* skip */ }
  }
  
  const output = results.length > 0 ? designPatentFormatter.format(results) : null;
  return { module: 'design_patent', enabled: true, searchCount: searchResults.length, scrapeCount: successPages.length, extractCount: results.length, duration: Date.now() - startTime, output };
}

/**
 * 发明专利模块
 */
async function runInventionPatentModule(keywords: string[]): Promise<ModuleOutput> {
  const startTime = Date.now();
  const query = keywords.join(' ');
  console.error(`\n[发明专利] 搜索关键词: ${query}`);
  
  const searchResults = await searchCrawler.searchAndGetDetailUrls(query, 'invention_patent', { limit: SEARCH_LIMIT });
  console.error(`[发明专利] 搜索到 ${searchResults.length} 个 URL`);
  
  if (searchResults.length === 0) {
    return { module: 'invention_patent', enabled: true, searchCount: 0, scrapeCount: 0, extractCount: 0, duration: Date.now() - startTime, output: null };
  }
  
  const detailPages = await searchCrawler.scrapeDetailPages(searchResults, { concurrency: 3 });
  const successPages = detailPages.filter(p => p.success);
  
  const extractor = new InventionPatentExtractor();
  const results: InventionPatentResult[] = [];
  for (const page of successPages) {
    try {
      const extracted = await extractor.extract(page);
      if (extracted) results.push(extracted);
    } catch (e) { /* skip */ }
  }
  
  const output = results.length > 0 ? inventionPatentFormatter.format(results) : null;
  return { module: 'invention_patent', enabled: true, searchCount: searchResults.length, scrapeCount: successPages.length, extractCount: results.length, duration: Date.now() - startTime, output };
}

/**
 * 图形商标模块
 */
async function runGraphicTrademarkModule(logoDescription: string, brand?: string): Promise<ModuleOutput> {
  const startTime = Date.now();
  const query = brand ? `${brand} logo` : logoDescription;
  console.error(`\n[图形商标] 搜索关键词: ${query}`);
  
  const searchResults = await searchCrawler.searchAndGetDetailUrls(query, 'graphic_trademark', { limit: SEARCH_LIMIT });
  console.error(`[图形商标] 搜索到 ${searchResults.length} 个 URL`);
  
  if (searchResults.length === 0) {
    return { module: 'graphic_trademark', enabled: true, searchCount: 0, scrapeCount: 0, extractCount: 0, duration: Date.now() - startTime, output: null };
  }
  
  const detailPages = await searchCrawler.scrapeDetailPages(searchResults, { concurrency: 3 });
  const successPages = detailPages.filter(p => p.success);
  
  const extractor = new GraphicTrademarkExtractor();
  const results: GraphicTrademarkResult[] = [];
  for (const page of successPages) {
    try {
      const extracted = await extractor.extract(page);
      if (extracted) results.push(extracted);
    } catch (e) { /* skip */ }
  }
  
  const output = results.length > 0 ? graphicTrademarkFormatter.format(results) : null;
  return { module: 'graphic_trademark', enabled: true, searchCount: searchResults.length, scrapeCount: successPages.length, extractCount: results.length, duration: Date.now() - startTime, output };
}

/**
 * 文字商标模块
 */
async function runTextTrademarkModule(trademarkText: string, productTitle: string): Promise<ModuleOutput> {
  const startTime = Date.now();
  console.error(`\n[文字商标] 搜索关键词: ${trademarkText}`);
  
  const searchResults = await searchCrawler.searchAndGetDetailUrls(trademarkText, 'text_trademark', { limit: SEARCH_LIMIT });
  console.error(`[文字商标] 搜索到 ${searchResults.length} 个 URL`);
  
  if (searchResults.length === 0) {
    return { module: 'text_trademark', enabled: true, searchCount: 0, scrapeCount: 0, extractCount: 0, duration: Date.now() - startTime, output: null };
  }
  
  const detailPages = await searchCrawler.scrapeDetailPages(searchResults, { concurrency: 3 });
  const successPages = detailPages.filter(p => p.success);
  
  const extractor = new TextTrademarkExtractor();
  const results: TextTrademarkResult[] = [];
  for (const page of successPages) {
    try {
      const extracted = await extractor.extract(page, trademarkText);
      if (extracted) results.push(extracted);
    } catch (e) { /* skip */ }
  }
  
  const output = results.length > 0 ? textTrademarkFormatter.format(results, productTitle) : null;
  return { module: 'text_trademark', enabled: true, searchCount: searchResults.length, scrapeCount: successPages.length, extractCount: results.length, duration: Date.now() - startTime, output };
}

/**
 * 政策合规模块
 */
async function runPolicyModule(keywords: string[], productTitle: string): Promise<ModuleOutput> {
  const startTime = Date.now();
  const query = keywords.slice(0, 3).join(' ') + ' safety regulation';
  console.error(`\n[政策合规] 搜索关键词: ${query}`);
  
  const searchResults = await searchCrawler.searchAndGetDetailUrls(query, 'policy', { limit: SEARCH_LIMIT });
  console.error(`[政策合规] 搜索到 ${searchResults.length} 个 URL`);
  
  if (searchResults.length === 0) {
    return { module: 'policy', enabled: true, searchCount: 0, scrapeCount: 0, extractCount: 0, duration: Date.now() - startTime, output: null };
  }
  
  const detailPages = await searchCrawler.scrapeDetailPages(searchResults, { concurrency: 3 });
  const successPages = detailPages.filter(p => p.success);
  
  const extractor = new PolicyExtractor();
  const results: PolicyResult[] = [];
  for (const page of successPages) {
    try {
      const extracted = await extractor.extract(page);
      if (extracted) results.push(extracted);
    } catch (e) { /* skip */ }
  }
  
  const output = results.length > 0 ? policyFormatter.format(results, { product_title_en: productTitle }) : null;
  return { module: 'policy', enabled: true, searchCount: searchResults.length, scrapeCount: successPages.length, extractCount: results.length, duration: Date.now() - startTime, output };
}

/**
 * 版权检测模块
 */
async function runCopyrightModule(keywords: string[]): Promise<ModuleOutput> {
  const startTime = Date.now();
  const query = keywords.slice(0, 2).join(' ');
  console.error(`\n[版权检测] 搜索关键词: ${query}`);
  
  const searchResults = await searchCrawler.searchAndGetDetailUrls(query, 'copyright', { limit: SEARCH_LIMIT });
  console.error(`[版权检测] 搜索到 ${searchResults.length} 个 URL`);
  
  if (searchResults.length === 0) {
    return { module: 'copyright', enabled: true, searchCount: 0, scrapeCount: 0, extractCount: 0, duration: Date.now() - startTime, output: null };
  }
  
  const detailPages = await searchCrawler.scrapeDetailPages(searchResults, { concurrency: 3 });
  const successPages = detailPages.filter(p => p.success);
  
  const extractor = new CopyrightExtractor();
  const results: CopyrightResult[] = [];
  for (const page of successPages) {
    try {
      const extracted = await extractor.extract(page);
      if (extracted) results.push(extracted);
    } catch (e) { /* skip */ }
  }
  
  const output = results.length > 0 ? copyrightFormatter.format(results) : null;
  return { module: 'copyright', enabled: true, searchCount: searchResults.length, scrapeCount: successPages.length, extractCount: results.length, duration: Date.now() - startTime, output };
}

/**
 * 生成综合雷达
 */
function generateRadar(moduleResults: ModuleOutput[]): unknown {
  const radarInput = moduleResults.filter(r => r.enabled).map(r => {
    const riskLevel = r.extractCount > 3 ? 'high' : r.extractCount > 0 ? 'medium' : 'low';
    const riskScore = r.extractCount > 3 ? 75 : r.extractCount > 0 ? 40 : 10;
    return {
      moduleType: r.module,
      riskLevel: riskLevel as 'high' | 'medium' | 'low',
      riskScore,
      resultCount: r.extractCount,
    };
  });
  return radarFormatter.format(radarInput);
}

/**
 * 主函数
 */
async function main() {
  console.error('╔══════════════════════════════════════════════════════════════════════╗');
  console.error('║          完整 SOP 测试 - URL → 爬取 → 分析 → 搜索 → 输出            ║');
  console.error('╚══════════════════════════════════════════════════════════════════════╝');
  console.error(`\n输入 URL: ${TEST_URL}\n`);
  
  const startTime = Date.now();
  
  try {
    // ========== 阶段 1: SeedLayer 爬取商品信息 ==========
    console.error('═'.repeat(70));
    console.error('阶段 1: SeedLayer 爬取商品信息 + Gemini Vision 分析');
    console.error('═'.repeat(70));
    
    const seedResult = await seedLayer.processUrl(TEST_URL, { extractImages: true });
    
    if (seedResult.status === 'failed') {
      console.error('❌ SeedLayer 处理失败:', seedResult.errors);
      process.exit(1);
    }
    
    console.error(`\n✅ SeedLayer 处理完成`);
    console.error(`   状态: ${seedResult.status}`);
    console.error(`   标题: ${seedResult.textFeatures?.title || '未知'}`);
    console.error(`   品牌: ${seedResult.textFeatures?.brand || '未知'}`);
    console.error(`   关键词: ${seedResult.textFeatures?.keywords?.join(', ') || '无'}`);
    console.error(`   主图: ${seedResult.mainImageUrl || '无'}`);
    
    // 输出视觉分析结果
    if (seedResult.visualFeatures) {
      const vf = seedResult.visualFeatures;
      console.error(`\n   === 视觉分析结果 ===`);
      console.error(`   产品类型: ${vf.productType || '未知'}`);
      console.error(`   产品名称: ${vf.productName || '未知'}`);
      console.error(`   品牌: ${vf.brand || '未知'}`);
      console.error(`   商标文字: ${vf.trademarkText || '无'}`);
      console.error(`   核心关键词: ${vf.coreKeywords?.join(', ') || '无'}`);
      
      if (vf.moduleStrategies) {
        console.error(`\n   === 模块搜索策略 ===`);
        const ms = vf.moduleStrategies;
        if (ms.patent) console.error(`   外观专利: ${ms.patent.enabled ? '✓' : '✗'} - ${ms.patent.reason || ''}`);
        if (ms.inventionPatent) console.error(`   发明专利: ${ms.inventionPatent.enabled ? '✓' : '✗'} - ${ms.inventionPatent.reason || ''}`);
        if (ms.trademark) console.error(`   图形商标: ${ms.trademark.enabled ? '✓' : '✗'} - ${ms.trademark.reason || ''}`);
        if (ms.textTrademark) console.error(`   文字商标: ${ms.textTrademark.enabled ? '✓' : '✗'} - ${ms.textTrademark.reason || ''}`);
        if (ms.copyright) console.error(`   版权检测: ${ms.copyright.enabled ? '✓' : '✗'} - ${ms.copyright.reason || ''}`);
        if (ms.policy) console.error(`   政策检测: ${ms.policy.enabled ? '✓' : '✗'} - ${ms.policy.reason || ''}`);
      }
    }
    
    // ========== 阶段 2: 根据策略执行各模块 ==========
    console.error('\n' + '═'.repeat(70));
    console.error('阶段 2: 根据策略执行各检测模块');
    console.error('═'.repeat(70));
    
    const moduleResults: ModuleOutput[] = [];
    const strategies = seedResult.visualFeatures?.moduleStrategies;
    const keywords = seedResult.visualFeatures?.coreKeywords || seedResult.textFeatures?.keywords || [];
    const productTitle = seedResult.textFeatures?.title || seedResult.visualFeatures?.productName || '';
    const brand = seedResult.visualFeatures?.brand || seedResult.textFeatures?.brand || '';
    const trademarkText = seedResult.visualFeatures?.trademarkText || brand || '';
    const logoDescription = strategies?.trademark?.logoDescription || `${brand} logo`;
    
    // 外观专利
    if (!strategies?.patent || strategies.patent.enabled) {
      const patentKeywords = strategies?.patent?.keywords || keywords;
      moduleResults.push(await runDesignPatentModule(patentKeywords));
    } else {
      moduleResults.push({ module: 'design_patent', enabled: false, reason: strategies.patent.reason, searchCount: 0, scrapeCount: 0, extractCount: 0, duration: 0, output: null });
    }
    
    // 发明专利
    if (!strategies?.inventionPatent || strategies.inventionPatent.enabled) {
      const invKeywords = strategies?.inventionPatent?.keywords || keywords;
      moduleResults.push(await runInventionPatentModule(invKeywords));
    } else {
      moduleResults.push({ module: 'invention_patent', enabled: false, reason: strategies.inventionPatent.reason, searchCount: 0, scrapeCount: 0, extractCount: 0, duration: 0, output: null });
    }
    
    // 图形商标
    if (!strategies?.trademark || strategies.trademark.enabled) {
      moduleResults.push(await runGraphicTrademarkModule(logoDescription, brand));
    } else {
      moduleResults.push({ module: 'graphic_trademark', enabled: false, reason: strategies.trademark.reason, searchCount: 0, scrapeCount: 0, extractCount: 0, duration: 0, output: null });
    }
    
    // 文字商标
    if (trademarkText && (!strategies?.textTrademark || strategies.textTrademark.enabled)) {
      const tmText = strategies?.textTrademark?.trademarkText || trademarkText;
      moduleResults.push(await runTextTrademarkModule(tmText, productTitle));
    } else {
      moduleResults.push({ module: 'text_trademark', enabled: false, reason: strategies?.textTrademark?.reason || '无商标文字', searchCount: 0, scrapeCount: 0, extractCount: 0, duration: 0, output: null });
    }
    
    // 政策合规
    if (!strategies?.policy || strategies.policy.enabled) {
      moduleResults.push(await runPolicyModule(keywords, productTitle));
    } else {
      moduleResults.push({ module: 'policy', enabled: false, reason: strategies.policy.reason, searchCount: 0, scrapeCount: 0, extractCount: 0, duration: 0, output: null });
    }
    
    // 版权检测
    if (!strategies?.copyright || strategies.copyright.enabled) {
      moduleResults.push(await runCopyrightModule(keywords));
    } else {
      moduleResults.push({ module: 'copyright', enabled: false, reason: strategies.copyright.reason, searchCount: 0, scrapeCount: 0, extractCount: 0, duration: 0, output: null });
    }
    
    // ========== 阶段 3: 生成综合雷达和输出 ==========
    console.error('\n' + '═'.repeat(70));
    console.error('阶段 3: 生成综合雷达和完整输出');
    console.error('═'.repeat(70));
    
    const radar = generateRadar(moduleResults);
    const totalTime = Date.now() - startTime;
    
    // 输出统计
    console.error('\n测试统计:');
    for (const r of moduleResults) {
      if (r.enabled) {
        console.error(`  ${r.module}: 搜索=${r.searchCount}, 爬取=${r.scrapeCount}, 提取=${r.extractCount}, 耗时=${r.duration}ms`);
      } else {
        console.error(`  ${r.module}: 跳过 - ${r.reason}`);
      }
    }
    console.error(`\n总耗时: ${(totalTime / 1000).toFixed(1)} 秒`);
    
    // 构建完整输出
    const fullOutput = {
      timestamp: new Date().toISOString(),
      input_url: TEST_URL,
      total_duration_ms: totalTime,
      seed_layer: {
        status: seedResult.status,
        product_info: {
          title: seedResult.textFeatures?.title,
          brand: seedResult.textFeatures?.brand,
          keywords: seedResult.textFeatures?.keywords,
          main_image: seedResult.mainImageUrl,
        },
        visual_analysis: seedResult.visualFeatures ? {
          product_type: seedResult.visualFeatures.productType,
          product_name: seedResult.visualFeatures.productName,
          brand: seedResult.visualFeatures.brand,
          trademark_text: seedResult.visualFeatures.trademarkText,
          core_keywords: seedResult.visualFeatures.coreKeywords,
          module_strategies: seedResult.visualFeatures.moduleStrategies,
        } : null,
      },
      modules: {
        radar,
        design_patent: moduleResults.find(r => r.module === 'design_patent')?.output,
        invention_patent: moduleResults.find(r => r.module === 'invention_patent')?.output,
        graphic_trademark: moduleResults.find(r => r.module === 'graphic_trademark')?.output,
        text_trademark: moduleResults.find(r => r.module === 'text_trademark')?.output,
        policy: moduleResults.find(r => r.module === 'policy')?.output,
        copyright: moduleResults.find(r => r.module === 'copyright')?.output,
      },
    };
    
    // 输出 JSON 到 stdout
    console.log(JSON.stringify(fullOutput, null, 2));
    
  } catch (error) {
    console.error('\n❌ 测试失败:', error);
    process.exit(1);
  }
}

main();
