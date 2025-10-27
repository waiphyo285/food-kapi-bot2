import type { Context } from "#root/bot/context.js";
import { logHandle } from "#root/bot/helpers/logging.js";
import { shops } from "#root/data/shops.js";
import { Customer } from "#root/database/models/customer.model.js";
import { Order } from "#root/database/models/order.model.js";
import { Composer } from "grammy";

const composer = new Composer<Context>();
const feature = composer.chatType("private");

// Helper to generate order code
function generateOrderCode(prefix = "F"): string {
  const timestamp = Date.now().toString().slice(-4);
  const randomNum = Math.floor(Math.random() * 100);
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const randomChr = alphabet[Math.floor(Math.random() * alphabet.length)];
  return `${prefix}${timestamp}${randomNum}${randomChr}`;
}

// Helper to check if customer is registered
async function ensureCustomerRegistered(ctx: Context): Promise<boolean> {
  const platformId = ctx.from?.id;
  if (!platformId) return false;

  let customer = await Customer.findOne({ platformId });

  if (!customer) {
    customer = await Customer.create({
      platformId,
      username: ctx.from.username || "user",
      fullname: ctx.from.first_name || "User",
      platform: "telegram",
      isVerified: false,
    });
    await ctx.reply("Welcome! Order food and enjoy it right now.");
  }

  if (!customer.isVerified || !customer.phone || !customer.address) {
    if (!customer.phone) {
      ctx.session.phoneRequired = true;
      await ctx.reply("📞 Please enter your phone number. (eg. 0917368500)");
      return false;
    }
    if (!customer.address) {
      ctx.session.addressRequired = true;
      await ctx.reply(
        "🏠 Please enter your full address. (eg. AC9, Soi 50, Bang Kapi)"
      );
      return false;
    }
  }

  return true;
}

// Start command - show shop menu
feature.command("start", logHandle("command-start"), async (ctx) => {
  if (!(await ensureCustomerRegistered(ctx))) return;

  ctx.session.state = "SELECT_SHOP";
  const shopList = shops
    .map((shop, index) => `${index + 1}. ${shop.name}`)
    .join("\n");
  const message = `Welcome from Food Kapi! Please select a shop to place an order. (eg. 1)\n\n${shopList}`;

  return ctx.reply(message);
});

// My cart command
feature.command("my_cart", logHandle("command-my-cart"), async (ctx) => {
  const { cart } = ctx.session;
  if (!cart || cart.length === 0)
    return ctx.reply("🗑️ There are no items added to the cart yet.");

  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const orderSummary = cart
    .map(
      (item) =>
        ` 🔸 ${item.name} x${item.quantity} - ${item.price * item.quantity} ฿`
    )
    .join("\n");
  const message = `Summary \n\n${orderSummary} \n\n💰 Total ${total} ฿`;

  return ctx.reply(message, {
    reply_markup: {
      inline_keyboard: [
        [
          { text: "Continue Shopping", callback_data: "continue" },
          { text: "Cancel Order", callback_data: "empty_cart" },
        ],
        [{ text: "Checkout", callback_data: "checkout" }],
      ],
    },
  });
});

// My orders command
feature.command("my_order", logHandle("command-my-order"), async (ctx) => {
  const platformId = ctx.from?.id;
  if (!platformId) return;

  const orders = await Order.find({
    customerPlatformId: platformId,
    status: {
      $in: ["Pending", "Awaiting Confirmation", "Confirmed", "Accepted"],
    },
  }).sort({ createdAt: -1 });

  if (orders.length === 0)
    return ctx.reply("🧾 You have no pending orders. Order now and enjoy.");

  for (const order of orders) {
    const orderSummary = order.items
      .map(
        (item) =>
          ` 🔸 ${item.name} x${item.quantity} - ${item.price * item.quantity} ฿`
      )
      .join("\n");
    const message = `🧾 Order #${order.code} from ${order.shopName} is ${order.status} \n\n${orderSummary} \n\n💰 Total ${order.totalAmount} ฿`;
    await ctx.reply(message);
  }
});

// My info command
feature.command("my_info", logHandle("command-my-info"), async (ctx) => {
  const platformId = ctx.from?.id;
  if (!platformId) return;

  const customer = await Customer.findOne({ platformId });

  if (!customer)
    return ctx.reply(
      "👤 Do you want to be a customer? Please create an account."
    );

  const message = `👤 About Me \n\n🔹 Name - ${customer.fullname
    } \n🔹 Phone - ${customer.phone || "N/A"} \n🔹 Address - ${customer.address || "N/A"
    }\n\n⚠️ Note - You can edit your information.`;

  return ctx.reply(message, {
    reply_markup: {
      inline_keyboard: [
        [
          { text: "Edit", callback_data: "edit_info" },
          { text: "Order Now", callback_data: "restart" },
        ],
      ],
    },
  });
});

