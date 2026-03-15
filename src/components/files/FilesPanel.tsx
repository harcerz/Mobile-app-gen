"use client";

import { useState, useEffect, useCallback } from "react";
import { useAppStore } from "@/lib/stores/useAppStore";
import { getSocket } from "@/lib/socket";
import type { FileNode, Project, GitStatus, GitLogEntry } from "@/types";

function FileIcon({ type, name }: { type: string; name: string }) {
  if (type === "directory") {
    return (
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="#f59e0b"
        stroke="none"
      >
        <path d="M22 19a2 2 0 01-2 2H4a2 2 0 01-2-2V5a2 2 0 012-2h5l2 3h9a2 2 0 012 2z" />
      </svg>
    );
  }

  const ext = name.split(".").pop()?.toLowerCase();
  const colors: Record<string, string> = {
    ts: "#3178c6",
    tsx: "#3178c6",
    js: "#f7df1e",
    jsx: "#f7df1e",
    json: "#888",
    css: "#264de4",
    html: "#e34c26",
    md: "#888",
  };
  const color = colors[ext || ""] || "#888";

  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={2}
    >
      <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
      <polyline points="14 2 14 8 20 8" />
    </svg>
  );
}

function FileTreeNode({
  node,
  depth,
  onSelect,
}: {
  node: FileNode;
  depth: number;
  onSelect: (node: FileNode) => void;
}) {
  const [expanded, setExpanded] = useState(depth === 0);

  return (
    <div>
      <button
        className="flex w-full items-center gap-1.5 px-2 py-1.5 text-left text-sm hover:bg-surface-hover active:bg-surface-hover transition-colors"
        style={{ paddingLeft: `${depth * 16 + 8}px` }}
        onClick={() => {
          if (node.type === "directory") {
            setExpanded(!expanded);
          } else {
            onSelect(node);
          }
        }}
      >
        {node.type === "directory" && (
          <svg
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#888"
            strokeWidth={2}
            className={`transition-transform ${expanded ? "rotate-90" : ""}`}
          >
            <polyline points="9 18 15 12 9 6" />
          </svg>
        )}
        {node.type === "file" && <div className="w-3" />}
        <FileIcon type={node.type} name={node.name} />
        <span className="truncate font-mono text-xs">{node.name}</span>
      </button>
      {expanded && node.children && (
        <div>
          {node.children.map((child) => (
            <FileTreeNode
              key={child.path}
              node={child}
              depth={depth + 1}
              onSelect={onSelect}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function FileViewer({
  content,
  filename,
  onClose,
}: {
  content: string;
  filename: string;
  onClose: () => void;
}) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-border bg-surface px-3 py-2">
        <span className="text-xs font-mono text-muted truncate flex-1">
          {filename}
        </span>
        <button
          onClick={onClose}
          className="ml-2 rounded p-1 hover:bg-surface-hover text-muted"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
          >
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>
      <pre className="flex-1 overflow-auto p-3 text-xs font-mono leading-5 bg-background">
        {content}
      </pre>
    </div>
  );
}

function GitPanel({ projectId }: { projectId: string }) {
  const [status, setStatus] = useState<GitStatus | null>(null);
  const [log, setLog] = useState<GitLogEntry[]>([]);
  const [commitMsg, setCommitMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const [showLog, setShowLog] = useState(false);

  const refreshStatus = useCallback(() => {
    const socket = getSocket();
    socket.emit("git:status", { projectId }, (s: GitStatus) => setStatus(s));
  }, [projectId]);

  const refreshLog = useCallback(() => {
    const socket = getSocket();
    socket.emit("git:log", { projectId }, (l: GitLogEntry[]) => setLog(l));
  }, [projectId]);

  useEffect(() => {
    refreshStatus();
    refreshLog();
  }, [refreshStatus, refreshLog]);

  const handleCommit = () => {
    if (!commitMsg.trim()) return;
    setLoading(true);
    const socket = getSocket();
    socket.emit(
      "git:commit",
      { projectId, message: commitMsg },
      (success: boolean) => {
        setLoading(false);
        if (success) {
          setCommitMsg("");
          refreshStatus();
          refreshLog();
        }
      }
    );
  };

  const handlePush = () => {
    setLoading(true);
    const socket = getSocket();
    socket.emit("git:push", { projectId }, () => {
      setLoading(false);
      refreshStatus();
    });
  };

  const handlePull = () => {
    setLoading(true);
    const socket = getSocket();
    socket.emit("git:pull", { projectId }, () => {
      setLoading(false);
      refreshStatus();
      refreshLog();
    });
  };

  return (
    <div className="border-t border-border">
      <div className="flex items-center justify-between px-3 py-2 bg-surface">
        <span className="text-xs font-semibold">Git</span>
        <div className="flex gap-1">
          <button
            onClick={handlePull}
            disabled={loading}
            className="rounded px-2 py-0.5 text-[10px] bg-surface-hover hover:bg-border disabled:opacity-50"
          >
            Pull
          </button>
          <button
            onClick={handlePush}
            disabled={loading}
            className="rounded px-2 py-0.5 text-[10px] bg-surface-hover hover:bg-border disabled:opacity-50"
          >
            Push
          </button>
          <button
            onClick={() => setShowLog(!showLog)}
            className="rounded px-2 py-0.5 text-[10px] bg-surface-hover hover:bg-border"
          >
            Log
          </button>
        </div>
      </div>

      {status && (
        <div className="px-3 py-1.5 text-xs">
          <div className="flex items-center gap-2 text-muted mb-1.5">
            <span className="font-mono">{status.current || "detached"}</span>
            {status.ahead > 0 && (
              <span className="text-warning">+{status.ahead}</span>
            )}
            {status.behind > 0 && (
              <span className="text-error">-{status.behind}</span>
            )}
          </div>

          {status.files.length > 0 && (
            <div className="mb-2 max-h-24 overflow-auto">
              {status.files.map((f) => (
                <div
                  key={f.path}
                  className="flex items-center gap-1.5 py-0.5 font-mono text-[11px]"
                >
                  <span
                    className={
                      f.working_dir === "?"
                        ? "text-muted"
                        : f.working_dir === "M"
                        ? "text-warning"
                        : f.working_dir === "D"
                        ? "text-error"
                        : "text-success"
                    }
                  >
                    {f.working_dir !== " " ? f.working_dir : f.index}
                  </span>
                  <span className="truncate">{f.path}</span>
                </div>
              ))}
            </div>
          )}

          <div className="flex gap-1.5">
            <input
              type="text"
              value={commitMsg}
              onChange={(e) => setCommitMsg(e.target.value)}
              placeholder="Commit message..."
              className="flex-1 rounded bg-background border border-border px-2 py-1 text-xs font-mono focus:outline-none focus:border-primary"
              onKeyDown={(e) => e.key === "Enter" && handleCommit()}
            />
            <button
              onClick={handleCommit}
              disabled={loading || !commitMsg.trim()}
              className="rounded bg-primary px-3 py-1 text-xs text-white hover:bg-primary-hover disabled:opacity-50"
            >
              Commit
            </button>
          </div>
        </div>
      )}

      {showLog && (
        <div className="max-h-40 overflow-auto border-t border-border">
          {log.map((entry) => (
            <div
              key={entry.hash}
              className="border-b border-border px-3 py-1.5"
            >
              <div className="flex items-center gap-2">
                <span className="font-mono text-[10px] text-primary">
                  {entry.hash.substring(0, 7)}
                </span>
                <span className="text-[10px] text-muted">{entry.author}</span>
              </div>
              <p className="text-xs truncate">{entry.message}</p>
            </div>
          ))}
          {log.length === 0 && (
            <p className="px-3 py-2 text-xs text-muted">No commits yet</p>
          )}
        </div>
      )}
    </div>
  );
}

function NewProjectModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (project: Project) => void;
}) {
  const [name, setName] = useState("");
  const [gitUrl, setGitUrl] = useState("");
  const [mode, setMode] = useState<"empty" | "clone">("empty");
  const [loading, setLoading] = useState(false);

  const handleCreate = () => {
    if (!name.trim()) return;
    setLoading(true);
    const socket = getSocket();

    if (mode === "clone" && gitUrl.trim()) {
      socket.emit("git:clone", { url: gitUrl, name }, (project: Project) => {
        setLoading(false);
        onCreated(project);
      });
    } else {
      socket.emit("project:create", { name }, (project: Project) => {
        setLoading(false);
        onCreated(project);
      });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center">
      <div className="w-full max-w-md rounded-t-xl bg-surface p-4 sm:rounded-xl">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold">New Project</h3>
          <button onClick={onClose} className="text-muted hover:text-foreground">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div className="flex gap-2 mb-3">
          <button
            onClick={() => setMode("empty")}
            className={`flex-1 rounded py-1.5 text-xs font-medium ${
              mode === "empty"
                ? "bg-primary text-white"
                : "bg-surface-hover text-muted"
            }`}
          >
            Empty Project
          </button>
          <button
            onClick={() => setMode("clone")}
            className={`flex-1 rounded py-1.5 text-xs font-medium ${
              mode === "clone"
                ? "bg-primary text-white"
                : "bg-surface-hover text-muted"
            }`}
          >
            Clone from Git
          </button>
        </div>

        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Project name"
          className="w-full rounded bg-background border border-border px-3 py-2 text-sm focus:outline-none focus:border-primary mb-2"
          autoFocus
        />

        {mode === "clone" && (
          <input
            type="text"
            value={gitUrl}
            onChange={(e) => setGitUrl(e.target.value)}
            placeholder="https://github.com/user/repo.git"
            className="w-full rounded bg-background border border-border px-3 py-2 text-sm font-mono focus:outline-none focus:border-primary mb-2"
          />
        )}

        <button
          onClick={handleCreate}
          disabled={loading || !name.trim()}
          className="w-full rounded bg-primary py-2.5 text-sm font-medium text-white hover:bg-primary-hover disabled:opacity-50 mt-1"
        >
          {loading ? "Creating..." : mode === "clone" ? "Clone & Create" : "Create Project"}
        </button>
      </div>
    </div>
  );
}

export function FilesPanel() {
  const { currentProject, projects, setCurrentProject, setProjects } =
    useAppStore();
  const [files, setFiles] = useState<FileNode[]>([]);
  const [selectedFile, setSelectedFile] = useState<{
    path: string;
    content: string;
  } | null>(null);
  const [showNewProject, setShowNewProject] = useState(false);

  useEffect(() => {
    const socket = getSocket();
    socket.emit("project:list", (p: Project[]) => setProjects(p));
  }, [setProjects]);

  useEffect(() => {
    if (!currentProject) return;
    const socket = getSocket();
    socket.emit(
      "files:list",
      { projectId: currentProject.id },
      (f: FileNode[]) => setFiles(f)
    );

    const handleChange = () => {
      socket.emit(
        "files:list",
        { projectId: currentProject.id },
        (f: FileNode[]) => setFiles(f)
      );
    };
    socket.on("files:changed", handleChange);
    return () => {
      socket.off("files:changed", handleChange);
    };
  }, [currentProject]);

  const handleFileSelect = (node: FileNode) => {
    if (node.type !== "file" || !currentProject) return;
    const socket = getSocket();
    socket.emit(
      "files:read",
      { projectId: currentProject.id, path: node.path },
      (content: string) => {
        setSelectedFile({ path: node.path, content });
      }
    );
  };

  if (selectedFile) {
    return (
      <FileViewer
        content={selectedFile.content}
        filename={selectedFile.path}
        onClose={() => setSelectedFile(null)}
      />
    );
  }

  return (
    <div className="flex h-full flex-col bg-background">
      {/* Project selector */}
      <div className="flex items-center justify-between border-b border-border bg-surface px-3 py-2">
        <select
          value={currentProject?.id || ""}
          onChange={(e) => {
            const project = projects.find((p) => p.id === e.target.value);
            setCurrentProject(project || null);
          }}
          className="flex-1 rounded bg-background border border-border px-2 py-1 text-xs focus:outline-none focus:border-primary"
        >
          <option value="">Select project...</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <button
          onClick={() => setShowNewProject(true)}
          className="ml-2 rounded bg-primary p-1.5 text-white hover:bg-primary-hover"
          title="New project"
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2.5}
          >
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
        </button>
      </div>

      {/* File tree */}
      {currentProject ? (
        <div className="flex-1 overflow-auto">
          {files.length > 0 ? (
            files.map((node) => (
              <FileTreeNode
                key={node.path}
                node={node}
                depth={0}
                onSelect={handleFileSelect}
              />
            ))
          ) : (
            <div className="flex items-center justify-center py-8">
              <span className="text-xs text-muted">
                Empty project. Start coding in the Chat tab!
              </span>
            </div>
          )}

          {/* Git panel */}
          <GitPanel projectId={currentProject.id} />
        </div>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
          <p className="text-sm text-muted">
            Select or create a project to browse files
          </p>
        </div>
      )}

      {showNewProject && (
        <NewProjectModal
          onClose={() => setShowNewProject(false)}
          onCreated={(project) => {
            useAppStore.getState().addProject(project);
            setCurrentProject(project);
            setShowNewProject(false);
          }}
        />
      )}
    </div>
  );
}
