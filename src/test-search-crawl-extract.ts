/**
 * 端到端测试脚本
 * 测试完整的搜索→爬取→提取流程
 * 验证输出 JSON 格式符合 API-Data-Models-Backup.md
 * 
 * Requirements: 1.3, 2.3, 3.3, 4.4, 5.3, 6.3, 7.3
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
import { imageFilterService } from './services/imageFilter';
import { crawlLogger } from './services/crawlLogger';

const searchCrawler = new SearchCrawlerService();
const TEST_QUERY = 'wireless headphones';
const TEST_LIMIT = 3;

interface TestResult {
  module: string;
  success: boolean;
  duration: number;
  resultCount: number;
  errors: string[];
  sampleOutput?: unknown;
}

function validateOutputFormat(output: unknown, expectedFields: string[]): string[] {
  const errors: string[] = [];
  if (!output || typeof output !== 'object') {
    errors.push('Output is not an object');
    return errors;
  }
  for (const field of expectedFields) {
    if (!(field in (output as Record<string, unknown>))) {
      errors.push(`Missing required field: ${field}`);
    }
  }
  return errors;
}

async function testDesignPatentModule(): Promise<TestResult> {
  const startTime = Date.now();
  const errors: string[] = [];
  let resultCount = 0;
  let sampleOutput: unknown;

  try {
    console.log('\n📋 Testing Design Patent Module...');
    const searchResults: DetailUrlResult[] = await searchCrawler.searchAndGetDetailUrls(
      TEST_QUERY, 'design_patent', { limit: TEST_LIMIT }
    );
    console.log(`  Found ${searchResults.length} search results`);

    if (searchResults.length === 0) {
      return { module: 'design_patent', success: false, duration: Date.now() - startTime, resultCount: 0, errors: ['No search results'] };
    }

    const detailPages: DetailPageContent[] = await searchCrawler.scrapeDetailPages(searchResults, { concurrency: 2 });
    const successPages = detailPages.filter((p: DetailPageContent) => p.success);
    console.log(`  Scraped ${successPages.length}/${detailPages.length} pages`);

    const extractor = new DesignPatentExtractor();
    const results: DesignPatentResult[] = [];

    for (const page of successPages) {
      try {
        const extracted = await extractor.extract(page);
        if (extracted) results.push(extracted);
      } catch (e) {
        errors.push(`Extraction error: ${(e as Error).message}`);
      }
    }

    resultCount = results.length;
    console.log(`  Extracted ${resultCount} patents`);

    if (results.length > 0) {
      const formatted = designPatentFormatter.format(results);
      sampleOutput = formatted;
      errors.push(...validateOutputFormat(formatted, ['id', 'type', 'riskLevel', 'title', 'content']));
    }

    return { module: 'design_patent', success: errors.length === 0, duration: Date.now() - startTime, resultCount, errors, sampleOutput };
  } catch (e) {
    errors.push(`Module error: ${(e as Error).message}`);
    return { module: 'design_patent', success: false, duration: Date.now() - startTime, resultCount, errors };
  }
}

async function testInventionPatentModule(): Promise<TestResult> {
  const startTime = Date.now();
  const errors: string[] = [];
  let resultCount = 0;
  let sampleOutput: unknown;

  try {
    console.log('\n📋 Testing Invention Patent Module...');
    const searchResults: DetailUrlResult[] = await searchCrawler.searchAndGetDetailUrls(
      TEST_QUERY, 'invention_patent', { limit: TEST_LIMIT }
    );
    console.log(`  Found ${searchResults.length} search results`);

    if (searchResults.length === 0) {
      return { module: 'invention_patent', success: true, duration: Date.now() - startTime, resultCount: 0, errors: ['No results'] };
    }

    const detailPages: DetailPageContent[] = await searchCrawler.scrapeDetailPages(searchResults, { concurrency: 2 });
    const successPages = detailPages.filter((p: DetailPageContent) => p.success);

    const extractor = new InventionPatentExtractor();
    const results: InventionPatentResult[] = [];

    for (const page of successPages) {
      try {
        const extracted = await extractor.extract(page);
        if (extracted) results.push(extracted);
      } catch (e) {
        errors.push(`Extraction error: ${(e as Error).message}`);
      }
    }

    resultCount = results.length;
    console.log(`  Extracted ${resultCount} patents`);

    if (results.length > 0) {
      const formatted = inventionPatentFormatter.format(results);
      sampleOutput = formatted;
      errors.push(...validateOutputFormat(formatted, ['id', 'type', 'riskLevel', 'title', 'content']));
    }

    return { module: 'invention_patent', success: errors.length === 0, duration: Date.now() - startTime, resultCount, errors, sampleOutput };
  } catch (e) {
    errors.push(`Module error: ${(e as Error).message}`);
    return { module: 'invention_patent', success: false, duration: Date.now() - startTime, resultCount, errors };
  }
}

async function testGraphicTrademarkModule(): Promise<TestResult> {
  const startTime = Date.now();
  const errors: string[] = [];
  let resultCount = 0;
  let sampleOutput: unknown;

  try {
    console.log('\n📋 Testing Graphic Trademark Module...');
    const searchResults: DetailUrlResult[] = await searchCrawler.searchAndGetDetailUrls(
      'nike logo', 'graphic_trademark', { limit: TEST_LIMIT }
    );
    console.log(`  Found ${searchResults.length} search results`);

    if (searchResults.length === 0) {
      return { module: 'graphic_trademark', success: true, duration: Date.now() - startTime, resultCount: 0, errors: ['No results'] };
    }

    const detailPages: DetailPageContent[] = await searchCrawler.scrapeDetailPages(searchResults, { concurrency: 2 });
    const successPages = detailPages.filter((p: DetailPageContent) => p.success);

    const extractor = new GraphicTrademarkExtractor();
    const results: GraphicTrademarkResult[] = [];

    for (const page of successPages) {
      try {
        const extracted = await extractor.extract(page);
        if (extracted) results.push(extracted);
      } catch (e) {
        errors.push(`Extraction error: ${(e as Error).message}`);
      }
    }

    resultCount = results.length;
    console.log(`  Extracted ${resultCount} trademarks`);

    if (results.length > 0) {
      const formatted = graphicTrademarkFormatter.format(results);
      sampleOutput = formatted;
      errors.push(...validateOutputFormat(formatted, ['id', 'type', 'riskLevel', 'title', 'content']));
    }

    return { module: 'graphic_trademark', success: errors.length === 0, duration: Date.now() - startTime, resultCount, errors, sampleOutput };
  } catch (e) {
    errors.push(`Module error: ${(e as Error).message}`);
    return { module: 'graphic_trademark', success: false, duration: Date.now() - startTime, resultCount, errors };
  }
}

async function testTextTrademarkModule(): Promise<TestResult> {
  const startTime = Date.now();
  const errors: string[] = [];
  let resultCount = 0;
  let sampleOutput: unknown;

  try {
    console.log('\n📋 Testing Text Trademark Module...');
    const keyword = 'SUPREME';
    const searchResults: DetailUrlResult[] = await searchCrawler.searchAndGetDetailUrls(
      keyword, 'text_trademark', { limit: TEST_LIMIT }
    );
    console.log(`  Found ${searchResults.length} search results`);

    if (searchResults.length === 0) {
      return { module: 'text_trademark', success: true, duration: Date.now() - startTime, resultCount: 0, errors: ['No results'] };
    }

    const detailPages: DetailPageContent[] = await searchCrawler.scrapeDetailPages(searchResults, { concurrency: 2 });
    const successPages = detailPages.filter((p: DetailPageContent) => p.success);

    const extractor = new TextTrademarkExtractor();
    const results: TextTrademarkResult[] = [];

    for (const page of successPages) {
      try {
        const extracted = await extractor.extract(page, keyword);
        if (extracted) results.push(extracted);
      } catch (e) {
        errors.push(`Extraction error: ${(e as Error).message}`);
      }
    }

    resultCount = results.length;
    console.log(`  Extracted ${resultCount} trademark results`);

    if (results.length > 0) {
      const formatted = textTrademarkFormatter.format(results, 'Test product with SUPREME branding');
      sampleOutput = formatted;
      errors.push(...validateOutputFormat(formatted, ['id', 'type', 'riskLevel', 'title', 'content']));
    }

    return { module: 'text_trademark', success: errors.length === 0, duration: Date.now() - startTime, resultCount, errors, sampleOutput };
  } catch (e) {
    errors.push(`Module error: ${(e as Error).message}`);
    return { module: 'text_trademark', success: false, duration: Date.now() - startTime, resultCount, errors };
  }
}

async function testPolicyModule(): Promise<TestResult> {
  const startTime = Date.now();
  const errors: string[] = [];
  let resultCount = 0;
  let sampleOutput: unknown;

  try {
    console.log('\n📋 Testing Policy Module...');
    const searchResults: DetailUrlResult[] = await searchCrawler.searchAndGetDetailUrls(
      'electronics safety certification', 'policy', { limit: TEST_LIMIT }
    );
    console.log(`  Found ${searchResults.length} search results`);

    if (searchResults.length === 0) {
      return { module: 'policy', success: true, duration: Date.now() - startTime, resultCount: 0, errors: ['No results'] };
    }

    const detailPages: DetailPageContent[] = await searchCrawler.scrapeDetailPages(searchResults, { concurrency: 2 });
    const successPages = detailPages.filter((p: DetailPageContent) => p.success);

    const extractor = new PolicyExtractor();
    const results: PolicyResult[] = [];

    for (const page of successPages) {
      try {
        const extracted = await extractor.extract(page);
        if (extracted) results.push(extracted);
      } catch (e) {
        errors.push(`Extraction error: ${(e as Error).message}`);
      }
    }

    resultCount = results.length;
    console.log(`  Extracted ${resultCount} policy results`);

    if (results.length > 0) {
      const formatted = policyFormatter.format(results, {
        product_image: 'https://example.com/product.jpg',
        product_title_en: 'Wireless Headphones',
      });
      sampleOutput = formatted;
      errors.push(...validateOutputFormat(formatted, ['id', 'type', 'riskLevel', 'title', 'content']));
    }

    return { module: 'policy', success: errors.length === 0, duration: Date.now() - startTime, resultCount, errors, sampleOutput };
  } catch (e) {
    errors.push(`Module error: ${(e as Error).message}`);
    return { module: 'policy', success: false, duration: Date.now() - startTime, resultCount, errors };
  }
}

async function testCopyrightModule(): Promise<TestResult> {
  const startTime = Date.now();
  const errors: string[] = [];
  let resultCount = 0;
  let sampleOutput: unknown;

  try {
    console.log('\n📋 Testing Copyright Module...');
    const searchResults: DetailUrlResult[] = await searchCrawler.searchAndGetDetailUrls(
      TEST_QUERY, 'copyright', { limit: TEST_LIMIT }
    );
    console.log(`  Found ${searchResults.length} search results`);

    if (searchResults.length === 0) {
      return { module: 'copyright', success: true, duration: Date.now() - startTime, resultCount: 0, errors: ['No results'] };
    }

    const detailPages: DetailPageContent[] = await searchCrawler.scrapeDetailPages(searchResults, { concurrency: 2 });
    const successPages = detailPages.filter((p: DetailPageContent) => p.success);

    const extractor = new CopyrightExtractor();
    const results: CopyrightResult[] = [];

    for (const page of successPages) {
      try {
        const extracted = await extractor.extract(page);
        if (extracted) results.push(extracted);
      } catch (e) {
        errors.push(`Extraction error: ${(e as Error).message}`);
      }
    }

    resultCount = results.length;
    console.log(`  Extracted ${resultCount} copyright results`);

    if (results.length > 0) {
      const formatted = copyrightFormatter.format(results);
      sampleOutput = formatted;
      errors.push(...validateOutputFormat(formatted, ['id', 'type', 'riskLevel', 'title', 'content']));
    }

    return { module: 'copyright', success: errors.length === 0, duration: Date.now() - startTime, resultCount, errors, sampleOutput };
  } catch (e) {
    errors.push(`Module error: ${(e as Error).message}`);
    return { module: 'copyright', success: false, duration: Date.now() - startTime, resultCount, errors };
  }
}

async function testRadarModule(): Promise<TestResult> {
  const startTime = Date.now();
  const errors: string[] = [];

  try {
    console.log('\n📋 Testing Radar Module...');
    
    const moduleResults = [
      { moduleType: 'patent', riskLevel: 'medium' as const, riskScore: 50, resultCount: 3 },
      { moduleType: 'trademark', riskLevel: 'high' as const, riskScore: 75, resultCount: 2, troHit: true, troLawFirm: 'GBC Law' },
      { moduleType: 'policy', riskLevel: 'low' as const, riskScore: 20, resultCount: 1 },
      { moduleType: 'copyright', riskLevel: 'low' as const, riskScore: 15, resultCount: 5 },
    ];

    const formatted = radarFormatter.format(moduleResults);
    errors.push(...validateOutputFormat(formatted, ['id', 'type', 'riskLevel', 'title', 'content']));

    const data = formatted.content.data;
    if (!data.radar_chart || !data.radar_chart.dimensions || !data.radar_chart.values) {
      errors.push('Missing radar_chart data');
    }
    if (!data.risk_factors || !Array.isArray(data.risk_factors)) {
      errors.push('Missing risk_factors array');
    }
    if (typeof data.overall_score !== 'number') {
      errors.push('Missing overall_score');
    }

    console.log(`  Overall Score: ${data.overall_score}`);
    console.log(`  Overall Risk: ${data.overall_risk}`);
    console.log(`  TRO Hit: ${data.tro_hit}`);

    return {
      module: 'radar',
      success: errors.length === 0,
      duration: Date.now() - startTime,
      resultCount: 1,
      errors,
      sampleOutput: formatted,
    };
  } catch (e) {
    errors.push(`Module error: ${(e as Error).message}`);
    return { module: 'radar', success: false, duration: Date.now() - startTime, resultCount: 0, errors };
  }
}

async function runAllTests(): Promise<void> {
  console.log('🚀 Starting Search-Crawl-Extract End-to-End Tests\n');
  console.log('='.repeat(60));

  const sessionId = crawlLogger.startSession('e2e-test', TEST_QUERY);
  const results: TestResult[] = [];

  results.push(await testDesignPatentModule());
  results.push(await testInventionPatentModule());
  results.push(await testGraphicTrademarkModule());
  results.push(await testTextTrademarkModule());
  results.push(await testPolicyModule());
  results.push(await testCopyrightModule());
  results.push(await testRadarModule());

  crawlLogger.endSession(sessionId);

  console.log('\n' + '='.repeat(60));
  console.log('📊 Test Summary\n');

  let totalSuccess = 0;
  let totalFailed = 0;

  for (const result of results) {
    const status = result.success ? '✅' : '❌';
    console.log(`${status} ${result.module}`);
    console.log(`   Duration: ${result.duration}ms`);
    console.log(`   Results: ${result.resultCount}`);
    if (result.errors.length > 0) {
      console.log(`   Errors: ${result.errors.join(', ')}`);
    }
    console.log('');
    if (result.success) totalSuccess++;
    else totalFailed++;
  }

  console.log('='.repeat(60));
  console.log(`\n✅ Passed: ${totalSuccess}/${results.length}`);
  console.log(`❌ Failed: ${totalFailed}/${results.length}`);

  const radarResult = results.find(r => r.module === 'radar');
  if (radarResult?.sampleOutput) {
    console.log('\n📄 Sample Output (Radar Module):');
    console.log(JSON.stringify(radarResult.sampleOutput, null, 2));
  }
}

runAllTests().catch(console.error);

export { runAllTests, imageFilterService };
