/**
 * 频率限制中间件
 * 实现基于 IP 或 API Key 的频率限制
 * 
 * Requirements: 13.6
 */

import { Request, Response, NextFunction } from 'express';
import { config } from '../config';
import { ErrorResponse } from '../models/responses';
import { AuthenticatedRequest } from './auth';

interface RateLimitEntry {
  count: number;
  resetTime: number;
}

// 内存存储频率限制数据
const rateLimitStore = new Map<string, RateLimitEntry>();

/**
 * 获取客户端标识符
 */
function getClientIdentifier(req: AuthenticatedRequest): string {
  // 优先使用 API Key，否则使用 IP
  if (req.apiKey) {
    return `key:${req.apiKey}`;
  }
  
  const ip = req.ip || 
    req.headers['x-forwarded-for']?.toString().split(',')[0] || 
    req.socket.remoteAddress || 
    'unknown';
  
  return `ip:${ip}`;
}

/**
 * 清理过期的频率限制记录
 */
function cleanupExpiredEntries(): void {
  const now = Date.now();
  for (const [key, entry] of rateLimitStore.entries()) {
    if (entry.resetTime < now) {
      rateLimitStore.delete(key);
    }
  }
}

// 定期清理过期记录
setInterval(cleanupExpiredEntries, 60000);

/**
 * 频率限制中间件
 */
export function rateLimitMiddleware(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const clientId = getClientIdentifier(req);
  const now = Date.now();
  const windowMs = config.rateLimit.windowMs;
  const maxRequests = config.rateLimit.maxRequests;

  let entry = rateLimitStore.get(clientId);

  // 如果没有记录或已过期，创建新记录
  if (!entry || entry.resetTime < now) {
    entry = {
      count: 1,
      resetTime: now + windowMs,
    };
    rateLimitStore.set(clientId, entry);
  } else {
    // 增加计数
    entry.count++;
  }

  // 设置响应头
  res.setHeader('X-RateLimit-Limit', maxRequests);
  res.setHeader('X-RateLimit-Remaining', Math.max(0, maxRequests - entry.count));
  res.setHeader('X-RateLimit-Reset', Math.ceil(entry.resetTime / 1000));

  // 检查是否超过限制
  if (entry.count > maxRequests) {
    const retryAfter = Math.ceil((entry.resetTime - now) / 1000);
    res.setHeader('Retry-After', retryAfter);

    const errorResponse: ErrorResponse = {
      success: false,
      error: {
        code: 'RATE_LIMIT_EXCEEDED',
        message: `Rate limit exceeded. Try again in ${retryAfter} seconds.`,
        details: {
          limit: maxRequests,
          windowMs,
          retryAfter,
        },
      },
    };

    res.status(429).json(errorResponse);
    return;
  }

  next();
}

/**
 * 创建自定义频率限制中间件
 */
export function createRateLimiter(options: {
  windowMs?: number;
  maxRequests?: number;
  keyGenerator?: (req: Request) => string;
}) {
  const windowMs = options.windowMs || config.rateLimit.windowMs;
  const maxRequests = options.maxRequests || config.rateLimit.maxRequests;
  const keyGenerator = options.keyGenerator || getClientIdentifier;
  const store = new Map<string, RateLimitEntry>();

  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    const clientId = keyGenerator(req);
    const now = Date.now();

    let entry = store.get(clientId);

    if (!entry || entry.resetTime < now) {
      entry = {
        count: 1,
        resetTime: now + windowMs,
      };
      store.set(clientId, entry);
    } else {
      entry.count++;
    }

    res.setHeader('X-RateLimit-Limit', maxRequests);
    res.setHeader('X-RateLimit-Remaining', Math.max(0, maxRequests - entry.count));
    res.setHeader('X-RateLimit-Reset', Math.ceil(entry.resetTime / 1000));

    if (entry.count > maxRequests) {
      const retryAfter = Math.ceil((entry.resetTime - now) / 1000);
      res.setHeader('Retry-After', retryAfter);

      const errorResponse: ErrorResponse = {
        success: false,
        error: {
          code: 'RATE_LIMIT_EXCEEDED',
          message: `Rate limit exceeded. Try again in ${retryAfter} seconds.`,
        },
      };

      res.status(429).json(errorResponse);
      return;
    }

    next();
  };
}
