export const VERSION = "5.3.0-dev";

// These will be implemented in Phase 1-4

export async function connectToHub(): Promise<void> {
  throw new Error("Not yet implemented — coming in Phase 1");
}

export async function disconnectFromHub(): Promise<void> {
  throw new Error("Not yet implemented — coming in Phase 1");
}

export async function getStatus(): Promise<Record<string, unknown>> {
  return {
    connected: false,
    version: VERSION,
    message: "Connect SDK initialized but not connected",
  };
}
