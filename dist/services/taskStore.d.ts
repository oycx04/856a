/**
 * 任务存储服务
 * 使用内存存储（Map）管理检测任务状态
 *
 * Requirements: 12.1, 12.3, 12.4
 */
import { DetectionTask, TaskStatus, TaskProgress, TaskError, AggregatedResult } from '../models/types';
/**
 * 任务存储服务接口
 */
export interface ITaskStore {
    create(task: DetectionTask): DetectionTask;
    get(taskId: string): DetectionTask | undefined;
    update(taskId: string, updates: Partial<DetectionTask>): DetectionTask | undefined;
    delete(taskId: string): boolean;
    getAll(): DetectionTask[];
    exists(taskId: string): boolean;
}
/**
 * 任务存储服务实现
 * 使用 Map 进行内存存储
 */
export declare class TaskStore implements ITaskStore {
    private tasks;
    constructor();
    /**
     * 创建新任务
     * @param task 检测任务对象
     * @returns 创建的任务
     */
    create(task: DetectionTask): DetectionTask;
    /**
     * 获取任务
     * @param taskId 任务 ID
     * @returns 任务对象或 undefined
     */
    get(taskId: string): DetectionTask | undefined;
    /**
     * 更新任务
     * @param taskId 任务 ID
     * @param updates 要更新的字段
     * @returns 更新后的任务或 undefined
     */
    update(taskId: string, updates: Partial<DetectionTask>): DetectionTask | undefined;
    /**
     * 删除任务
     * @param taskId 任务 ID
     * @returns 是否删除成功
     */
    delete(taskId: string): boolean;
    /**
     * 获取所有任务
     * @returns 所有任务数组
     */
    getAll(): DetectionTask[];
    /**
     * 检查任务是否存在
     * @param taskId 任务 ID
     * @returns 是否存在
     */
    exists(taskId: string): boolean;
    /**
     * 更新任务状态
     * @param taskId 任务 ID
     * @param status 新状态
     * @returns 更新后的任务或 undefined
     */
    updateStatus(taskId: string, status: TaskStatus): DetectionTask | undefined;
    /**
     * 更新任务进度
     * @param taskId 任务 ID
     * @param progress 进度信息
     * @returns 更新后的任务或 undefined
     */
    updateProgress(taskId: string, progress: Partial<TaskProgress>): DetectionTask | undefined;
    /**
     * 设置任务错误
     * @param taskId 任务 ID
     * @param error 错误信息
     * @returns 更新后的任务或 undefined
     */
    setError(taskId: string, error: TaskError): DetectionTask | undefined;
    /**
     * 设置任务结果
     * @param taskId 任务 ID
     * @param result 聚合结果
     * @returns 更新后的任务或 undefined
     */
    setResult(taskId: string, result: AggregatedResult): DetectionTask | undefined;
    /**
     * 取消任务
     * @param taskId 任务 ID
     * @returns 更新后的任务或 undefined
     */
    cancelTask(taskId: string): DetectionTask | undefined;
    /**
     * 获取指定状态的任务
     * @param status 任务状态
     * @returns 符合条件的任务数组
     */
    getByStatus(status: TaskStatus): DetectionTask[];
    /**
     * 清空所有任务（主要用于测试）
     */
    clear(): void;
    /**
     * 获取任务数量
     * @returns 任务总数
     */
    size(): number;
    /**
     * 创建初始进度对象
     */
    private createInitialProgress;
}
export declare const taskStore: TaskStore;
//# sourceMappingURL=taskStore.d.ts.map