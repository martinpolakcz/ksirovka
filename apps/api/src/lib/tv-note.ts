import type { CourseGames } from "./course.js";
import type { GameType } from "../schemas/scorecard.js";

const GAME_LABELS: Record<GameType, string> = {
  fotbalgolf: "Fotbalgolf",
  minigolf: "Minigolf",
  adventure: "Adventure Golf",
};

const GAME_ORDER: GameType[] = ["fotbalgolf", "minigolf", "adventure"];

export function closedHolesNote(games: CourseGames): string | null {
  const parts = GAME_ORDER.flatMap((game) => {
    const holes = games[game].filter((hole) => hole.closed).map((hole) => hole.hole);
    if (holes.length === 0) return [];
    return [`${GAME_LABELS[game]} ${holes.join(", ")}`];
  });
  if (parts.length === 0) return null;
  if (parts.length === 1) {
    const only = GAME_ORDER.find((game) => games[game].some((hole) => hole.closed));
    const holes = only ? games[only].filter((hole) => hole.closed) : [];
    if (holes.length === 1 && only) {
      return `Jamka ${holes[0]?.hole}, ${GAME_LABELS[only]}, je zavřená`;
    }
  }
  return `Zavřené jamky: ${parts.join(" · ")}`;
}

export function venueNoteText(input: {
  closed: string | null;
  notice: { title: string; message: string } | null;
}): string | null {
  if (input.closed) return input.closed;
  const notice = input.notice;
  if (!notice) return null;
  const title = notice.title.trim();
  const message = notice.message.trim();
  if (!title) return message || null;
  if (!message || message === title) return title;
  return `${title}. ${message}`;
}
