/**
 * 深度测试 Firecrawl 返回的数据结构
 * 分析各数据源返回的字段，找出可以直接使用的数据
 */

import { firecrawlAdapter } from './adapters/firecrawlAdapter';

async function testPatentDataSources() {
  console.log('='.repeat(80));
  console.log('测试专利数据源返回的数据结构');
  console.log('='.repeat(80));

  // 测试 Google Patents
  console.log('\n【1】Google Patents 搜索结果:');
  const googleResult = await firecrawlAdapter.search('site:patents.google.com yoga mat design patent', {
    limit: 3,
    scrapeContent: true,
  });
  
  if (googleResult.success && googleResult.results.length > 0) {
    for (const item of googleResult.results) {
      console.log('\n--- 结果 ---');
      console.log('URL:', item.url);
      console.log('Title:', item.title);
      console.log('Description:', item.description?.substring(0, 200));
      console.log('Thumbnail:', item.thumbnail);
      console.log('ImageUrl:', item.imageUrl);
      console.log('Metadata:', JSON.stringify(item.metadata, null, 2));
      
      // 分析 markdown 内容
      if (item.markdown) {
        console.log('\n--- Markdown 分析 ---');
        console.log('Markdown 长度:', item.markdown.length);
        
        // 提取所有图片 URL
        const imageRegex = /!\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
        const images: string[] = [];
        let match;
        while ((match = imageRegex.exec(item.markdown)) !== null) {
          images.push(match[2]);
        }
        console.log('提取的图片数量:', images.length);
        console.log('图片 URL 示例:', images.slice(0, 5));
        
        // 提取专利号
        const patentNoMatch = item.markdown.match(/([A-Z]{2,3}\d{6,}[A-Z]?\d*)/g);
        console.log('提取的专利号:', patentNoMatch?.slice(0, 5));
        
        // 提取日期
        const dateMatch = item.markdown.match(/\d{4}[-/]\d{2}[-/]\d{2}/g);
        console.log('提取的日期:', dateMatch?.slice(0, 5));
      }
    }
  }
}

