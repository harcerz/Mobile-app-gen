"use client";

import { useRef, useCallback, useState } from "react";
import { useAppStore } from "@/lib/stores/useAppStore";
import { getSocket } from "@/lib/socket";

export function PreviewFrame() {
  const { preview, setPreview, currentProject } = useAppStore();
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [portInput, setPortInput] = useState("5173");

  const handleRefresh = useCallback(() => {
    if (iframeRef.current) {
      iframeRef.current.src = iframeRef.current.src;
    }
  }, []);

  const handleSetPort = useCallback(() => {
    const port = parseInt(portInput, 10);
    if (!port || !currentProject) return;

    setPreview({ status: "loading", port });

    const socket = getSocket();
    socket.emit(
      "preview:start",
      { projectId: currentProject.id, port },
      (url: string) => {
        setPreview({ url, status: "ready", port });
      }
    );
  }, [portInput, currentProject, setPreview]);

  const handleDisconnect = useCallback(() => {
    setPreview({ url: null, status: "idle", port: null });
  }, [setPreview]);

  if (!currentProject) {
    return (
      <div className="flex h-full items-center justify-center bg-background">
        <p className="text-sm text-muted">Select a project first</p>
      </div>
    );
  }

  if (preview.status === "idle" || !preview.url) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 bg-background px-6 text-center">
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
        <p className="text-sm text-muted">No preview connected</p>
        <p className="text-xs text-muted mb-2">
          Start a dev server in the terminal, then enter the port below
        </p>

        {/* Port input */}
        <div className="flex items-center gap-2 w-full max-w-xs">
          <div className="flex-1 flex items-center gap-1 rounded bg-surface border border-border px-3 py-2">
            <span className="text-xs text-muted">Port:</span>
            <input
              type="number"
              inputMode="numeric"
              value={portInput}
              onChange={(e) => setPortInput(e.target.value)}
              placeholder="5173"
              className="flex-1 bg-transparent text-sm font-mono focus:outline-none text-foreground w-16"
              onKeyDown={(e) => e.key === "Enter" && handleSetPort()}
            />
          </div>
          <button
            onClick={handleSetPort}
            disabled={!portInput || preview.status === "loading"}
            className="rounded bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-hover disabled:opacity-50 shrink-0"
          >
            {preview.status === "loading" ? "..." : "Connect"}
          </button>
        </div>

        <p className="text-[10px] text-muted mt-1">
          Common ports: 5173 (Vite), 3000 (Next.js), 8080 (webpack)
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
          :{preview.port} &rarr; {preview.url}
        </div>
        <button
          onClick={handleDisconnect}
          className="rounded p-1 hover:bg-surface-hover text-muted"
          title="Disconnect preview"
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
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>

      {/* Preview iframe */}
      <div className="flex-1">
        {preview.status === "loading" ? (
          <div className="flex h-full items-center justify-center">
            <span className="text-sm text-muted">Connecting to port {preview.port}...</span>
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