// Handle text messages for ordering flow
feature.on("message:text", logHandle("message-text"), async (ctx) => {
  const text = ctx.message.text;
  const platformId = ctx.from?.id;
  if (!platformId) return;

  // Handle registration
  if (ctx.session.phoneRequired) {
    await Customer.findOneAndUpdate({ platformId }, { phone: text });
    ctx.session.phoneRequired = false;
    ctx.session.addressRequired = true;
    return ctx.reply(
      "🏠 Please enter your full address. (eg. AC9, Soi 50, Bang Kapi)"
    );
  }

  if (ctx.session.addressRequired) {
    await Customer.findOneAndUpdate(
      { platformId },
      { address: text, isVerified: true }
    );
    ctx.session.addressRequired = false;
    return ctx.reply("User information has been saved.", {
      reply_markup: {
        inline_keyboard: [[{ text: "Order Now", callback_data: "restart" }]],
      },
    });
  }

  // Handle ordering flow
  const { state, selectedShop, selectedCategory, selectedProduct } =
    ctx.session;

  switch (state) {
    case "SELECT_SHOP": {
      const shopIndex = Number.parseInt(text) - 1;
      if (shopIndex >= 0 && shopIndex < shops.length) {
        const shop = shops[shopIndex];
        ctx.session.selectedShop = shop;
        ctx.session.state = "SELECT_CATEGORY";
        const categories = shop.categories
          .map((cat, idx) => `${idx + 1}. ${cat.name}`)
          .join("\n");
        return ctx.reply(
          `Welcome from ${shop.name}! Please select a category. (eg. 1)\n\n${categories}`
        );
      }
      return ctx.reply("Please select the displayed shop number. (eg. 1)");
    }

    case "SELECT_CATEGORY": {
      if (!selectedShop) return;

      const categoryIndex = Number.parseInt(text) - 1;
      if (
        categoryIndex >= 0 &&
        categoryIndex < selectedShop.categories.length
      ) {
        const category = selectedShop.categories[categoryIndex];
        ctx.session.selectedCategory = category;
        ctx.session.state = "SELECT_PRODUCT";
        const products = category.items
          .map(
            (item, idx) =>
              `${idx + 1}. ${item.name} - ${item.price} ฿${item.description ? `\n    - ${item.description}` : ""
              }`
          )
          .join("\n");
        return ctx.reply(
          `${category.name} is selected. Please select an item. (eg. 1)\n\n${products}`
        );
      }
      return ctx.reply("Please select the displayed category number. (eg. 1)");
    }

    case "SELECT_PRODUCT": {
      if (!selectedCategory) return;

      const productIndex = Number.parseInt(text) - 1;
      if (productIndex >= 0 && productIndex < selectedCategory.items.length) {
        const product = selectedCategory.items[productIndex];
        ctx.session.selectedProduct = product;
        ctx.session.state = "ADD_TO_CART";
        await ctx.replyWithPhoto(product.imageUrl, {
          caption: `${product.name} (${product.price} ฿)\nDescription: ${product.description || "N/A"
            }\n\nPlease enter the quantity you wish to order. (eg. 1)`,
        });
        return;
      }
      return ctx.reply("Please select the displayed item number. (eg. 1)");
    }

    case "ADD_TO_CART": {
      if (!selectedProduct) return;

      const quantity = Number.parseInt(text);

      if (!Number.isNaN(quantity) && quantity > 0) {
        const existingItem = ctx.session.cart.find(
          (item) => item.name === selectedProduct.name
        );

        if (existingItem) {
          existingItem.quantity += quantity;
        } else {
          ctx.session.cart.push({ ...selectedProduct, quantity });
        }
        await ctx.reply(
          `✅ ${selectedProduct.name} x${quantity} has been added to the cart.`
        );
        return ctx.reply(
          "Do you want to continue shopping or place your order?",
          {
            reply_markup: {
              inline_keyboard: [
                [
                  { text: "Continue Shopping", callback_data: "continue" },
                  { text: "View Cart", callback_data: "view_cart" },
                ],
                [
                  { text: "Cancel Order", callback_data: "empty_cart" },
                  { text: "Checkout", callback_data: "checkout" },
                ],
              ],
            },
          }
        );
      }
      return ctx.reply("Please enter a valid quantity. (eg. 1)");
    }
  }
});

