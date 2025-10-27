import { createHash } from "node:crypto";
import process from "node:process";
import type { Owner } from "#root/data/owners.js";
import jwt from "jsonwebtoken";

const AUTH_KEY = process.env.AUTH_KEY as string;
const JWT_USER = process.env.JWT_USER as string;
const JWT_PASS = process.env.JWT_PASS as string;

export function authenticateUser(hashKey: string, owner: Owner): string | null {
  const preHash = `${JWT_USER}:${JWT_PASS}`;
  const customHash = createHash("md5").update(preHash).digest("hex");

  if (customHash === hashKey) {
    const token = jwt.sign(
      {
        userId: JWT_USER,
        ownerId: owner.id,
        ownerName: owner.name,
        receiverId: owner.receiverId,
      },
      AUTH_KEY,
      { expiresIn: "24h" }
    );
    return token;
  }

  return null;
}

export function verifyToken(token: string): any {
  try {
    const decoded = jwt.verify(token, AUTH_KEY);
    return decoded;
  } catch (error) {
    return null;
  }
}

export function generateAuthHash(): string {
  const preHash = `${JWT_USER}:${JWT_PASS}`;
  return createHash("md5").update(preHash).digest("hex");
}
