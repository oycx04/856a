"use client";

import React, { Component, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { IconWarning, IconRefresh } from './icons';

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: React.ErrorInfo) => void;
  className?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

/**
 * 错误边界组件 - 捕获子组件树中的JavaScript错误
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    // 记录错误到控制台
    console.error('ErrorBoundary caught an error:', error);
    console.error('Component stack:', errorInfo.componentStack);
    
    // 调用外部错误处理回调
    this.props.onError?.(error, errorInfo);
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      // 如果提供了自定义fallback，使用它
      if (this.props.fallback) {
        return this.props.fallback;
      }

      // 默认错误回退UI
      return (
        <ErrorFallback
          error={this.state.error}
          onRetry={this.handleRetry}
          className={this.props.className}
        />
      );
    }

    return this.props.children;
  }
}

/**
 * 错误回退UI组件
 */
interface ErrorFallbackProps {
  error: Error | null;
  onRetry: () => void;
  className?: string;
}

export function ErrorFallback({ error, onRetry, className }: ErrorFallbackProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center h-full min-h-[200px] p-8',
        className
      )}
    >
      {/* 错误图标 */}
      <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center mb-4">
        <IconWarning size={32} className="text-destructive" />
      </div>

      {/* 错误标题 */}
      <h3 className="text-lg font-semibold text-foreground mb-2">
        出现了一些问题
      </h3>

      {/* 错误描述 */}
      <p className="text-sm text-muted-foreground text-center mb-6 max-w-md">
        {error?.message || '页面加载时发生错误，请尝试刷新页面'}
      </p>

      {/* 重试按钮 */}
      <button
        onClick={onRetry}
        className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
      >
        <IconRefresh size={16} />
        <span>重试</span>
      </button>
    </div>
  );
}

/**
 * 简化的错误边界包装器Hook
 */
export function withErrorBoundary<P extends object>(
  WrappedComponent: React.ComponentType<P>,
  fallback?: ReactNode
) {
  return function WithErrorBoundary(props: P) {
    return (
      <ErrorBoundary fallback={fallback}>
        <WrappedComponent {...props} />
      </ErrorBoundary>
    );
  };
}
