/**
 * 阿里云 OSS 图片代理服务
 * 用于代理外部图片，解决跨域和防盗链问题
 */

import OSS from 'ali-oss';
import axios from 'axios';
import crypto from 'crypto';

// OSS 客户端配置
const ossClient = new OSS({
  region: process.env.ALIYUN_OSS_REGION || 'oss-cn-shanghai',
  accessKeyId: process.env.ALIYUN_ACCESS_KEY_ID || '',
  accessKeySecret: process.env.ALIYUN_ACCESS_KEY_SECRET || '',
  bucket: process.env.ALIYUN_OSS_BUCKET || 'sora-easy-video-refs',
  endpoint: process.env.ALIYUN_OSS_ENDPOINT || 'https://oss-cn-shanghai.aliyuncs.com',
});

// 图片缓存目录
const IMAGE_CACHE_DIR = 'compliance-images';

// 缓存过期时间 (7天)
const CACHE_EXPIRY_DAYS = 7;

// 重试配置
const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 2000; // 基础重试延迟
const REQUEST_INTERVAL_MS = 500; // 请求间隔

// 域名请求计数器（用于限流）
const domainRequestCount = new Map<string, { count: number; lastReset: number }>();
const RATE_LIMIT_WINDOW_MS = 60000; // 1分钟窗口
const MAX_REQUESTS_PER_DOMAIN = 30; // 每分钟每域名最大请求数

interface ProxyResult {
  success: boolean;
  url?: string;
  error?: string;
  cached?: boolean;
}

/**
 * 延迟函数
 */
function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * 检查域名是否被限流
 */
function checkDomainRateLimit(domain: string): boolean {
  const now = Date.now();
  const record = domainRequestCount.get(domain);
  
  if (!record || now - record.lastReset > RATE_LIMIT_WINDOW_MS) {
    domainRequestCount.set(domain, { count: 1, lastReset: now });
    return true;
  }
  
  if (record.count >= MAX_REQUESTS_PER_DOMAIN) {
    return false;
  }
  
  record.count++;
  return true;
}

/**
 * 生成图片的唯一 hash key
 */
function generateImageKey(originalUrl: string): string {
  const hash = crypto.createHash('md5').update(originalUrl).digest('hex');
  const ext = getImageExtension(originalUrl);
  return `${IMAGE_CACHE_DIR}/${hash}${ext}`;
}

/**
 * 从 URL 获取图片扩展名
 */
function getImageExtension(url: string): string {
  const urlPath = new URL(url).pathname;
  const ext = urlPath.split('.').pop()?.toLowerCase();
  if (ext && ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'].includes(ext)) {
    return `.${ext}`;
  }
  return '.jpg'; // 默认 jpg
}

/**
 * 检查图片是否已缓存在 OSS
 */
async function checkImageExists(key: string): Promise<boolean> {
  try {
    await ossClient.head(key);
    return true;
  } catch {
    return false;
  }
}

/**
 * 下载外部图片（带重试和限流处理）
 */
