"use strict";
/**
 * 任务存储服务
 * 使用内存存储（Map）管理检测任务状态
 *
 * Requirements: 12.1, 12.3, 12.4
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.taskStore = exports.TaskStore = void 0;
/**
 * 任务存储服务实现
 * 使用 Map 进行内存存储
 */
class TaskStore {
    constructor() {
        this.tasks = new Map();
    }
    /**
     * 创建新任务
     * @param task 检测任务对象
     * @returns 创建的任务
     */
    create(task) {
        if (this.tasks.has(task.id)) {
            throw new Error(`Task with id ${task.id} already exists`);
        }
        // 确保任务有正确的初始状态
        const newTask = {
            ...task,
            status: task.status || 'pending',
            createdAt: task.createdAt || new Date(),
            updatedAt: new Date(),
            progress: task.progress || this.createInitialProgress(),
        };
        this.tasks.set(newTask.id, newTask);
        return newTask;
    }
    /**
     * 获取任务
     * @param taskId 任务 ID
     * @returns 任务对象或 undefined
     */
    get(taskId) {
        return this.tasks.get(taskId);
    }
    /**
     * 更新任务
     * @param taskId 任务 ID
     * @param updates 要更新的字段
     * @returns 更新后的任务或 undefined
     */
    update(taskId, updates) {
        const existingTask = this.tasks.get(taskId);
        if (!existingTask) {
            return undefined;
        }
        const updatedTask = {
            ...existingTask,
            ...updates,
            id: existingTask.id, // 确保 ID 不被覆盖
            createdAt: existingTask.createdAt, // 确保创建时间不被覆盖
            updatedAt: new Date(),
        };
        // 如果状态变为 completed 或 failed，设置完成时间
        if ((updates.status === 'completed' || updates.status === 'failed' || updates.status === 'timeout') &&
            !updatedTask.completedAt) {
            updatedTask.completedAt = new Date();
        }
        this.tasks.set(taskId, updatedTask);
        return updatedTask;
    }
    /**
     * 删除任务
     * @param taskId 任务 ID
     * @returns 是否删除成功
     */
    delete(taskId) {
        return this.tasks.delete(taskId);
    }
    /**
     * 获取所有任务
     * @returns 所有任务数组
     */
    getAll() {
        return Array.from(this.tasks.values());
    }
    /**
     * 检查任务是否存在
     * @param taskId 任务 ID
     * @returns 是否存在
     */
    exists(taskId) {
        return this.tasks.has(taskId);
    }
    /**
     * 更新任务状态
     * @param taskId 任务 ID
     * @param status 新状态
     * @returns 更新后的任务或 undefined
     */
    updateStatus(taskId, status) {
        return this.update(taskId, { status });
    }
    /**
     * 更新任务进度
     * @param taskId 任务 ID
     * @param progress 进度信息
     * @returns 更新后的任务或 undefined
     */
    updateProgress(taskId, progress) {
        const existingTask = this.tasks.get(taskId);
        if (!existingTask) {
            return undefined;
        }
        const updatedProgress = {
            ...existingTask.progress,
            ...progress,
        };
        return this.update(taskId, { progress: updatedProgress });
    }
    /**
     * 设置任务错误
     * @param taskId 任务 ID
     * @param error 错误信息
     * @returns 更新后的任务或 undefined
     */
    setError(taskId, error) {
        return this.update(taskId, {
            status: 'failed',
            error,
        });
    }
    /**
     * 设置任务结果
     * @param taskId 任务 ID
     * @param result 聚合结果
     * @returns 更新后的任务或 undefined
     */
    setResult(taskId, result) {
        return this.update(taskId, {
            status: 'completed',
            result,
        });
    }
    /**
     * 取消任务
     * @param taskId 任务 ID
     * @returns 更新后的任务或 undefined
     */
    cancelTask(taskId) {
        const task = this.tasks.get(taskId);
        if (!task) {
            return undefined;
        }
        // 只有 pending 或 processing 状态的任务可以取消
        if (task.status !== 'pending' && task.status !== 'processing') {
            return task; // 返回当前任务，保持幂等性
        }
        return this.update(taskId, { status: 'cancelled' });
    }
    /**
     * 获取指定状态的任务
     * @param status 任务状态
     * @returns 符合条件的任务数组
     */
    getByStatus(status) {
        return this.getAll().filter(task => task.status === status);
    }
    /**
     * 清空所有任务（主要用于测试）
     */
    clear() {
        this.tasks.clear();
    }
    /**
     * 获取任务数量
     * @returns 任务总数
     */
    size() {
        return this.tasks.size;
    }
    /**
     * 创建初始进度对象
     */
    createInitialProgress() {
        return {
            percentage: 0,
            currentStep: 'pending',
            completedModules: [],
            pendingModules: ['radar', 'patent', 'trademark', 'policy', 'copyright'],
        };
    }
}
exports.TaskStore = TaskStore;
// 导出单例实例
exports.taskStore = new TaskStore();
//# sourceMappingURL=taskStore.js.map