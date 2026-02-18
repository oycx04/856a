"use client";

import React, { useState, useCallback, useEffect } from "react";
import { cn } from "@/lib/utils";

interface SafeImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  fallbackSrc?: string;
  fallbackText?: string;
  fallbackClassName?: string;
  retryCount?: number;
}

/**
 * 安全图片组件 - 处理外部图片加载失败的情况
 * 支持 fallback 图片或文字显示
 * 自动处理跨域和防盗链问题
 */
export function SafeImage({
  src,
  alt,
  className,
  fallbackSrc = "/placeholder.svg",
  fallbackText,
  fallbackClassName,
  retryCount = 1,
  ...props
}: SafeImageProps) {
  const [imgSrc, setImgSrc] = useState<string | undefined>(undefined);
  const [hasError, setHasError] = useState(false);
  const [retries, setRetries] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  // 当 src 变化时重置状态
  useEffect(() => {
    if (src) {
      setImgSrc(src);
      setHasError(false);
      setRetries(0);
      setIsLoading(true);
    } else {
      setImgSrc(fallbackSrc);
      setIsLoading(false);
    }
  }, [src, fallbackSrc]);

  const handleError = useCallback(() => {
    setIsLoading(false);
    
    // 如果还有重试次数，尝试不同的加载策略
    if (retries < retryCount && imgSrc && imgSrc !== fallbackSrc) {
      setRetries(prev => prev + 1);
      
      // 尝试添加时间戳绕过缓存
      const separator = imgSrc.includes('?') ? '&' : '?';
      setImgSrc(`${src}${separator}_t=${Date.now()}`);
      return;
    }
    
    // 所有重试都失败了
    if (!hasError) {
      setHasError(true);
      if (fallbackSrc && imgSrc !== fallbackSrc) {
        setImgSrc(fallbackSrc);
      }
    }
  }, [hasError, fallbackSrc, imgSrc, retries, retryCount, src]);

  const handleLoad = useCallback(() => {
    setIsLoading(false);
  }, []);

  // 如果没有 src，显示占位符
  if (!src && !imgSrc) {
    return (
      <div className={cn("flex items-center justify-center bg-gray-100", fallbackClassName || className)}>
        <span className="text-gray-400 text-sm text-center px-2">{fallbackText || "无图片"}</span>
      </div>
    );
  }

  // 如果有错误且需要显示文字
  if (hasError && fallbackText && imgSrc === fallbackSrc) {
    return (
      <div className={cn("flex items-center justify-center bg-gray-100", fallbackClassName || className)}>
        <span className="text-gray-500 text-sm text-center px-2">{fallbackText}</span>
      </div>
    );
  }

  return (
    <div className={cn("relative", className)}>
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-100 animate-pulse">
          <svg className="w-8 h-8 text-gray-300" fill="none" viewBox="0 0 24 24">
            <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
        </div>
      )}
      <img
        src={imgSrc || fallbackSrc}
        alt={alt || ""}
        className={cn("w-full h-full", isLoading && "opacity-0")}
        referrerPolicy="no-referrer"
        crossOrigin="anonymous"
        onError={handleError}
        onLoad={handleLoad}
        {...props}
      />
    </div>
  );
}
