/**
 * 任务控制器
 * 处理检测任务的 CRUD 操作
 * 
 * Requirements: 12.1, 12.3, 12.5, 12.7, 13.1
 */

import { Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { taskStore } from '../services/taskStore';
import { taskQueue } from '../services/taskQueue';
import { 
  CreateTaskRequest, 
  DetectionTask, 
  DetectionMode,
  InputType,
  ImageData,
} from '../models/types';
import { 
  CreateTaskResponse, 
  TaskStatusResponse, 
  TaskResultResponse,
  ErrorResponse,
} from '../models/responses';
import { validateUrl } from '../validators/urlValidator';
import { validateImage } from '../validators/imageValidator';

export class TaskController {
  /**
   * POST /api/v1/tasks - 创建检测任务
   */
  async createTask(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const body = req.body as CreateTaskRequest;

      // 验证输入
      const validation = this.validateInput(body);
      if (!validation.valid) {
        const errorResponse: ErrorResponse = {
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: validation.error || 'Invalid input',
          },
        };
        res.status(400).json(errorResponse);
        return;
      }

      // 创建任务
      const taskId = uuidv4();
      const task: DetectionTask = {
        id: taskId,
        requestId: body.requestId,
        inputType: body.inputType,
        input: body.inputType === 'url' ? body.url! : body.image!,
        marketplace: body.marketplace || 'unknown',
        mode: (body.mode || 'radar') as DetectionMode,
        status: 'pending',
        progress: {
          percentage: 0,
          currentStep: 'queued',
          completedModules: [],
          pendingModules: ['radar', 'patent', 'trademark', 'policy', 'copyright'],
        },
        createdAt: new Date(),
        updatedAt: new Date(),
        cropRegion: body.cropRegion,  // 传递裁剪区域
      };

      // 保存任务
      taskStore.create(task);

      // 加入队列
      await taskQueue.enqueue(task);

      // 返回响应
      const response: CreateTaskResponse = {
        success: true,
        data: {
          taskId,
          status: 'pending',
          message: '任务已创建，正在排队处理',
          estimatedTime: 30,
        },
      };

      res.status(202).json(response);
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/v1/tasks/:id - 查询任务状态
   */
  async getTaskStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const task = taskStore.get(id);

      if (!task) {
        const errorResponse: ErrorResponse = {
          success: false,
          error: {
            code: 'TASK_NOT_FOUND',
            message: `Task ${id} not found`,
          },
        };
        res.status(404).json(errorResponse);
        return;
      }

      const response: TaskStatusResponse = {
        success: true,
        data: {
          taskId: task.id,
          status: task.status,
          progress: task.progress,
          createdAt: task.createdAt,
          updatedAt: task.updatedAt,
          completedAt: task.completedAt,
          error: task.error,
        },
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/v1/tasks/:id/result - 获取检测结果
   */
  async getTaskResult(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const task = taskStore.get(id);

      if (!task) {
        const errorResponse: ErrorResponse = {
          success: false,
          error: {
            code: 'TASK_NOT_FOUND',
            message: `Task ${id} not found`,
          },
        };
        res.status(404).json(errorResponse);
        return;
      }

      if (task.status !== 'completed') {
        const errorResponse: ErrorResponse = {
          success: false,
          error: {
            code: 'RESULT_NOT_READY',
            message: `Task is ${task.status}, result not available yet`,
          },
        };
        res.status(400).json(errorResponse);
        return;
      }

      if (!task.result) {
        const errorResponse: ErrorResponse = {
          success: false,
          error: {
            code: 'NO_RESULT',
            message: 'Task completed but no result available',
          },
        };
        res.status(500).json(errorResponse);
        return;
      }

      const response: TaskResultResponse = {
        success: true,
        data: task.result,
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }

  /**
   * DELETE /api/v1/tasks/:id - 取消任务
   */
  async cancelTask(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const task = taskStore.get(id);

      if (!task) {
        const errorResponse: ErrorResponse = {
          success: false,
          error: {
            code: 'TASK_NOT_FOUND',
            message: `Task ${id} not found`,
          },
        };
        res.status(404).json(errorResponse);
        return;
      }

      // 尝试取消任务
      const cancelled = taskStore.cancelTask(id);

      if (!cancelled || cancelled.status !== 'cancelled') {
        const errorResponse: ErrorResponse = {
          success: false,
          error: {
            code: 'CANCEL_FAILED',
            message: `Cannot cancel task in ${task.status} status`,
          },
        };
        res.status(400).json(errorResponse);
        return;
      }

      res.json({
        success: true,
        data: {
          taskId: id,
          status: 'cancelled',
          message: '任务已取消',
        },
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * 验证输入
   */
  private validateInput(body: CreateTaskRequest): { valid: boolean; error?: string } {
    if (!body.inputType) {
      return { valid: false, error: 'inputType is required' };
    }

    if (body.inputType === 'url') {
      if (!body.url) {
        return { valid: false, error: 'url is required for url input type' };
      }
      const urlValidation = validateUrl(body.url);
      if (!urlValidation.isValid) {
        return { valid: false, error: urlValidation.error };
      }
    } else if (body.inputType === 'image') {
      if (!body.image) {
        return { valid: false, error: 'image is required for image input type' };
      }
      const imageValidation = validateImage(body.image);
      if (!imageValidation.isValid) {
        return { valid: false, error: imageValidation.error };
      }
    } else {
      return { valid: false, error: 'inputType must be "url" or "image"' };
    }

    // 验证检测模式
    if (body.mode && !['radar', 'physical', 'sketch'].includes(body.mode)) {
      return { valid: false, error: 'mode must be "radar", "physical", or "sketch"' };
    }

    return { valid: true };
  }
}

export const taskController = new TaskController();
