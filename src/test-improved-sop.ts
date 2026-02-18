/**
 * 改进后的完整 SOP 测试脚本
 * 
 * 使用三阶段流程：搜索 → 爬取详情页 → 结构化提取
 * 
 * 流程：
 * 1. SearchCrawlerService.searchAndGetDetailUrls() - 搜索获取详情页 URL
 * 2. SearchCrawlerService.scrapeDetailPages() - 爬取详情页内容
 * 3. 各模块 Extractor + Formatter - 结构化提取和格式化
 */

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
import { crawlLogger } from './services/crawlLogger';

// 初始化服务
const searchCrawler = new SearchCrawlerService();

// 测试配置
const TEST_QUERY = process.argv[2] || 'yoga mat';
const TEST_LIMIT = parseInt(process.argv[3] || '3', 10);

interface ModuleResult {
  module: string;
  searchCount: number;
  scrapeCount: number;
  extractCount: number;
  duration: number;
  output: unknown;
}

/**
 * 测试外观专利模块
 */
async function testDesignPatentModule(): Promise<ModuleResult> {
  const startTime = Date.now();
  console.error('\n[外观专利] 开始测试...');
  
  // 阶段1: 搜索
  console.error('[外观专利] 阶段1: 搜索详情页 URL...');
  const searchResults: DetailUrlResult[] = await searchCrawler.searchAndGetDetailUrls(
    TEST_QUERY, 'design_patent', { limit: TEST_LIMIT }
  );
  console.error(`[外观专利] 搜索到 ${searchResults.length} 个详情页 URL`);
  
  if (searchResults.length === 0) {
    return { module: 'design_patent', searchCount: 0, scrapeCount: 0, extractCount: 0, duration: Date.now() - startTime, output: null };
  }
  
  // 阶段2: 爬取详情页
  console.error('[外观专利] 阶段2: 爬取详情页内容...');
  const detailPages: DetailPageContent[] = await searchCrawler.scrapeDetailPages(searchResults, { concurrency: 3 });
  const successPages = detailPages.filter(p => p.success);
  console.error(`[外观专利] 成功爬取 ${successPages.length}/${detailPages.length} 个页面`);
  
  // 阶段3: 结构化提取
  console.error('[外观专利] 阶段3: 结构化提取...');
  const extractor = new DesignPatentExtractor();
  const results: DesignPatentResult[] = [];
  
  for (const page of successPages) {
    try {
      const extracted = await extractor.extract(page);
      if (extracted) results.push(extracted);
    } catch (e) {
      console.error(`[外观专利] 提取失败: ${(e as Error).message}`);
    }
  }
  console.error(`[外观专利] 提取到 ${results.length} 条结果`);
  
  // 格式化输出
  const output = results.length > 0 ? designPatentFormatter.format(results) : null;
  
  return {
    module: 'design_patent',
    searchCount: searchResults.length,
    scrapeCount: successPages.length,
    extractCount: results.length,
    duration: Date.now() - startTime,
    output,
  };
}

/**
 * 测试发明专利模块
 */
async function testInventionPatentModule(): Promise<ModuleResult> {
  const startTime = Date.now();
  console.error('\n[发明专利] 开始测试...');
  
  const searchResults = await searchCrawler.searchAndGetDetailUrls(TEST_QUERY, 'invention_patent', { limit: TEST_LIMIT });
  console.error(`[发明专利] 搜索到 ${searchResults.length} 个详情页 URL`);
  
  if (searchResults.length === 0) {
    return { module: 'invention_patent', searchCount: 0, scrapeCount: 0, extractCount: 0, duration: Date.now() - startTime, output: null };
  }
  
  const detailPages = await searchCrawler.scrapeDetailPages(searchResults, { concurrency: 3 });
  const successPages = detailPages.filter(p => p.success);
  console.error(`[发明专利] 成功爬取 ${successPages.length}/${detailPages.length} 个页面`);
  
  const extractor = new InventionPatentExtractor();
  const results: InventionPatentResult[] = [];
  
  for (const page of successPages) {
    try {
      const extracted = await extractor.extract(page);
      if (extracted) results.push(extracted);
    } catch (e) {
      console.error(`[发明专利] 提取失败: ${(e as Error).message}`);
    }
  }
  console.error(`[发明专利] 提取到 ${results.length} 条结果`);
  
  const output = results.length > 0 ? inventionPatentFormatter.format(results) : null;
  
  return {
    module: 'invention_patent',
    searchCount: searchResults.length,
    scrapeCount: successPages.length,
    extractCount: results.length,
    duration: Date.now() - startTime,
    output,
  };
}

