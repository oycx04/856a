"use client";

import React from "react";
import { cn } from "@/lib/utils";

export interface NavigationButtonsProps {
  /** 上一个回调 */
  onPrev: () => void;
  /** 下一个回调 */
  onNext: () => void;
  /** 是否有上一个 */
  hasPrev: boolean;
  /** 是否有下一个 */
  hasNext: boolean;
  /** 上一个按钮文本 */
  prevLabel?: string;
  /** 下一个按钮文本 */
  nextLabel?: string;
  /** 自定义类名 */
  className?: string;
  /** 按钮尺寸 */
  size?: 'sm' | 'md';
}

export function NavigationButtons({
  onPrev,
  onNext,
  hasPrev,
  hasNext,
  prevLabel = "上一个",
  nextLabel = "下一个",
  className,
  size = 'sm',
}: NavigationButtonsProps) {
  const sizeClasses = size === 'sm' 
    ? "px-2 py-1 text-xs" 
    : "px-3 py-1.5 text-sm";

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <button
        type="button"
        onClick={onPrev}
        disabled={!hasPrev}
        className={cn(
          "text-gray-500 hover:text-gray-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors",
          sizeClasses
        )}
        aria-label={prevLabel}
      >
        {"< "}{prevLabel}
      </button>
      <button
        type="button"
        onClick={onNext}
        disabled={!hasNext}
        className={cn(
          "text-gray-500 hover:text-gray-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors",
          sizeClasses
        )}
        aria-label={nextLabel}
      >
        {nextLabel}{" >"}
      </button>
    </div>
  );
}
