import type { Bot } from "#root/bot/index.js";
import type { Config } from "#root/config.js";
import type { Logger } from "#root/logger.js";
import type { Env } from "#root/server/environment.js";
import { setBotInstance } from "#root/bot/helpers/notifications.js";
import { setLogger } from "#root/server/middlewares/logger.js";
import { requestId } from "#root/server/middlewares/request-id.js";
import { requestLogger } from "#root/server/middlewares/request-logger.js";
import { serve } from "@hono/node-server";
import { webhookCallback } from "grammy";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { HTTPException } from "hono/http-exception";
import { getPath } from "hono/utils/url";

interface Dependencies {
  bot: Bot;
  config: Config;
  logger: Logger;
}

export async function createServer(dependencies: Dependencies) {
  const { bot, config, logger } = dependencies;

  const server = new Hono<Env>();

  // Set bot instance for notifications
  setBotInstance(bot as any);

  // Middleware
  server.use("*", cors());
  server.use(requestId());
  server.use(setLogger(logger));
  if (config.isDebug) server.use(requestLogger());

  server.onError(async (error, c) => {
    if (error instanceof HTTPException) {
      if (error.status < 500) c.var.logger.info(error);
      else c.var.logger.error(error);

      return error.getResponse();
    }

    // unexpected error
    c.var.logger.error({
      err: error,
      method: c.req.raw.method,
      path: getPath(c.req.raw),
    });
    return c.json(
      {
        error: "Oops! Something went wrong.",
      },
      500
    );
  });

  // Health check
  server.get("/", (c) =>
    c.json({ status: true, service: "Food Kapi Bot 2 API", version: "1.0.0" })
  );

  // API info
  server.get("/api", (c) =>
    c.json({
      name: "Food Kapi Bot 2 API",
      version: "1.0.0",
      endpoints: {
        auth: "/api/auth",
        orders: "/api/orders",
        webhooks: "/api/webhooks",
      },
    })
  );

  // Register API routes
  const { registerAuthRoutes } = await import(
    "#root/api/routes/auth.routes.js"
  );
  const { registerOrderRoutes } = await import(
    "#root/api/routes/order.routes.js"
  );
  const { registerWebhookRoutes } = await import(
    "#root/api/routes/webhook.routes.js"
  );

  registerAuthRoutes(server);
  registerOrderRoutes(server);
  registerWebhookRoutes(server);

  // Telegram webhook (if in webhook mode)
  if (config.isWebhookMode) {
    server.post(
      "/webhook",
      webhookCallback(bot, "hono", {
        secretToken: config.botWebhookSecret,
      })
    );
  }

  return server;
}

export type Server = Awaited<ReturnType<typeof createServer>>;

export function createServerManager(
  server: Server,
  options: { host: string; port: number }
) {
  let handle: undefined | ReturnType<typeof serve>;
  return {
    start() {
      return new Promise<{ url: string }>((resolve) => {
        handle = serve(
          {
            fetch: server.fetch,
            hostname: options.host,
            port: options.port,
          },
          (info) =>
            resolve({
              url:
                info.family === "IPv6"
                  ? `http://[${info.address}]:${info.port}`
                  : `http://${info.address}:${info.port}`,
            })
        );
      });
    },
    stop() {
      return new Promise<void>((resolve) => {
        if (handle) handle.close(() => resolve());
        else resolve();
      });
    },
  };
}