/**
 * 测试图形商标模块
 */
async function testGraphicTrademarkModule(): Promise<ModuleResult> {
  const startTime = Date.now();
  console.error('\n[图形商标] 开始测试...');
  
  const searchResults = await searchCrawler.searchAndGetDetailUrls(TEST_QUERY + ' logo', 'graphic_trademark', { limit: TEST_LIMIT });
  console.error(`[图形商标] 搜索到 ${searchResults.length} 个详情页 URL`);
  
  if (searchResults.length === 0) {
    return { module: 'graphic_trademark', searchCount: 0, scrapeCount: 0, extractCount: 0, duration: Date.now() - startTime, output: null };
  }
  
  const detailPages = await searchCrawler.scrapeDetailPages(searchResults, { concurrency: 3 });
  const successPages = detailPages.filter(p => p.success);
  console.error(`[图形商标] 成功爬取 ${successPages.length}/${detailPages.length} 个页面`);
  
  const extractor = new GraphicTrademarkExtractor();
  const results: GraphicTrademarkResult[] = [];
  
  for (const page of successPages) {
    try {
      const extracted = await extractor.extract(page);
      if (extracted) results.push(extracted);
    } catch (e) {
      console.error(`[图形商标] 提取失败: ${(e as Error).message}`);
    }
  }
  console.error(`[图形商标] 提取到 ${results.length} 条结果`);
  
  const output = results.length > 0 ? graphicTrademarkFormatter.format(results) : null;
  
  return {
    module: 'graphic_trademark',
    searchCount: searchResults.length,
    scrapeCount: successPages.length,
    extractCount: results.length,
    duration: Date.now() - startTime,
    output,
  };
}

/**
 * 测试文字商标模块
 */
async function testTextTrademarkModule(): Promise<ModuleResult> {
  const startTime = Date.now();
  const keyword = TEST_QUERY.split(' ')[0].toUpperCase(); // 取第一个词作为关键词
  console.error(`\n[文字商标] 开始测试 (关键词: ${keyword})...`);
  
  const searchResults = await searchCrawler.searchAndGetDetailUrls(keyword, 'text_trademark', { limit: TEST_LIMIT });
  console.error(`[文字商标] 搜索到 ${searchResults.length} 个详情页 URL`);
  
  if (searchResults.length === 0) {
    return { module: 'text_trademark', searchCount: 0, scrapeCount: 0, extractCount: 0, duration: Date.now() - startTime, output: null };
  }
  
  const detailPages = await searchCrawler.scrapeDetailPages(searchResults, { concurrency: 3 });
  const successPages = detailPages.filter(p => p.success);
  console.error(`[文字商标] 成功爬取 ${successPages.length}/${detailPages.length} 个页面`);
  
  const extractor = new TextTrademarkExtractor();
  const results: TextTrademarkResult[] = [];
  
  for (const page of successPages) {
    try {
      const extracted = await extractor.extract(page, keyword);
      if (extracted) results.push(extracted);
    } catch (e) {
      console.error(`[文字商标] 提取失败: ${(e as Error).message}`);
    }
  }
  console.error(`[文字商标] 提取到 ${results.length} 条结果`);
  
  const output = results.length > 0 ? textTrademarkFormatter.format(results, `Product with ${keyword}`) : null;
  
  return {
    module: 'text_trademark',
    searchCount: searchResults.length,
    scrapeCount: successPages.length,
    extractCount: results.length,
    duration: Date.now() - startTime,
    output,
  };
}

/**
 * 测试政策合规模块
 */
async function testPolicyModule(): Promise<ModuleResult> {
  const startTime = Date.now();
  console.error('\n[政策合规] 开始测试...');
  
  const searchResults = await searchCrawler.searchAndGetDetailUrls(TEST_QUERY + ' safety certification', 'policy', { limit: TEST_LIMIT });
  console.error(`[政策合规] 搜索到 ${searchResults.length} 个详情页 URL`);
  
  if (searchResults.length === 0) {
    return { module: 'policy', searchCount: 0, scrapeCount: 0, extractCount: 0, duration: Date.now() - startTime, output: null };
  }
  
  const detailPages = await searchCrawler.scrapeDetailPages(searchResults, { concurrency: 3 });
  const successPages = detailPages.filter(p => p.success);
  console.error(`[政策合规] 成功爬取 ${successPages.length}/${detailPages.length} 个页面`);
  
  const extractor = new PolicyExtractor();
  const results: PolicyResult[] = [];
  
  for (const page of successPages) {
    try {
      const extracted = await extractor.extract(page);
      if (extracted) results.push(extracted);
    } catch (e) {
      console.error(`[政策合规] 提取失败: ${(e as Error).message}`);
    }
  }
  console.error(`[政策合规] 提取到 ${results.length} 条结果`);
  
  const output = results.length > 0 ? policyFormatter.format(results, { product_title_en: TEST_QUERY }) : null;
  
  return {
    module: 'policy',
    searchCount: searchResults.length,
    scrapeCount: successPages.length,
    extractCount: results.length,
    duration: Date.now() - startTime,
    output,
  };
}

