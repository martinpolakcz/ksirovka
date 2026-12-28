const GAME_LABELS: Record<string, string> = {
  fotbalgolf: "Fotbalgolf",
  minigolf: "Minigolf",
  adventure: "Adventure Golf",
};

export function formatShareGame(gameType: string): string {
  return GAME_LABELS[gameType] ?? gameType;
}

export function formatShareDate(when: Date): string {
  return when.toLocaleDateString("cs-CZ", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Europe/Prague",
  });
}

/** Stejná věta, jakou skládá sdílení v aplikaci: hra, vítěz, skóre a pozvánka. */
export function buildClubShareCaption(input: {
  gameType: string;
  winnerName: string;
  winnerTotal: number;
  completedAt: Date;
}): string {
  const game = formatShareGame(input.gameType);
  const winner = input.winnerName.trim() || "Kšírovka";
  return `🏆 Kšírovka ${game}\n\nVítěz: ${winner} (${input.winnerTotal} úderů)\nDatum: ${formatShareDate(input.completedAt)}\n\nPřekonal jsi rekord? Přijď na Kšírovku!\n📍 Brno, Horní Heršpice\n🌐 ksirovka.cz`;
}

export function shouldPublishShareCard(hasGamePhoto: boolean | undefined): boolean {
  return hasGamePhoto !== false;
}
