import type { Context } from 'hono'
import * as response from '#root/api/utils/response.js'
import { addWebhookSubscription, getWebhookSubscriptions, removeWebhookSubscription, sendWebhook } from '#root/api/services/webhook.service.js'

// Subscribe to webhook notifications
export async function subscribe(c: Context) {
  try {
    const body = await c.req.json()
    const { url, shopId, events = ['new', 'updated'] } = body

    if (!url || !shopId)
      return response.badRequest(c, 'url and shopId are required')

    addWebhookSubscription({ url, shopId, events })

    return response.success(c, { url, shopId, events }, 'Webhook subscription added')
  }
  catch (error: any) {
    c.var.logger.error({ err: error, endpoint: 'subscribe' })
    return response.serverError(c, error.message)
  }
}

// Unsubscribe from webhook notifications
export async function unsubscribe(c: Context) {
  try {
    const body = await c.req.json()
    const { url, shopId } = body

    if (!url || !shopId)
      return response.badRequest(c, 'url and shopId are required')

    removeWebhookSubscription(url, shopId)

    return response.success(c, null, 'Webhook subscription removed')
  }
  catch (error: any) {
    c.var.logger.error({ err: error, endpoint: 'unsubscribe' })
    return response.serverError(c, error.message)
  }
}

// Get all subscriptions for a shop
export async function getSubscriptions(c: Context) {
  try {
    const { shopId } = c.req.param()
    const subscriptions = getWebhookSubscriptions(Number.parseInt(shopId), 'new')

    return response.success(c, subscriptions)
  }
  catch (error: any) {
    c.var.logger.error({ err: error, endpoint: 'getSubscriptions' })
    return response.serverError(c, error.message)
  }
}

// Test webhook endpoint
export async function testWebhook(c: Context) {
  try {
    const body = await c.req.json()
    const { url } = body

    if (!url)
      return response.badRequest(c, 'url is required')

    const testPayload = {
      event: 'test',
      timestamp: new Date().toISOString(),
      message: 'This is a test webhook notification',
    }

    await sendWebhook(url, testPayload)

    return response.success(c, null, 'Test webhook sent')
  }
  catch (error: any) {
    c.var.logger.error({ err: error, endpoint: 'testWebhook' })
    return response.serverError(c, error.message)
  }
}
