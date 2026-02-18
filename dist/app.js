"use strict";
/**
 * Express 应用
 * 配置中间件和路由
 *
 * Requirements: 13.1, 13.2
 */
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.app = void 0;
exports.createApp = createApp;
const express_1 = __importStar(require("express"));
const cors_1 = __importDefault(require("cors"));
const auth_1 = require("./middleware/auth");
const rateLimit_1 = require("./middleware/rateLimit");
const errorHandler_1 = require("./middleware/errorHandler");
const taskController_1 = require("./controllers/taskController");
/**
 * 创建 Express 应用
 */
function createApp() {
    const app = (0, express_1.default)();
    // 基础中间件
    app.use((0, cors_1.default)());
    app.use(express_1.default.json({ limit: '50mb' }));
    app.use(express_1.default.urlencoded({ extended: true, limit: '50mb' }));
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
    const apiRouter = (0, express_1.Router)();
    // 应用认证和频率限制
    apiRouter.use(auth_1.authMiddleware);
    apiRouter.use(rateLimit_1.rateLimitMiddleware);
    // 任务路由
    apiRouter.post('/tasks', (0, errorHandler_1.asyncHandler)(taskController_1.taskController.createTask.bind(taskController_1.taskController)));
    apiRouter.get('/tasks/:id', (0, errorHandler_1.asyncHandler)(taskController_1.taskController.getTaskStatus.bind(taskController_1.taskController)));
    apiRouter.get('/tasks/:id/result', (0, errorHandler_1.asyncHandler)(taskController_1.taskController.getTaskResult.bind(taskController_1.taskController)));
    apiRouter.delete('/tasks/:id', (0, errorHandler_1.asyncHandler)(taskController_1.taskController.cancelTask.bind(taskController_1.taskController)));
    // 挂载 API 路由
    app.use('/api/v1', apiRouter);
    // 404 处理
    app.use(errorHandler_1.notFoundHandler);
    // 错误处理
    app.use(errorHandler_1.errorHandler);
    return app;
}
exports.app = createApp();
//# sourceMappingURL=app.js.map