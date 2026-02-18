/**
 * 频率限制中间件
 * 实现基于 IP 或 API Key 的频率限制
 *
 * Requirements: 13.6
 */
import { Request, Response, NextFunction } from 'express';
import { AuthenticatedRequest } from './auth';
/**
 * 频率限制中间件
 */
export declare function rateLimitMiddleware(req: AuthenticatedRequest, res: Response, next: NextFunction): void;
/**
 * 创建自定义频率限制中间件
 */
export declare function createRateLimiter(options: {
    windowMs?: number;
    maxRequests?: number;
    keyGenerator?: (req: Request) => string;
}): (req: AuthenticatedRequest, res: Response, next: NextFunction) => void;
//# sourceMappingURL=rateLimit.d.ts.map