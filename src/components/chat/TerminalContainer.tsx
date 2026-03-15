"use client";

import dynamic from "next/dynamic";
import { useAppStore } from "@/lib/stores/useAppStore";

const Terminal = dynamic(() => import("./Terminal").then((m) => m.Terminal), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center bg-background">
      <span className="text-muted text-sm">Loading terminal...</span>
    </div>
  ),
});

export function TerminalContainer() {
  const { currentProject, terminalConnected } = useAppStore();

  if (!currentProject) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 bg-background px-6 text-center">
        <div className="text-4xl">
          <svg
            width="48"
            height="48"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#6366f1"
            strokeWidth={1.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="4 17 10 11 4 5" />
            <line x1="12" y1="19" x2="20" y2="19" />
          </svg>
        </div>
        <h2 className="text-lg font-semibold">Mobile Web IDE</h2>
        <p className="text-sm text-muted max-w-xs">
          Create or select a project to start coding with Claude Code
        </p>
        <p className="text-xs text-muted mt-2">
          Go to Files tab to create a new project
        </p>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col bg-background">
      <div className="flex items-center justify-between px-3 py-1.5 bg-surface border-b border-border">
        <span className="text-xs text-muted font-mono">
          {currentProject.name}
        </span>
        <div className="flex items-center gap-1.5">
          <div
            className={`h-1.5 w-1.5 rounded-full ${
              terminalConnected ? "bg-success" : "bg-error"
            }`}
          />
          <span className="text-[10px] text-muted">
            {terminalConnected ? "connected" : "disconnected"}
          </span>
        </div>
      </div>
      <div className="flex-1">
        <Terminal projectId={currentProject.id} />
      </div>
    </div>
  );
}
