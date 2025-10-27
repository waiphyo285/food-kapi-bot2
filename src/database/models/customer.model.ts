import { model, Schema } from "mongoose";

export interface ICustomer {
  platformId: number;
  fullname: string;
  username: string;
  phone?: string;
  address?: string;
  platform: "telegram" | "messenger";
  isVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const customerSchema = new Schema<ICustomer>(
  {
    platformId: {
      type: Number,
      required: true,
      unique: true,
    },
    fullname: {
      type: String,
      required: true,
    },
    username: {
      type: String,
      required: true,
    },
    phone: {
      type: String,
      required: false,
    },
    address: {
      type: String,
      required: false,
    },
    platform: {
      type: String,
      enum: ["telegram", "messenger"],
      default: "telegram",
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: { createdAt: "createdAt", updatedAt: "updatedAt" },
  }
);

export const Customer = model<ICustomer>("Customer", customerSchema);
