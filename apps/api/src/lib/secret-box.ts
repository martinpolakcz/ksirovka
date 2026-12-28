import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { config } from "../config.js";

const PREFIX = "v1";
const IV_BYTES = 12;
const TAG_BYTES = 16;
const KEY_BYTES = 32;

export function parseEncryptionKey(raw: string | undefined | null): Buffer | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^[0-9a-fA-F]{64}$/.test(trimmed)) {
    return Buffer.from(trimmed, "hex");
  }
  try {
    const decoded = Buffer.from(trimmed, "base64");
    if (decoded.length === KEY_BYTES) return decoded;
  } catch {
    return null;
  }
  return null;
}

export function socialEncryptionKey(): Buffer | null {
  return parseEncryptionKey(config.SOCIAL_TOKEN_ENCRYPTION_KEY ?? process.env.SOCIAL_TOKEN_ENCRYPTION_KEY);
}

export function encryptSecret(plain: string, key: Buffer): string {
  if (key.length !== KEY_BYTES) {
    throw new Error("Šifrovací klíč musí mít 32 bajtů");
  }
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${PREFIX}:${iv.toString("base64url")}:${tag.toString("base64url")}:${encrypted.toString("base64url")}`;
}

export function decryptSecret(payload: string, key: Buffer): string {
  if (key.length !== KEY_BYTES) {
    throw new Error("Šifrovací klíč musí mít 32 bajtů");
  }
  const [prefix, ivPart, tagPart, dataPart] = payload.split(":");
  if (prefix !== PREFIX || !ivPart || !tagPart || !dataPart) {
    throw new Error("Neplatný šifrovaný token");
  }
  const iv = Buffer.from(ivPart, "base64url");
  const tag = Buffer.from(tagPart, "base64url");
  const data = Buffer.from(dataPart, "base64url");
  if (iv.length !== IV_BYTES || tag.length !== TAG_BYTES || data.length === 0) {
    throw new Error("Neplatný šifrovaný token");
  }
  const decipher = createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
}