/**
 * 测试版权检测模块
 */
async function testCopyrightModule(): Promise<ModuleResult> {
  const startTime = Date.now();
  console.error('\n[版权检测] 开始测试...');
  
  const searchResults = await searchCrawler.searchAndGetDetailUrls(TEST_QUERY, 'copyright', { limit: TEST_LIMIT });
  console.error(`[版权检测] 搜索到 ${searchResults.length} 个详情页 URL`);
  
  if (searchResults.length === 0) {
    return { module: 'copyright', searchCount: 0, scrapeCount: 0, extractCount: 0, duration: Date.now() - startTime, output: null };
  }
  
  const detailPages = await searchCrawler.scrapeDetailPages(searchResults, { concurrency: 3 });
  const successPages = detailPages.filter(p => p.success);
  console.error(`[版权检测] 成功爬取 ${successPages.length}/${detailPages.length} 个页面`);
  
  const extractor = new CopyrightExtractor();
  const results: CopyrightResult[] = [];
  
  for (const page of successPages) {
    try {
      const extracted = await extractor.extract(page);
      if (extracted) results.push(extracted);
    } catch (e) {
      console.error(`[版权检测] 提取失败: ${(e as Error).message}`);
    }
  }
  console.error(`[版权检测] 提取到 ${results.length} 条结果`);
  
  const output = results.length > 0 ? copyrightFormatter.format(results) : null;
  
  return {
    module: 'copyright',
    searchCount: searchResults.length,
    scrapeCount: successPages.length,
    extractCount: results.length,
    duration: Date.now() - startTime,
    output,
  };
}

/**
 * 生成综合雷达
 */
function generateRadar(moduleResults: ModuleResult[]): unknown {
  const radarInput = moduleResults.map(r => {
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
  console.error('╔════════════════════════════════════════════════════════════════════╗');
  console.error('║     改进后的完整 SOP 测试 - 搜索 → 爬取详情页 → 结构化提取        ║');
  console.error('╚════════════════════════════════════════════════════════════════════╝');
  console.error(`\n测试关键词: ${TEST_QUERY}`);
  console.error(`每模块限制: ${TEST_LIMIT} 条\n`);
  
  const sessionId = crawlLogger.startSession('improved-sop-test', TEST_QUERY);
  const startTime = Date.now();
  
  try {
    const results: ModuleResult[] = [];
    
    // 依次测试各模块
    results.push(await testDesignPatentModule());
    results.push(await testInventionPatentModule());
    results.push(await testGraphicTrademarkModule());
    results.push(await testTextTrademarkModule());
    results.push(await testPolicyModule());
    results.push(await testCopyrightModule());
    
    // 生成综合雷达
    const radar = generateRadar(results);
    
    crawlLogger.endSession(sessionId);
    
    // 输出统计
    console.error('\n' + '═'.repeat(70));
    console.error('测试统计:');
    console.error('═'.repeat(70));
    
    for (const r of results) {
      console.error(`${r.module}: 搜索=${r.searchCount}, 爬取=${r.scrapeCount}, 提取=${r.extractCount}, 耗时=${r.duration}ms`);
    }
    
    const totalTime = Date.now() - startTime;
    console.error(`\n总耗时: ${(totalTime / 1000).toFixed(1)} 秒`);
    
    // 输出完整 JSON
    const fullOutput = {
      timestamp: new Date().toISOString(),
      query: TEST_QUERY,
      totalDuration: totalTime,
      modules: {
        radar,
        design_patent: results.find(r => r.module === 'design_patent')?.output,
        invention_patent: results.find(r => r.module === 'invention_patent')?.output,
        graphic_trademark: results.find(r => r.module === 'graphic_trademark')?.output,
        text_trademark: results.find(r => r.module === 'text_trademark')?.output,
        policy: results.find(r => r.module === 'policy')?.output,
        copyright: results.find(r => r.module === 'copyright')?.output,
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
