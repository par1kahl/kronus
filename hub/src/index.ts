import { Hono } from "hono";
import { getConfig } from "./lib/config.js";
import { createLogger } from "./lib/logger.js";

const config = getConfig();
const logger = createLogger("hub");

const app = new Hono();

app.use("*", async (c, next) => {
  const start = Date.now();
  await next();
  const duration = Date.now() - start;
  logger.info("request", {
    method: c.req.method,
    path: c.req.path,
    status: c.res.status,
    duration_ms: duration,
  });
});

app.get("/health", (c) => {
  return c.json({
    status: "ok",
    version: "5.3.0",
    timestamp: new Date().toISOString(),
  });
});

if (import.meta.main) {
  const server = Bun.serve({
    port: config.PORT,
    fetch: app.fetch,
  });

  logger.info("Kronus Hub started", { port: server.port, env: config.NODE_ENV });
}

export { app };
