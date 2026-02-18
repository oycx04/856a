"use strict";
/**
 * 错误处理中间件
 * 统一错误响应格式
 *
 * Requirements: 13.4
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthorizationError = exports.AuthenticationError = exports.NotFoundError = exports.ValidationError = exports.AppError = void 0;
exports.errorHandler = errorHandler;
exports.notFoundHandler = notFoundHandler;
exports.asyncHandler = asyncHandler;
const config_1 = require("../config");
/**
 * 自定义应用错误类
 */
class AppError extends Error {
    constructor(message, statusCode = 500, code = 'INTERNAL_ERROR', details) {
        super(message);
        this.statusCode = statusCode;
        this.code = code;
        this.details = details;
        this.name = 'AppError';
        Error.captureStackTrace(this, this.constructor);
    }
}
exports.AppError = AppError;
/**
 * 验证错误
 */
class ValidationError extends AppError {
    constructor(message, details) {
        super(message, 400, 'VALIDATION_ERROR', details);
        this.name = 'ValidationError';
    }
}
exports.ValidationError = ValidationError;
/**
 * 未找到错误
 */
class NotFoundError extends AppError {
    constructor(resource) {
        super(`${resource} not found`, 404, 'NOT_FOUND');
        this.name = 'NotFoundError';
    }
}
exports.NotFoundError = NotFoundError;
/**
 * 认证错误
 */
class AuthenticationError extends AppError {
    constructor(message = 'Authentication required') {
        super(message, 401, 'UNAUTHORIZED');
        this.name = 'AuthenticationError';
    }
}
exports.AuthenticationError = AuthenticationError;
/**
 * 授权错误
 */
class AuthorizationError extends AppError {
    constructor(message = 'Access denied') {
        super(message, 403, 'FORBIDDEN');
        this.name = 'AuthorizationError';
    }
}
exports.AuthorizationError = AuthorizationError;
/**
 * 错误处理中间件
 */
function errorHandler(err, req, res, next) {
    // 如果响应已发送，交给默认处理
    if (res.headersSent) {
        return next(err);
    }
    let statusCode = 500;
    let code = 'INTERNAL_ERROR';
    let message = 'An unexpected error occurred';
    let details;
    // 处理自定义错误
    if (err instanceof AppError) {
        statusCode = err.statusCode;
        code = err.code;
        message = err.message;
        details = err.details;
    }
    // 处理 JSON 解析错误
    else if (err instanceof SyntaxError && 'body' in err) {
        statusCode = 400;
        code = 'INVALID_JSON';
        message = 'Invalid JSON in request body';
    }
    // 处理其他错误
    else if (err instanceof Error) {
        message = err.message;
    }
    // 在开发环境下包含堆栈信息
    if (config_1.config.nodeEnv === 'development' && err.stack) {
        details = { ...details, stack: err.stack };
    }
    // 记录错误日志
    console.error(`[ERROR] ${code}: ${message}`, {
        path: req.path,
        method: req.method,
        statusCode,
        stack: err.stack,
    });
    const errorResponse = {
        success: false,
        error: {
            code,
            message,
            details,
        },
    };
    res.status(statusCode).json(errorResponse);
}
/**
 * 404 处理中间件
 */
function notFoundHandler(req, res) {
    const errorResponse = {
        success: false,
        error: {
            code: 'NOT_FOUND',
            message: `Route ${req.method} ${req.path} not found`,
        },
    };
    res.status(404).json(errorResponse);
}
/**
 * 异步处理包装器
 */
function asyncHandler(fn) {
    return (req, res, next) => {
        Promise.resolve(fn(req, res, next)).catch(next);
    };
}
//# sourceMappingURL=errorHandler.js.map