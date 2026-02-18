"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import {
  IconCheck,
  IconLoading,
  IconWarning,
  IconTerminal,
  IconGlobe,
} from "./icons";
import { SafeImage } from "./safe-image";
import type { TimelineNode as TimelineNodeType, SubNode, AiThinking } from "@/lib/types";

interface TimelineProps {
  nodes: TimelineNodeType[];
  onTerminalClick?: () => void;
  className?: string;
}

interface TimelineNodeProps {
  node: TimelineNodeType;
  index: number;
  isLast: boolean;
  onTerminalClick?: () => void;
}

// AI Thinking Item Component - 显示 AI 推理过程
function AiThinkingItem({ aiThinking, delay }: { aiThinking: AiThinking; delay: number }) {
  const [visible, setVisible] = useState(false);
  const [showOutput, setShowOutput] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), delay);
    return () => clearTimeout(timer);
  }, [delay]);

  useEffect(() => {
    if (aiThinking.output) {
      const timer = setTimeout(() => setShowOutput(true), 500);
      return () => clearTimeout(timer);
    }
  }, [aiThinking.output]);

  const getStageLabel = (stage: string) => {
    const labels: Record<string, string> = {
      analyzing: "分析中",
      generating: "生成中",
      comparing: "对比中",
      summarizing: "总结中",
      searching: "搜索中",
    };
    return labels[stage] || stage;
  };

  // 将模型名称统一显示为 "AI"，不暴露具体模型名称
  const getDisplayModelName = () => "AI";

  return (
    <div
      className={cn(
        "rounded-lg bg-gradient-to-r from-indigo-50 to-purple-50 border border-indigo-100 p-3 transition-all duration-300",
        visible ? "translate-x-0 opacity-100" : "-translate-x-4 opacity-0"
      )}
    >
      {/* Model & Stage Header */}
      <div className="flex items-center gap-2 mb-2">
        <div className="flex items-center gap-1.5">
          <span className="text-indigo-500 text-sm">✦</span>
          <span className="text-xs font-medium text-indigo-600">{getDisplayModelName()}</span>
        </div>
        <span className="text-gray-300">|</span>
        <div className="flex items-center gap-1.5">
          <IconLoading size={12} className="text-indigo-500" />
          <span className="text-xs text-indigo-500">{getStageLabel(aiThinking.stage)}</span>
        </div>
      </div>

      {/* Thinking Process */}
      {aiThinking.thought && (
        <div className="mb-2">
          <p className="text-xs text-gray-600 leading-relaxed italic">
            💭 {aiThinking.thought}
          </p>
        </div>
      )}

      {/* Output */}
      {aiThinking.output && (
        <div
          className={cn(
            "mt-2 pt-2 border-t border-indigo-100 transition-all duration-300",
            showOutput ? "opacity-100" : "opacity-0"
          )}
        >
          <p className="text-xs text-gray-700 leading-relaxed">
            <span className="text-emerald-500 mr-1">✓</span>
            {aiThinking.output}
          </p>
        </div>
      )}
    </div>
  );
}

function SubNodeItem({ subNode, delay }: { subNode: SubNode; delay: number }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), delay);
    return () => clearTimeout(timer);
  }, [delay]);

  const getFavicon = (url: string) => {
    try {
      const domain = new URL(url).hostname;
      return `https://www.google.com/s2/favicons?domain=${domain}&sz=32`;
    } catch {
      return null;
    }
  };

  const favicon = subNode.favicon || getFavicon(subNode.url);

  const handleClick = () => {
    if (subNode.url) {
      window.open(subNode.url, "_blank", "noopener,noreferrer");
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className={cn(
        "group flex w-full items-center gap-3 rounded-lg bg-muted/30 px-3 py-2 text-left transition-all duration-300 hover:bg-muted/50",
        visible
          ? "translate-x-0 opacity-100"
          : "-translate-x-4 opacity-0"
      )}
    >
      {/* Icon */}
      <div className="flex h-6 w-6 flex-shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted">
        {favicon ? (
          <SafeImage
            src={favicon || "/placeholder.svg"}
            alt=""
            className="h-4 w-4 object-contain"
          />
        ) : (
          <IconGlobe size={14} className="text-muted-foreground" />
        )}
      </div>

      {/* URL Info */}
      <div className="flex-1 min-w-0">
        <p className="truncate text-xs font-medium text-foreground/90 group-hover:text-primary transition-colors">
          {subNode.title}
        </p>
        <p className="truncate text-[10px] text-muted-foreground group-hover:text-muted-foreground/80">
          {subNode.url}
        </p>
      </div>

      {/* Status */}
      <div className="flex-shrink-0">
        {subNode.status === "crawling" ? (
          <IconLoading size={14} className="text-primary" />
        ) : subNode.status === "completed" ? (
          <IconCheck size={14} className="text-primary" />
        ) : (
          <IconWarning size={14} className="text-destructive" />
        )}
      </div>
    </button>
  );
}

