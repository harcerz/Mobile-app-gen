"use client";

import { useRef, useCallback } from "react";
import { useAppStore } from "@/lib/stores/useAppStore";

export function PreviewFrame() {
  const { preview, currentProject } = useAppStore();
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const handleRefresh = useCallback(() => {
    if (iframeRef.current) {
      iframeRef.current.src = iframeRef.current.src;
    }
  }, []);

  if (!currentProject) {
    return (
      <div className="flex h-full items-center justify-center bg-background">
        <p className="text-sm text-muted">Select a project first</p>
      </div>
    );
  }

  if (preview.status === "idle" || !preview.url) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 bg-background px-6 text-center">
        <svg
          width="40"
          height="40"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#888"
          strokeWidth={1.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
          <line x1="8" y1="21" x2="16" y2="21" />
          <line x1="12" y1="17" x2="12" y2="21" />
        </svg>
        <p className="text-sm text-muted">No dev server running</p>
        <p className="text-xs text-muted">
          Start a dev server in the terminal (e.g. npm run dev)
        </p>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col bg-background">
      {/* Toolbar */}
      <div className="flex items-center gap-2 border-b border-border bg-surface px-3 py-1.5">
        <button
          onClick={handleRefresh}
          className="rounded p-1 hover:bg-surface-hover"
          title="Refresh"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="23 4 23 10 17 10" />
            <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
          </svg>
        </button>
        <div className="flex-1 rounded bg-background px-2 py-1 text-xs text-muted font-mono truncate">
          {preview.url}
        </div>
      </div>

      {/* Preview iframe */}
      <div className="flex-1">
        {preview.status === "loading" ? (
          <div className="flex h-full items-center justify-center">
            <span className="text-sm text-muted">Loading preview...</span>
          </div>
        ) : (
          <iframe
            ref={iframeRef}
            src={preview.url}
            className="h-full w-full border-0 bg-white"
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals"
            title="App Preview"
          />
        )}
      </div>
    </div>
  );
}
