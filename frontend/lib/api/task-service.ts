/**
 * 任务服务 - 与后端API交互
 */

import { ApiError, NetworkError, createErrorFromResponse } from './errors';
import type { TaskStatus, DetectionResult, DetectionSettings } from '../types';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:3001/api/v1';
const API_KEY = process.env.NEXT_PUBLIC_API_KEY || 'dev-api-key';

// 创建任务请求参数
export interface CreateTaskParams {
  inputType: 'url' | 'image';
  url?: string;
  image?: {
    data: string;
    mimeType: string;
    fileName?: string;
  };
  marketplace: string;
  mode: 'radar' | 'physical' | 'sketch';
  requestId?: string;
}

// 创建任务响应
export interface CreateTaskResponse {
  taskId: string;
  status: string;
  message: string;
  estimatedTime: number;
}

/**
 * 任务服务类
 */
class TaskService {
  private baseUrl: string;
  private apiKey: string;

  constructor(baseUrl: string = API_BASE_URL, apiKey: string = API_KEY) {
    this.baseUrl = baseUrl;
    this.apiKey = apiKey;
  }

  /**
   * 通用请求方法
   */
  private async request<T>(
    endpoint: string,
    options?: RequestInit
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    
    try {
      const response = await fetch(url, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key': this.apiKey,
          ...options?.headers,
        },
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw createErrorFromResponse(data, response.status);
      }

      return data.data as T;
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      if (error instanceof TypeError && error.message.includes('fetch')) {
        throw new NetworkError();
      }
      throw error;
    }
  }

  /**
   * 创建检测任务
   */
  async createTask(params: CreateTaskParams): Promise<CreateTaskResponse> {
    return this.request<CreateTaskResponse>('/tasks', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  }

  /**
   * 从设置创建任务
   */
  async createTaskFromSettings(
    url: string,
    settings: DetectionSettings
  ): Promise<CreateTaskResponse> {
    return this.createTask({
      inputType: 'url',
      url,
      marketplace: settings.marketplace,
      mode: settings.mode,
      requestId: `req-${Date.now()}`,
    });
  }

  /**
   * 获取任务状态
   */
  async getTaskStatus(taskId: string): Promise<TaskStatus> {
    return this.request<TaskStatus>(`/tasks/${taskId}`);
  }

  /**
   * 获取检测结果
   */
  async getTaskResult(taskId: string): Promise<DetectionResult> {
    return this.request<DetectionResult>(`/tasks/${taskId}/result`);
  }

  /**
   * 取消任务
   */
  async cancelTask(taskId: string): Promise<{ taskId: string; status: string; message: string }> {
    return this.request(`/tasks/${taskId}`, {
      method: 'DELETE',
    });
  }
}

// 导出单例实例
export const taskService = new TaskService();

// 导出类以便测试
export { TaskService };
