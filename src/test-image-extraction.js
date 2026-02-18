/**
 * 测试各数据源网站的图片 URL 提取
 * 研究每个模块对应的精准图片类型
 */

const axios = require('axios');
require('dotenv').config();

const FIRECRAWL_API_KEY = process.env.FIRECRAWL_API_KEY;
const FIRECRAWL_BASE_URL = 'https://api.firecrawl.dev';

async function search(query, options = {}) {
  const { limit = 5, scrapeContent = true } = options;

  const requestBody = {
    query,
    limit,
  };

  if (scrapeContent) {
    requestBody.scrapeOptions = {
      formats: ['markdown'],
    };
  }

  const response = await axios.post(`${FIRECRAWL_BASE_URL}/v1/s