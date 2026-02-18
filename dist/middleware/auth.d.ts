/**
 * 认证中间件
 * 验证 API Key
 *
 * Requirements: 13.5
 */
import { Request, Response, NextFunction } from 'express';
export interface AuthenticatedRequest extends Request {
    apiKey?: string;
}
/**
 * API Key 认证中间件
 */
export declare function authMiddleware(req: AuthenticatedRequest, res: Response, next: NextFunction): void;
/**
 * 可选认证中间件（用于公开端点）
 */
export declare function optionalAuthMiddleware(req: AuthenticatedRequest, res: Response, next: NextFunction): void;
//# sourceMappingURL=auth.d.ts.map