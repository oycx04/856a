"use client";

import React from "react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import {
  IconSearch,
  IconSettings,
  IconChevronDown,
  IconCheck,
  IconLoading,
  IconLink,
} from "./icons";
import type { DetectionSettings } from "@/lib/types";

interface SearchInputProps {
  onSearch: (url: string) => void;
  settings: DetectionSettings;
  onSettingsChange: (settings: DetectionSettings) => void;
  isLoading?: boolean;
  className?: string;
}

const marketplaceOptions = [
  { value: "amazon", label: "亚马逊" },
  { value: "ebay", label: "eBay" },
  { value: "walmart", label: "沃尔玛" },
  { value: "aliexpress", label: "速卖通" },
  { value: "shopify", label: "Shopify" },
] as const;

const modeOptions = [
  { value: "radar", label: "雷达模式", desc: "全面综合扫描" },
  { value: "physical", label: "实物模式", desc: "商品实体分析" },
  { value: "sketch", label: "草图模式", desc: "设计图纸分析" },
] as const;

const moduleOptions = [
  { key: "patent", label: "专利检测" },
  { key: "trademark", label: "商标检测" },
  { key: "policy", label: "政策合规" },
  { key: "copyright", label: "版权检测" },
  { key: "tro", label: "TRO情报" },
] as const;

export function SearchInput({
  onSearch,
  settings,
  onSettingsChange,
  isLoading = false,
  className,
}: SearchInputProps) {
  const [url, setUrl] = useState("");
  const [showSettings, setShowSettings] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (url.trim() && !isLoading) {
      onSearch(url.trim());
    }
  };

  const toggleModule = (key: keyof DetectionSettings["enabledModules"]) => {
    onSettingsChange({
      ...settings,
      enabledModules: {
        ...settings.enabledModules,
        [key]: !settings.enabledModules[key],
      },
    });
  };

  return (
    <div className={cn("w-full max-w-2xl", className)}>
      {/* Main Search Container - v0 style */}
      <div
        className={cn(
          "relative rounded-2xl transition-all duration-300",
          isFocused
            ? "shadow-[0_0_0_2px_rgba(99,102,241,0.15),0_8px_40px_-12px_rgba(0,0,0,0.15)]"
            : "shadow-[0_2px_8px_-2px_rgba(0,0,0,0.05),0_4px_20px_-4px_rgba(0,0,0,0.08)]"
        )}
      >
        <form onSubmit={handleSubmit}>
          <div
            className={cn(
              "relative rounded-2xl border bg-card transition-all duration-300",
              isFocused ? "border-primary/30" : "border-border"
            )}
          >
            {/* Input Area */}
            <div className="flex items-center px-5 py-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-muted/60">
                {isLoading ? (
                  <IconLoading size={20} className="text-primary" />
                ) : (
                  <IconLink size={20} className="text-muted-foreground" />
                )}
              </div>
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                onFocus={() => setIsFocused(true)}
                onBlur={() => setIsFocused(false)}
                placeholder="输入商品链接开始分析..."
                className="flex-1 bg-transparent px-4 text-base text-foreground placeholder:text-muted-foreground/60 focus:outline-none"
                disabled={isLoading}
              />
            </div>

            {/* Bottom Action Bar */}
            <div className="flex items-center justify-between border-t border-border/50 px-4 py-3">
              <button
                type="button"
                onClick={() => setShowSettings(!showSettings)}
                className={cn(
                  "flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium transition-all duration-300",
                  showSettings
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <IconSettings size={16} />
                <span>检测设置</span>
                <IconChevronDown
                  size={14}
                  className={cn(
                    "transition-transform duration-300",
                    showSettings && "rotate-180"
                  )}
                />
              </button>

              <button
                type="submit"
                disabled={!url.trim() || isLoading}
                className={cn(
                  "flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-medium transition-all duration-300",
                  url.trim() && !isLoading
                    ? "bg-primary text-primary-foreground shadow-md shadow-primary/20 hover:shadow-lg hover:shadow-primary/30 hover:scale-[1.02] active:scale-[0.98]"
                    : "bg-muted text-muted-foreground cursor-not-allowed"
                )}
              >
                {isLoading ? (
                  <>
                    <IconLoading size={16} />
                    <span>分析中...</span>
                  </>
                ) : (
                  <>
                    <IconSearch size={16} />
                    <span>开始分析</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* Settings Panel */}
      <div
        className={cn(
          "mt-4 overflow-hidden rounded-2xl border border-border bg-card transition-all duration-400 ease-out",
          showSettings
            ? "max-h-[500px] opacity-100 shadow-lg"
            : "max-h-0 border-transparent opacity-0"
        )}
      >
        <div className="p-6">
          <div className="grid gap-8 md:grid-cols-3">
            {/* Marketplace Selection */}
            <div>
              <label className="mb-3 block text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                电商平台
              </label>
              <div className="flex flex-wrap gap-2">
                {marketplaceOptions.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() =>
                      onSettingsChange({
                        ...settings,
                        marketplace: option.value,
                      })
                    }
                    className={cn(
                      "rounded-lg px-3.5 py-2 text-sm font-medium transition-all duration-200",
                      settings.marketplace === option.value
                        ? "bg-primary text-primary-foreground shadow-sm"
                        : "bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground"
                    )}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Mode Selection */}
            <div>
              <label className="mb-3 block text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                检测模式
              </label>
              <div className="space-y-2">
                {modeOptions.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() =>
                      onSettingsChange({ ...settings, mode: option.value })
                    }
                    className={cn(
                      "flex w-full items-center justify-between rounded-xl px-4 py-3 text-left transition-all duration-200",
                      settings.mode === option.value
                        ? "bg-primary/10 text-primary ring-1 ring-primary/20"
                        : "bg-muted/30 text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                    )}
                  >
                    <div>
                      <div className="text-sm font-medium">{option.label}</div>
                      <div className="text-xs opacity-70">{option.desc}</div>
                    </div>
                    {settings.mode === option.value && (
                      <div className="flex h-5 w-5 items-center justify-center rounded-full bg-primary">
                        <IconCheck size={12} className="text-primary-foreground" />
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Module Selection */}
            <div>
              <label className="mb-3 block text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                检测模块
              </label>
              <div className="space-y-2">
                {moduleOptions.map((option) => {
                  const isEnabled =
                    settings.enabledModules[
                      option.key as keyof DetectionSettings["enabledModules"]
                    ];
                  return (
                    <button
                      key={option.key}
                      type="button"
                      onClick={() =>
                        toggleModule(
                          option.key as keyof DetectionSettings["enabledModules"]
                        )
                      }
                      className={cn(
                        "flex w-full items-center justify-between rounded-xl px-4 py-2.5 text-sm font-medium transition-all duration-200",
                        isEnabled
                          ? "bg-primary/10 text-primary"
                          : "bg-muted/30 text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                      )}
                    >
                      <span>{option.label}</span>
                      <div
                        className={cn(
                          "flex h-5 w-5 items-center justify-center rounded-md border-2 transition-all duration-200",
                          isEnabled
                            ? "border-primary bg-primary"
                            : "border-muted-foreground/30 bg-transparent"
                        )}
                      >
                        {isEnabled && (
                          <IconCheck
                            size={12}
                            className="text-primary-foreground"
                          />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
