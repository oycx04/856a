/**
 * 任务轮询Hook - 实现指数退避轮询
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { taskService } from '@/lib/api/task-service';
import { ApiError } from '@/lib/api/errors';
import type { TaskStatus, DetectionResult } from '@/lib/types';

interface UseTaskPollingOptions {
  initialDelay?: number;  // 初始轮询间隔（毫秒）
  maxDelay?: number;      // 最大轮询间隔（毫秒）
  backoffFactor?: number; // 退避因子
  enabled?: boolean;      // 是否启用轮询
}

interface UseTaskPollingResult {
  status: TaskStatus | null;
  result: DetectionResult | null;
  error: Error | null;
  isPolling: boolean;
  isFetchingResult: boolean;
  retry: () => void;
}

const DEFAULT_OPTIONS: Required<UseTaskPollingOptions> = {
  initialDelay: 1000,
  maxDelay: 10000,
  backoffFactor: 1.5,
  enabled: true,
};

/**
 * 任务轮询Hook
 * 
 * @param taskId - 任务ID
 * @param options - 轮询选项
 * @returns 轮询状态和结果
 */
export function useTaskPolling(
  taskId: string | null,
  options: UseTaskPollingOptions = {}
): UseTaskPollingResult {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  
  const [status, setStatus] = useState<TaskStatus | null>(null);
  const [result, setResult] = useState<DetectionResult | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [isPolling, setIsPolling] = useState(false);
  const [isFetchingResult, setIsFetchingResult] = useState(false);
  
  // 使用ref存储当前延迟，避免闭包问题
  const delayRef = useRef(opts.initialDelay);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const cancelledRef = useRef(false);

  // 清理函数
  const cleanup = useCallback(() => {
    cancelledRef.current = true;
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  // 获取结果
  const fetchResult = useCallback(async (id: string) => {
    setIsFetchingResult(true);
    try {
      const taskResult = await taskService.getTaskResult(id);
      setResult(taskResult);
    } catch (err) {
      setError(err as Error);
    } finally {
      setIsFetchingResult(false);
    }
  }, []);

  // 轮询函数
  const poll = useCallback(async () => {
    if (!taskId || cancelledRef.current) return;

    try {
      const taskStatus = await taskService.getTaskStatus(taskId);
      
      if (cancelledRef.current) return;
      
      setStatus(taskStatus);
      setError(null);

      // 检查是否需要继续轮询
      if (taskStatus.status === 'processing' || taskStatus.status === 'pending') {
        // 指数退避
        delayRef.current = Math.min(
          delayRef.current * opts.backoffFactor,
          opts.maxDelay
        );
        
        // 安排下一次轮询
        timeoutRef.current = setTimeout(poll, delayRef.current);
      } else if (taskStatus.status === 'completed') {
        // 任务完成，获取结果
        setIsPolling(false);
        await fetchResult(taskId);
      } else {
        // 任务失败或取消
        setIsPolling(false);
      }
    } catch (err) {
      if (cancelledRef.current) return;
      
      setError(err as Error);
      
      // 如果是可重试的错误，继续轮询
      if (err instanceof ApiError && err.isRetryable()) {
        delayRef.current = Math.min(
          delayRef.current * opts.backoffFactor,
          opts.maxDelay
        );
        timeoutRef.current = setTimeout(poll, delayRef.current);
      } else {
        setIsPolling(false);
      }
    }
  }, [taskId, opts.backoffFactor, opts.maxDelay, fetchResult]);

  // 重试函数
  const retry = useCallback(() => {
    if (!taskId) return;
    
    cleanup();
    cancelledRef.current = false;
    delayRef.current = opts.initialDelay;
    setError(null);
    setIsPolling(true);
    poll();
  }, [taskId, opts.initialDelay, cleanup, poll]);

  // 启动轮询
  useEffect(() => {
    if (!taskId || !opts.enabled) {
      cleanup();
      return;
    }

    // 重置状态
    cancelledRef.current = false;
    delayRef.current = opts.initialDelay;
    setStatus(null);
    setResult(null);
    setError(null);
    setIsPolling(true);

    // 开始轮询
    poll();

    return cleanup;
  }, [taskId, opts.enabled, opts.initialDelay, poll, cleanup]);

  return {
    status,
    result,
    error,
    isPolling,
    isFetchingResult,
    retry,
  };
}
