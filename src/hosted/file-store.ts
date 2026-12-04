import { mkdir, readFile, rename, rmdir, unlink, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import path from "node:path";
import type { StoredUser, UserStore } from "./types.js";

interface FileShape {
  users: StoredUser[];
}

export class FileUserStore implements UserStore {
  constructor(private readonly filePath: string) {}

  async get(id: string): Promise<StoredUser | null> {
    const users = await this.read();
    return users.find((user) => user.id === id) ?? null;
  }

  async list(): Promise<StoredUser[]> {
    return this.read();
  }

  async put(user: StoredUser): Promise<void> {
    const snapshot = structuredClone(user);
    await this.withWriteLock(async () => {
      const users = await this.read();
      const index = users.findIndex((entry) => entry.id === snapshot.id);
      if (index === -1) users.push(snapshot);
      else users[index] = snapshot;
      await this.write(users);
    });
  }

  async delete(id: string): Promise<void> {
    await this.withWriteLock(async () => {
      const users = (await this.read()).filter((user) => user.id !== id);
      await this.write(users);
    });
  }

  private async withWriteLock<T>(action: () => Promise<T>): Promise<T> {
    await mkdir(path.dirname(this.filePath), { recursive: true });
    const lock = `${this.filePath}.lock`;
    const deadline = Date.now() + 5_000;
    while (true) {
      try {
        await mkdir(lock, { mode: 0o700 });
        break;
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
        if (Date.now() >= deadline) {
          // Never steal a lock: a slow or separate CLI process may still own it.
          throw new Error("User store is locked. Retry, or inspect a stale .lock directory after a crashed writer.", { cause: error });
        }
        await delay(25);
      }
    }
    try { return await action(); }
    finally { await rmdir(lock); }
  }

  private async read(): Promise<StoredUser[]> {
    try {
      const raw = await readFile(this.filePath, "utf8");
      const parsed = JSON.parse(raw) as FileShape;
      if (!parsed || !Array.isArray(parsed.users)) throw new Error("Invalid user store; refusing to overwrite it.");
      return parsed.users;
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (code === "ENOENT") {
        return [];
      }
      throw error;
    }
  }

  private async write(users: StoredUser[]): Promise<void> {
    await mkdir(path.dirname(this.filePath), { recursive: true });
    const tmp = `${this.filePath}.${randomUUID()}.tmp`;
    try {
      await writeFile(tmp, `${JSON.stringify({ users }, null, 2)}\n`, { mode: 0o600, flag: "wx" });
      await rename(tmp, this.filePath);
    } finally {
      await unlink(tmp).catch(() => undefined);
    }
  }
}
