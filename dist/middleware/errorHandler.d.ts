/**
 * 错误处理中间件
 * 统一错误响应格式
 *
 * Requirements: 13.4
 */
import { Request, Response, NextFunction } from 'express';
/**
 * 自定义应用错误类
 */
export declare class AppError extends Error {
    statusCode: number;
    code: string;
    details?: Record<string, unknown>;
    constructor(message: string, statusCode?: number, code?: string, details?: Record<string, unknown>);
}
/**
 * 验证错误
 */
export declare class ValidationError extends AppError {
    constructor(message: string, details?: Record<string, unknown>);
}
/**
 * 未找到错误
 */
export declare class NotFoundError extends AppError {
    constructor(resource: string);
}
/**
 * 认证错误
 */
export declare class AuthenticationError extends AppError {
    constructor(message?: string);
}
/**
 * 授权错误
 */
export declare class AuthorizationError extends AppError {
    constructor(message?: string);
}
/**
 * 错误处理中间件
 */
export declare function errorHandler(err: Error, req: Request, res: Response, next: NextFunction): void;
/**
 * 404 处理中间件
 */
export declare function notFoundHandler(req: Request, res: Response): void;
/**
 * 异步处理包装器
 */
export declare function asyncHandler(fn: (req: Request, res: Response, next: NextFunction) => Promise<void>): (req: Request, res: Response, next: NextFunction) => void;
//# sourceMappingURL=errorHandler.d.ts.map