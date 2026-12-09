import assert from "node:assert/strict";
import { test } from "node:test";
import { generatePublicCode, isPublicCode, parsePlayerQr, playerQrUrl } from "./player-qr.js";

test("veřejný kód má 16 hex znaků", () => {
  const code = generatePublicCode();
  assert.equal(code.length, 16);
  assert.equal(isPublicCode(code), true);
  assert.equal(isPublicCode("Paquito"), false);
});

test("QR nese kód a přezdívku a nejde otevřít cizí odkaz", () => {
  const url = playerQrUrl("ab".repeat(8), "Paquito");
  assert.deepEqual(parsePlayerQr(url), { code: "ab".repeat(8), nickname: "Paquito" });
  assert.equal(parsePlayerQr("https://ksirovka.martinpolak.cz/app"), null);
  assert.equal(parsePlayerQr("https://example.com/hrac/aaaaaaaaaaaaaaaa?n=Paquito"), null);
  assert.equal(parsePlayerQr("not a url"), null);
});

test("QR bez použitelné přezdívky pořád vrátí kód", () => {
  const parsed = parsePlayerQr("https://ksirovka.martinpolak.cz/hrac/aaaaaaaaaaaaaaaa");
  assert.deepEqual(parsed, { code: "aaaaaaaaaaaaaaaa", nickname: null });
});
