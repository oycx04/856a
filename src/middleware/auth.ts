/**
 * 认证中间件
 * 验证 API Key
 * 
 * Requirements: 13.5
 */

import { Request, Response, NextFunction } from 'express';
import { config } from '../config';
import { ErrorResponse } from '../models/responses';

export interface AuthenticatedRequest extends Request {
  apiKey?: string;
}

/**
 * API Key 认证中间件
 */
export function authMiddleware(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  // 从 header 获取 API Key
  const apiKey = req.headers['x-api-key'] as string || req.headers['authorization']?.replace('Bearer ', '');

  if (!apiKey) {
    const errorResponse: ErrorResponse = {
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
  if (apiKey !== config.apiKey) {
    const errorResponse: ErrorResponse = {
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
export function optionalAuthMiddleware(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const apiKey = req.headers['x-api-key'] as string || req.headers['authorization']?.replace('Bearer ', '');
  
  if (apiKey) {
    req.apiKey = apiKey;
  }
  
  next();
}
