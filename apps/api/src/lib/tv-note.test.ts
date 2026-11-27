import { test } from "node:test";
import assert from "node:assert/strict";
import { defaultCourseGames } from "./course.js";
import { closedHolesNote, venueNoteText } from "./tv-note.js";

test("jedna zavřená jamka je věta", () => {
  const games = defaultCourseGames();
  games.fotbalgolf[11] = { ...games.fotbalgolf[11]!, closed: true };
  assert.equal(closedHolesNote(games), "Jamka 12, Fotbalgolf, je zavřená");
});

test("víc zavřených jamek je jeden řádek", () => {
  const games = defaultCourseGames();
  games.fotbalgolf[0] = { ...games.fotbalgolf[0]!, closed: true };
  games.minigolf[2] = { ...games.minigolf[2]!, closed: true };
  assert.equal(closedHolesNote(games), "Zavřené jamky: Fotbalgolf 1 · Minigolf 3");
});

test("zavřená jamka má přednost před novinkou", () => {
  assert.equal(
    venueNoteText({
      closed: "Jamka 12, Fotbalgolf, je zavřená",
      notice: { title: "Narozeniny", message: "Lenka má dnes svátek" },
    }),
    "Jamka 12, Fotbalgolf, je zavřená",
  );
});

test("bez zavřené jamky se ukáže věta z adminu", () => {
  assert.equal(
    venueNoteText({
      closed: null,
      notice: { title: "Narozeniny", message: "Lenka má dnes svátek" },
    }),
    "Narozeniny. Lenka má dnes svátek",
  );
});