// Handle callback queries
feature.on("callback_query:data", logHandle("callback-query"), async (ctx) => {
  const data = ctx.callbackQuery.data;
  const platformId = ctx.from?.id;
  if (!platformId) return;

  await ctx.answerCallbackQuery();

  switch (data) {
    case "restart": {
      ctx.session.state = "SELECT_SHOP";
      const shopList = shops
        .map((shop, index) => `${index + 1}. ${shop.name}`)
        .join("\n");
      return ctx.reply(
        `Welcome from Food Kapi! Please select a shop to place an order. (eg. 1)\n\n${shopList}`
      );
    }

    case "edit_info": {
      await Customer.findOneAndUpdate(
        { platformId },
        { phone: undefined, address: undefined, isVerified: false }
      );
      ctx.session.phoneRequired = true;
      return ctx.reply("📞 Please enter your phone number. (eg. 0917368500)");
    }

    case "view_cart": {
      const { cart } = ctx.session;
      if (!cart || cart.length === 0)
        return ctx.reply("🗑️ There are no items added to the cart yet.");

      const total = cart.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
      );
      const orderSummary = cart
        .map(
          (item) =>
            ` 🔸 ${item.name} x${item.quantity} - ${item.price * item.quantity
            } ฿`
        )
        .join("\n");
      return ctx.reply(`Summary \n\n${orderSummary} \n\n💰 Total ${total} ฿`);
    }

    case "empty_cart": {
      ctx.session.cart = [];
      ctx.session.state = "SELECT_SHOP";
      return ctx.reply("🗑️ The cart has been cleared.");
    }

    case "continue": {
      const { selectedShop } = ctx.session;
      if (!selectedShop) {
        ctx.session.state = "SELECT_SHOP";
        const shopList = shops
          .map((shop, index) => `${index + 1}. ${shop.name}`)
          .join("\n");
        return ctx.reply(
          `Welcome from Food Kapi! Please select a shop to place an order. (eg. 1)\n\n${shopList}`
        );
      }
      ctx.session.state = "SELECT_CATEGORY";
      const categories = selectedShop.categories
        .map((cat, idx) => `${idx + 1}. ${cat.name}`)
        .join("\n");
      return ctx.reply(
        `Welcome from ${selectedShop.name}! Please select a category. (eg. 1)\n\n${categories}`
      );
    }

    case "checkout": {
      const { cart, selectedShop } = ctx.session;
      if (!cart || cart.length === 0 || !selectedShop)
        return ctx.reply("🗑️ There are no items added to the cart yet.");

      const customer = await Customer.findOne({ platformId });
      if (!customer || !customer.phone || !customer.address)
        return ctx.reply("❌ Please complete your information.");

      const total = cart.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
      );
      const orderCode = generateOrderCode();

      const newOrder = await Order.create({
        code: orderCode,
        shopName: selectedShop.name,
        shopPlatformId: selectedShop.receiverId,
        customerName: customer.fullname,
        customerPlatformId: platformId,
        customerPhone: customer.phone,
        customerAddr: customer.address,
        items: cart.map((item) => ({
          name: item.name,
          description: item.description,
          imageUrl: item.imageUrl,
          price: item.price,
          quantity: item.quantity,
        })),
        totalAmount: total,
        platform: "telegram",
        status: "Pending",
        orderedAt: new Date(),
      });

      const orderSummary = cart
        .map(
          (item) =>
            ` 🔸 ${item.name} x${item.quantity} - ${item.price * item.quantity
            } ฿`
        )
        .join("\n");

      // Notify shop owner via Telegram
      const shopMsg = `📣 Received order #${orderCode} from ${customer.fullname}. \n\n${orderSummary} \n\n💰 Total - ${total} ฿\n\n📞 ${customer.phone}\n🏠 ${customer.address}`;
      await ctx.api
        .sendMessage(selectedShop.receiverId, shopMsg)
        .catch(() => { });

      // Notify customer
      const userMsg = `Order #${orderCode} has been sent to ${selectedShop.name}. Thank you for your order. \n\n${orderSummary} \n\n💰 Total - ${total} ฿\n\n⚠️ Note - Additional delivery charges may apply depending on the distance.`;
      await ctx.reply(userMsg);

      // Trigger webhook notifications for mobile apps
      const { notifyOrderEvent } = await import(
        "#root/api/services/webhook.service.js"
      );
      await notifyOrderEvent(newOrder, "new").catch((err) =>
        console.error("Webhook notification failed:", err)
      );

      // Reset session
      ctx.session.cart = [];
      ctx.session.state = "SELECT_SHOP";
      ctx.session.selectedShop = undefined;
      ctx.session.selectedCategory = undefined;
      ctx.session.selectedProduct = undefined;
    }
  }
});

export { composer as foodOrderFeature };
