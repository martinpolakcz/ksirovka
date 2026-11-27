import { test } from "node:test";
import assert from "node:assert/strict";
import {
  absolutizeCourseImages,
  holeImagePublicPath,
  isOfficialRound,
  lastRemovableHole,
  nextHoleNumber,
  publicOrigin,
  vsCoursePar,
} from "./course.js";

test("oficiální kolo má skóre na všech otevřených jamkách", () => {
  assert.equal(
    isOfficialRound({
      finishedEarly: false,
      openHoles: [1, 2, 3],
      playerIds: [10, 11],
      scored: [
        { playerId: 10, hole: 1 },
        { playerId: 10, hole: 2 },
        { playerId: 10, hole: 3 },
        { playerId: 11, hole: 1 },
        { playerId: 11, hole: 2 },
        { playerId: 11, hole: 3 },
      ],
    }),
    true,
  );
});

test("staré 18jamkové kolo není oficiální při 20 otevřených", () => {
  const openHoles = Array.from({ length: 20 }, (_, i) => i + 1);
  const scored = Array.from({ length: 18 }, (_, i) => ({ playerId: 1, hole: i + 1 }));
  assert.equal(
    isOfficialRound({
      finishedEarly: false,
      openHoles,
      playerIds: [1],
      scored,
    }),
    false,
  );
});

test("předčasné kolo není oficiální", () => {
  assert.equal(
    isOfficialRound({
      finishedEarly: true,
      openHoles: [1, 2],
      playerIds: [1],
      scored: [
        { playerId: 1, hole: 1 },
        { playerId: 1, hole: 2 },
      ],
    }),
    false,
  );
});

test("veřejná cesta plánku je na webu pod /uploads", () => {
  assert.equal(holeImagePublicPath("fotbalgolf", 1), "/uploads/holes/fotbalgolf/1");
  assert.equal(
    holeImagePublicPath("fotbalgolf", 1, new Date(1_700_000_000_000)),
    "/uploads/holes/fotbalgolf/1?v=1700000000000",
  );
});

test("relativní plánek se pro appku rozšíří na absolutní URL", () => {
  const games = absolutizeCourseImages(
    {
      fotbalgolf: [
        { hole: 1, par: 2, closed: false, imageUrl: "/uploads/holes/fotbalgolf/1", tip: null },
      ],
      minigolf: [],
      adventure: [{ hole: 2, par: 2, closed: false, imageUrl: "https://ksirovka.cz/a.png", tip: "x" }],
    },
    "https://ksirovka.martinpolak.cz",
  );
  assert.equal(games.fotbalgolf[0]?.imageUrl, "https://ksirovka.martinpolak.cz/uploads/holes/fotbalgolf/1");
  assert.equal(games.adventure[0]?.imageUrl, "https://ksirovka.cz/a.png");
});

test("další jamka je o jedna výš, strop je 36", () => {
  assert.equal(nextHoleNumber([{ hole: 1 }, { hole: 20 }]), 21);
  assert.equal(nextHoleNumber(Array.from({ length: 36 }, (_, i) => ({ hole: i + 1 }))), null);
});

test("poslední jamka se dá ubrat, jedna musí zůstat", () => {
  assert.equal(lastRemovableHole([{ hole: 1 }, { hole: 18 }]), 18);
  assert.equal(lastRemovableHole([{ hole: 4 }]), null);
});

test("vs par bere par jednotlivých jamek, ne násobek dvou", () => {
  const holes = [
    { hole: 1, par: 3, closed: false, imageUrl: null, tip: null },
    { hole: 2, par: 2, closed: false, imageUrl: null, tip: null },
    { hole: 3, par: 4, closed: false, imageUrl: null, tip: null },
  ];
  assert.equal(vsCoursePar(4, [1, 2], holes), -1);
  assert.equal(vsCoursePar(8, [1, 2], holes), 3);
  assert.equal(vsCoursePar(9, [1, 2, 3], holes), 0);
  assert.equal(vsCoursePar(10, [], holes), null);
});

test("publicOrigin bere Host včetně portu", () => {
  assert.equal(
    publicOrigin({ protocol: "http", hostname: "127.0.0.1", headers: { host: "127.0.0.1:3801" } }),
    "http://127.0.0.1:3801",
  );
  assert.equal(
    publicOrigin({ protocol: "https", hostname: "ksirovka.martinpolak.cz", headers: { host: "ksirovka.martinpolak.cz" } }),
    "https://ksirovka.martinpolak.cz",
  );
});
