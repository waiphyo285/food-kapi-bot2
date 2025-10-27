import type { Config } from "#root/config.js";
import type { Logger } from "#root/logger.js";
import type { Category, Product, Shop } from "#root/types/shop.js";
import type { AutoChatActionFlavor } from "@grammyjs/auto-chat-action";
import type { HydrateFlavor } from "@grammyjs/hydrate";
import type { I18nFlavor } from "@grammyjs/i18n";
import type { ParseModeFlavor } from "@grammyjs/parse-mode";
import type { Context as DefaultContext, SessionFlavor } from "grammy";

export interface CartItem extends Product {
  quantity: number;
}

export interface SessionData {
  state?:
    | "SELECT_SHOP"
    | "SELECT_CATEGORY"
    | "SELECT_PRODUCT"
    | "ADD_TO_CART"
    | "CHECKOUT";
  selectedShop?: Shop;
  selectedCategory?: Category;
  selectedProduct?: Product;
  cart: CartItem[];
  phoneRequired?: boolean;
  addressRequired?: boolean;
}

interface ExtendedContextFlavor {
  logger: Logger;
  config: Config;
}

export type Context = ParseModeFlavor<
  HydrateFlavor<
    DefaultContext &
      ExtendedContextFlavor &
      SessionFlavor<SessionData> &
      I18nFlavor &
      AutoChatActionFlavor
  >
>;
