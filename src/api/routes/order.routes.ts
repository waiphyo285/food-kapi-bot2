import type { Hono } from "hono";
import type { Env } from "#root/server/environment.js";
import * as orderController from "#root/api/controllers/order.controller.js";

export function registerOrderRoutes(app: Hono<Env>) {
  // Order management routes
  app.get("/api/orders", orderController.listOrders);
  app.get("/api/orders/:id", orderController.getOrderById);
  app.get("/api/orders/code/:code", orderController.getOrderByCode);
  app.put("/api/orders/:id", orderController.updateOrder);

  // Shop-specific routes
  app.get("/api/shops/:shopId/orders", orderController.getShopOrders);

  // Statistics
  app.get("/api/orders/stats", orderController.getOrderStats);
}
