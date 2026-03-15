"use client";

import { useAppStore } from "@/lib/stores/useAppStore";
import { BottomNav } from "./BottomNav";
import { StatusBar } from "./StatusBar";
import { TerminalContainer } from "../chat/TerminalContainer";
import { PreviewFrame } from "../preview/PreviewFrame";
import { FilesPanel } from "../files/FilesPanel";

export function MobileShell() {
  const { activeTab } = useAppStore();

  return (
    <div className="flex h-[100dvh] flex-col">
      <StatusBar />
      <main className="relative flex-1 overflow-hidden">
        <div
          className={`absolute inset-0 ${
            activeTab === "chat" ? "z-10" : "z-0 pointer-events-none"
          }`}
          style={{ visibility: activeTab === "chat" ? "visible" : "hidden" }}
        >
          <TerminalContainer />
        </div>
        <div
          className={`absolute inset-0 ${
            activeTab === "preview" ? "z-10" : "z-0 pointer-events-none"
          }`}
          style={{ visibility: activeTab === "preview" ? "visible" : "hidden" }}
        >
          <PreviewFrame />
        </div>
        <div
          className={`absolute inset-0 ${
            activeTab === "files" ? "z-10" : "z-0"
          }`}
          style={{ visibility: activeTab === "files" ? "visible" : "hidden" }}
        >
          <FilesPanel />
        </div>
      </main>
      <BottomNav />
    </div>
  );
}
