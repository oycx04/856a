/**
 * 测试脚本：使用 Firecrawl 爬取各数据源的"耳机"搜索结果
 * 验证能否获取到符合 API-Data-Models-Backup.md 中定义的 JSON 格式的数据
 */

import { FirecrawlAdapter } from './adapters/firecrawlAdapter';
import * as dotenv from 'dotenv';

dotenv.config();

const adapter = new FirecrawlAdapter();

// 数据源 URL 模板
const DATA_SOURCES = {
  // 专利数据源
  patents: {
    googlePatents: (q: string) => `https://patents.google.com/?q=${encodeURIComponent(q)}&oq=${encodeURIComponent(q)}`,
    freePatentsOnline: (q: string) => `https://www.freepatentsonline.com/result.html?query_txt=${encodeURIComponent(q)}`,
    justiaPatents: (q: string) => `https://patents.justia.com/search?q=${encodeURIComponent(q)}`,
    lensOrg: (q: string) => `https://www.lens.org/lens/search/patent/list?q=${encodeURIComponent(q)}`,
    espacenet: (q: string) => `https://worldwide.espacenet.com/patent/search?q=${encodeURIComponent(q)}`,
    patentGuru: (q: string) => `https://www.patentguru.com/search?q=${encodeURIComponent(q)}&type=design`,
  },
  // 商标数据源
  trademarks: {
    trademarkia: (q: string) => `https://www.trademarkia.com/search?q=${encodeURIComponent(q)}`,
    justiaTrademarks: (q: string) => `https://trademarks.justia.com/search?q=${encodeURIComponent(q)}`,
    euipoESearch: (q: string) => `https://euipo.europa.eu/eSearch/#basic/1+1+1+1/100+100+100+100/${encodeURIComponent(q)}`,
  },
};

// 期望的数据字段（根据 API-Data-Models-Backup.md）
interface PatentCardView {
  id: string;
  title_en?: string;
  title_cn?: string;
  patent_no: string;
  country_code?: string;
  country_name?: string;
  thumbnail_url?: string;
  risk_tags?: Array<{ label: string; level: string; color: string }>;
}

interface TrademarkCardView {
  id: string;
  brand_name: string;
  logo_url?: string;
  owner?: string;
  reg_no?: string;
  jurisdiction?: { code: string; name: string; flag?: string };
  risk_tag?: { label: string; is_flagged: boolean };
}

/**
 * 从爬取结果中提取专利信息
 */
function extractPatentInfo(markdown: string, html: string, sourceUrl: string): Partial<PatentCardView>[] {
  const patents: Partial<PatentCardView>[] = [];
  
  // 尝试从 markdown 中提取专利号和标题
  // Google Patents 格式: [US12345678B2](url) - Title
  const patentRegex = /\[([A-Z]{2}\d{7,}[A-Z]?\d?)\]\([^)]+\)[^\n]*?([^\n]+)/gi;
  let match;
  while ((match = patentRegex.exec(markdown)) !== null) {
    patents.push({
      patent_no: match[1],
      title_en: match[2].trim(),
    });
  }
  
  // 备用：从 HTML 中提取
  if (patents.length === 0) {
    // 尝试匹配专利号模式
    const patentNoRegex = /([A-Z]{2}\d{7,}[A-Z]?\d?)/g;
    const foundNos = new Set<string>();
    while ((match = patentNoRegex.exec(html)) !== null) {
      foundNos.add(match[1]);
    }
    foundNos.forEach(no => patents.push({ patent_no: no }));
  }
  
  return patents;
}

/**
 * 从爬取结果中提取商标信息
 */
function extractTrademarkInfo(markdown: string, html: string, sourceUrl: string): Partial<TrademarkCardView>[] {
  const trademarks: Partial<TrademarkCardView>[] = [];
  
  // Trademarkia 格式通常包含品牌名和注册号
  // 尝试从 markdown 中提取
  const tmRegex = /\*\*([^*]+)\*\*[^\n]*?(?:Serial|Reg\.?\s*(?:No\.?)?)[:\s]*(\d{7,})/gi;
  let match;
  while ((match = tmRegex.exec(markdown)) !== null) {
    trademarks.push({
      brand_name: match[1].trim(),
      reg_no: match[2],
    });
  }
  
  // 备用：提取任何看起来像商标名的内容
  if (trademarks.length === 0) {
    const brandRegex = /(?:trademark|brand|mark)[:\s]+([A-Z][A-Za-z0-9\s]+)/gi;
    while ((match = brandRegex.exec(markdown)) !== null) {
      trademarks.push({
        brand_name: match[1].trim(),
      });
    }
  }
  
  return trademarks;
}

/**
 * 测试单个数据源
 */
