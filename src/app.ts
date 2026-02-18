/**
 * Express 应用
 * 配置中间件和路由
 * 
 * Requirements: 13.1, 13.2
 */

import express, { Application, Router } from 'express';
import cors from 'cors';
import { authMiddleware } from './middleware/auth';
import { rateLimitMiddleware } from './middleware/rateLimit';
import { errorHandler, notFoundHandler, asyncHandler } from './middleware/errorHandler';
import { taskController } from './controllers/taskController';

/**
 * 创建 Express 应用
 */
export function createApp(): Application {
  const app = express();

  // 基础中间件
  app.use(cors());
  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ extended: true, limit: '50mb' }));

  // 健康检查端点（无需认证）
  app.get('/health', (req, res) => {
    res.json({
      success: true,
      data: {
        status: 'healthy',
        timestamp: new Date().toISOString(),
        version: '1.0.0',
      },
    });
  });

  // API 路由
  const apiRouter = Router();

  // 应用认证和频率限制
  apiRouter.use(authMiddleware);
  apiRouter.use(rateLimitMiddleware);

  // 任务路由
  apiRouter.post('/tasks', asyncHandler(taskController.createTask.bind(taskController)));
  apiRouter.get('/tasks/:id', asyncHandler(taskController.getTaskStatus.bind(taskController)));
  apiRouter.get('/tasks/:id/result', asyncHandler(taskController.getTaskResult.bind(taskController)));
  apiRouter.delete('/tasks/:id', asyncHandler(taskController.cancelTask.bind(taskController)));

  // 挂载 API 路由
  app.use('/api/v1', apiRouter);

  // 404 处理
  app.use(notFoundHandler);

  // 错误处理
  app.use(errorHandler);

  return app;
}

export const app = createApp();
