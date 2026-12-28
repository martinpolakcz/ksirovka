import { test } from "node:test";
import assert from "node:assert/strict";
import { SHARE_QUEUE_STATUSES } from "./share-queue.js";
import { serializeSocialSettings } from "./social-settings.js";

test("fronta zná stavy čeká, chyba, zamítnuto a odesláno", () => {
  assert.deepEqual([...SHARE_QUEUE_STATUSES], ["pending", "failed", "rejected", "sent"]);
});

test("veřejné nastavení nikdy nevrátí token ani šifru", () => {
  const publicSettings = serializeSocialSettings({
    id: 1,
    facebookEnabled: true,
    instagramEnabled: false,
    facebookPageId: "111",
    instagramAccountId: null,
    accessTokenCiphertext: "v1:secret-cipher",
    updatedAt: new Date("2026-10-18T10:00:00.000Z"),
  });
  assert.equal(publicSettings.accessTokenSet, true);
  assert.equal("accessToken" in publicSettings, false);
  assert.equal("accessTokenCiphertext" in publicSettings, false);
  assert.equal(JSON.stringify(publicSettings).includes("secret-cipher"), false);
  assert.equal(JSON.stringify(publicSettings).includes("v1:"), false);
});
