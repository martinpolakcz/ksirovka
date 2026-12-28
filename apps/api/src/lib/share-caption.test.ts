import { test } from "node:test";
import assert from "node:assert/strict";
import { buildClubShareCaption, shouldPublishShareCard } from "./share-caption.js";

test("popisek nese hru, vítěze, skóre a pozvánku", () => {
  const caption = buildClubShareCaption({
    gameType: "fotbalgolf",
    winnerName: "Martin",
    winnerTotal: 42,
    completedAt: new Date("2026-10-18T10:00:00.000Z"),
  });
  assert.match(caption, /Fotbalgolf/);
  assert.match(caption, /Martin/);
  assert.match(caption, /42 úderů/);
  assert.match(caption, /Přijď na Kšírovku/);
});

test("bez fotky ze hry se karta nepublikuje", () => {
  assert.equal(shouldPublishShareCard(false), false);
  assert.equal(shouldPublishShareCard(true), true);
  assert.equal(shouldPublishShareCard(undefined), true);
});
