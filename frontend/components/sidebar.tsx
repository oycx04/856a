"use client";

import { cn } from "@/lib/utils";
import { IconPlus, IconRadar } from "./icons";

interface SidebarProps {
  onNewConversation: () => void;
  className?: string;
}

export function Sidebar({ onNewConversation, className }: SidebarProps) {
  return (
    <aside
      className={cn(
        "flex h-full w-64 flex-col border-r border-border bg-sidebar",
        className
      )}
    >
      {/* Logo */}
      <div className="flex items-center gap-3 border-b border-sidebar-border px-5 py-5">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
          <IconRadar className="text-primary" size={22} />
        </div>
        <div className="flex flex-col">
          <span className="text-base font-semibold text-sidebar-foreground">
            合规检测
          </span>
          <span className="text-xs text-muted-foreground">智能风险分析引擎</span>
        </div>
      </div>

      {/* New Conversation Button */}
      <div className="p-4">
        <button
          type="button"
          onClick={onNewConversation}
          className="group flex w-full items-center gap-3 rounded-xl border border-dashed border-border bg-transparent px-4 py-3.5 text-sm text-sidebar-foreground transition-all duration-300 hover:border-primary/50 hover:bg-primary/5"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted transition-all duration-300 group-hover:bg-primary/10 group-hover:scale-105">
            <IconPlus
              size={18}
              className="text-muted-foreground transition-colors duration-300 group-hover:text-primary"
            />
          </div>
          <span className="font-medium">新建会话</span>
        </button>
      </div>

      {/* Spacer */}
      <div className="flex-1" />

      {/* Footer */}
      <div className="border-t border-sidebar-border px-5 py-4">
        <div className="text-xs text-muted-foreground">
          <span className="opacity-70">技术支持</span>
          <span className="ml-1.5 font-medium text-foreground/60">
            AI 风险分析
          </span>
        </div>
      </div>
    </aside>
  );
}
