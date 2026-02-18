/**
 * 简化的 SOP 测试脚本 - 只输出 JSON
 */

import { firecrawlAdapter } from './adapters/firecrawlAdapter';
import { patentModule } from './modules/patentModule';
import { trademarkModule } from './modules/trademarkModule';
import { copyrightModule } from './modules/copyrightModule';
import { policyModule } from './modules/policyModule';
import { radarModule } from './modules/radarModule';
import { SeedResult } from './models/types';
import { config } from './config';
import axios from 'axios';

const DEFAULT_TEST_URL = 'https://www.amazon.com/-/zh/dp/B09LDF7HT5';

async function scrapeAndExtract(url: string): Promise<SeedResult> {
  console.error('[1/6] 爬取产品页面...');
  const result = await firecrawlAdapter.scrape(url, {
    waitFor: 3000,
    timeout: 30000,
    extractImages: true,
  });
  
  if (!result.success) throw new Error(`爬取失败: ${result.error}`);
  
  console.error('[2/6] Gemini 提取特征...');
  const apiClient = axios.create({
    baseURL: config.gemini.baseUrl,
    timeout: 60000,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${config.gemini.apiKey}`,
    },
  });
  
  const cleanedMarkdown = (result.markdown || '').substring(0, 5000);
  
  const prompt = `分析产品页面，提取特征，返回 JSON:
标题: ${result.title}
内容: ${cleanedMarkdown}

返回格式:
{
  "brand": "品牌",
  "productName": "产品名",
  "category": "类目",
  "keywords": ["关键词"],
  "shapes": ["外形描述"],
  "colors": ["颜色"],
  "designElements": ["设计元素"],
  "logoText": "Logo文字"
}`;

  const response = await apiClient.post('/chat/completions', {
    model: config.gemini.model,
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.3,
    max_tokens: 1024,
  });
  
  const text = response.data.choices[0]?.message?.content || '';
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  const parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : {};
  
  return {
    status: 'success',
    mainImageUrl: result.images?.[0] || '',
    textFeatures: {
      title: result.title || '',
      brand: parsed.brand || '',
      description: cleanedMarkdown.substring(0, 500),
      keywords: parsed.keywords || [],
      price: { amount: 0, currency: 'USD', formatted: '' },
      rawText: cleanedMarkdown,
      bulletPoints: [],
    },
    visualFeatures: {
      shapes: parsed.shapes || [],
      colors: (parsed.colors || []).map((c: string) => ({ name: c, hex: '#000', percentage: 50 })),
      designElements: parsed.designElements || [],
      textContent: [parsed.logoText].filter(Boolean),
      logos: parsed.logoText ? [{ text: parsed.logoText, confidence: 0.9 }] : [],
      imageHash: '',
      logoText: parsed.logoText || '',
      visualDescGeneral: '',
      visualDescPatent: '',
    },
    productInfo: {
      name: parsed.productName || result.title || '',
      platform: 'amazon',
      category: parsed.category || 'electronics',
      brand: parsed.brand || '',
      price: { amount: 0, currency: 'USD', formatted: '' },
      images: result.images || [],
    },
  };
}

async function main() {
  const url = process.argv[2] || DEFAULT_TEST_URL;
  
  try {
    const seedResult = await scrapeAndExtract(url);
    
    console.error('[3/6] 专利检测...');
    const designPatent = await patentModule.analyze(seedResult);
    const inventionPatent = await patentModule.analyzeInvention(seedResult);
    
    console.error('[4/6] 商标检测...');
    const graphicTrademark = await trademarkModule.analyzeGraphic(seedResult);
    const textTrademark = await trademarkModule.analyzeText(seedResult);
    
    console.error('[5/6] 版权检测...');
    const copyright = await copyrightModule.analyze(seedResult);
    
    console.error('[6/6] 政策检测...');
    const policy = await policyModule.analyze(seedResult);
    
    // 综合雷达
    const radar = radarModule.aggregate({
      designPatent,
      inventionPatent,
      graphicTrademark,
      textTrademark,
      copyright,
      policy,
    });
    
    // 输出完整 JSON
    const output = {
      timestamp: new Date().toISOString(),
      url,
      seedResult: {
        brand: seedResult.textFeatures.brand,
        productName: seedResult.productInfo.name,
        keywords: seedResult.textFeatures.keywords,
        shapes: seedResult.visualFeatures.shapes,
        colors: seedResult.visualFeatures.colors,
        designElements: seedResult.visualFeatures.designElements,
        logoText: seedResult.visualFeatures.logoText,
        imageCount: seedResult.productInfo.images.length,
      },
      modules: {
        radar,
        designPatent,
        inventionPatent,
        graphicTrademark,
        textTrademark,
        copyright,
        policy,
      },
    };
    
    console.log(JSON.stringify(output, null, 2));
    
  } catch (error) {
    console.error('错误:', error);
    process.exit(1);
  }
}

main();
