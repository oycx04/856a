"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { IconChevronRight, IconCopy, IconCheck } from "./icons";

interface JsonViewerProps {
  data: unknown;
  className?: string;
  initialExpanded?: boolean;
}

interface JsonNodeProps {
  keyName?: string;
  value: unknown;
  depth: number;
  isLast: boolean;
  initialExpanded?: boolean;
}

function getValueColor(value: unknown): string {
  if (value === null) return "text-muted-foreground italic";
  if (typeof value === "string") return "text-success";
  if (typeof value === "number") return "text-warning";
  if (typeof value === "boolean") return value ? "text-info" : "text-destructive";
  return "text-foreground";
}

function getValueDisplay(value: unknown): string {
  if (value === null) return "null";
  if (typeof value === "string") return `"${value}"`;
  if (typeof value === "boolean") return value ? "true" : "false";
  return String(value);
}

function JsonNode({
  keyName,
  value,
  depth,
  isLast,
  initialExpanded = true,
}: JsonNodeProps) {
  const [expanded, setExpanded] = useState(initialExpanded && depth < 2);

  const isObject = value !== null && typeof value === "object";
  const isArray = Array.isArray(value);
  const isEmpty = isObject && Object.keys(value as object).length === 0;

  if (!isObject) {
    return (
      <div
        className="group flex items-start py-1 font-mono text-xs leading-relaxed hover:bg-muted/30 rounded px-2 -mx-2 transition-colors"
        style={{ paddingLeft: depth * 20 + 8 }}
      >
        {keyName !== undefined && (
          <>
            <span className="text-primary font-medium">{`"${keyName}"`}</span>
            <span className="mx-2 text-muted-foreground">:</span>
          </>
        )}
        <span className={cn("break-all", getValueColor(value))}>
          {getValueDisplay(value)}
        </span>
        {!isLast && <span className="text-muted-foreground/50">,</span>}
      </div>
    );
  }

  const entries = Object.entries(value as object);
  const bracketOpen = isArray ? "[" : "{";
  const bracketClose = isArray ? "]" : "}";
  const countText = isArray ? `${entries.length} 项` : `${entries.length} 个字段`;

  if (isEmpty) {
    return (
      <div
        className="flex items-start py-1 font-mono text-xs leading-relaxed px-2 -mx-2"
        style={{ paddingLeft: depth * 20 + 8 }}
      >
        {keyName !== undefined && (
          <>
            <span className="text-primary font-medium">{`"${keyName}"`}</span>
            <span className="mx-2 text-muted-foreground">:</span>
          </>
        )}
        <span className="text-muted-foreground">
          {bracketOpen}{bracketClose}
        </span>
        {!isLast && <span className="text-muted-foreground/50">,</span>}
      </div>
    );
  }

  return (
    <div>
      {/* Collapsible header */}
      <div
        className="group flex cursor-pointer items-center py-1 font-mono text-xs leading-relaxed hover:bg-muted/30 rounded px-2 -mx-2 transition-colors"
        style={{ paddingLeft: depth * 20 + 8 }}
        onClick={() => setExpanded(!expanded)}
      >
        <IconChevronRight
          size={14}
          className={cn(
            "mr-1.5 flex-shrink-0 text-muted-foreground transition-transform duration-200",
            expanded && "rotate-90"
          )}
        />
        {keyName !== undefined && (
          <>
            <span className="text-primary font-medium">{`"${keyName}"`}</span>
            <span className="mx-2 text-muted-foreground">:</span>
          </>
        )}
        <span className="text-muted-foreground">{bracketOpen}</span>
        {!expanded && (
          <>
            <span className="mx-2 rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
              {countText}
            </span>
            <span className="text-muted-foreground">{bracketClose}</span>
            {!isLast && <span className="text-muted-foreground/50">,</span>}
          </>
        )}
      </div>

      {/* Children */}
      {expanded && (
        <div className="animate-fade-in-up">
          {entries.map(([k, v], index) => (
            <JsonNode
              key={k}
              keyName={isArray ? undefined : k}
              value={v}
              depth={depth + 1}
              isLast={index === entries.length - 1}
              initialExpanded={initialExpanded}
            />
          ))}

          {/* Closing bracket */}
          <div
            className="py-1 font-mono text-xs leading-relaxed px-2 -mx-2"
            style={{ paddingLeft: depth * 20 + 8 }}
          >
            <span className="ml-5 text-muted-foreground">{bracketClose}</span>
            {!isLast && <span className="text-muted-foreground/50">,</span>}
          </div>
        </div>
      )}
    </div>
  );
}

export function JsonViewer({
  data,
  className,
  initialExpanded = true,
}: JsonViewerProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(data, null, 2));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy:", err);
    }
  };

  return (
    <div className={cn("relative group", className)}>
      {/* Copy button */}
      <button
        type="button"
        onClick={handleCopy}
        className="absolute right-3 top-3 z-10 flex items-center gap-1.5 rounded-lg bg-muted/80 backdrop-blur-sm px-2.5 py-1.5 text-xs font-medium text-muted-foreground opacity-0 transition-all duration-200 hover:bg-muted hover:text-foreground group-hover:opacity-100"
      >
        {copied ? (
          <>
            <IconCheck size={14} className="text-success" />
            <span>已复制</span>
          </>
        ) : (
          <>
            <IconCopy size={14} />
            <span>复制</span>
          </>
        )}
      </button>

      {/* JSON Content */}
      <div className="overflow-auto rounded-xl border border-border bg-muted/20 p-4 max-h-[400px]">
        <JsonNode
          value={data}
          depth={0}
          isLast
          initialExpanded={initialExpanded}
        />
      </div>
    </div>
  );
}
