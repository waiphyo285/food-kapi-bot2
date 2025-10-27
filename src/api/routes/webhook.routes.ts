import type { Hono } from "hono";
import type { Env } from "#root/server/environment.js";
import * as webhookController from "#root/api/controllers/webhook.controller.js";

export function registerWebhookRoutes(app: Hono<Env>) {
  // Webhook subscription management
  app.post("/api/webhooks/subscribe", webhookController.subscribe);
  app.post("/api/webhooks/unsubscribe", webhookController.unsubscribe);
  app.get(
    "/api/webhooks/subscriptions/:shopId",
    webhookController.getSubscriptions
  );

  // Test webhook
  app.post("/api/webhooks/test", webhookController.testWebhook);
}
