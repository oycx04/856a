/**
 * 任务控制器
 * 处理检测任务的 CRUD 操作
 *
 * Requirements: 12.1, 12.3, 12.5, 12.7, 13.1
 */
import { Request, Response, NextFunction } from 'express';
export declare class TaskController {
    /**
     * POST /api/v1/tasks - 创建检测任务
     */
    createTask(req: Request, res: Response, next: NextFunction): Promise<void>;
    /**
     * GET /api/v1/tasks/:id - 查询任务状态
     */
    getTaskStatus(req: Request, res: Response, next: NextFunction): Promise<void>;
    /**
     * GET /api/v1/tasks/:id/result - 获取检测结果
     */
    getTaskResult(req: Request, res: Response, next: NextFunction): Promise<void>;
    /**
     * DELETE /api/v1/tasks/:id - 取消任务
     */
    cancelTask(req: Request, res: Response, next: NextFunction): Promise<void>;
    /**
     * 验证输入
     */
    private validateInput;
}
export declare const taskController: TaskController;
//# sourceMappingURL=taskController.d.ts.map