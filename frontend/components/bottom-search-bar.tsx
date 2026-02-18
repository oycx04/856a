"use client";

import { cn } from "@/lib/utils";
import { SearchInput } from "./search-input";
import type { DetectionSettings } from "@/lib/types";

interface BottomSearchBarProps {
  onSearch: (url: string) => void;
  settings: DetectionSettings;
  onSettingsChange: (settings: DetectionSettings) => void;
  isLoading?: boolean;
  className?: string;
}

/**
 * 底部固定搜索栏组件
 * 在分析状态下显示在页面底部
 */
export function BottomSearchBar({
  onSearch,
  settings,
  onSettingsChange,
  isLoading = false,
  className,
}: BottomSearchBarProps) {
  return (
    <div
      className={cn(
        "fixed bottom-0 left-64 right-0 z-40",
        "border-t border-border bg-background/95 backdrop-blur-sm",
        "px-6 py-4",
        "transition-all duration-300 ease-out",
        className
      )}
    >
      <div className="w-full max-w-3xl mx-auto">
        <SearchInput
          onSearch={onSearch}
          settings={settings}
          onSettingsChange={onSettingsChange}
          isLoading={isLoading}
        />
      </div>
    </div>
  );
}
