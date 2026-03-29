import { homedir } from "os";
import { join } from "path";
import { existsSync } from "fs";

export interface BrainConfig {
  readonly brainRoot: string;   // BRAIN_ROOT env or ~/second-brain
  readonly dbPath: string;      // BRAIN_DB env or ~/.kronus/brain.sqlite
  readonly uiPort: number;      // BRAIN_UI_PORT env or 4242
}

export function loadConfig(): BrainConfig {
  const home = homedir();

  const brainRoot = process.env["BRAIN_ROOT"] ?? join(home, "second-brain");
  const dbPath = process.env["BRAIN_DB"] ?? join(home, ".kronus", "brain.sqlite");
  const uiPort = Number(process.env["BRAIN_UI_PORT"] ?? 4242);

  if (!existsSync(brainRoot)) {
    console.warn(
      `[brain] WARNING: brainRoot does not exist: ${brainRoot}\n` +
      `  Set BRAIN_ROOT env var or create ~/second-brain to suppress this warning.`
    );
  }

  return { brainRoot, dbPath, uiPort };
}
