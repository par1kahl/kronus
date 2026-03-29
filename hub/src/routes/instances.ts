import { Hono } from "hono";
import { eq, and } from "drizzle-orm";
import type { JWTPayload } from "jose";
import { db } from "../db/index.js";
import { instances } from "../db/schema.js";
import { signAccessToken } from "../auth/jwt.js";
import { requireAuth, type AuthVariables } from "../middleware/auth.js";
import { BadRequestError, NotFoundError } from "../lib/errors.js";

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------

interface RegisterBody {
  public_key: string;
  machine_fingerprint?: string;
  kronus_version?: string;
  os?: string;
}

function validateRegisterBody(body: unknown): RegisterBody {
  if (!body || typeof body !== "object") {
    throw new BadRequestError("Request body is required");
  }

  const raw = body as Record<string, unknown>;

  if (typeof raw["public_key"] !== "string" || raw["public_key"].trim() === "") {
    throw new BadRequestError("public_key is required and must be a non-empty string");
  }

  const result: RegisterBody = {
    public_key: raw["public_key"].trim(),
  };

  if (raw["machine_fingerprint"] !== undefined) {
    if (typeof raw["machine_fingerprint"] !== "string") {
      throw new BadRequestError("machine_fingerprint must be a string");
    }
    result.machine_fingerprint = raw["machine_fingerprint"];
  }

  if (raw["kronus_version"] !== undefined) {
    if (typeof raw["kronus_version"] !== "string") {
      throw new BadRequestError("kronus_version must be a string");
    }
    result.kronus_version = raw["kronus_version"];
  }

  if (raw["os"] !== undefined) {
    if (typeof raw["os"] !== "string") {
      throw new BadRequestError("os must be a string");
    }
    result.os = raw["os"];
  }

  return result;
}

interface HeartbeatBody {
  installed_apps?: string[];
  kronus_version?: string;
}

function validateHeartbeatBody(body: unknown): HeartbeatBody {
  if (!body || typeof body !== "object") {
    return {};
  }

  const raw = body as Record<string, unknown>;
  const result: HeartbeatBody = {};

  if (raw["kronus_version"] !== undefined) {
    if (typeof raw["kronus_version"] !== "string") {
      throw new BadRequestError("kronus_version must be a string");
    }
    result.kronus_version = raw["kronus_version"];
  }

  if (raw["installed_apps"] !== undefined) {
    if (
      !Array.isArray(raw["installed_apps"]) ||
      !raw["installed_apps"].every((a) => typeof a === "string")
    ) {
      throw new BadRequestError("installed_apps must be an array of strings");
    }
    result.installed_apps = raw["installed_apps"] as string[];
  }

  return result;
}

// ---------------------------------------------------------------------------
// Route sub-app
// ---------------------------------------------------------------------------

const instanceRoutes = new Hono<{ Variables: AuthVariables }>();

instanceRoutes.use("*", requireAuth);

// ---------------------------------------------------------------------------
// POST /instances/register
// ---------------------------------------------------------------------------

instanceRoutes.post("/register", async (c) => {
  const body = await c.req.json<unknown>();
  const { public_key, machine_fingerprint, kronus_version, os } =
    validateRegisterBody(body);

  const jwtUser = c.get("user") as JWTPayload;
  const userId = jwtUser.sub;

  if (!userId) {
    throw new BadRequestError("Token is missing sub claim");
  }

  const inserted = await db
    .insert(instances)
    .values({
      user_id: userId,
      public_key,
      machine_fingerprint,
      kronus_version,
      os,
    })
    .returning({
      id: instances.id,
      user_id: instances.user_id,
      status: instances.status,
      created_at: instances.created_at,
    });

  const instance = inserted[0];
  if (!instance) {
    throw new Error("Instance insert returned no rows");
  }

  // Sign a new access token that carries the instance_id alongside the user's
  // existing plan and capabilities from the current JWT.
  const access_token = await signAccessToken({
    sub: userId,
    instance_id: instance.id,
    plan: (jwtUser["plan"] as string) ?? "free",
    capabilities: (jwtUser["capabilities"] as string[]) ?? ["apps:install"],
    app_access: (jwtUser["app_access"] as string[]) ?? [],
    scopes: (jwtUser["scopes"] as string[]) ?? ["read"],
  });

  return c.json({ instance, access_token }, 201);
});

// ---------------------------------------------------------------------------
// POST /instances/heartbeat
// ---------------------------------------------------------------------------

instanceRoutes.post("/heartbeat", async (c) => {
  const body = await c.req.json<unknown>();
  const { kronus_version } = validateHeartbeatBody(body);

  const jwtUser = c.get("user") as JWTPayload;
  const instanceId = jwtUser["instance_id"] as string | undefined;

  if (!instanceId) {
    throw new BadRequestError(
      "No instance_id in token — use instance-scoped token"
    );
  }

  const updateValues: { last_heartbeat: Date; kronus_version?: string } = {
    last_heartbeat: new Date(),
  };

  if (kronus_version !== undefined) {
    updateValues.kronus_version = kronus_version;
  }

  await db
    .update(instances)
    .set(updateValues)
    .where(eq(instances.id, instanceId));

  return c.json(
    { status: "ok", timestamp: new Date().toISOString() },
    200
  );
});

// ---------------------------------------------------------------------------
// DELETE /instances/:id
// ---------------------------------------------------------------------------

instanceRoutes.delete("/:id", async (c) => {
  const instanceId = c.req.param("id");

  const jwtUser = c.get("user") as JWTPayload;
  const userId = jwtUser.sub;

  if (!userId) {
    throw new BadRequestError("Token is missing sub claim");
  }

  // Use and() so the WHERE clause verifies both id AND ownership in one query.
  // This avoids a separate SELECT that would reveal whether the instance exists.
  const deleted = await db
    .delete(instances)
    .where(and(eq(instances.id, instanceId), eq(instances.user_id, userId)))
    .returning({ id: instances.id });

  if (deleted.length === 0) {
    throw new NotFoundError("Instance not found");
  }

  return new Response(null, { status: 204 });
});

export { instanceRoutes };
