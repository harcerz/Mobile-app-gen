"use client";

import { useEffect, useRef, useCallback } from "react";
import { Terminal as XTerm } from "@xterm/xterm";
import { FitAddon } from "@xterm/addon-fit";
import { WebLinksAddon } from "@xterm/addon-web-links";
import { getSocket } from "@/lib/socket";
import { useAppStore } from "@/lib/stores/useAppStore";
import "@xterm/xterm/css/xterm.css";

interface TerminalProps {
  projectId: string;
}

export function Terminal({ projectId }: TerminalProps) {
  const termRef = useRef<HTMLDivElement>(null);
  const xtermRef = useRef<XTerm | null>(null);
  const fitAddonRef = useRef<FitAddon | null>(null);
  const setTerminalConnected = useAppStore((s) => s.setTerminalConnected);

  const handleResize = useCallback(() => {
    if (fitAddonRef.current && xtermRef.current) {
      try {
        fitAddonRef.current.fit();
        const socket = getSocket();
        socket.emit("terminal:resize", {
          cols: xtermRef.current.cols,
          rows: xtermRef.current.rows,
        });
      } catch {
        // ignore resize errors
      }
    }
  }, []);

  useEffect(() => {
    if (!termRef.current) return;

    const xterm = new XTerm({
      cursorBlink: true,
      fontSize: 14,
      fontFamily: "var(--font-geist-mono), monospace",
      theme: {
        background: "#0a0a0a",
        foreground: "#ededed",
        cursor: "#6366f1",
        selectionBackground: "#6366f133",
        black: "#0a0a0a",
        red: "#ef4444",
        green: "#22c55e",
        yellow: "#f59e0b",
        blue: "#3b82f6",
        magenta: "#a855f7",
        cyan: "#06b6d4",
        white: "#ededed",
        brightBlack: "#888888",
        brightRed: "#f87171",
        brightGreen: "#4ade80",
        brightYellow: "#fbbf24",
        brightBlue: "#60a5fa",
        brightMagenta: "#c084fc",
        brightCyan: "#22d3ee",
        brightWhite: "#ffffff",
      },
      scrollback: 5000,
      convertEol: true,
      allowProposedApi: true,
    });

    const fitAddon = new FitAddon();
    const webLinksAddon = new WebLinksAddon();

    xterm.loadAddon(fitAddon);
    xterm.loadAddon(webLinksAddon);
    xterm.open(termRef.current);

    xtermRef.current = xterm;
    fitAddonRef.current = fitAddon;

    // Fit after a short delay to ensure container is rendered
    setTimeout(() => {
      fitAddon.fit();
    }, 100);

    // Socket connection
    const socket = getSocket();

    socket.on("connect", () => {
      setTerminalConnected(true);
      socket.emit("terminal:start", { projectId });
      setTimeout(() => {
        fitAddon.fit();
        socket.emit("terminal:resize", {
          cols: xterm.cols,
          rows: xterm.rows,
        });
      }, 200);
    });

    socket.on("disconnect", () => {
      setTerminalConnected(false);
    });

    socket.on("terminal:output", (data: string) => {
      xterm.write(data);
    });

    socket.on("terminal:exit", () => {
      xterm.writeln("\r\n\x1b[31mSession ended. Reconnecting...\x1b[0m");
      setTimeout(() => {
        socket.emit("terminal:start", { projectId });
      }, 1000);
    });

    // Send input to server
    xterm.onData((data: string) => {
      socket.emit("terminal:input", data);
    });

    // Handle window resize
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(termRef.current);

    if (socket.connected) {
      setTerminalConnected(true);
      socket.emit("terminal:start", { projectId });
    }

    return () => {
      resizeObserver.disconnect();
      socket.off("connect");
      socket.off("disconnect");
      socket.off("terminal:output");
      socket.off("terminal:exit");
      xterm.dispose();
    };
  }, [projectId, setTerminalConnected, handleResize]);

  return <div ref={termRef} className="xterm-container h-full w-full" />;
}
