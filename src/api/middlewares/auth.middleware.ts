import { createHash } from "node:crypto";
import process from "node:process";
import type { Context, Next } from "hono";
import * as response from "#root/api/utils/response.js";
import { verifyToken } from "#root/api/services/auth.service.js";

const HASH_KEY = process.env.HASH_KEY as string;

// Auth middleware to protect routes
export async function authMiddleware(c: Context, next: Next) {
  const authHeader = c.req.header("Authorization");
  const secureHash = c.req.header("Securehash");

  if (!authHeader || !secureHash)
    return response.unauthorized(c, "Missing authentication headers");

  const parts = authHeader.split(" ");

  if (parts.length !== 2 || parts[0] !== "Bearer")
    return response.unauthorized(c, "Invalid authorization header format");

  const token = parts[1];
  const tokenHashed = createHash("md5")
    .update(`${token}${HASH_KEY}`)
    .digest("hex");

  if (tokenHashed !== secureHash)
    return response.unauthorized(c, "Invalid security hash");

  const decoded = verifyToken(token);

  if (!decoded) return response.unauthorized(c, "Invalid or expired token");

  // Attach user info to context
  c.set("user", decoded);

  await next();
}

// Optional auth middleware (doesn't fail if no auth provided)
export async function optionalAuthMiddleware(c: Context, next: Next) {
  const authHeader = c.req.header("Authorization");

  if (authHeader) {
    const parts = authHeader.split(" ");
    if (parts.length === 2 && parts[0] === "Bearer") {
      const token = parts[1];
      const decoded = verifyToken(token);
      if (decoded) c.set("user", decoded);
    }
  }

  await next();
}
