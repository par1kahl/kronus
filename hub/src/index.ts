import { Hono } from "hono";
import { secureHeaders } from "hono/secure-headers";
import { bodyLimit } from "hono/body-limit";
import { getConfig } from "./lib/config.js";
import { createLogger } from "./lib/logger.js";
import { initializeKeys } from "./auth/jwt.js";
import { jwksApp } from "./auth/jwks.js";
import { authRoutes } from "./routes/auth.js";
import { instanceRoutes } from "./routes/instances.js";
import { errorHandler } from "./lib/errors.js";

const config = getConfig();
const logger = createLogger("hub");

const app = new Hono();

app.use("*", secureHeaders());
app.use("/auth/*", bodyLimit({ maxSize: 64 * 1024 }));
app.use("/instances/*", bodyLimit({ maxSize: 16 * 1024 }));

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

app.route("/", jwksApp);
app.route("/auth", authRoutes);
app.route("/instances", instanceRoutes);

app.onError(errorHandler);

if (import.meta.main) {
  await initializeKeys();

  const server = Bun.serve({
    port: config.PORT,
    fetch: app.fetch,
  });

  logger.info("Kronus Hub started", { port: server.port, env: config.NODE_ENV });
}

export { app };
