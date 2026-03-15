import fs from "fs";
import path from "path";
import { execSync } from "child_process";
import type { Project, FileNode } from "../../src/types";

const WORKSPACE_DIR =
  process.env.WORKSPACE_DIR || path.join(process.cwd(), "workspace", "projects");

export class ProjectManager {
  private projects: Map<string, Project> = new Map();
  private metaPath: string;

  constructor() {
    this.metaPath = path.join(WORKSPACE_DIR, ".meta.json");
    fs.mkdirSync(WORKSPACE_DIR, { recursive: true });
    this.loadMeta();
  }

  private loadMeta() {
    try {
      if (fs.existsSync(this.metaPath)) {
        const data = JSON.parse(fs.readFileSync(this.metaPath, "utf-8"));
        for (const p of data) {
          this.projects.set(p.id, p);
        }
      }
    } catch {
      // ignore
    }
  }

  private saveMeta() {
    const data = Array.from(this.projects.values());
    fs.writeFileSync(this.metaPath, JSON.stringify(data, null, 2));
  }

  private generateId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substring(2, 8);
  }

  listProjects(): Project[] {
    return Array.from(this.projects.values());
  }

  getProject(id: string): Project | undefined {
    return this.projects.get(id);
  }

  createProject(name: string, template?: string): Project {
    const id = this.generateId();
    const projectPath = path.join(WORKSPACE_DIR, id);
    fs.mkdirSync(projectPath, { recursive: true });

    if (template === "vite-react") {
      // Create a basic Vite + React template
      const packageJson = {
        name: name.toLowerCase().replace(/\s+/g, "-"),
        private: true,
        version: "0.0.0",
        type: "module",
        scripts: {
          dev: "vite --host",
          build: "vite build",
          preview: "vite preview",
        },
        dependencies: {
          react: "^19.0.0",
          "react-dom": "^19.0.0",
        },
        devDependencies: {
          "@types/react": "^19.0.0",
          "@types/react-dom": "^19.0.0",
          "@vitejs/plugin-react": "^4.0.0",
          typescript: "^5.0.0",
          vite: "^6.0.0",
        },
      };
      fs.writeFileSync(
        path.join(projectPath, "package.json"),
        JSON.stringify(packageJson, null, 2)
      );
    }

    const project: Project = {
      id,
      name,
      path: projectPath,
      containerStatus: "stopped",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.projects.set(id, project);
    this.saveMeta();
    return project;
  }

  async createFromGit(name: string, url: string): Promise<Project> {
    const id = this.generateId();
    const projectPath = path.join(WORKSPACE_DIR, id);

    execSync(`git clone ${url} ${projectPath}`, {
      timeout: 120000,
      stdio: "pipe",
    });

    const project: Project = {
      id,
      name,
      path: projectPath,
      containerStatus: "stopped",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.projects.set(id, project);
    this.saveMeta();
    return project;
  }

  deleteProject(id: string) {
    const project = this.projects.get(id);
    if (project) {
      try {
        fs.rmSync(project.path, { recursive: true, force: true });
      } catch {
        // ignore
      }
      this.projects.delete(id);
      this.saveMeta();
    }
  }

  listFiles(projectPath: string, subPath?: string): FileNode[] {
    const targetPath = subPath
      ? path.join(projectPath, subPath)
      : projectPath;

    if (!fs.existsSync(targetPath)) return [];

    try {
      const entries = fs.readdirSync(targetPath, { withFileTypes: true });

      return entries
        .filter(
          (e) =>
            !e.name.startsWith(".") &&
            e.name !== "node_modules" &&
            e.name !== ".git"
        )
        .sort((a, b) => {
          // Directories first
          if (a.isDirectory() && !b.isDirectory()) return -1;
          if (!a.isDirectory() && b.isDirectory()) return 1;
          return a.name.localeCompare(b.name);
        })
        .map((entry) => {
          const fullPath = path.join(targetPath, entry.name);
          const relativePath = path.relative(projectPath, fullPath);
          const node: FileNode = {
            name: entry.name,
            path: relativePath,
            type: entry.isDirectory() ? "directory" : "file",
          };

          if (entry.isDirectory()) {
            node.children = this.listFiles(projectPath, relativePath);
          } else {
            try {
              const stat = fs.statSync(fullPath);
              node.size = stat.size;
            } catch {
              // ignore
            }
          }

          return node;
        });
    } catch {
      return [];
    }
  }

  readFile(projectPath: string, filePath: string): string {
    try {
      const fullPath = path.join(projectPath, filePath);
      // Security: prevent directory traversal
      if (!fullPath.startsWith(projectPath)) {
        return "Access denied";
      }
      return fs.readFileSync(fullPath, "utf-8");
    } catch {
      return "Error reading file";
    }
  }
}
