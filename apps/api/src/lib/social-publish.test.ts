import { test } from "node:test";
import assert from "node:assert/strict";
import { missingPublishSetup, publishShareCard, publishSucceeded } from "./social-publish.js";

const settings = {
  facebookEnabled: true,
  instagramEnabled: true,
  facebookPageId: "111",
  instagramAccountId: "222",
};

test("bez zapnuté sítě nebo tokenu nejde publikovat", () => {
  assert.equal(
    missingPublishSetup({ ...settings, facebookEnabled: false, instagramEnabled: false }, true),
    "Facebook ani Instagram nejsou zapnuté",
  );
  assert.equal(missingPublishSetup(settings, false), "Chybí přístupový token sociálních sítí");
  assert.equal(missingPublishSetup({ ...settings, facebookPageId: null }, true), "Chybí ID facebookové stránky");
});

test("chyba Mety zůstane v errors a karta není odeslaná", async () => {
  const fetchImpl: typeof fetch = async (input) => {
    const url = String(input);
    if (url.includes("/111/photos")) {
      return new Response(JSON.stringify({ id: "fb-1" }), { status: 200 });
    }
    return new Response(JSON.stringify({ error: { message: "Permissions error" } }), { status: 403 });
  };

  const result = await publishShareCard({
    settings,
    accessToken: "token",
    imageUrl: "https://ksirovka.martinpolak.cz/api/v1/scorecard/share-cards/1",
    caption: "test",
    fetchImpl,
  });

  assert.equal(result.facebookPostId, "fb-1");
  assert.equal(result.instagramPostId, null);
  assert.match(result.errors.join(" "), /Instagram: Permissions error/);
  assert.equal(publishSucceeded(settings, result), false);
});

test("už odeslanou síť znovu nevolá", async () => {
  let calls = 0;
  const fetchImpl: typeof fetch = async () => {
    calls += 1;
    return new Response(JSON.stringify({ id: "ig-9" }), { status: 200 });
  };

  const result = await publishShareCard({
    settings: { ...settings, facebookEnabled: false },
    accessToken: "token",
    imageUrl: "https://example.test/card.jpg",
    caption: "test",
    instagramPostId: "ig-old",
    fetchImpl,
  });

  assert.equal(calls, 0);
  assert.equal(result.instagramPostId, "ig-old");
  assert.equal(publishSucceeded({ ...settings, facebookEnabled: false }, result), true);
});
