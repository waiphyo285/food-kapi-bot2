import process from "node:process";
import { logger } from "#root/logger.js";
import mongoose from "mongoose";

const {
  MONGO_HOST = "localhost",
  MONGO_PORT = "27017",
  MONGO_USER = "",
  MONGO_PASS = "",
  DATABASE_NAME = "food_kapi_bot2",
} = process.env;

const mongoUrl =
  MONGO_USER && MONGO_PASS
    ? `mongodb://${MONGO_USER}:${MONGO_PASS}@${MONGO_HOST}:${MONGO_PORT}/${DATABASE_NAME}`
    : `mongodb://${MONGO_HOST}:${MONGO_PORT}/${DATABASE_NAME}`;

export async function connectDatabase() {
  try {
    await mongoose.connect(mongoUrl);
    logger.info({ msg: "Database connected", database: DATABASE_NAME });
  } catch (error) {
    logger.error({ msg: "Database connection failed", error });
    throw error;
  }
}

export { mongoose };