async function testDataSource(
  name: string,
  url: string,
  type: 'patent' | 'trademark'
): Promise<void> {
  console.log(`\n${'='.repeat(60)}`);
  console.log(`测试数据源: ${name}`);
  console.log(`URL: ${url}`);
  console.log('='.repeat(60));
  
  try {
    // 使用 Firecrawl 爬取
    const result = await adapter.scrape(url, {
      waitFor: 5000,
      timeout: 30000,
      extractImages: true,
      includeLinks: true,
      onlyMainContent: false,
      // 对于 SPA 应用，使用 actions 等待内容加载
      actions: [
        { type: 'wait', milliseconds: 3000 },
        { type: 'scroll', selector: 'body' },
      ],
    });
    
    if (!result.success) {
      console.log(`❌ 爬取失败: ${result.error}`);
      return;
    }
    
    console.log(`✅ 爬取成功`);
    console.log(`- 标题: ${result.title || '(无)'}`);
    console.log(`- Markdown 长度: ${result.markdown?.length || 0} 字符`);
    console.log(`- HTML 长度: ${result.html?.length || 0} 字符`);
    console.log(`- 图片数量: ${result.images?.length || 0}`);
    console.log(`- 链接数量: ${result.links?.length || 0}`);
    
    // 提取结构化数据
    if (type === 'patent') {
      const patents = extractPatentInfo(
        result.markdown || '',
        result.html || '',
        url
      );
      console.log(`\n📋 提取到 ${patents.length} 条专利记录:`);
      patents.slice(0, 5).forEach((p, i) => {
        console.log(`  ${i + 1}. ${p.patent_no} - ${p.title_en || '(无标题)'}`);
      });
    } else {
      const trademarks = extractTrademarkInfo(
        result.markdown || '',
        result.html || '',
        url
      );
      console.log(`\n📋 提取到 ${trademarks.length} 条商标记录:`);
      trademarks.slice(0, 5).forEach((t, i) => {
        console.log(`  ${i + 1}. ${t.brand_name} - ${t.reg_no || '(无注册号)'}`);
      });
    }
    
    // 显示部分 markdown 内容
    if (result.markdown) {
      console.log(`\n📄 Markdown 预览 (前 1000 字符):`);
      console.log(result.markdown.substring(0, 1000));
    }
    
    // 显示提取的图片
    if (result.images && result.images.length > 0) {
      console.log(`\n🖼️ 提取的图片 (前 5 个):`);
      result.images.slice(0, 5).forEach((img, i) => {
        console.log(`  ${i + 1}. ${img}`);
      });
    }
    
  } catch (error) {
    console.log(`❌ 错误: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/**
 * 使用 Firecrawl Search API 搜索
 */
async function testSearchApi(query: string): Promise<void> {
  console.log(`\n${'='.repeat(60)}`);
  console.log(`测试 Firecrawl Search API`);
  console.log(`查询: ${query}`);
  console.log('='.repeat(60));
  
  try {
    // 使用 searchWithImages 获取更丰富的结果
    const result = await adapter.searchWithImages(`${query} patent design`, {
      limit: 10,
      extractImages: true,
      maxImageFetch: 5,
    });
    
    if (!result.success) {
      console.log(`❌ 搜索失败: ${result.error}`);
      return;
    }
    
    console.log(`✅ 搜索成功，找到 ${result.results.length} 条结果`);
    
    result.results.forEach((item, i) => {
      console.log(`\n${i + 1}. ${item.title}`);
      console.log(`   URL: ${item.url}`);
      console.log(`   描述: ${item.description?.substring(0, 100) || '(无)'}...`);
      console.log(`   图片: ${item.imageUrl || '(无)'}`);
    });
    
    // 显示图片搜索结果
    if (result.imageResults && result.imageResults.length > 0) {
      console.log(`\n🖼️ 图片搜索结果 (${result.imageResults.length} 个):`);
      result.imageResults.slice(0, 5).forEach((img, i) => {
        console.log(`  ${i + 1}. ${img.title}`);
        console.log(`     图片: ${img.imageUrl}`);
        console.log(`     来源: ${img.url}`);
      });
    }
    
  } catch (error) {
    console.log(`❌ 错误: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/**
 * 主测试函数
 */
async function main() {
  const query = '耳机'; // headphones
  const queryEn = 'headphones';
  
  console.log('🚀 开始测试数据源爬取');
  console.log(`搜索关键词: ${query} / ${queryEn}`);
  
  // 1. 测试 Firecrawl Search API
  await testSearchApi(queryEn);
  
  // 2. 测试专利数据源
  console.log('\n\n📚 测试专利数据源');
  
  // Google Patents
  await testDataSource(
    'Google Patents',
    DATA_SOURCES.patents.googlePatents(queryEn),
    'patent'
  );
  
  // Justia Patents
  await testDataSource(
    'Justia Patents',
    DATA_SOURCES.patents.justiaPatents(queryEn),
    'patent'
  );
  
  // PatentGuru (中文界面)
  await testDataSource(
    'PatentGuru',
    DATA_SOURCES.patents.patentGuru(query),
    'patent'
  );
  
  // 3. 测试商标数据源
  console.log('\n\n🏷️ 测试商标数据源');
  
  // Trademarkia
  await testDataSource(
    'Trademarkia',
    DATA_SOURCES.trademarks.trademarkia(queryEn),
    'trademark'
  );
  
  // Justia Trademarks
  await testDataSource(
    'Justia Trademarks',
    DATA_SOURCES.trademarks.justiaTrademarks(queryEn),
    'trademark'
  );
  
  console.log('\n\n✅ 测试完成');
}

main().catch(console.error);
