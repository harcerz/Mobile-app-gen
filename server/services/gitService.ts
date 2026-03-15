import simpleGit from "simple-git";
import type { GitStatus, GitLogEntry } from "../../src/types";

export class GitService {
  static async status(projectPath: string): Promise<GitStatus> {
    const git = simpleGit(projectPath);
    const status = await git.status();

    return {
      current: status.current,
      tracking: status.tracking,
      files: status.files.map((f) => ({
        path: f.path,
        index: f.index || " ",
        working_dir: f.working_dir || " ",
      })),
      ahead: status.ahead,
      behind: status.behind,
    };
  }

  static async commit(
    projectPath: string,
    message: string,
    files?: string[]
  ): Promise<void> {
    const git = simpleGit(projectPath);
    if (files && files.length > 0) {
      await git.add(files);
    } else {
      await git.add(".");
    }
    await git.commit(message);
  }

  static async push(projectPath: string): Promise<void> {
    const git = simpleGit(projectPath);
    await git.push();
  }

  static async pull(projectPath: string): Promise<void> {
    const git = simpleGit(projectPath);
    await git.pull();
  }

  static async log(projectPath: string): Promise<GitLogEntry[]> {
    const git = simpleGit(projectPath);
    const log = await git.log({ maxCount: 20 });

    return log.all.map((entry) => ({
      hash: entry.hash,
      message: entry.message,
      author: entry.author_name,
      date: entry.date,
    }));
  }

  static async branches(
    projectPath: string
  ): Promise<{ current: string; all: string[] }> {
    const git = simpleGit(projectPath);
    const branches = await git.branch();

    return {
      current: branches.current,
      all: branches.all,
    };
  }

  static async checkout(projectPath: string, branch: string): Promise<void> {
    const git = simpleGit(projectPath);
    await git.checkout(branch);
  }

  static async clone(url: string, targetPath: string): Promise<void> {
    const git = simpleGit();
    await git.clone(url, targetPath);
  }
}
