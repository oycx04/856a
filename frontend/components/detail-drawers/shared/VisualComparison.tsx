"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { SafeImage } from "../../safe-image";

export interface VisualComparisonProps {
  /** 左侧图片URL */
  leftImage: string;
  /** 左侧标签 */
  leftLabel: string;
  /** 右侧图片URL */
  rightImage: string;
  /** 右侧标签 */
  rightLabel: string;
  /** 相似度分数 (0-100) */
  similarityScore: number;
  /** 标题 */
  title?: string;
  /** 是否显示信息图标 */
  showInfoIcon?: boolean;
  /** 自定义类名 */
  className?: string;
}

/**
 * 根据相似度分数获取颜色
 */
function getSimilarityColor(score: number): string {
  if (score >= 70) return "text-red-500";
  if (score >= 40) return "text-amber-500";
  return "text-emerald-500";
}

/**
 * 根据相似度分数获取风险标签
 */
export function getSimilarityLabel(score: number): string {
  if (score >= 70) return "疑似侵权";
  if (score >= 40) return "高风险";
  return "低风险";
}

export function VisualComparison({
  leftImage,
  leftLabel,
  rightImage,
  rightLabel,
  similarityScore,
  title = "视觉对比",
  showInfoIcon = true,
  className,
}: VisualComparisonProps) {
  return (
    <div className={cn("mb-6", className)}>
      {title && (
        <h4 className="text-sm font-medium text-gray-900 mb-3 flex items-center gap-2">
          {title}
          {showInfoIcon && (
            <span className="text-gray-400 text-xs cursor-help" title="对比用户上传图片与专利/商标图片的相似度">ⓘ</span>
          )}
        </h4>
      )}
      <div className="flex gap-4 items-start">
        {/* 左侧图片 */}
        <div className="flex-1">
          <div className="aspect-square bg-gray-50 rounded-xl border border-gray-200 overflow-hidden mb-2">
            <SafeImage
              src={leftImage || "/placeholder.svg"}
              alt={leftLabel}
              className="w-full h-full object-cover"
              fallbackText="图片加载失败"
            />
          </div>
          <p className="text-xs text-gray-500 text-center">{leftLabel}</p>
        </div>
        
        {/* 相似度分数 */}
        <div className="flex flex-col items-center justify-center py-8">
          <div className={cn(
            "text-2xl font-bold",
            getSimilarityColor(similarityScore)
          )}>
            {similarityScore}%
          </div>
          <p className="text-xs text-gray-500 mt-1">相似度</p>
          <p className={cn(
            "text-xs mt-1 font-medium",
            getSimilarityColor(similarityScore)
          )}>
            {getSimilarityLabel(similarityScore)}
          </p>
        </div>
        
        {/* 右侧图片 */}
        <div className="flex-1">
          <div className="aspect-square bg-white rounded-xl border border-gray-200 overflow-hidden mb-2">
            <SafeImage
              src={rightImage || "/placeholder.svg"}
              alt={rightLabel}
              className="w-full h-full object-contain p-2"
              fallbackText="专利图纸"
            />
          </div>
          <p className="text-xs text-gray-500 text-center">{rightLabel}</p>
        </div>
      </div>
    </div>
  );
}
