"use client";

import { create } from "zustand";
import type { Tab, Project, PreviewState, GitStatus } from "@/types";

interface AppState {
  // Navigation
  activeTab: Tab;
  setActiveTab: (tab: Tab) => void;

  // Project
  currentProject: Project | null;
  projects: Project[];
  setCurrentProject: (project: Project | null) => void;
  setProjects: (projects: Project[]) => void;
  addProject: (project: Project) => void;
  removeProject: (projectId: string) => void;

  // Terminal
  terminalConnected: boolean;
  setTerminalConnected: (connected: boolean) => void;

  // Preview
  preview: PreviewState;
  setPreview: (preview: Partial<PreviewState>) => void;

  // Git
  gitStatus: GitStatus | null;
  setGitStatus: (status: GitStatus | null) => void;
}

export const useAppStore = create<AppState>((set) => ({
  // Navigation
  activeTab: "chat",
  setActiveTab: (tab) => set({ activeTab: tab }),

  // Project
  currentProject: null,
  projects: [],
  setCurrentProject: (project) => set({ currentProject: project }),
  setProjects: (projects) => set({ projects }),
  addProject: (project) =>
    set((state) => ({ projects: [...state.projects, project] })),
  removeProject: (projectId) =>
    set((state) => ({
      projects: state.projects.filter((p) => p.id !== projectId),
    })),

  // Terminal
  terminalConnected: false,
  setTerminalConnected: (connected) => set({ terminalConnected: connected }),

  // Preview
  preview: { url: null, status: "idle", port: null },
  setPreview: (preview) =>
    set((state) => ({ preview: { ...state.preview, ...preview } })),

  // Git
  gitStatus: null,
  setGitStatus: (status) => set({ gitStatus: status }),
}));
