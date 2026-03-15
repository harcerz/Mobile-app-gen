// Terminal types
export interface TerminalSession {
  id: string;
  projectId: string;
  containerId?: string;
}

// Project types
export interface Project {
  id: string;
  name: string;
  path: string;
  containerId?: string;
  containerStatus: "stopped" | "starting" | "running" | "error";
  devServerPort?: number;
  createdAt: string;
  updatedAt: string;
}

// File types
export interface FileNode {
  name: string;
  path: string;
  type: "file" | "directory";
  children?: FileNode[];
  size?: number;
}

// Git types
export interface GitStatus {
  current: string | null;
  tracking: string | null;
  files: GitFileStatus[];
  ahead: number;
  behind: number;
}

export interface GitFileStatus {
  path: string;
  index: string;
  working_dir: string;
}

export interface GitLogEntry {
  hash: string;
  message: string;
  author: string;
  date: string;
}

// Preview types
export interface PreviewState {
  url: string | null;
  status: "idle" | "loading" | "ready" | "error";
  port: number | null;
}

// Socket events
export interface ServerToClientEvents {
  "terminal:output": (data: string) => void;
  "terminal:exit": (code: number) => void;
  "files:changed": (data: { path: string; event: string }) => void;
  "container:status": (data: { projectId: string; status: string }) => void;
  "preview:ready": (data: { port: number; url: string }) => void;
}

export interface ClientToServerEvents {
  "terminal:input": (data: string) => void;
  "terminal:resize": (data: { cols: number; rows: number }) => void;
  "terminal:start": (data: { projectId: string }) => void;
  "files:list": (
    data: { projectId: string; path?: string },
    callback: (files: FileNode[]) => void
  ) => void;
  "files:read": (
    data: { projectId: string; path: string },
    callback: (content: string) => void
  ) => void;
  "project:list": (callback: (projects: Project[]) => void) => void;
  "project:create": (
    data: { name: string; template?: string; gitUrl?: string },
    callback: (project: Project) => void
  ) => void;
  "project:delete": (
    data: { projectId: string },
    callback: (success: boolean) => void
  ) => void;
  "git:status": (
    data: { projectId: string },
    callback: (status: GitStatus) => void
  ) => void;
  "git:commit": (
    data: { projectId: string; message: string; files?: string[] },
    callback: (success: boolean) => void
  ) => void;
  "git:push": (
    data: { projectId: string },
    callback: (success: boolean) => void
  ) => void;
  "git:pull": (
    data: { projectId: string },
    callback: (success: boolean) => void
  ) => void;
  "git:clone": (
    data: { url: string; name: string },
    callback: (project: Project) => void
  ) => void;
  "git:log": (
    data: { projectId: string },
    callback: (log: GitLogEntry[]) => void
  ) => void;
  "git:branches": (
    data: { projectId: string },
    callback: (branches: { current: string; all: string[] }) => void
  ) => void;
  "git:checkout": (
    data: { projectId: string; branch: string },
    callback: (success: boolean) => void
  ) => void;
  "preview:start": (
    data: { projectId: string; port: number },
    callback: (url: string) => void
  ) => void;
}

export type Tab = "chat" | "preview" | "files";