async function downloadImage(url: string): Promise<Buffer | null> {
  const domain = new URL(url).hostname;
  
  // 检查域名限流
  if (!checkDomainRateLimit(domain)) {
    console.warn(`[OSS Proxy] Rate limited for domain: ${domain}, skipping: ${url}`);
    return null;
  }
  
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      const response = await axios.get(url, {
        responseType: 'arraybuffer',
        timeout: 15000,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Accept': 'image/*,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
          'Referer': new URL(url).origin,
          'Cache-Control': 'no-cache',
        },
        validateStatus: (status) => status < 500, // 只对5xx错误抛出异常
      });
      
      // 处理 429 Too Many Requests
      if (response.status === 429) {
        const retryAfter = response.headers['retry-after'];
        const waitTime = retryAfter ? parseInt(retryAfter) * 1000 : RETRY_DELAY_MS * attempt;
        console.warn(`[OSS Proxy] 429 Too Many Requests for ${domain}, waiting ${waitTime}ms (attempt ${attempt}/${MAX_RETRIES})`);
        
        if (attempt < MAX_RETRIES) {
          await delay(waitTime);
          continue;
        }
        return null;
      }
      
      // 处理其他非成功状态码
      if (response.status !== 200) {
        console.warn(`[OSS Proxy] HTTP ${response.status} for ${url}`);
        return null;
      }
      
      return Buffer.from(response.data);
    } catch (error) {
      const isLastAttempt = attempt === MAX_RETRIES;
      
      if (!isLastAttempt) {
        const waitTime = RETRY_DELAY_MS * attempt;
        console.warn(`[OSS Proxy] Attempt ${attempt}/${MAX_RETRIES} failed for ${url}, retrying in ${waitTime}ms`);
        await delay(waitTime);
      } else {
        console.error(`[OSS Proxy] Failed to download image after ${MAX_RETRIES} attempts: ${url}`, error);
      }
    }
  }
  
  return null;
}

/**
 * 上传图片到 OSS
 */
async function uploadToOSS(key: string, buffer: Buffer, contentType: string): Promise<string | null> {
  try {
    const result = await ossClient.put(key, buffer, {
      headers: {
        'Content-Type': contentType,
        'Cache-Control': `max-age=${CACHE_EXPIRY_DAYS * 24 * 60 * 60}`,
      },
    });
    return result.url;
  } catch (error) {
    console.error(`[OSS Proxy] Failed to upload to OSS: ${key}`, error);
    return null;
  }
}

/**
 * 获取图片的 Content-Type
 */
function getContentType(url: string): string {
  const ext = getImageExtension(url).toLowerCase();
  const types: Record<string, string> = {
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.gif': 'image/gif',
    '.webp': 'image/webp',
    '.svg': 'image/svg+xml',
  };
  return types[ext] || 'image/jpeg';
}

/**
 * 代理外部图片到 OSS
 * @param originalUrl 原始图片 URL
 * @returns 代理后的 OSS URL 或原始 URL
 */
export async function proxyImageToOSS(originalUrl: string): Promise<ProxyResult> {
  // 验证 URL
  if (!originalUrl || originalUrl === '/placeholder.svg' || originalUrl.startsWith('/')) {
    return { success: true, url: originalUrl, cached: false };
  }

  try {
    new URL(originalUrl);
  } catch {
    return { success: false, error: 'Invalid URL' };
  }

  // 如果已经是 OSS URL，直接返回
  if (originalUrl.includes('aliyuncs.com') || originalUrl.includes(process.env.ALIYUN_OSS_BUCKET || '')) {
    return { success: true, url: originalUrl, cached: true };
  }

  const key = generateImageKey(originalUrl);

  // 检查是否已缓存
  const exists = await checkImageExists(key);
  if (exists) {
    const ossUrl = `https://${process.env.ALIYUN_OSS_BUCKET}.${process.env.ALIYUN_OSS_REGION}.aliyuncs.com/${key}`;
    return { success: true, url: ossUrl, cached: true };
  }

  // 下载并上传
  const imageBuffer = await downloadImage(originalUrl);
  if (!imageBuffer) {
    return { 
      success: false, 
      error: `无法从源站获取图片: ${new URL(originalUrl).hostname}`,
      url: originalUrl 
    };
  }

  const contentType = getContentType(originalUrl);
  const ossUrl = await uploadToOSS(key, imageBuffer, contentType);
  
  if (!ossUrl) {
    return { 
      success: false, 
      error: '上传到 OSS 失败',
      url: originalUrl 
    };
  }

  console.log(`[OSS Proxy] Cached image: ${originalUrl} -> ${ossUrl}`);
  return { success: true, url: ossUrl, cached: false };
}

/**
 * 批量代理图片（带请求间隔）
 */
export async function proxyMultipleImages(urls: string[]): Promise<Map<string, ProxyResult>> {
  const results = new Map<string, ProxyResult>();
  
  // 按域名分组，避免同一域名请求过于频繁
  const urlsByDomain = new Map<string, string[]>();
  for (const url of urls) {
    try {
      const domain = new URL(url).hostname;
      if (!urlsByDomain.has(domain)) {
        urlsByDomain.set(domain, []);
      }
      urlsByDomain.get(domain)!.push(url);
    } catch {
      results.set(url, { success: false, error: 'Invalid URL' });
    }
  }
  
  // 并行处理不同域名，但同一域名串行处理
  const domainPromises = Array.from(urlsByDomain.entries()).map(async ([domain, domainUrls]) => {
    for (const url of domainUrls) {
      const result = await proxyImageToOSS(url);
      results.set(url, result);
      
      // 同一域名请求间添加延迟
      if (domainUrls.indexOf(url) < domainUrls.length - 1) {
        await delay(REQUEST_INTERVAL_MS);
      }
    }
  });
  
  await Promise.all(domainPromises);
  return results;
}

/**
 * 处理模块结果中的所有图片 URL
 * 将外部图片代理到 OSS
 */
export async function proxyModuleImages<T extends Record<string, unknown>>(
  moduleResult: T,
  imageFields: string[]
): Promise<T> {
  const result = JSON.parse(JSON.stringify(moduleResult)) as T;
  
  const processValue = async (obj: Record<string, unknown>, path: string[] = []): Promise<void> => {
    for (const [key, value] of Object.entries(obj)) {
      const currentPath = [...path, key];
      const fieldPath = currentPath.join('.');
      
      if (typeof value === 'string' && imageFields.some(f => fieldPath.includes(f))) {
        // 这是一个图片字段
        const proxyResult = await proxyImageToOSS(value);
        if (proxyResult.success && proxyResult.url) {
          obj[key] = proxyResult.url;
        } else if (!proxyResult.success) {
          // 添加错误原因字段
          obj[`${key}_unavailable_reason`] = proxyResult.error;
        }
      } else if (Array.isArray(value)) {
        // 处理数组
        for (let i = 0; i < value.length; i++) {
          if (typeof value[i] === 'string' && imageFields.some(f => fieldPath.includes(f))) {
            const proxyResult = await proxyImageToOSS(value[i] as string);
            if (proxyResult.success && proxyResult.url) {
              value[i] = proxyResult.url;
            }
          } else if (typeof value[i] === 'object' && value[i] !== null) {
            await processValue(value[i] as Record<string, unknown>, [...currentPath, String(i)]);
          }
        }
      } else if (typeof value === 'object' && value !== null) {
        await processValue(value as Record<string, unknown>, currentPath);
      }
    }
  };
  
  await processValue(result as Record<string, unknown>);
  return result;
}

export default {
  proxyImageToOSS,
  proxyMultipleImages,
  proxyModuleImages,
};
