"use strict";
/**
 * 服务器入口
 * 启动 HTTP 服务器和任务队列消费者
 *
 * Requirements: 13.1
 */
Object.defineProperty(exports, "__esModule", { value: true });
const app_1 = require("./app");
const config_1 = require("./config");
const taskQueue_1 = require("./services/taskQueue");
const taskExecutor_1 = require("./services/taskExecutor");
/**
 * 启动服务器
 */
async function startServer() {
    try {
        // 设置任务队列处理器
        taskQueue_1.taskQueue.setTaskHandler(async (task) => {
            console.log(`[TaskQueue] Processing task: ${task.id}`);
            await taskExecutor_1.taskExecutor.execute(task);
            console.log(`[TaskQueue] Task completed: ${task.id}`);
        });
        // 启动任务队列消费者
        taskQueue_1.taskQueue.startConsumer();
        console.log('[TaskQueue] Consumer started');
        // 启动任务执行器
        taskExecutor_1.taskExecutor.start();
        console.log('[TaskExecutor] Started');
        // 启动 HTTP 服务器
        const server = app_1.app.listen(config_1.config.port, () => {
            console.log(`
╔════════════════════════════════════════════════════════════╗
║                                                            ║
║   跨境合规检测引擎 API 服务器已启动                        ║
║                                                            ║
║   端口: ${config_1.config.port}                                          ║
║   环境: ${config_1.config.nodeEnv}                                  ║
║                                                            ║
║   API 端点:                                                ║
║   - POST   /api/v1/tasks          创建检测任务             ║
║   - GET    /api/v1/tasks/:id      查询任务状态             ║
║   - GET    /api/v1/tasks/:id/result  获取检测结果          ║
║   - DELETE /api/v1/tasks/:id      取消任务                 ║
║   - GET    /health                健康检查                 ║
║                                                            ║
╚════════════════════════════════════════════════════════════╝
      `);
        });
        // 优雅关闭
        const gracefulShutdown = (signal) => {
            console.log(`\n[Server] Received ${signal}, shutting down gracefully...`);
            // 停止任务执行器
            taskExecutor_1.taskExecutor.stop();
            console.log('[TaskExecutor] Stopped');
            // 停止任务队列消费者
            taskQueue_1.taskQueue.stopConsumer();
            console.log('[TaskQueue] Consumer stopped');
            // 关闭服务器
            server.close(() => {
                console.log('[Server] HTTP server closed');
                process.exit(0);
            });
            // 强制退出超时
            setTimeout(() => {
                console.error('[Server] Forced shutdown after timeout');
                process.exit(1);
            }, 10000);
        };
        process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
        process.on('SIGINT', () => gracefulShutdown('SIGINT'));
    }
    catch (error) {
        console.error('[Server] Failed to start:', error);
        process.exit(1);
    }
}
// 启动服务器
startServer();
//# sourceMappingURL=index.js.map