import Docker from "dockerode";
import path from "path";

const WORKSPACE_DIR =
  process.env.WORKSPACE_DIR || path.join(process.cwd(), "workspace", "projects");
const WORKSPACE_IMAGE = process.env.WORKSPACE_IMAGE || "mobile-web-ide-workspace";

export class ContainerManager {
  private docker: Docker;
  private containers: Map<string, string> = new Map(); // projectId -> containerId
  private devPorts: Map<string, number> = new Map(); // projectId -> port
  private inactivityTimers: Map<string, NodeJS.Timeout> = new Map();
  private dockerAvailable: boolean = false;

  constructor() {
    this.docker = new Docker({ socketPath: "/var/run/docker.sock" });
    this.checkDocker();
  }

  private async checkDocker() {
    try {
      await this.docker.ping();
      this.dockerAvailable = true;
      console.log("Docker is available");
    } catch {
      this.dockerAvailable = false;
      console.log("Docker not available — running without containers");
    }
  }

  async ensureRunning(
    projectId: string,
    projectPath: string
  ): Promise<string | null> {
    if (!this.dockerAvailable) {
      return null;
    }

    // Check if already running
    const existingId = this.containers.get(projectId);
    if (existingId) {
      try {
        const container = this.docker.getContainer(existingId);
        const info = await container.inspect();
        if (info.State.Running) {
          this.resetInactivityTimer(projectId);
          return existingId;
        }
        // Container exists but stopped — start it
        await container.start();
        this.resetInactivityTimer(projectId);
        return existingId;
      } catch {
        // Container doesn't exist anymore
        this.containers.delete(projectId);
      }
    }

    // Create new container
    return this.create(projectId, projectPath);
  }

  private async create(
    projectId: string,
    projectPath: string
  ): Promise<string | null> {
    try {
      const container = await this.docker.createContainer({
        Image: WORKSPACE_IMAGE,
        name: `webide-${projectId}`,
        Cmd: ["/bin/bash"],
        Tty: true,
        OpenStdin: true,
        WorkingDir: "/workspace",
        HostConfig: {
          Binds: [`${projectPath}:/workspace`],
          Memory: 2 * 1024 * 1024 * 1024, // 2GB
          NanoCpus: 1e9, // 1 CPU
          NetworkMode: "host", // Allow access to host ports
        },
        Env: [
          "TERM=xterm-256color",
          "COLORTERM=truecolor",
          `HOME=/root`,
        ],
      });

      await container.start();
      const containerId = container.id;
      this.containers.set(projectId, containerId);
      this.resetInactivityTimer(projectId);

      console.log(`Container started for project ${projectId}: ${containerId.substring(0, 12)}`);
      return containerId;
    } catch (err) {
      console.error(`Failed to create container for ${projectId}:`, err);
      return null;
    }
  }

  async stop(projectId: string): Promise<void> {
    const containerId = this.containers.get(projectId);
    if (!containerId) return;

    try {
      const container = this.docker.getContainer(containerId);
      await container.stop({ t: 5 });
      console.log(`Container stopped for project ${projectId}`);
    } catch {
      // Already stopped
    }
  }

  async remove(projectId: string): Promise<void> {
    const containerId = this.containers.get(projectId);
    if (!containerId) return;

    try {
      const container = this.docker.getContainer(containerId);
      await container.stop({ t: 2 }).catch(() => {});
      await container.remove({ force: true });
      this.containers.delete(projectId);
      this.clearInactivityTimer(projectId);
      console.log(`Container removed for project ${projectId}`);
    } catch {
      this.containers.delete(projectId);
    }
  }

  setDevPort(projectId: string, port: number) {
    this.devPorts.set(projectId, port);
  }

  getDevPort(projectId: string): number | undefined {
    return this.devPorts.get(projectId);
  }

  getContainerId(projectId: string): string | undefined {
    return this.containers.get(projectId);
  }

  private resetInactivityTimer(projectId: string) {
    this.clearInactivityTimer(projectId);

    const timer = setTimeout(
      () => {
        console.log(
          `Auto-stopping container for project ${projectId} due to inactivity`
        );
        this.stop(projectId);
      },
      30 * 60 * 1000 // 30 minutes
    );

    this.inactivityTimers.set(projectId, timer);
  }

  private clearInactivityTimer(projectId: string) {
    const timer = this.inactivityTimers.get(projectId);
    if (timer) {
      clearTimeout(timer);
      this.inactivityTimers.delete(projectId);
    }
  }
}
