/**
 * Toast通知工具函数
 */

import { toast } from 'sonner';
import { ApiError, NetworkError, TimeoutError, ERROR_MESSAGES } from './errors';

/**
 * 显示API错误Toast
 * @param error - 错误对象
 * @param onRetry - 可选的重试回调函数
 */
export function showApiError(error: unknown, onRetry?: () => void) {
  if (error instanceof ApiError) {
    const message = error.getUserMessage();
    
    if (error.isRetryable() && onRetry) {
      toast.error(message, {
        action: {
          label: '重试',
          onClick: onRetry,
        },
        duration: 5000,
      });
    } else if (error.isRetryable()) {
      toast.error(message, {
        action: {
          label: '刷新',
          onClick: () => window.location.reload(),
        },
        duration: 5000,
      });
    } else {
      toast.error(message, {
        duration: 4000,
      });
    }
  } else if (error instanceof NetworkError) {
    toast.error(error.message, {
      action: {
        label: onRetry ? '重试' : '刷新',
        onClick: onRetry || (() => window.location.reload()),
      },
      duration: 5000,
    });
  } else if (error instanceof TimeoutError) {
    toast.error(error.message, {
      action: {
        label: onRetry ? '重试' : '刷新',
        onClick: onRetry || (() => window.location.reload()),
      },
      duration: 5000,
    });
  } else if (error instanceof Error) {
    toast.error(error.message || '发生未知错误', {
      duration: 4000,
    });
  } else {
    toast.error('发生未知错误', {
      duration: 4000,
    });
  }
}

/**
 * 显示成功Toast
 */
export function showSuccess(message: string) {
  toast.success(message, {
    duration: 3000,
  });
}

/**
 * 显示信息Toast
 */
export function showInfo(message: string) {
  toast.info(message, {
    duration: 3000,
  });
}

/**
 * 显示警告Toast
 */
export function showWarning(message: string) {
  toast.warning(message, {
    duration: 4000,
  });
}

/**
 * 显示加载Toast（返回dismiss函数）
 */
export function showLoading(message: string) {
  return toast.loading(message);
}

/**
 * 关闭指定Toast
 */
export function dismissToast(toastId: string | number) {
  toast.dismiss(toastId);
}
