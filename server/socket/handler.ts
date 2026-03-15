import { Server, Socket } from "socket.io";
import { TerminalManager } from "./terminal";
import { FileWatcher } from "./fileWatcher";
import { ProjectManager } from "../services/projectManager";
import { GitService } from "../services/gitService";
import { ContainerManager } from "../services/containerManager";
import { setPreviewPort } from "../services/previewProxy";

export function setupSocketHandlers(io: Server) {
  const projectManager = new ProjectManager();
  const containerManager = new ContainerManager();

  io.on("connection", (socket: Socket) => {
    console.log(`Client connected: ${socket.id}`);

    let terminalManager: TerminalManager | null = null;
    let fileWatcher: FileWatcher | null = null;

    // Terminal events
    socket.on("terminal:start", async ({ projectId }) => {
      // Clean up existing terminal
      if (terminalManager) {
        terminalManager.destroy();
      }

      const project = projectManager.getProject(projectId);
      if (!project) {
        socket.emit("terminal:output", `\r\nProject not found: ${projectId}\r\n`);
        return;
      }

      // Ensure container is running
      const containerId = await containerManager.ensureRunning(projectId, project.path);

      terminalManager = new TerminalManager(
        socket,
        projectId,
        project.path,
        containerId
      );
      terminalManager.start();

      // Start file watcher
      if (fileWatcher) {
        fileWatcher.stop();
      }
      fileWatcher = new FileWatcher(socket, project.path);
      fileWatcher.start();
    });

    socket.on("terminal:input", (data: string) => {
      terminalManager?.write(data);
    });

    socket.on("terminal:resize", ({ cols, rows }) => {
      terminalManager?.resize(cols, rows);
    });

    // Project events
    socket.on("project:list", (callback) => {
      callback(projectManager.listProjects());
    });

    socket.on("project:create", async ({ name, template, gitUrl }, callback) => {
      try {
        let project;
        if (gitUrl) {
          project = await projectManager.createFromGit(name, gitUrl);
        } else {
          project = projectManager.createProject(name, template);
        }
        callback(project);
      } catch (err) {
        console.error("Failed to create project:", err);
        callback(null as unknown as ReturnType<typeof projectManager.createProject>);
      }
    });

    socket.on("project:delete", async ({ projectId }, callback) => {
      try {
        await containerManager.remove(projectId);
        projectManager.deleteProject(projectId);
        callback(true);
      } catch (err) {
        console.error("Failed to delete project:", err);
        callback(false);
      }
    });

    // File events
    socket.on("files:list", ({ projectId, path }, callback) => {
      const project = projectManager.getProject(projectId);
      if (!project) {
        callback([]);
        return;
      }
      const files = projectManager.listFiles(project.path, path);
      callback(files);
    });

    socket.on("files:read", ({ projectId, path }, callback) => {
      const project = projectManager.getProject(projectId);
      if (!project) {
        callback("");
        return;
      }
      const content = projectManager.readFile(project.path, path);
      callback(content);
    });

    // Git events
    socket.on("git:status", async ({ projectId }, callback) => {
      const project = projectManager.getProject(projectId);
      if (!project) {
        callback({ current: null, tracking: null, files: [], ahead: 0, behind: 0 });
        return;
      }
      try {
        const status = await GitService.status(project.path);
        callback(status);
      } catch {
        callback({ current: null, tracking: null, files: [], ahead: 0, behind: 0 });
      }
    });

    socket.on("git:commit", async ({ projectId, message, files }, callback) => {
      const project = projectManager.getProject(projectId);
      if (!project) {
        callback(false);
        return;
      }
      try {
        await GitService.commit(project.path, message, files);
        callback(true);
      } catch (err) {
        console.error("Git commit error:", err);
        callback(false);
      }
    });

    socket.on("git:push", async ({ projectId }, callback) => {
      const project = projectManager.getProject(projectId);
      if (!project) {
        callback(false);
        return;
      }
      try {
        await GitService.push(project.path);
        callback(true);
      } catch (err) {
        console.error("Git push error:", err);
        callback(false);
      }
    });

    socket.on("git:pull", async ({ projectId }, callback) => {
      const project = projectManager.getProject(projectId);
      if (!project) {
        callback(false);
        return;
      }
      try {
        await GitService.pull(project.path);
        callback(true);
      } catch (err) {
        console.error("Git pull error:", err);
        callback(false);
      }
    });

    socket.on("git:clone", async ({ url, name }, callback) => {
      try {
        const project = await projectManager.createFromGit(name, url);
        callback(project);
      } catch (err) {
        console.error("Git clone error:", err);
        callback(null as unknown as ReturnType<typeof projectManager.createProject>);
      }
    });

    socket.on("git:log", async ({ projectId }, callback) => {
      const project = projectManager.getProject(projectId);
      if (!project) {
        callback([]);
        return;
      }
      try {
        const log = await GitService.log(project.path);
        callback(log);
      } catch {
        callback([]);
      }
    });

    socket.on("git:branches", async ({ projectId }, callback) => {
      const project = projectManager.getProject(projectId);
      if (!project) {
        callback({ current: "", all: [] });
        return;
      }
      try {
        const branches = await GitService.branches(project.path);
        callback(branches);
      } catch {
        callback({ current: "", all: [] });
      }
    });

    socket.on("git:checkout", async ({ projectId, branch }, callback) => {
      const project = projectManager.getProject(projectId);
      if (!project) {
        callback(false);
        return;
      }
      try {
        await GitService.checkout(project.path, branch);
        callback(true);
      } catch {
        callback(false);
      }
    });

    // Preview events
    socket.on("preview:start", ({ projectId, port: devPort }, callback) => {
      const url = `/preview/${projectId}/`;
      // Store the port mapping in both the container manager and the reverse proxy
      containerManager.setDevPort(projectId, devPort);
      setPreviewPort(projectId, devPort);
      socket.emit("preview:ready", { port: devPort, url });
      callback(url);
    });

    // Cleanup on disconnect
    socket.on("disconnect", () => {
      console.log(`Client disconnected: ${socket.id}`);
      terminalManager?.destroy();
      fileWatcher?.stop();
    });
  });
}
