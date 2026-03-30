// brain-mcp Phase 1 — File watcher with debounce

import { watch, existsSync, type FSWatcher } from "fs";
import { join } from "path";
import { Indexer } from "./indexer.js";

export class BrainWatcher {
  private watcher: FSWatcher | null = null;
  private readonly debounceMap = new Map<string, ReturnType<typeof setTimeout>>();
  private readonly DEBOUNCE_MS = 500;

  start(brainRoot: string, indexer: Indexer): void {
    this.watcher = watch(
      brainRoot,
      { recursive: true },
      (event: string, filename: string | null) => {
        if (!filename || !filename.endsWith(".md")) return;
        const abs = join(brainRoot, filename);
        this.debounce(abs, () => this.handleChange(abs, event, indexer));
      }
    );
    console.error(`[brain] Watching ${brainRoot} for changes`);
  }

  stop(): void {
    if (this.watcher) {
      this.watcher.close();
      this.watcher = null;
    }
    for (const timer of this.debounceMap.values()) clearTimeout(timer);
    this.debounceMap.clear();
  }

  private debounce(key: string, fn: () => void): void {
    const existing = this.debounceMap.get(key);
    if (existing) clearTimeout(existing);
    this.debounceMap.set(
      key,
      setTimeout(() => {
        this.debounceMap.delete(key);
        fn();
      }, this.DEBOUNCE_MS)
    );
  }

  private handleChange(abs: string, event: string, indexer: Indexer): void {
    if (event === "rename" && !existsSync(abs)) {
      indexer.removeFile(abs);
      console.error(`[brain] Removed: ${abs}`);
    } else {
      try {
        const changed = indexer.indexFile(abs);
        if (changed) console.error(`[brain] Indexed: ${abs}`);
      } catch (err) {
        // File may have been deleted between the event and the read — ignore
        if ((err as NodeJS.ErrnoException).code !== "ENOENT") {
          console.error(`[brain] Error indexing ${abs}:`, err);
        }
      }
    }
  }
}
