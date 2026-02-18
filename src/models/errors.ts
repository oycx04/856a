/**
 * 爬取错误类型定义
 * 
 * Requirements: 9.1, 9.2
 */

/**
 * 爬取错误类型枚举
 */
export enum CrawlErrorType {
  // 搜索相关错误
  SEARCH_FAILED = 'SEARCH_FAILED',
  SEARCH_NO_RESULTS = 'SEARCH_NO_RESULTS',
  
  // 爬取相关错误
  SCRAPE_FAILED = 'SCRAPE_FAILED',
  SCRAPE_BLOCKED = 'SCRAPE_BLOCKED',
  SCRAPE_TIMEOUT = 'SCRAPE_TIMEOUT',
  
  // 提取相关错误
  EXTRACTION_FAILED = 'EXTRACTION_FAILED',
  EXTRACTION_PARTIAL = 'EXTRACTION_PARTIAL',
  
  // 图片相关错误
  IMAGE_UNAVAILABLE = 'IMAGE_UNAVAILABLE',
  IMAGE_INVALID_URL = 'IMAGE_INVALID_URL',
  IMAGE_LOAD_FAILED = 'IMAGE_LOAD_FAILED',
  
  // 网络相关错误
  TIMEOUT = 'TIMEOUT',
  NETWORK_ERROR = 'NETWORK_ERROR',
  
  // API 相关错误
  RATE_LIMITED = 'RATE_LIMITED',
  API_QUOTA_EXCEEDED = 'API_QUOTA_EXCEEDED',
  API_ERROR = 'API_ERROR',
  
  // 验证错误
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  INVALID_INPUT = 'INVALID_INPUT',
  
  // 未知错误
  UNKNOWN = 'UNKNOWN',
}

/**
 * 爬取错误接口
 */
export interface CrawlError {
  type: CrawlErrorType;
  message: string;
  url?: string;
  source?: string;
  retryable: boolean;
  timestamp: Date;
  details?: Record<string, unknown>;
  stack?: string;
}

/**
 * 创建爬取错误
 */
export function createCrawlError(
  type: CrawlErrorType,
  message: string,
  options?: {
    url?: string;
    source?: string;
    details?: Record<string, unknown>;
    originalError?: Error;
  }
): CrawlError {
  return {
    type,
    message,
    url: options?.url,
    source: options?.source,
    retryable: isRetryableError(type),
    timestamp: new Date(),
    details: options?.details,
    stack: options?.originalError?.stack,
  };
}

/**
 * 判断错误是否可重试
 */
export function isRetryableError(type: CrawlErrorType): boolean {
  const retryableTypes = [
    CrawlErrorType.TIMEOUT,
    CrawlErrorType.NETWORK_ERROR,
    CrawlErrorType.RATE_LIMITED,
    CrawlErrorType.SCRAPE_TIMEOUT,
    CrawlErrorType.SCRAPE_BLOCKED,
  ];
  return retryableTypes.includes(type);
}

/**
 * 从原生错误推断错误类型
 */
export function inferErrorType(error: Error): CrawlErrorType {
  const message = error.message.toLowerCase();
  
  if (message.includes('timeout')) {
    return CrawlErrorType.TIMEOUT;
  }
  if (message.includes('rate limit') || message.includes('429')) {
    return CrawlErrorType.RATE_LIMITED;
  }
  if (message.includes('quota') || message.includes('exceeded')) {
    return CrawlErrorType.API_QUOTA_EXCEEDED;
  }
  if (message.includes('blocked') || message.includes('403')) {
    return CrawlErrorType.SCRAPE_BLOCKED;
  }
  if (message.includes('network') || message.includes('econnrefused')) {
    return CrawlErrorType.NETWORK_ERROR;
  }
  if (message.includes('not found') || message.includes('404')) {
    return CrawlErrorType.SEARCH_NO_RESULTS;
  }
  
  return CrawlErrorType.UNKNOWN;
}

/**
 * 爬取错误类
 */
export class CrawlException extends Error {
  public readonly crawlError: CrawlError;

  constructor(
    type: CrawlErrorType,
    message: string,
    options?: {
      url?: string;
      source?: string;
      details?: Record<string, unknown>;
      originalError?: Error;
    }
  ) {
    super(message);
    this.name = 'CrawlException';
    this.crawlError = createCrawlError(type, message, {
      ...options,
      originalError: options?.originalError || this,
    });
  }

  get type(): CrawlErrorType {
    return this.crawlError.type;
  }

  get retryable(): boolean {
    return this.crawlError.retryable;
  }

  toJSON(): CrawlError {
    return this.crawlError;
  }
}

/**
 * 错误处理结果
 */
export interface ErrorHandlingResult<T> {
  success: boolean;
  data?: T;
  error?: CrawlError;
  fallbackUsed?: boolean;
}

/**
 * 安全执行函数，捕获错误并返回结果
 */
export async function safeExecute<T>(
  fn: () => Promise<T>,
  options?: {
    fallback?: T;
    url?: string;
    source?: string;
  }
): Promise<ErrorHandlingResult<T>> {
  try {
    const data = await fn();
    return { success: true, data };
  } catch (error) {
    const crawlError = error instanceof CrawlException
      ? error.crawlError
      : createCrawlError(
          inferErrorType(error as Error),
          (error as Error).message,
          {
            url: options?.url,
            source: options?.source,
            originalError: error as Error,
          }
        );

    if (options?.fallback !== undefined) {
      return {
        success: false,
        data: options.fallback,
        error: crawlError,
        fallbackUsed: true,
      };
    }

    return { success: false, error: crawlError };
  }
}

/**
 * 批量执行，收集所有错误
 */
export async function batchExecute<T, R>(
  items: T[],
  fn: (item: T) => Promise<R>,
  options?: {
    continueOnError?: boolean;
    source?: string;
  }
): Promise<{
  results: R[];
  errors: CrawlError[];
  successCount: number;
  failureCount: number;
}> {
  const results: R[] = [];
  const errors: CrawlError[] = [];

  for (const item of items) {
    const result = await safeExecute(() => fn(item), {
      source: options?.source,
    });

    if (result.success && result.data !== undefined) {
      results.push(result.data);
    } else if (result.error) {
      errors.push(result.error);
      if (!options?.continueOnError) {
        break;
      }
    }
  }

  return {
    results,
    errors,
    successCount: results.length,
    failureCount: errors.length,
  };
}
