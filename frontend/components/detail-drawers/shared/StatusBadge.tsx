"use client";

import React from "react";
import { cn } from "@/lib/utils";

export interface StatusBadgeProps {
  /** 标签文本 */
  label: string;
  /** 颜色 */
  color: 'green' | 'red' | 'orange' | 'yellow' | 'gray' | 'blue';
  /** 尺寸 */
  size?: 'sm' | 'md' | 'lg';
  /** 自定义类名 */
  className?: string;
}

const colorMap: Record<string, string> = {
  green: "bg-emerald-100 text-emerald-600",
  red: "bg-red-100 text-red-600",
  orange: "bg-amber-100 text-amber-600",
  yellow: "bg-yellow-100 text-yellow-600",
  gray: "bg-gray-100 text-gray-600",
  blue: "bg-blue-100 text-blue-600",
};

const sizeMap: Record<string, string> = {
  sm: "px-1.5 py-0.5 text-xs",
  md: "px-2 py-0.5 text-xs",
  lg: "px-2.5 py-1 text-sm",
};

export function StatusBadge({ 
  label, 
  color, 
  size = 'md',
  className 
}: StatusBadgeProps) {
  return (
    <span 
      className={cn(
        "rounded font-medium inline-flex items-center",
        colorMap[color] || colorMap.gray,
        sizeMap[size],
        className
      )}
    >
      {label}
    </span>
  );
}

/**
 * 根据相似度分数获取风险等级配置
 */
export function getRiskBadgeConfig(similarityScore: number): { label: string; color: StatusBadgeProps['color'] } {
  if (similarityScore >= 70) {
    return { label: '疑似侵权', color: 'red' };
  }
  if (similarityScore >= 40) {
    return { label: '高风险', color: 'orange' };
  }
  return { label: '低风险', color: 'green' };
}

/**
 * 根据状态文本获取颜色
 */
export function getStatusColor(status: string): StatusBadgeProps['color'] {
  const statusLower = status.toLowerCase();
  if (statusLower.includes('有效') || statusLower.includes('已注册') || statusLower.includes('active') || statusLower.includes('registered')) {
    return 'green';
  }
  if (statusLower.includes('无效') || statusLower.includes('侵权') || statusLower.includes('expired') || statusLower.includes('cancelled')) {
    return 'red';
  }
  if (statusLower.includes('待审') || statusLower.includes('pending')) {
    return 'yellow';
  }
  return 'gray';
}
