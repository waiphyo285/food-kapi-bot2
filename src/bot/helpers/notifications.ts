import type { IOrder } from '#root/database/models/order.model.js'
import { Bot } from 'grammy'

// This will be set by the main bot instance
let botInstance: Bot | null = null

export function setBotInstance(bot: Bot) {
    botInstance = bot
}

// Send order update notification to customer
export async function sendOrderUpdate(order: IOrder) {
    if (!botInstance)
        return

    try {
        const statusMessages: Record<string, string> = {
            'Pending': '⏰ စောင့်ဆိုင်းနေပါပြီ',
            'Awaiting Confirmation': '⏰ အတည်ပြုရန်',
            'Confirmed': '✅ အတည်ပြုပြီးပါပြီ',
            'Accepted': '✅ လက်ခံရရှိပါပြီ',
            'Completed': '✅ ပို့ဆောင်ပြီးပါပြီ',
            'Canceled': '❌ အမှာစာ လက်မခံပါ',
        }

        const orderSummary = order.items
            .map(item => ` 🔸 ${item.name} x${item.quantity} - ${item.price * item.quantity} ฿`)
            .join('\n')

        const message = `🧾 အမှာစာ #${order.code} အတွက် ${order.shopName} မှ ${statusMessages[order.status]} \n\n${orderSummary} \n\n💰 စုစုပေါင်း ${order.totalAmount} ฿`

        await botInstance.api.sendMessage(order.customerPlatformId, message)
    }
    catch (error) {
        console.error('Failed to send order update notification:', error)
    }
}

// Send new order notification to shop owner
export async function sendOrderNotification(order: IOrder) {
    if (!botInstance)
        return

    try {
        const orderSummary = order.items
            .map(item => ` 🔸 ${item.name} x${item.quantity} - ${item.price * item.quantity} ฿`)
            .join('\n')

        const message = `📣 ${order.customerName} ထံမှ အမှာစာ #${order.code} လက်ခံရရှိပါတယ်။ \n\n${orderSummary} \n\n💰 စုစုပေါင်း - ${order.totalAmount} ฿\n\n📞 ${order.customerPhone}\n🏠 ${order.customerAddr}`

        await botInstance.api.sendMessage(order.shopPlatformId, message)
    }
    catch (error) {
        console.error('Failed to send order notification:', error)
    }
}