async function testInventionPatentData() {
  console.log('\n' + '='.repeat(80));
  console.log('测试发明专利数据源 - 详细数据提取');
  console.log('='.repeat(80));

  // 搜索发明专利
  const result = await firecrawlAdapter.search('site:patents.google.com bluetooth earbuds patent claims', {
    limit: 2,
    scrapeContent: true,
  });

  if (result.success && result.results.length > 0) {
    for (const item of result.results) {
      console.log('\n' + '-'.repeat(60));
      console.log('URL:', item.url);
      console.log('Title:', item.title);
      
      if (item.markdown) {
        console.log('\n【Markdown 内容分析】');
        console.log('总长度:', item.markdown.length, '字符');
        
        // 分析 markdown 结构
        const sections = item.markdown.split(/^#+\s+/m);
        console.log('章节数量:', sections.length);
        
        // 提取关键信息
        const abstractMatch = item.markdown.match(/Abstract[\s\S]*?(?=\n#|\n\n\n|$)/i);
        if (abstractMatch) {
          console.log('\n【摘要】');
          console.log(abstractMatch[0].substring(0, 500));
        }
        
        const claimsMatch = item.markdown.match(/Claims[\s\S]*?(?=\n#|\n\n\n|$)/i);
        if (claimsMatch) {
          console.log('\n【权利要求】');
          console.log(claimsMatch[0].substring(0, 500));
        }
        
        // 提取所有可用字段
        console.log('\n【可提取字段】');
        
        // 专利号
        const patentNo = item.url.match(/patent\/([A-Z0-9]+)/i)?.[1];
        console.log('专利号:', patentNo);
        
        // 申请人/权利人
        const assigneeMatch = item.markdown.match(/(?:Assignee|Owner|Applicant)[:\s]+([^\n]+)/i);
        console.log('权利人:', assigneeMatch?.[1]?.trim());
        
        // 发明人
        const inventorMatch = item.markdown.match(/(?:Inventor|Inventors)[:\s]+([^\n]+)/i);
        console.log('发明人:', inventorMatch?.[1]?.trim());
        
        // 申请日
        const filingDateMatch = item.markdown.match(/(?:Filing date|Filed)[:\s]+(\d{4}[-/]\d{2}[-/]\d{2})/i);
        console.log('申请日:', filingDateMatch?.[1]);
        
        // 公开日
        const pubDateMatch = item.markdown.match(/(?:Publication date|Published)[:\s]+(\d{4}[-/]\d{2}[-/]\d{2})/i);
        console.log('公开日:', pubDateMatch?.[1]);
        
        // 分类号
        const classMatch = item.markdown.match(/(?:CPC|IPC|Classification)[:\s]+([A-Z]\d{2}[A-Z]\d+)/i);
        console.log('分类号:', classMatch?.[1]);
      }
    }
  }
}

async function testEcommerceData() {
  console.log('\n' + '='.repeat(80));
  console.log('测试电商数据源 - 图片 URL 提取');
  console.log('='.repeat(80));

  // 测试 Amazon
  console.log('\n【Amazon 数据】');
  const amazonResult = await firecrawlAdapter.searchWithImages('site:amazon.com yoga mat', {
    limit: 2,
    extractImages: true,
    maxImageFetch: 3,
  });

  if (amazonResult.success && amazonResult.results.length > 0) {
    for (const item of amazonResult.results) {
      console.log('\n--- 产品 ---');
      console.log('URL:', item.url);
      console.log('Title:', item.title);
      console.log('ImageUrl:', item.imageUrl);
      
      if (item.markdown) {
        // 提取 Amazon 产品图片
        const amazonImageRegex = /https?:\/\/m\.media-amazon\.com\/images\/I\/[A-Za-z0-9+_-]+\._[A-Z_]+_\.(jpg|jpeg|png|webp)/gi;
        const amazonImages = item.markdown.match(amazonImageRegex) || [];
        console.log('Amazon CDN 图片数量:', amazonImages.length);
        console.log('图片示例:', amazonImages.slice(0, 3));
      }
    }
  }

  // 测试 eBay
  console.log('\n【eBay 数据】');
  const ebayResult = await firecrawlAdapter.searchWithImages('site:ebay.com yoga mat', {
    limit: 2,
    extractImages: true,
    maxImageFetch: 3,
  });

  if (ebayResult.success && ebayResult.results.length > 0) {
    for (const item of ebayResult.results) {
      console.log('\n--- 产品 ---');
      console.log('URL:', item.url);
      console.log('Title:', item.title);
      console.log('ImageUrl:', item.imageUrl);
      
      if (item.markdown) {
        // 提取 eBay 产品图片
        const ebayImageRegex = /https?:\/\/i\.ebayimg\.com\/images\/g\/[A-Za-z0-9]+\/s-l\d+\.(jpg|jpeg|png|webp)/gi;
        const ebayImages = item.markdown.match(ebayImageRegex) || [];
        console.log('eBay CDN 图片数量:', ebayImages.length);
        console.log('图片示例:', ebayImages.slice(0, 3));
      }
    }
  }
}

async function testTrademarkData() {
  console.log('\n' + '='.repeat(80));
  console.log('测试商标数据源 - 详细数据提取');
  console.log('='.repeat(80));

  // 测试 Trademarkia
  console.log('\n【Trademarkia 数据】');
  const trademarkiaResult = await firecrawlAdapter.search('site:trademarkia.com Nike registered', {
    limit: 2,
    scrapeContent: true,
  });

  if (trademarkiaResult.success && trademarkiaResult.results.length > 0) {
    for (const item of trademarkiaResult.results) {
      console.log('\n--- 商标 ---');
      console.log('URL:', item.url);
      console.log('Title:', item.title);
      console.log('Thumbnail:', item.thumbnail);
      
      if (item.markdown) {
        console.log('\n【可提取字段】');
        
        // 注册号
        const regNoMatch = item.markdown.match(/(?:Registration|Serial)[:\s#]+(\d{7,})/i);
        console.log('注册号:', regNoMatch?.[1]);
        
        // 权利人
        const ownerMatch = item.markdown.match(/(?:Owner|Registrant)[:\s]+([^\n]+)/i);
        console.log('权利人:', ownerMatch?.[1]?.trim());
        
        // 状态
        const statusMatch = item.markdown.match(/(?:Status)[:\s]+([^\n]+)/i);
        console.log('状态:', statusMatch?.[1]?.trim());
        
        // 尼斯分类
        const niceMatch = item.markdown.match(/(?:Class|Classes)[:\s]+(\d+(?:,\s*\d+)*)/i);
        console.log('尼斯分类:', niceMatch?.[1]);
        
        // 商标图片
        const trademarkImageMatch = item.markdown.match(/https?:\/\/static\.trademarkia\.com\/images\/\d+/i);
        console.log('商标图片:', trademarkImageMatch?.[0]);
      }
    }
  }
}

async function main() {
  try {
    await testPatentDataSources();
    await testInventionPatentData();
    await testEcommerceData();
    await testTrademarkData();
    
    console.log('\n' + '='.repeat(80));
    console.log('测试完成！');
    console.log('='.repeat(80));
  } catch (error) {
    console.error('测试失败:', error);
  }
}

main();
