"use client";

import { useAppStore } from "@/lib/stores/useAppStore";

export function StatusBar() {
  const { currentProject, terminalConnected, preview } = useAppStore();

  return (
    <div className="flex h-10 items-center justify-between border-b border-border bg-surface px-3">
      <div className="flex items-center gap-2">
        <div
          className={`h-2 w-2 rounded-full ${
            terminalConnected ? "bg-success" : "bg-error"
          }`}
        />
        <span className="text-xs text-muted">
          {currentProject?.name || "No project"}
        </span>
      </div>
      <div className="flex items-center gap-2">
        {preview.status === "ready" && (
          <span className="text-xs text-success">Server running</span>
        )}
        {preview.status === "loading" && (
          <span className="text-xs text-warning">Starting...</span>
        )}
      </div>
    </div>
  );
}
