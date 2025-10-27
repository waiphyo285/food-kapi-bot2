import type { IOrder } from "#root/database/models/order.model.js";
import { logger } from "#root/logger.js";

interface WebhookSubscription {
  url: string;
  shopId: number;
  events: string[];
}

// In-memory storage for webhook subscriptions
// In production, this should be stored in database
const webhookSubscriptions: WebhookSubscription[] = [];

export function addWebhookSubscription(subscription: WebhookSubscription) {
  webhookSubscriptions.push(subscription);
  logger.info({ subscription, msg: "Webhook subscription added" });
}

export function removeWebhookSubscription(url: string, shopId: number) {
  const index = webhookSubscriptions.findIndex(
    (sub) => sub.url === url && sub.shopId === shopId
  );
  if (index > -1) {
    webhookSubscriptions.splice(index, 1);
    logger.info({ url, shopId, msg: "Webhook subscription removed" });
  }
}

export function getWebhookSubscriptions(
  shopId: number,
  event: string
): WebhookSubscription[] {
  return webhookSubscriptions.filter(
    (sub) => sub.shopId === shopId && sub.events.includes(event)
  );
}

// Send webhook notification
export async function sendWebhook(url: string, data: any) {
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      logger.error({
        url,
        status: response.status,
        msg: "Webhook delivery failed",
      });
    } else {
      logger.info({ url, msg: "Webhook delivered successfully" });
    }
  } catch (error) {
    logger.error({ err: error, url, msg: "Webhook delivery error" });
  }
}

// Notify all subscribed webhooks - order event
export async function notifyOrderEvent(
  order: IOrder,
  event: "new" | "updated" | "completed" | "canceled"
) {
  const subscriptions = getWebhookSubscriptions(order.shopPlatformId, event);

  const payload = {
    event,
    timestamp: new Date().toISOString(),
    order: {
      ...order,
      id: (order as any)._id,
    },
  };

  // Send to all subscribed webhooks
  const promises = subscriptions.map((sub) => sendWebhook(sub.url, payload));
  await Promise.allSettled(promises);
}
