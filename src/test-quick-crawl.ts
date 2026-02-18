/**
 * 快速测试：验证 Firecrawl 能否爬取各数据源
 */

import { FirecrawlAdapter } from './adapters/firecrawlAdapter';
import * as dotenv from 'dotenv';

dotenv.config();

const adapter = new FirecrawlAdapter();

async function quickTest() {
  const query = 'headphones';
  
  console.log('🔍 快速测试 Firecrawl 爬取能力\n');
  
  // 测试 1: Google Patents 搜索页
  console.log('1️⃣ 测试 Google Patents...');
  try {
    const result = await adapter.scrape(
      `https://patents.google.com/?q=${query}&type=DESIGN`,
      { waitFor: 3000, timeout: 30000 }
    );
    console.log(`   ✅ 成功 - Markdown: ${result.markdown?.length || 0} 字符`);
    
    // 提取专利号
    const patentNos = result.markdown?.match(/US[D]?\d{7,}/g) || [];
    console.log(`   📋 找到 ${patentNos.length} 个专利号: ${patentNos.slice(0, 3).join(', ')}...`);
  } catch (e) {
    console.log(`   ❌ 失败: ${e}`);
  }
  
  // 测试 2: Trademarkia 搜索页
  console.log('\n2️⃣ 测试 Trademarkia...');
  try {
    const result = await adapter.scrape(
      `https://www.trademarkia.com/search?q=${query}`,
      { waitFor: 3000, timeout: 30000 }
    );
    console.log(`   ✅ 成功 - Markdown: ${result.markdown?.length || 0} 字符`);
    console.log(`   🖼️ 图片: ${result.images?.length || 0} 个`);
    
    // 显示部分内容
    if (result.markdown) {
      console.log(`   📄 预览: ${result.markdown.substring(0, 300)}...`);
    }
  } catch (e) {
    console.log(`   ❌ 失败: ${e}`);
  }
  
  // 测试 3: 直接搜索 API
  console.log('\n3️⃣ 测试 Firecrawl Search API...');
  try {
    const result = await adapter.search(`${query} design patent`, { limit: 5, scrapeContent: true });
    console.log(`   ✅ 成功 - 找到 ${result.results.length} 条结果`);
    
    result.results.forEach((r, i) => {
      console.log(`   ${i + 1}. ${r.title?.substring(0, 50)}...`);
      console.log(`      URL: ${r.url}`);
    });
  } catch (e) {
    console.log(`   ❌ 失败: ${e}`);
  }
  
  // 测试 4: 单个专利详情页
  console.log('\n4️⃣ 测试单个专利详情页...');
  try {
    const result = await adapter.scrape(
      'https://patents.google.com/patent/USD663716S1/en',
      { waitFor: 3000, timeout: 30000, extractImages: true }
    );
    console.log(`   ✅ 成功 - Markdown: ${result.markdown?.length || 0} 字符`);
    console.log(`   🖼️ 主图: ${result.mainImageUrl || '(无)'}`);
    console.log(`   📋 标题: ${result.title || '(无)'}`);
    
    // 尝试提取专利信息
    const markdown = result.markdown || '';
    
    // 提取专利号
    const patentNo = markdown.match(/Patent number:\s*([^\n]+)/)?.[1] || 
                     markdown.match(/USD\d+S\d?/)?.[0];
    console.log(`   📋 专利号: ${patentNo || '(未找到)'}`);
    
    // 提取申请人
    const assignee = markdown.match(/Assignee:\s*([^\n]+)/)?.[1] ||
                     markdown.match(/Current Assignee[^:]*:\s*([^\n]+)/)?.[1];
    console.log(`   👤 权利人: ${assignee || '(未找到)'}`);
    
    // 提取日期
    const filingDate = markdown.match(/Filing date:\s*([^\n]+)/)?.[1];
    const grantDate = markdown.match(/Grant date:\s*([^\n]+)/)?.[1];
    console.log(`   📅 申请日: ${filingDate || '(未找到)'}`);
    console.log(`   📅 授权日: ${grantDate || '(未找到)'}`);
    
  } catch (e) {
    console.log(`   ❌ 失败: ${e}`);
  }
  
  console.log('\n✅ 测试完成');
}

quickTest().catch(console.error);
