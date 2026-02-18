/**
 * API错误类和错误处理工具
 */

// 错误码到用户友好消息的映射
export const ERROR_MESSAGES: Record<string, string> = {
  VALIDATION_ERROR: '请求参数错误，请检查输入',
  INVALID_JSON: '请求格式无效',
  UNAUTHORIZED: '认证失败，请检查API Key',
  INVALID_API_KEY: 'API Key无效',
  FORBIDDEN: '无权限访问',
  NOT_FOUND: '资源不存在',
  RATE_LIMIT_EXCEEDED: '请求过于频繁，请稍后重试',
  INTERNAL_ERROR: '服务器内部错误，请稍后重试',
  SERVICE_UNAVAILABLE: '服务暂时不可用',
  TASK_NOT_FOUND: '任务不存在',
  RESULT_NOT_READY: '结果尚未准备好',
  NO_RESULT: '任务完成但无结果',
  CANCEL_FAILED: '任务无法取消',
  TASK_TIMEOUT: '任务处理超时',
  INVALID_URL: 'URL格式无效',
  INVALID_IMAGE: '图片格式无效',
  IMAGE_TOO_LARGE: '图片文件过大（最大10MB）',
  UNSUPPORTED_FORMAT: '不支持的文件格式',
  SCRAPE_FAILED: '页面抓取失败',
  FEATURE_EXTRACTION_FAILED: '特征提取失败',
  MODULE_EXECUTION_FAILED: '模块执行失败',
  AI_SERVICE_ERROR: 'AI服务错误',
};

/**
 * API错误类
 */
export class ApiError extends Error {
  constructor(
    public code: string,
    message: string,
    public details?: Record<string, unknown>,
    public status?: number
  ) {
    super(message);
    this.name = 'ApiError';
  }

  /**
   * 获取用户友好的错误消息
   */
  getUserMessage(): string {
    return ERROR_MESSAGES[this.code] || this.message;
  }

  /**
   * 判断是否可重试
   */
  isRetryable(): boolean {
    const retryableCodes = [
      'INTERNAL_ERROR',
      'SERVICE_UNAVAILABLE',
      'RATE_LIMIT_EXCEEDED',
      'TASK_TIMEOUT',
      'SCRAPE_FAILED',
    ];
    return retryableCodes.includes(this.code);
  }
}

/**
 * 网络错误类
 */
export class NetworkError extends Error {
  constructor(message: string = '网络连接失败，请检查网络') {
    super(message);
    this.name = 'NetworkError';
  }
}

/**
 * 超时错误类
 */
export class TimeoutError extends Error {
  constructor(message: string = '请求超时，请重试') {
    super(message);
    this.name = 'TimeoutError';
  }
}

/**
 * 从API响应创建错误
 */
export function createErrorFromResponse(
  response: { error: { code: string; message: string; details?: Record<string, unknown> } },
  status: number
): ApiError {
  return new ApiError(
    response.error.code,
    response.error.message,
    response.error.details,
    status
  );
}
