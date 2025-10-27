import type { Context } from 'hono'
import * as response from '#root/api/utils/response.js'
import { sendOrderUpdate } from '#root/bot/helpers/notifications.js'
import { Order } from '#root/database/models/order.model.js'

// List all orders
export async function listOrders(c: Context) {
  try {
    const { status, limit = '10', page = '1', shopId } = c.req.query()

    const filter: any = {}

    // Filter by status
    if (status) {
      const statuses = status.split(',')
      filter.status = { $in: statuses }
    }

    // Filter by shop
    if (shopId)
      filter.shopPlatformId = Number.parseInt(shopId)

    const limitNum = Number.parseInt(limit)
    const pageNum = Number.parseInt(page)
    const skip = (pageNum - 1) * limitNum

    const orders = await Order.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean()

    const total = await Order.countDocuments(filter)

    return response.successWithPagination(c, orders, {
      page: pageNum,
      limit: limitNum,
      total,
      pages: Math.ceil(total / limitNum),
    })
  }
  catch (error: any) {
    c.var.logger.error({ err: error, endpoint: 'listOrders' })
    return response.serverError(c, error.message)
  }
}

// Get order by ID
export async function getOrderById(c: Context) {
  try {
    const { id } = c.req.param()
    const order = await Order.findById(id).lean()

    if (!order)
      return response.notFound(c, 'Order not found')

    return response.success(c, order)
  }
  catch (error: any) {
    c.var.logger.error({ err: error, endpoint: 'getOrderById' })
    return response.serverError(c, error.message)
  }
}

// Get order by code
export async function getOrderByCode(c: Context) {
  try {
    const { code } = c.req.param()
    const order = await Order.findOne({ code }).lean()

    if (!order)
      return response.notFound(c, 'Order not found')

    return response.success(c, order)
  }
  catch (error: any) {
    c.var.logger.error({ err: error, endpoint: 'getOrderByCode' })
    return response.serverError(c, error.message)
  }
}

// Update order status
export async function updateOrder(c: Context) {
  try {
    const { id } = c.req.param()
    const body = await c.req.json()

    const order = await Order.findByIdAndUpdate(
      id,
      { $set: body },
      { new: true, runValidators: true },
    )

    if (!order)
      return response.notFound(c, 'Order not found')

    // Send notification to customer via Telegram
    await sendOrderUpdate(order)

    c.var.logger.info({ orderId: id, status: order.status, msg: 'Order updated' })

    return response.success(c, order, 'Order updated successfully')
  }
  catch (error: any) {
    c.var.logger.error({ err: error, endpoint: 'updateOrder' })
    return response.serverError(c, error.message)
  }
}

// Get orders for a specific shop
export async function getShopOrders(c: Context) {
  try {
    const { shopId } = c.req.param()
    const { status = 'Pending,Awaiting Confirmation,Confirmed,Accepted' } = c.req.query()

    const statuses = status.split(',')

    const orders = await Order.find({
      shopPlatformId: Number.parseInt(shopId),
      status: { $in: statuses },
    })
      .sort({ createdAt: -1 })
      .lean()

    return response.success(c, { orders, count: orders.length })
  }
  catch (error: any) {
    c.var.logger.error({ err: error, endpoint: 'getShopOrders' })
    return response.serverError(c, error.message)
  }
}

// Get order statistics
export async function getOrderStats(c: Context) {
  try {
    const { shopId } = c.req.query()

    const filter: any = {}
    if (shopId)
      filter.shopPlatformId = Number.parseInt(shopId)

    const stats = await Order.aggregate([
      { $match: filter },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          totalAmount: { $sum: '$totalAmount' },
        },
      },
    ])

    const total = await Order.countDocuments(filter)
    const totalRevenue = await Order.aggregate([
      { $match: { ...filter, status: { $in: ['Completed'] } } },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } },
    ])

    return response.success(c, {
      byStatus: stats,
      total,
      totalRevenue: totalRevenue[0]?.total || 0,
    })
  }
  catch (error: any) {
    c.var.logger.error({ err: error, endpoint: 'getOrderStats' })
    return response.serverError(c, error.message)
  }
}
