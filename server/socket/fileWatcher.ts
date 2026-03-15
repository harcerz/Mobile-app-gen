import { Socket } from "socket.io";
import chokidar, { FSWatcher } from "chokidar";
import path from "path";

export class FileWatcher {
  private watcher: FSWatcher | null = null;
  private socket: Socket;
  private watchPath: string;

  constructor(socket: Socket, watchPath: string) {
    this.socket = socket;
    this.watchPath = watchPath;
  }

  start() {
    this.watcher = chokidar.watch(this.watchPath, {
      ignored: [
        /(^|[/\\])\./,
        "**/node_modules/**",
        "**/.git/**",
        "**/dist/**",
        "**/.next/**",
      ],
      persistent: true,
      ignoreInitial: true,
      awaitWriteFinish: {
        stabilityThreshold: 300,
        pollInterval: 100,
      },
    });

    this.watcher.on("all", (event: string, filePath: string) => {
      const relativePath = path.relative(this.watchPath, filePath);
      this.socket.emit("files:changed", {
        path: relativePath,
        event,
      });
    });
  }

  stop() {
    if (this.watcher) {
      this.watcher.close();
      this.watcher = null;
    }
  }
}
