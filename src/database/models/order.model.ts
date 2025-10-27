import { model, Schema } from "mongoose";

export interface IOrderItem {
  name: string;
  description?: string;
  imageUrl?: string;
  price: number;
  quantity: number;
}

export interface IOrder {
  code: string;
  shopName: string;
  shopPlatformId: number;
  customerName: string;
  customerPlatformId: number;
  customerPhone: string;
  customerAddr: string;
  items: IOrderItem[];
  totalAmount: number;
  platform: "telegram" | "messenger";
  latitude?: number;
  longitude?: number;
  googleMap?: string;
  status:
    | "Pending"
    | "Awaiting Confirmation"
    | "Confirmed"
    | "Accepted"
    | "Completed"
    | "Canceled"
    | "Archived";
  orderedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const orderItemSchema = new Schema<IOrderItem>(
  {
    name: {
      type: String,
      required: true,
    },
    description: {
      type: String,
      default: null,
    },
    imageUrl: {
      type: String,
      default: null,
    },
    price: {
      type: Number,
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
    },
  },
  { _id: false }
);

const orderSchema = new Schema<IOrder>(
  {
    code: {
      type: String,
      required: true,
      unique: true,
    },
    shopName: {
      type: String,
      required: true,
    },
    shopPlatformId: {
      type: Number,
      required: true,
    },
    customerName: {
      type: String,
      required: true,
    },
    customerPlatformId: {
      type: Number,
      required: true,
    },
    customerPhone: {
      type: String,
      required: true,
    },
    customerAddr: {
      type: String,
      required: true,
    },
    items: [orderItemSchema],
    totalAmount: {
      type: Number,
      required: true,
    },
    platform: {
      type: String,
      enum: ["telegram", "messenger"],
      default: "telegram",
    },
    latitude: {
      type: Number,
    },
    longitude: {
      type: Number,
    },
    googleMap: {
      type: String,
    },
    status: {
      type: String,
      enum: [
        "Pending",
        "Awaiting Confirmation",
        "Confirmed",
        "Accepted",
        "Completed",
        "Canceled",
        "Archived",
      ],
      default: "Pending",
    },
    orderedAt: {
      type: Date,
      default: () => new Date(),
    },
  },
  {
    timestamps: { createdAt: "createdAt", updatedAt: "updatedAt" },
  }
);

export const Order = model<IOrder>("Order", orderSchema);
