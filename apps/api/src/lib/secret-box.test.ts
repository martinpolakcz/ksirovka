import { test } from "node:test";
import assert from "node:assert/strict";
import { decryptSecret, encryptSecret, parseEncryptionKey } from "./secret-box.js";

const key = Buffer.from("11".repeat(32), "hex");

test("AES-256-GCM uloží a přečte token", () => {
  const packed = encryptSecret("page-token-secret", key);
  assert.equal(packed.startsWith("v1:"), true);
  assert.equal(packed.includes("page-token-secret"), false);
  assert.equal(decryptSecret(packed, key), "page-token-secret");
});

test("jiný klíč token nepřečte", () => {
  const packed = encryptSecret("page-token-secret", key);
  const other = Buffer.from("22".repeat(32), "hex");
  assert.throws(() => decryptSecret(packed, other));
});

test("klíč bere 64 hex znaků i 32bajtové base64", () => {
  assert.equal(parseEncryptionKey("aa".repeat(32))?.length, 32);
  assert.equal(parseEncryptionKey(Buffer.alloc(32, 7).toString("base64"))?.length, 32);
  assert.equal(parseEncryptionKey("short"), null);
  assert.equal(parseEncryptionKey(""), null);
});
