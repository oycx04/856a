"use strict";
/**
 * 认证中间件
 * 验证 API Key
 *
 * Requirements: 13.5
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.authMiddleware = authMiddleware;
exports.optionalAuthMiddleware = optionalAuthMiddleware;
const config_1 = require("../config");
/**
 * API Key 认证中间件
 */
function authMiddleware(req, res, next) {
    // 从 header 获取 API Key
    const apiKey = req.headers['x-api-key'] || req.headers['authorization']?.replace('Bearer ', '');
    if (!apiKey) {
        const errorResponse = {
            success: false,
            error: {
                code: 'UNAUTHORIZED',
                message: 'API key is required. Provide it via X-API-Key header or Authorization: Bearer <key>',
            },
        };
        res.status(401).json(errorResponse);
        return;
    }
    // 验证 API Key
    if (apiKey !== config_1.config.apiKey) {
        const errorResponse = {
            success: false,
            error: {
                code: 'INVALID_API_KEY',
                message: 'Invalid API key',
            },
        };
        res.status(403).json(errorResponse);
        return;
    }
    // 将 API Key 附加到请求对象
    req.apiKey = apiKey;
    next();
}
/**
 * 可选认证中间件（用于公开端点）
 */
function optionalAuthMiddleware(req, res, next) {
    const apiKey = req.headers['x-api-key'] || req.headers['authorization']?.replace('Bearer ', '');
    if (apiKey) {
        req.apiKey = apiKey;
    }
    next();
}
//# sourceMappingURL=auth.js.map