function TimelineNode({
  node,
  index,
  isLast,
  onTerminalClick,
}: TimelineNodeProps) {
  const [visible, setVisible] = useState(false);
  const nodeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), index * 150);
    return () => clearTimeout(timer);
  }, [index]);

  useEffect(() => {
    if (visible && nodeRef.current) {
      nodeRef.current.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [visible]);

  const statusIcon =
    node.status === "processing" ? (
      <IconLoading size={18} className="text-primary" />
    ) : node.status === "completed" ? (
      <IconCheck size={18} className="text-primary" />
    ) : node.status === "failed" ? (
      <IconWarning size={18} className="text-destructive" />
    ) : (
      <div className="h-2 w-2 rounded-full bg-muted-foreground" />
    );

  if (node.isTerminal) {
    return (
      <div
        ref={nodeRef}
        className={cn(
          "relative transition-all duration-500",
          visible ? "translate-y-0 opacity-100" : "translate-y-8 opacity-0"
        )}
      >
        {/* Connector Line */}
        <div className="absolute left-5 -top-4 h-4 w-px bg-gradient-to-b from-border to-primary/50" />

        {/* Terminal Node */}
        <button
          type="button"
          onClick={onTerminalClick}
          className="group w-full"
        >
          <div className="relative overflow-hidden rounded-xl border border-primary/30 bg-gradient-to-br from-primary/10 via-card to-card p-6 transition-all duration-300 hover:border-primary/50 hover:shadow-lg hover:shadow-primary/10">
            {/* Animated background gradient */}
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-primary/5 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />

            <div className="relative flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/20 transition-transform duration-300 group-hover:scale-110">
                <IconTerminal size={24} className="text-primary" />
              </div>
              <div className="flex-1 text-left">
                <h3 className="text-base font-semibold text-foreground">
                  {node.title}
                </h3>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  {node.description}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {node.timestamp && (
                  <span className="font-mono text-xs text-muted-foreground">
                    {node.timestamp}
                  </span>
                )}
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground transition-all duration-300 group-hover:translate-x-1">
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M9 6L15 12L9 18"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
              </div>
            </div>

            {/* Pulse indicator */}
            <div className="absolute -right-1 -top-1 h-3 w-3">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75" />
              <span className="relative inline-flex h-3 w-3 rounded-full bg-primary" />
            </div>
          </div>
        </button>
      </div>
    );
  }

  return (
    <div
      ref={nodeRef}
      className={cn(
        "relative pl-10 transition-all duration-500",
        visible ? "translate-y-0 opacity-100" : "translate-y-8 opacity-0"
      )}
    >
      {/* Timeline line */}
      {!isLast && (
        <div
          className={cn(
            "absolute left-[19px] top-10 w-px transition-all duration-500",
            node.status === "completed"
              ? "bg-primary/50"
              : node.status === "processing"
              ? "animate-timeline-pulse bg-primary/30"
              : "bg-border"
          )}
          style={{ height: "calc(100% + 1rem)" }}
        />
      )}

      {/* Status indicator */}
      <div
        className={cn(
          "absolute left-2 top-2 flex h-7 w-7 items-center justify-center rounded-full border-2 transition-all duration-300",
          node.status === "completed"
            ? "border-primary bg-primary/10"
            : node.status === "processing"
            ? "border-primary bg-background"
            : node.status === "failed"
            ? "border-destructive bg-destructive/10"
            : "border-border bg-background"
        )}
      >
        {statusIcon}
      </div>

      {/* Content */}
      <div className="rounded-lg border border-border bg-card p-4 transition-all duration-200 hover:border-border/80">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h4 className="font-medium text-foreground">{node.title}</h4>
            <p className="mt-1 text-sm text-muted-foreground">
              {node.description}
            </p>
          </div>
          {node.timestamp && (
            <span className="shrink-0 font-mono text-xs text-muted-foreground">
              {node.timestamp}
            </span>
          )}
        </div>

        {/* Sub-nodes */}
        {node.subNodes && node.subNodes.length > 0 && (
          <div className="mt-3 space-y-2">
            {node.subNodes.map((subNode, i) => (
              <SubNodeItem key={subNode.id} subNode={subNode} delay={i * 100} />
            ))}
          </div>
        )}

        {/* AI Thinking Process */}
        {node.aiThinking && (
          <div className="mt-3">
            <AiThinkingItem aiThinking={node.aiThinking} delay={200} />
          </div>
        )}
      </div>
    </div>
  );
}

export function Timeline({ nodes, onTerminalClick, className }: TimelineProps) {
  return (
    <div className={cn("space-y-4", className)}>
      {nodes.map((node, index) => (
        <TimelineNode
          key={node.id}
          node={node}
          index={index}
          isLast={index === nodes.length - 1}
          onTerminalClick={onTerminalClick}
        />
      ))}
    </div>
  );
}
