interface IterableDirHandle extends FileSystemDirectoryHandle {
  entries(): AsyncIterableIterator<[string, FileSystemHandle]>;
}

interface WritableFileHandle extends FileSystemFileHandle {
  createWritable(): Promise<FileSystemWritableFileStream>;
}

export interface VfsEntry {
  name: string;
  kind: "file" | "directory";
}

export function resolvePath(cwd: string, target: string): string {
  const raw = target.startsWith("/") ? target : `${cwd}/${target}`;
  const parts = raw.split("/").filter(Boolean);
  const stack: string[] = [];

  for (const part of parts) {
    if (part === ".") continue;
    if (part === "..") {
      stack.pop();
    } else {
      stack.push(part);
    }
  }

  return "/" + stack.join("/");
}

class VirtualFileSystem {
  private rootPromise: Promise<IterableDirHandle> | null = null;
  private seeded = false;

  private async getRoot(): Promise<IterableDirHandle> {
    if (!this.rootPromise) {
      this.rootPromise =
        navigator.storage.getDirectory() as Promise<IterableDirHandle>;
    }
    return this.rootPromise;
  }

  async init(): Promise<void> {
    if (this.seeded) return;
    this.seeded = true;

    await this.mkdir("/home/sarit");
    await this.mkdir("/sys");

    const welcomeExists = await this.exists("/home/sarit/welcome.txt");
    if (!welcomeExists) {
      await this.writeFile(
        "/home/sarit/welcome.txt",
        [
          "Welcome to NYZ // OS (OPFS Virtual Disk Mounted).",
          "Files created here survive browser refreshes.",
          "",
          "Try running:",
          "  neofetch",
          "  theme hardware",
          '  echo "nyz rules" > note.txt',
          "  cat note.txt",
          "  sudo rm -rf /   (at your own risk)",
        ].join("\n"),
      );

      await this.writeFile(
        "/sys/kernel.cfg",
        "KERNEL=NYZ-SH-0.2.0\nFS=OPFS-NATIVE\nGRAVITY=NOMINAL\nAUTHOR=saritbose\n",
      );
    }
  }

  private async getDirHandle(
    path: string,
    create = false,
  ): Promise<IterableDirHandle> {
    const segments = resolvePath("/", path).split("/").filter(Boolean);
    let current = await this.getRoot();

    for (const seg of segments) {
      current = (await current.getDirectoryHandle(seg, {
        create,
      })) as IterableDirHandle;
    }
    return current;
  }

  private splitParent(fullPath: string): { parentPath: string; name: string } {
    const normalized = resolvePath("/", fullPath);
    const parts = normalized.split("/").filter(Boolean);
    const name = parts.pop();
    if (!name) throw new Error('Cannot operate directly on root "/"');
    return { parentPath: "/" + parts.join("/"), name };
  }

  async exists(path: string): Promise<boolean> {
    try {
      const { parentPath, name } = this.splitParent(path);
      const dir = await this.getDirHandle(parentPath, false);
      try {
        await dir.getFileHandle(name);
        return true;
      } catch {
        await dir.getDirectoryHandle(name);
        return true;
      }
    } catch {
      return false;
    }
  }

  async isDirectory(path: string): Promise<boolean> {
    try {
      await this.getDirHandle(path, false);
      return true;
    } catch {
      return false;
    }
  }

  async list(path: string): Promise<VfsEntry[]> {
    const dir = await this.getDirHandle(path, false);
    const entries: VfsEntry[] = [];

    for await (const [name, handle] of dir.entries()) {
      entries.push({ name, kind: handle.kind });
    }

    return entries.sort((a, b) => {
      if (a.kind !== b.kind) return a.kind === "directory" ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
  }

  async mkdir(path: string): Promise<void> {
    await this.getDirHandle(path, true);
  }

  async writeFile(path: string, content: string): Promise<void> {
    const { parentPath, name } = this.splitParent(path);
    const dir = await this.getDirHandle(parentPath, true);
    const fileHandle = (await dir.getFileHandle(name, {
      create: true,
    })) as WritableFileHandle;
    const writable = await fileHandle.createWritable();
    await writable.write(content);
    await writable.close();
  }

  async readFile(path: string): Promise<string> {
    const { parentPath, name } = this.splitParent(path);
    const dir = await this.getDirHandle(parentPath, false);
    const fileHandle = await dir.getFileHandle(name);
    const file = await fileHandle.getFile();
    return file.text();
  }

  async remove(path: string): Promise<void> {
    const { parentPath, name } = this.splitParent(path);
    const dir = await this.getDirHandle(parentPath, false);
    await dir.removeEntry(name, { recursive: true });
  }
}

export const vfs = new VirtualFileSystem();
