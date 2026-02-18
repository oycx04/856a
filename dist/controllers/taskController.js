"use strict";
/**
 * 任务控制器
 * 处理检测任务的 CRUD 操作
 *
 * Requirements: 12.1, 12.3, 12.5, 12.7, 13.1
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.taskController = exports.TaskController = void 0;
const uuid_1 = require("uuid");
const taskStore_1 = require("../services/taskStore");
const taskQueue_1 = require("../services/taskQueue");
const urlValidator_1 = require("../validators/urlValidator");
const imageValidator_1 = require("../validators/imageValidator");
class TaskController {
    /**
     * POST /api/v1/tasks - 创建检测任务
     */
    async createTask(req, res, next) {
        try {
            const body = req.body;
            // 验证输入
            const validation = this.validateInput(body);
            if (!validation.valid) {
                const errorResponse = {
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
            const taskId = (0, uuid_1.v4)();
            const task = {
                id: taskId,
                requestId: body.requestId,
                inputType: body.inputType,
                input: body.inputType === 'url' ? body.url : body.image,
                marketplace: body.marketplace || 'unknown',
                mode: (body.mode || 'radar'),
                status: 'pending',
                progress: {
                    percentage: 0,
                    currentStep: 'queued',
                    completedModules: [],
                    pendingModules: ['radar', 'patent', 'trademark', 'policy', 'copyright'],
                },
                createdAt: new Date(),
                updatedAt: new Date(),
                cropRegion: body.cropRegion, // 传递裁剪区域
            };
            // 保存任务
            taskStore_1.taskStore.create(task);
            // 加入队列
            await taskQueue_1.taskQueue.enqueue(task);
            // 返回响应
            const response = {
                success: true,
                data: {
                    taskId,
                    status: 'pending',
                    message: '任务已创建，正在排队处理',
                    estimatedTime: 30,
                },
            };
            res.status(202).json(response);
        }
        catch (error) {
            next(error);
        }
    }
    /**
     * GET /api/v1/tasks/:id - 查询任务状态
     */
    async getTaskStatus(req, res, next) {
        try {
            const { id } = req.params;
            const task = taskStore_1.taskStore.get(id);
            if (!task) {
                const errorResponse = {
                    success: false,
                    error: {
                        code: 'TASK_NOT_FOUND',
                        message: `Task ${id} not found`,
                    },
                };
                res.status(404).json(errorResponse);
                return;
            }
            const response = {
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
        }
        catch (error) {
            next(error);
        }
    }
    /**
     * GET /api/v1/tasks/:id/result - 获取检测结果
     */
    async getTaskResult(req, res, next) {
        try {
            const { id } = req.params;
            const task = taskStore_1.taskStore.get(id);
            if (!task) {
                const errorResponse = {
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
                const errorResponse = {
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
                const errorResponse = {
                    success: false,
                    error: {
                        code: 'NO_RESULT',
                        message: 'Task completed but no result available',
                    },
                };
                res.status(500).json(errorResponse);
                return;
            }
            const response = {
                success: true,
                data: task.result,
            };
            res.json(response);
        }
        catch (error) {
            next(error);
        }
    }
    /**
     * DELETE /api/v1/tasks/:id - 取消任务
     */
    async cancelTask(req, res, next) {
        try {
            const { id } = req.params;
            const task = taskStore_1.taskStore.get(id);
            if (!task) {
                const errorResponse = {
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
            const cancelled = taskStore_1.taskStore.cancelTask(id);
            if (!cancelled || cancelled.status !== 'cancelled') {
                const errorResponse = {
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
        }
        catch (error) {
            next(error);
        }
    }
    /**
     * 验证输入
     */
    validateInput(body) {
        if (!body.inputType) {
            return { valid: false, error: 'inputType is required' };
        }
        if (body.inputType === 'url') {
            if (!body.url) {
                return { valid: false, error: 'url is required for url input type' };
            }
            const urlValidation = (0, urlValidator_1.validateUrl)(body.url);
            if (!urlValidation.isValid) {
                return { valid: false, error: urlValidation.error };
            }
        }
        else if (body.inputType === 'image') {
            if (!body.image) {
                return { valid: false, error: 'image is required for image input type' };
            }
            const imageValidation = (0, imageValidator_1.validateImage)(body.image);
            if (!imageValidation.isValid) {
                return { valid: false, error: imageValidation.error };
            }
        }
        else {
            return { valid: false, error: 'inputType must be "url" or "image"' };
        }
        // 验证检测模式
        if (body.mode && !['radar', 'physical', 'sketch'].includes(body.mode)) {
            return { valid: false, error: 'mode must be "radar", "physical", or "sketch"' };
        }
        return { valid: true };
    }
}
exports.TaskController = TaskController;
exports.taskController = new TaskController();
//# sourceMappingURL=taskController.js.map