import { Socket } from "socket.io";
import { spawn, ChildProcess } from "child_process";

export class TerminalManager {
  private process: ChildProcess | null = null;
  private socket: Socket;
  private projectId: string;
  private projectPath: string;
  private containerId: string | null;

  constructor(
    socket: Socket,
    projectId: string,
    projectPath: string,
    containerId: string | null
  ) {
    this.socket = socket;
    this.projectId = projectId;
    this.projectPath = projectPath;
    this.containerId = containerId;
  }

  start() {
    if (this.containerId) {
      // Spawn shell inside Docker container
      this.process = spawn(
        "docker",
        [
          "exec",
          "-it",
          "-w",
          "/workspace",
          this.containerId,
          "/bin/bash",
        ],
        {
          env: {
            ...process.env,
            TERM: "xterm-256color",
            COLORTERM: "truecolor",
          },
          stdio: ["pipe", "pipe", "pipe"],
        }
      );
    } else {
      // Fallback: spawn shell directly in project directory
      this.process = spawn("/bin/bash", [], {
        cwd: this.projectPath,
        env: {
          ...process.env,
          TERM: "xterm-256color",
          COLORTERM: "truecolor",
        },
        stdio: ["pipe", "pipe", "pipe"],
      });
    }

    if (this.process.stdout) {
      this.process.stdout.on("data", (data: Buffer) => {
        this.socket.emit("terminal:output", data.toString());
      });
    }

    if (this.process.stderr) {
      this.process.stderr.on("data", (data: Buffer) => {
        this.socket.emit("terminal:output", data.toString());
      });
    }

    this.process.on("exit", (code: number | null) => {
      this.socket.emit("terminal:exit", code || 0);
    });

    this.process.on("error", (err: Error) => {
      this.socket.emit(
        "terminal:output",
        `\r\nTerminal error: ${err.message}\r\n`
      );
    });
  }

  write(data: string) {
    if (this.process?.stdin && !this.process.stdin.destroyed) {
      this.process.stdin.write(data);
    }
  }

  resize(cols: number, rows: number) {
    // Note: resize requires a PTY. For now we use basic stdin/stdout.
    // In production, use node-pty for proper PTY support.
    // The cols/rows are acknowledged but basic spawn doesn't support resize.
    void cols;
    void rows;
  }

  destroy() {
    if (this.process) {
      this.process.kill("SIGTERM");
      this.process = null;
    }
  }
}
